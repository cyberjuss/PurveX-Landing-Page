# Case-Week7.ps1 -- Phase 2, Week 7 (Actions on Objectives): plant the
# credential-theft, replication and exfil telemetry the console case grades.
#
# What the student ties together: a process reads LSASS (Sysmon Event 10, access
# 0x1410), a service account asks the domain controller to replicate (Security
# Event 4662 with the directory-replication right's GUID), client data is packed
# into an archive in a staging folder (Sysmon Event 11), and that archive is
# uploaded to an outside host (Sysmon Event 3). The ten flags read off those: the
# process that read LSASS, event 4662, the staged archive, the upload host, the
# target process (lsass), the replicating account, Sysmon event 10, the staging
# folder, the archive format, and the Exfiltration tactic.
#
# How this stays honest -- no credential is ever obtained and nothing leaves the box:
#   * LSASS access is a handle, not a dump. An inert msupdate.exe calls OpenProcess
#     on lsass with the rights a dumper would ask for (0x1410) and immediately
#     closes the handle. It never calls ReadProcessMemory, so no credential memory
#     is ever read. This produces the Event 10 a detection rule keys on, nothing more.
#   * The "DCSync" is a no-op replication READ that cannot return secrets. The
#     account binds over LDAP and issues a DirSync search with the ObjectSecurity
#     flag, which requires only DS-Replication-Get-Changes (GUID 1131f6aa) and
#     returns only attributes the caller may already read -- never password hashes.
#     The account is granted that one right for the run and it is removed by -Undo;
#     it is never granted DS-Replication-Get-Changes-All (1131f6ad), the right a
#     real DCSync needs to pull secrets. The directory controller logs the 4662
#     with the replication GUID and the account's name, which is the whole point.
#   * The exfil never leaves the box. The upload host mega-sync.io is mapped to
#     loopback in the hosts file for the run (removed by -Undo) and a local listener
#     answers it, so the connection and its Sysmon Event 3 are real while nothing
#     external is contacted. The uploader's command line also names the host, so
#     the student can recover it from the process event as well as the connection.
#   * The staged archive is an inert file. It holds a benign marker, not data.
#
# The state this changes: one service account's password (so the replication read
# runs AS it), one Allow + one audit ACE on the domain head for that account, one
# inert archive, one inert msupdate.exe, and one hosts-file line -- all undone by
# -Undo. Directory Service Access auditing is enabled and left on, because an
# audited directory is the hardened state this detection depends on.
#
# Runs as the caller (SYSTEM over SSM, or an admin by hand): setting the domain-head
# ACLs, editing the hosts file and opening a handle to lsass all need admin rights.
param([switch]$Undo)
$ErrorActionPreference = "Continue"
Import-Module ActiveDirectory -ErrorAction SilentlyContinue

$stateDir = Join-Path $env:ProgramData "PurveX"
$marker   = Join-Path $stateDir "case-week7.json"

# The fixed variant this exemplar plants, matching the console's first sample
# (R-1076-A1): svc-reports, msupdate.exe, finance-export.7z, mega-sync.io.
$account = "svc-reports"
$acctCN  = "SVC Reports"
$dumper  = "msupdate.exe"
$archive = "finance-export.7z"
$dest    = "mega-sync.io"
$getChangesGuid = [GUID]"1131f6aa-9c07-11d1-f79f-00c04fc2dcd2"   # DS-Replication-Get-Changes (no secrets)

$stagingDir = "C:\PurveX\Staging"
$archivePath = Join-Path $stagingDir $archive
$dumperPath  = Join-Path $stateDir $dumper
$hostsPath   = Join-Path $env:SystemRoot "System32\drivers\etc\hosts"
$hostsMark   = "127.0.0.1 $dest   # PurveX Week 7 case -- loopback, removed by -Undo"

function New-BurstPassword {
    "Pvx-" + (-join ((48..57) + (65..90) + (97..122) | Get-Random -Count 16 | ForEach-Object { [char]$_ })) + "-9k"
}

