# Case-Week1.ps1 -- Phase 2, Week 1 (Recon): plant the discovery-burst telemetry
# the console case grades.
#
# What the student hunts: one finance account runs a short burst of read-only
# domain-discovery commands on the domain controller, all recorded as Sysmon
# event 1 (process creation). The ten flags read off those events -- who ran it,
# how many distinct commands, which ran first, the /domain switch, the host,
# event ID 1, the Discovery tactic, the Domain Admins read, the sub-two-minute
# window, and the nltest trust query.
#
# Nothing here attacks anything. Every command is a built-in, read-only query
# (hostname, ipconfig, net user/group/share, nltest, arp) -- exactly what any
# authenticated user may run, which is the whole point of low-privilege recon.
# The only state this changes is one lab account's password (so the burst can
# run AS that account, which is what puts its name on the Sysmon events). It is
# undone by -Undo.
#
# Attribution runs each command under the actor's own primary token:
# LogonUser with LOGON32_LOGON_NETWORK_CLEARTEXT (type 8) followed by
# CreateProcessWithTokenW. A type-8 logon is an ordinary network logon, which a
# domain controller grants to normal users, so this needs none of the batch,
# interactive, or local-logon rights that a DC denies ordinary users (which is
# why a scheduled task cannot attribute the burst to a non-admin here). The
# caller needs SeImpersonatePrivilege, which both Administrators and SYSTEM
# hold, so this works whether the script is run by hand or dispatched over SSM.
param([switch]$Undo)
$ErrorActionPreference = "Continue"
Import-Module ActiveDirectory -ErrorAction SilentlyContinue

$stateDir  = Join-Path $env:ProgramData "PurveX"
$marker    = Join-Path $stateDir "case-week1.json"

# The Phase B exemplar runs one fixed variant. Deriving the variant from the run
# record is Phase C; until then this is the console's R-4821-C variant.
$actor    = "a.lindqvist"
$actorCN  = "Anna Lindqvist"
$group    = "Domain Admins"
$commands = @(
    "hostname",
    "ipconfig /all",
    "net user /domain",
    "net group `"$group`" /domain",
    "nltest /domain_trusts /all_trusts",
    "arp -a",
    "net share"
)

function New-BurstPassword {
    # Clears the domain complexity rule every time and needs no quoting.
    "Pvx-" + (-join ((48..57) + (65..90) + (97..122) | Get-Random -Count 16 | ForEach-Object { [char]$_ })) + "-9k"
}

if ($Undo) {
    if (Test-Path $marker) {
        $state = $null
        try { $state = Get-Content -LiteralPath $marker -Raw | ConvertFrom-Json } catch { }
        if ($state) {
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

# The token-spawn helper. RunAs does a type-8 (network-cleartext) logon for the
# actor and launches one process under that primary token, so Sysmon records
# one event 1 per command with the actor's name on it. The last-error is read
# inside the compiled method, where nothing clobbers it, and
# CreateProcessAsUser is a SYSTEM-context fallback for CreateProcessWithTokenW.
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

# The ordered, read-only commands, each spawned as its real System32 image with
# short gaps so the whole sweep lands inside one sub-two-minute window and the
# first one is clearly first.
$sys = Join-Path $env:SystemRoot "System32"
$steps = @(
    @{ exe = (Join-Path $sys "hostname.exe"); cmd = "hostname.exe" },
    @{ exe = (Join-Path $sys "ipconfig.exe"); cmd = "ipconfig.exe /all" },
    @{ exe = (Join-Path $sys "net.exe");      cmd = "net.exe user /domain" },
    @{ exe = (Join-Path $sys "net.exe");      cmd = ('net.exe group "' + $group + '" /domain') },
    @{ exe = (Join-Path $sys "nltest.exe");   cmd = "nltest.exe /domain_trusts /all_trusts" },
    @{ exe = (Join-Path $sys "arp.exe");      cmd = "arp.exe -a" },
    @{ exe = (Join-Path $sys "net.exe");      cmd = "net.exe share" }
)

$startedAt    = (Get-Date).ToUniversalTime()
$spawnResults = @()
Start-Sleep -Seconds 2
for ($i = 0; $i -lt $steps.Count; $i++) {
    $spawnResults += [PurveX.Spawn]::RunAs($actor, $nb, $pw, $steps[$i].exe, $steps[$i].cmd)
    if ($i -lt $steps.Count - 1) { Start-Sleep -Seconds 6 }
}
# Let the last processes finish and Sysmon flush before stamping the record.
Start-Sleep -Seconds 3
$finishedAt = (Get-Date).ToUniversalTime()
$spawnedOk  = ($spawnResults | Where-Object { $_ -like "ok:*" }).Count

# The run record: the ground truth Phase C grades against, independent of how
# the student queries the log.
$record = [ordered]@{
    week            = 1
    variant         = "R-4821-C"
    actor           = $actor
    host            = $env:COMPUTERNAME
    commands        = $commands
    commandCount    = $commands.Count
    firstCommand    = "hostname"
    domainSwitch    = "/domain"
    sysmonEventId   = 1
    tactic          = "Discovery"
    tacticId        = "TA0007"
    privilegedGroup = $group
    underMinutes    = 2
    trustTool       = "nltest"
    actorCreated    = $actorCreated
    spawnedOk       = $spawnedOk
    plantedAt       = $startedAt.ToString("o")
    finishedAt      = $finishedAt.ToString("o")
}
$record | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath $marker -Encoding UTF8
Write-Host ("Case Week 1 planted: " + $spawnedOk + "/" + $commands.Count + " discovery commands as " + $actor + " on " + $env:COMPUTERNAME + ".")
