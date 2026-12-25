# Case-Week1.ps1 -- Phase 2, Week 1 (Recon): plant the directory-enumeration
# telemetry the console case grades.
#
# What the student hunts: one account runs a short burst of read-only LDAP
# queries against the domain controller -- every user, group and computer, the
# trusts, then the full membership of Domain Admins. Each object read is audited
# on the DC as Directory Service Access (Security event 4662), and the account's
# sign-in is event 4624. The ten flags read off those events: who ran it, how
# many distinct objects they read, the source host, the privileged group, the
# object class read first, the host they touched, event 4662, event 4624, the
# minute the sweep began, and the Discovery tactic.
#
# Nothing here attacks anything. Every query is an ordinary authenticated LDAP
# read -- exactly what any domain user may run, which is the whole point of
# low-privilege recon. The state this changes: one lab account's password (so
# the burst runs AS that account, putting its name on the 4662 reads), one
# audit subcategory (Directory Service Access, which DCSync detection depends on
# anyway -- see INC-1080), and one audit-only SACL on the domain head scoped to
# that single account. The account reset and the SACL are undone by -Undo; the
# subcategory is left enabled, because an audited directory is the hardened
# state later weeks (Week 7 / DCSync) also rely on.
#
# Attribution runs the enumeration under the actor's own primary token:
# LogonUser with LOGON32_LOGON_NETWORK_CLEARTEXT (type 8) followed by
# CreateProcessWithTokenW, so the LDAP binds authenticate as the actor and the
# DC records 4662 with the actor's name. A type-8 logon is an ordinary network
# logon a DC grants to normal users, so this needs none of the batch or
# interactive rights a DC denies them. The caller needs SeImpersonatePrivilege
# (Administrators and SYSTEM hold it) plus the rights to set the domain-head
# SACL and the audit policy, so this runs by hand or dispatched over SSM.
param([switch]$Undo)
$ErrorActionPreference = "Continue"
Import-Module ActiveDirectory -ErrorAction SilentlyContinue

$stateDir  = Join-Path $env:ProgramData "PurveX"
$marker    = Join-Path $stateDir "case-week1.json"