# Grant / audit the one replication-read right on the domain head for the account.
function Add-ReplReadRight {
    param([string]$SamAccountName)
    try {
        $sid   = (Get-ADUser -Identity $SamAccountName -ErrorAction Stop).SID
        $domDN = (Get-ADDomain).DistinguishedName
        $path  = "AD:\$domDN"
        # Allow the account DS-Replication-Get-Changes only (never Get-Changes-All).
        $acl = Get-Acl -Path $path -ErrorAction Stop
        $allow = New-Object System.DirectoryServices.ActiveDirectoryAccessRule(
            $sid,
            [System.DirectoryServices.ActiveDirectoryRights]::ExtendedRight,
            [System.Security.AccessControl.AccessControlType]::Allow,
            $getChangesGuid,
            [System.DirectoryServices.ActiveDirectorySecurityInheritance]::None)
        $acl.AddAccessRule($allow)
        Set-Acl -Path $path -AclObject $acl -ErrorAction Stop
        # Audit the account exercising that right, so the read lands as a 4662 with
        # the replication GUID and the account's name.
        $sacl = Get-Acl -Path $path -Audit -ErrorAction Stop
        $audit = New-Object System.DirectoryServices.ActiveDirectoryAuditRule(
            $sid,
            [System.DirectoryServices.ActiveDirectoryRights]::ExtendedRight,
            [System.Security.AccessControl.AuditFlags]::Success,
            $getChangesGuid,
            [System.DirectoryServices.ActiveDirectorySecurityInheritance]::None)
        $sacl.AddAuditRule($audit)
        Set-Acl -Path $path -AclObject $sacl -ErrorAction Stop
        return $true
    }
    catch {
        Write-Host "  Could not set the replication read right / audit: $($_.Exception.Message)" -ForegroundColor Yellow
        return $false
    }
}

function Remove-ReplReadRight {
    param([string]$SamAccountName)
    try {
        $sid   = (Get-ADUser -Identity $SamAccountName -ErrorAction SilentlyContinue).SID
        if (-not $sid) { return }
        $domDN = (Get-ADDomain).DistinguishedName
        $path  = "AD:\$domDN"
        $acl = Get-Acl -Path $path -ErrorAction Stop
        $acl.PurgeAccessRules([System.Security.Principal.IdentityReference]$sid)
        Set-Acl -Path $path -AclObject $acl -ErrorAction Stop
        $sacl = Get-Acl -Path $path -Audit -ErrorAction Stop
        $sacl.PurgeAuditRules([System.Security.Principal.IdentityReference]$sid)
        Set-Acl -Path $path -AclObject $sacl -ErrorAction Stop
    }
    catch { Write-Host "  Could not remove the replication read right / audit: $($_.Exception.Message)" -ForegroundColor Yellow }
}

function Remove-HostsEntry {
    try {
        if (Test-Path $hostsPath) {
            $lines = Get-Content -LiteralPath $hostsPath -ErrorAction SilentlyContinue |
                Where-Object { $_ -notmatch [Regex]::Escape($dest) }
            Set-Content -LiteralPath $hostsPath -Value $lines -Encoding ASCII -ErrorAction SilentlyContinue
            & ipconfig /flushdns | Out-Null
        }
    }
    catch { }
}

# Everything the plant leaves on disk, reversed in one place. Used by -Undo and as
# a self-clean at the head of the plant.
function Invoke-CaseCleanup {
    Remove-Item -LiteralPath $archivePath -Force -ErrorAction SilentlyContinue
    Remove-Item -LiteralPath $dumperPath -Force -ErrorAction SilentlyContinue
    if (Test-Path $stagingDir) {
        $kids = @(Get-ChildItem -LiteralPath $stagingDir -Force -ErrorAction SilentlyContinue)
        if ($kids.Count -eq 0) { Remove-Item -LiteralPath $stagingDir -Force -ErrorAction SilentlyContinue }
        $pv = "C:\PurveX"
        if (Test-Path $pv) {
            $pk = @(Get-ChildItem -LiteralPath $pv -Force -ErrorAction SilentlyContinue)
            if ($pk.Count -eq 0) { Remove-Item -LiteralPath $pv -Force -ErrorAction SilentlyContinue }
        }
    }
    Remove-HostsEntry
}

if ($Undo) {
    if (Test-Path $marker) {
        $state = $null
        try { $state = Get-Content -LiteralPath $marker -Raw | ConvertFrom-Json } catch { }
        if ($state) {
            if ($state.rightAdded) { Remove-ReplReadRight -SamAccountName $account }
            try {
                if ($state.actorCreated) {
                    Get-ADUser -Filter "SamAccountName -eq '$account'" -ErrorAction SilentlyContinue |
                        Remove-ADUser -Confirm:$false -ErrorAction SilentlyContinue
                }
                else {
                    $u = Get-ADUser -Filter "SamAccountName -eq '$account'" -ErrorAction SilentlyContinue
                    if ($u) {
                        Set-ADAccountPassword -Identity $u -Reset -NewPassword (ConvertTo-SecureString (New-BurstPassword) -AsPlainText -Force) -ErrorAction SilentlyContinue
                        Set-ADUser -Identity $u -ChangePasswordAtLogon $true -PasswordNeverExpires $false -ErrorAction SilentlyContinue
                    }
                }
            }
            catch { }
        }
        # Directory Service Access auditing is intentionally left enabled.
    }
    Invoke-CaseCleanup
    Remove-Item -LiteralPath $marker -Force -ErrorAction SilentlyContinue
    return
}

# --- plant -----------------------------------------------------------------
if (-not (Test-Path $stateDir))   { New-Item -ItemType Directory -Path $stateDir -Force | Out-Null }
Invoke-CaseCleanup
if (-not (Test-Path $stagingDir)) { New-Item -ItemType Directory -Path $stagingDir -Force | Out-Null }

# Ensure the service account exists with a known burst password, so the replication
# read runs AS it and the 4662 carries its name.
$nb         = (Get-ADDomain).NetBIOSName
$dnsDomain  = (Get-ADDomain).DNSRoot
$pw         = New-BurstPassword
$sec        = ConvertTo-SecureString $pw -AsPlainText -Force
$actorCreated = $false
$u = Get-ADUser -Filter "SamAccountName -eq '$account'" -ErrorAction SilentlyContinue
if ($u) {
    Set-ADAccountPassword -Identity $u -Reset -NewPassword $sec -ErrorAction Stop
    Set-ADUser -Identity $u -Enabled $true -ChangePasswordAtLogon $false -PasswordNeverExpires $true -ErrorAction SilentlyContinue
}
else {
    $usersDN = "CN=Users," + (Get-ADDomain).DistinguishedName
    New-ADUser -Name $acctCN -SamAccountName $account -AccountPassword $sec -Enabled $true -ChangePasswordAtLogon $false -PasswordNeverExpires $true -Path $usersDN -ErrorAction Stop
    $actorCreated = $true
}

# Audit directory access, then grant + audit the one replication-read right.
& auditpol.exe /set /subcategory:"Directory Service Access" /success:enable /failure:enable | Out-Null
$rightAdded = Add-ReplReadRight -SamAccountName $account
Start-Sleep -Seconds 2

$startedAt = (Get-Date).ToUniversalTime()

# --- 1) LSASS access handle (Sysmon 10), no memory read --------------------
# Build the inert dumper once: it opens a handle to lsass with a dumper's rights
# (0x1410) and closes it. It never reads a byte of LSASS memory.
$dumperSrc = @'
using System;
using System.Diagnostics;
using System.Runtime.InteropServices;
class P {
  [DllImport("kernel32.dll", SetLastError=true)] static extern IntPtr OpenProcess(int a, bool i, int pid);
  [DllImport("kernel32.dll", SetLastError=true)] static extern bool CloseHandle(IntPtr h);
  static void Main() {
    var ls = Process.GetProcessesByName("lsass");
    if (ls.Length == 0) return;
    // 0x1410 = PROCESS_VM_READ(0x10) | PROCESS_QUERY_INFORMATION(0x400) | PROCESS_QUERY_LIMITED_INFORMATION(0x1000)
    IntPtr h = OpenProcess(0x1410, false, ls[0].Id);
    if (h != IntPtr.Zero) CloseHandle(h);   // handle only; no ReadProcessMemory, ever
  }
}
'@
try {
    Add-Type -OutputType ConsoleApplication -OutputAssembly $dumperPath -TypeDefinition $dumperSrc -ErrorAction Stop
    Start-Process -FilePath $dumperPath -WindowStyle Hidden -Wait
}
catch { Write-Host "  Could not build/run the inert LSASS-handle generator: $($_.Exception.Message)" -ForegroundColor Yellow }

# --- 2) Replication read as the account (Sysmon n/a; Security 4662) ---------
# DirSync with ObjectSecurity requires only DS-Replication-Get-Changes and returns
# no secrets. Bound AS the account, so the DC logs 4662 with its name.
try {
    $baseDN = (Get-ADDomain).DistinguishedName
    $cred = New-Object System.Net.NetworkCredential($account, $pw, $dnsDomain)
    $ident = New-Object System.DirectoryServices.Protocols.LdapDirectoryIdentifier($env:COMPUTERNAME)
    $conn = New-Object System.DirectoryServices.Protocols.LdapConnection($ident, $cred)
    $conn.SessionOptions.Signing = $true
    $conn.SessionOptions.Sealing = $true
    $conn.Bind()
    $req = New-Object System.DirectoryServices.Protocols.SearchRequest($baseDN, "(objectClass=domainDNS)", [System.DirectoryServices.Protocols.SearchScope]::Base, $null)
    $ctl = New-Object System.DirectoryServices.Protocols.DirSyncRequestControl($null, [System.DirectoryServices.Protocols.DirectorySynchronizationOptions]::ObjectSecurity, 1048576)
    [void]$req.Controls.Add($ctl)
    [void]$conn.SendRequest($req)
    $conn.Dispose()
}
catch { Write-Host "  Replication read (DirSync) did not complete: $($_.Exception.Message)" -ForegroundColor Yellow }

# --- 3) Stage the archive (Sysmon 11) --------------------------------------
Set-Content -LiteralPath $archivePath -Value "PurveX training artifact. Benign. Not real client data. Planted for a Phase 2 SOC case." -Encoding ASCII