# The Phase B exemplar runs one fixed variant. Deriving the variant from the run
# record is Phase C; until then this is the console's R-1073-C variant.
$actor    = "a.lindqvist"
$actorCN  = "Anna Lindqvist"
$group    = "Domain Admins"
# The directory operations the burst runs, shown in the console's sealed command
# list. Order matters: the first read (users) is a flag.
$commands = @(
    "LDAP (objectClass=user) -- all user objects",
    "LDAP (objectClass=group)",
    "LDAP (objectClass=computer)",
    "LDAP (objectClass=trustedDomain)",
    "LDAP member of `"$group`""
)

function New-BurstPassword {
    # Clears the domain complexity rule every time and needs no quoting.
    "Pvx-" + (-join ((48..57) + (65..90) + (97..122) | Get-Random -Count 16 | ForEach-Object { [char]$_ })) + "-9k"
}

# --- audit-only SACL on the domain head ------------------------------------
# Audits the actor reading any descendant object's properties, so each object
# the enumeration touches lands as a 4662 with the actor's name. Scoped to the
# one account, so it adds no noise from anything else on the DC.
function Add-ActorReadAudit {
    param([string]$SamAccountName)
    try {
        $sid    = (Get-ADUser -Identity $SamAccountName -ErrorAction Stop).SID
        $domDN  = (Get-ADDomain).DistinguishedName
        $path   = "AD:\$domDN"
        $acl    = Get-Acl -Path $path -Audit -ErrorAction Stop
        $rule   = New-Object System.DirectoryServices.ActiveDirectoryAuditRule(
            $sid,
            [System.DirectoryServices.ActiveDirectoryRights]::ReadProperty,
            [System.Security.AccessControl.AuditFlags]::Success,
            [System.DirectoryServices.ActiveDirectorySecurityInheritance]::Descendents
        )
        $acl.AddAuditRule($rule)
        Set-Acl -Path $path -AclObject $acl -ErrorAction Stop
        return $true
    }
    catch {
        Write-Host "  Could not set the directory read-audit SACL: $($_.Exception.Message)" -ForegroundColor Yellow
        return $false
    }
}

function Remove-ActorReadAudit {
    param([string]$SamAccountName)
    try {
        $sid   = (Get-ADUser -Identity $SamAccountName -ErrorAction SilentlyContinue).SID
        if (-not $sid) { return }
        $domDN = (Get-ADDomain).DistinguishedName
        $path  = "AD:\$domDN"
        $acl   = Get-Acl -Path $path -Audit -ErrorAction Stop
        $acl.PurgeAuditRules([System.Security.Principal.IdentityReference]$sid)
        Set-Acl -Path $path -AclObject $acl -ErrorAction Stop
    }
    catch { Write-Host "  Could not remove the directory read-audit SACL: $($_.Exception.Message)" -ForegroundColor Yellow }
}

if ($Undo) {
    if (Test-Path $marker) {
        $state = $null
        try { $state = Get-Content -LiteralPath $marker -Raw | ConvertFrom-Json } catch { }
        if ($state) {
            # Take the audit-only SACL back off the domain head.
            if ($state.saclAdded) { Remove-ActorReadAudit -SamAccountName $actor }
            try {
                if ($state.actorCreated) {
                    # We made the prop account; take it back out.
                    Get-ADUser -Filter "SamAccountName -eq '$actor'" -ErrorAction SilentlyContinue |
                        Remove-ADUser -Confirm:$false -ErrorAction SilentlyContinue
                }
                else {
                    # It was a real roster account. Put it back to "nobody knows
                    # the password and it must change at next logon", the
                    # baseline every lab account ships with.
                    $u = Get-ADUser -Filter "SamAccountName -eq '$actor'" -ErrorAction SilentlyContinue
                    if ($u) {
                        Set-ADAccountPassword -Identity $u -Reset -NewPassword (ConvertTo-SecureString (New-BurstPassword) -AsPlainText -Force) -ErrorAction SilentlyContinue
                        Set-ADUser -Identity $u -ChangePasswordAtLogon $true -PasswordNeverExpires $false -ErrorAction SilentlyContinue
                    }
                }
            }
            catch { }
        }
        # The Directory Service Access subcategory is intentionally left enabled.
    }
    Remove-Item -LiteralPath $marker -Force -ErrorAction SilentlyContinue
    return
}

# --- plant -----------------------------------------------------------------
if (-not (Test-Path $stateDir)) { New-Item -ItemType Directory -Path $stateDir -Force | Out-Null }

$nb  = (Get-ADDomain).NetBIOSName
$pw  = New-BurstPassword
$sec = ConvertTo-SecureString $pw -AsPlainText -Force

# Ensure the actor exists and holds the known burst password. Record whether we
# created it, so -Undo knows whether to delete it or just reset it to baseline.
$actorCreated = $false
$u = Get-ADUser -Filter "SamAccountName -eq '$actor'" -ErrorAction SilentlyContinue
if ($u) {
    Set-ADAccountPassword -Identity $u -Reset -NewPassword $sec -ErrorAction Stop
    Set-ADUser -Identity $u -Enabled $true -ChangePasswordAtLogon $false -PasswordNeverExpires $true -ErrorAction SilentlyContinue
}
else {
    $usersDN = "CN=Users," + (Get-ADDomain).DistinguishedName
    New-ADUser -Name $actorCN -SamAccountName $actor -AccountPassword $sec -Enabled $true -ChangePasswordAtLogon $false -PasswordNeverExpires $true -Path $usersDN -ErrorAction Stop
    $actorCreated = $true
}

# Directory Service Access is off by default (this is the gap INC-1080 is about).
# Enable it so each directory read is audited, then scope a read-audit SACL to
# the actor so only this burst is recorded.
& auditpol.exe /set /subcategory:"Directory Service Access" /success:enable /failure:disable | Out-Null
$saclAdded = Add-ActorReadAudit -SamAccountName $actor
Start-Sleep -Seconds 2

# The token-spawn helper. RunAs does a type-8 (network-cleartext) logon for the
# actor and launches one process under that primary token, so the LDAP binds it
# makes authenticate as the actor and the DC records 4662 reads with the actor's
# name. The last-error is read inside the compiled method, where nothing
# clobbers it, and CreateProcessAsUser is a SYSTEM-context fallback for
# CreateProcessWithTokenW.
if (-not ('PurveX.Spawn' -as [type])) {
Add-Type -Namespace PurveX -Name Spawn -MemberDefinition @'
[StructLayout(LayoutKind.Sequential, CharSet=CharSet.Unicode)]
public struct STARTUPINFO { public int cb; public string r1; public string desk; public string title; public int x,y,xs,ys,xcc,ycc,fill,flags; public short sw, r2; public IntPtr r3, si, so, se; }
[StructLayout(LayoutKind.Sequential)]
public struct PROCINFO { public IntPtr hProc, hThread; public int pid, tid; }
[DllImport("advapi32.dll", SetLastError=true, CharSet=CharSet.Unicode)]
static extern bool LogonUser(string u, string d, string p, int type, int prov, out IntPtr tok);
[DllImport("advapi32.dll", SetLastError=true, CharSet=CharSet.Unicode)]
static extern bool CreateProcessWithTokenW(IntPtr tok, int flags, string app, System.Text.StringBuilder cmd, int cflags, IntPtr env, string dir, ref STARTUPINFO si, out PROCINFO pi);
[DllImport("advapi32.dll", SetLastError=true, CharSet=CharSet.Unicode)]
static extern bool CreateProcessAsUser(IntPtr tok, string app, System.Text.StringBuilder cmd, IntPtr pa, IntPtr ta, bool inh, int cflags, IntPtr env, string dir, ref STARTUPINFO si, out PROCINFO pi);
[DllImport("kernel32.dll", SetLastError=true)]
static extern bool CloseHandle(IntPtr h);

public static string RunAs(string user, string domain, string pass, string app, string cmdline) {
  IntPtr tok;
  if(!LogonUser(user, domain, pass, 8, 3, out tok)) return "logon-fail:" + Marshal.GetLastWin32Error();
  STARTUPINFO si = new STARTUPINFO(); si.cb = Marshal.SizeOf(si); si.desk = @"winsta0\default";
  PROCINFO pi;
  bool ok = CreateProcessWithTokenW(tok, 0, app, new System.Text.StringBuilder(cmdline), 0x08000000, IntPtr.Zero, null, ref si, out pi);
  int err = Marshal.GetLastWin32Error();
  if(!ok){
    ok = CreateProcessAsUser(tok, app, new System.Text.StringBuilder(cmdline), IntPtr.Zero, IntPtr.Zero, false, 0x08000000, IntPtr.Zero, null, ref si, out pi);
    err = Marshal.GetLastWin32Error();
  }
  if(ok){ CloseHandle(pi.hProc); CloseHandle(pi.hThread); CloseHandle(tok); return "ok:" + pi.pid; }
  CloseHandle(tok);
  return "spawn-fail:" + err;
}
'@
}

# The enumeration itself, written out as a short script the actor's process runs.
# Raw LDAP (DirectorySearcher) binds directly to the DC as the actor, so the
# reads are audited under the actor -- unlike the ActiveDirectory module, which
# proxies through ADWS. Each subtree search reads the matching objects' audited
# properties, so each object lands as its own 4662. The order opens with users
# (the first-read flag) and finishes on the Domain Admins membership.
$enumPath = Join-Path $stateDir ("enum-" + ([guid]::NewGuid().ToString("N")) + ".ps1")
$enumBody = @"
`$ErrorActionPreference = 'SilentlyContinue'
function Read-Objects([string]`$filter) {
  `$base = ([ADSI]'LDAP://RootDSE').defaultNamingContext
  `$s = New-Object System.DirectoryServices.DirectorySearcher
  `$s.SearchRoot = [ADSI]("LDAP://" + `$base)
  `$s.Filter = `$filter
  `$s.PageSize = 200
  [void]`$s.PropertiesToLoad.Add('distinguishedName')
  [void]`$s.PropertiesToLoad.Add('samAccountName')
  [void]`$s.PropertiesToLoad.Add('member')
  [void]`$s.PropertiesToLoad.Add('memberOf')
  `$r = `$s.FindAll()
  foreach (`$e in `$r) { `$null = `$e.Properties['distinguishedname'] }
  `$r.Dispose()
}
Read-Objects '(objectClass=user)'
Start-Sleep -Milliseconds 400
Read-Objects '(objectClass=group)'
Start-Sleep -Milliseconds 400
Read-Objects '(objectClass=computer)'
Start-Sleep -Milliseconds 400
Read-Objects '(objectClass=trustedDomain)'
Start-Sleep -Milliseconds 400
Read-Objects '(&(objectClass=group)(cn=$group))'
"@
Set-Content -LiteralPath $enumPath -Value $enumBody -Encoding UTF8

$startedAt = (Get-Date).ToUniversalTime()
$ps        = Join-Path (Join-Path $env:SystemRoot "System32") "WindowsPowerShell\v1.0\powershell.exe"
$spawnRes  = [PurveX.Spawn]::RunAs($actor, $nb, $pw, $ps, ('powershell.exe -NoProfile -ExecutionPolicy Bypass -File "' + $enumPath + '"'))

# Let the enumeration run and the DC flush its 4662 reads before reading back.
Start-Sleep -Seconds 12
$finishedAt = (Get-Date).ToUniversalTime()
Remove-Item -LiteralPath $enumPath -Force -ErrorAction SilentlyContinue

# Read the ground truth back out of the Security log: the distinct objects the
# actor's burst actually read (dcount(ObjectName), the same count the student
# gets in Sentinel) and the minute the first read landed. The student queries
# the forwarded copy in their workspace; this is the same data, locally.
$objectNames = New-Object "System.Collections.Generic.HashSet[string]"
$firstRead   = $null
try {
    $evs = Get-WinEvent -FilterHashtable @{ LogName = "Security"; Id = 4662; StartTime = $startedAt.ToLocalTime() } -ErrorAction SilentlyContinue
    foreach ($e in $evs) {
        $x = [xml]$e.ToXml()
        $d = @{}
        foreach ($n in $x.Event.EventData.Data) { $d[$n.Name] = $n.'#text' }
        if ($d['SubjectUserName'] -ne $actor) { continue }
        if ($d['ObjectName']) { [void]$objectNames.Add($d['ObjectName']) }
        if (-not $firstRead -or $e.TimeCreated -lt $firstRead) { $firstRead = $e.TimeCreated }
    }
}
catch { Write-Host "  Could not read back 4662 events: $($_.Exception.Message)" -ForegroundColor Yellow }

$objectCount = $objectNames.Count
$burstStart  = if ($firstRead) { $firstRead.ToUniversalTime().ToString("HH:mm") } else { $startedAt.ToString("HH:mm") }
$spawnedOk   = if ($spawnRes -like "ok:*") { 1 } else { 0 }

# The run record: the ground truth Phase C grades against, independent of how
# the student queries the log. host is the pod DC; on a single-DC pod the reads
# and the sign-in both originate there, so it is the source (f3) and the
# session-target host (f6) too.
$record = [ordered]@{
    week            = 1
    variant         = "R-1073-C"
    actor           = $actor
    host            = $env:COMPUTERNAME
    commands        = $commands
    objectCount     = $objectCount
    firstObjectClass = "user"
    targetGroup     = $group
    auditEventId    = 4662
    signInEventId   = 4624
    tactic          = "Discovery"
    tacticId        = "TA0007"
    burstStart      = $burstStart
    actorCreated    = $actorCreated
    saclAdded       = $saclAdded
    spawnedOk       = $spawnedOk
    plantedAt       = $startedAt.ToString("o")
    finishedAt      = $finishedAt.ToString("o")
}
$record | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath $marker -Encoding UTF8
Write-Host ("Case Week 1 planted: " + $objectCount + " directory objects read as " + $actor + " on " + $env:COMPUTERNAME + " (burst " + $burstStart + " UTC).")