# --- 4) Exfil to a loopback-mapped host (Sysmon 3 + the command line) -------
# Map the upload host to loopback for the run and answer it locally, so the
# connection is real and nothing external is contacted.
try {
    if (-not (Select-String -Path $hostsPath -Pattern ([Regex]::Escape($dest)) -Quiet -ErrorAction SilentlyContinue)) {
        Add-Content -LiteralPath $hostsPath -Value $hostsMark -Encoding ASCII
    }
    & ipconfig /flushdns | Out-Null
}
catch { Write-Host "  Could not add the hosts entry: $($_.Exception.Message)" -ForegroundColor Yellow }

$listener = $null
try { $listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, 443); $listener.Start() }
catch { Write-Host "  Could not bind loopback:443 for the exfil listener: $($_.Exception.Message)" -ForegroundColor Yellow }

# A powershell "uploader": its command line names the host, and it opens a real
# connection to it (resolved to loopback). Both the Event 1 command line and the
# Event 3 connection then carry the host.
$upCmd = "`$c = New-Object System.Net.Sockets.TcpClient; try { `$c.Connect('$dest', 443); Start-Sleep -Milliseconds 400 } catch {}; try { `$c.Close() } catch {}"
$ps = Join-Path (Join-Path $env:SystemRoot "System32") "WindowsPowerShell\v1.0\powershell.exe"
try { Start-Process -FilePath $ps -ArgumentList @("-NoProfile", "-Command", $upCmd) -WindowStyle Hidden -Wait }
catch { Write-Host "  Uploader did not run: $($_.Exception.Message)" -ForegroundColor Yellow }
if ($listener) { try { $listener.Stop() } catch { } }

# Let Sysmon and the Security log flush, then read the 4662 back so the burst time
# and the replicating account are the telemetry, not a guess.
Start-Sleep -Seconds 8
$finishedAt = (Get-Date).ToUniversalTime()

$firstRepl = $null
$replSeen  = 0
try {
    $evs = Get-WinEvent -FilterHashtable @{ LogName = "Security"; Id = 4662; StartTime = $startedAt.ToLocalTime() } -ErrorAction SilentlyContinue
    foreach ($e in $evs) {
        $x = [xml]$e.ToXml(); $d = @{}
        foreach ($n in $x.Event.EventData.Data) { $d[$n.Name] = $n.'#text' }
        if ($d['SubjectUserName'] -ne $account) { continue }
        if ($d['Properties'] -notmatch "1131f6aa") { continue }
        $replSeen = 1
        if (-not $firstRepl -or $e.TimeCreated -lt $firstRepl) { $firstRepl = $e.TimeCreated }
    }
}
catch { Write-Host "  Could not read back 4662 events: $($_.Exception.Message)" -ForegroundColor Yellow }
$burstTime  = if ($firstRepl) { $firstRepl.ToUniversalTime() } else { $startedAt }
$burstStart = $burstTime.ToString("HH:mm")
$archiveExt = ($archive.Split(".")[-1])

# The run record: the ground truth the grading checks against. flags carry the
# accepted answers for the ten questions; matching is case- and
# punctuation-insensitive.
$record = [ordered]@{
    week       = 7
    variant    = "R-1076-A1"
    actor      = $account
    host       = $env:COMPUTERNAME
    commands   = @(
        "Sysmon 10: $dumper -> lsass.exe  (0x1410, handle only)",
        "4662: replication read requested by $account  (1131f6aa, no secrets)",
        "Staged: $stagingDir\$archive",
        "-> $dest  (upload, loopback-mapped)"
    )
    tactic     = "Exfiltration"
    tacticId   = "TA0010"
    burstStart = $burstStart
    actorCreated = $actorCreated
    rightAdded = $rightAdded
    replSeen   = $replSeen
    flags      = [ordered]@{
        f1  = @($dumper, ($dumper -replace '\.', ''))
        f2  = @("4662")
        f3  = @($archive, ($archive -replace '[.\-]', ''))
        f4  = @($dest, ($dest -replace '[.\-]', ''))
        f5  = @("lsass.exe", "lsass")
        f6  = @($account, ($account -replace '-', ''))
        f7  = @("10")
        f8  = @("staging", "purvexstaging")
        f9  = @($archiveExt)
        f10 = @("exfiltration", "TA0010", "exfil")
    }
    plantedAt  = $startedAt.ToString("o")
    finishedAt = $finishedAt.ToString("o")
}
$record | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $marker -Encoding UTF8
Write-Host ("Case Week 7 planted: " + $dumper + " -> lsass (handle), " + $account + " replication read (4662), " + $archive + " staged, upload to " + $dest + " on " + $env:COMPUTERNAME + " (burst " + $burstStart + " UTC, replSeen " + $replSeen + ").")
