# Case-Week4.ps1 -- Phase 2, Week 4 (Exploitation): plant the execution-chain
# telemetry the console case grades.
#
# What the student hunts: a double-clicked shortcut runs a chain -- explorer.exe
# starts rundll32.exe (update.dll,Start), which starts an encoded PowerShell, which
# pulls a next-stage file to %TEMP%. Each step is a Sysmon process-creation event
# (Event ID 1), carrying the image, the full command line, the parent image and the
# user. The ten flags read off those events: the account the chain ran as, the
# program rundll32 started (powershell), the download host, the next-stage file,
# the process that started rundll32 (explorer), the DLL rundll32 named, the switch
# that hid the command (-enc), the drop folder (%TEMP%), the Sysmon event id (1),
# and the Execution tactic.
#
# How this stays honest -- nothing malicious ever runs:
#   * The chain is attributed to the actor the same safe way Week 1 attributes its
#     recon burst: LogonUser with LOGON32_LOGON_NETWORK_CLEARTEXT (type 8), then
#     the processes are created under that primary token, so Sysmon records the
#     actor as the user. A type-8 logon is an ordinary network logon.
#   * explorer.exe and rundll32.exe are created SUSPENDED and never resumed. They
#     exist only to be the correct parent image on the next event, then they are
#     terminated. rundll32 never loads update.dll (update.dll is an inert text
#     file); because it is never resumed, it performs no action at all.
#   * The parent edges (explorer -> rundll32 -> powershell) are set with the
#     documented PROC_THREAD_ATTRIBUTE_PARENT_PROCESS start-up attribute, so the
#     ParentImage field is genuine telemetry rather than a guess. This is used
#     purely to reproduce the tree; no process is injected into or tampered with.
#   * The "download" never leaves the box. The encoded PowerShell command, which
#     Sysmon records in full on the process event, DECODES to a line that names
#     http://185.244.25.17/msupdate.exe -- so the student recovers the host (f3)
#     and the file (f4) exactly as in the real world, by decoding the base64. The
#     IP 185.244.25.17 is fictional and is never contacted or resolved. When the
#     line runs it only writes an inert local file to %TEMP%, so the file-create
#     and the drop folder (f8) are real while nothing is fetched.
#
# The state this changes: one lab account's password (so the chain runs AS the
# actor), and one inert file in %TEMP%, all undone by -Undo. No audit policy is
# changed: Sysmon process creation is on already (it is what Weeks 2-7 all read).
#
# Runs as the caller (SYSTEM over SSM, or an admin by hand). Creating a process
# under another user's token and with a chosen parent both need rights a normal
# user lacks (SeAssignPrimaryToken / SeImpersonate), which SYSTEM and admins hold.
param([switch]$Undo)
$ErrorActionPreference = "Continue"
Import-Module ActiveDirectory -ErrorAction SilentlyContinue

$stateDir = Join-Path $env:ProgramData "PurveX"
$marker   = Join-Path $stateDir "case-week4.json"

# The fixed variant this exemplar plants, matching the console's first sample
# (R-1072-E1): sam.whitfield, 185.244.25.17, msupdate.exe.
$actor   = "sam.whitfield"
$actorCN = "Sam Whitfield"
$ip      = "185.244.25.17"          # fictional, never contacted or resolved
$stage   = "msupdate.exe"           # the inert next-stage file name
$dll     = "update.dll"             # named on rundll32's command line (inert)

function New-BurstPassword {
    # Clears the domain complexity rule every time and needs no quoting.
    "Pvx-" + (-join ((48..57) + (65..90) + (97..122) | Get-Random -Count 16 | ForEach-Object { [char]$_ })) + "-9k"
}

# Everything this plant leaves behind, reversed in one place: the inert next-stage
# file wherever the chain dropped it, the inert update.dll, and the marker. The
# actor password reset is handled in -Undo from the marker (it records whether the
# account was created or already existed). Used by -Undo and, as a self-clean, at
# the head of the plant so a re-open starts clean and fires the events again.
function Invoke-CaseCleanup {
    foreach ($dir in @($env:TEMP, (Join-Path $env:SystemRoot "Temp"))) {
        Remove-Item -LiteralPath (Join-Path $dir $stage) -Force -ErrorAction SilentlyContinue
    }
    Remove-Item -LiteralPath (Join-Path $stateDir $dll) -Force -ErrorAction SilentlyContinue
}

if ($Undo) {
    if (Test-Path $marker) {
        $state = $null
        try { $state = Get-Content -LiteralPath $marker -Raw | ConvertFrom-Json } catch { }
        if ($state) {
            try {
                if ($state.actorCreated) {
                    Get-ADUser -Filter "SamAccountName -eq '$actor'" -ErrorAction SilentlyContinue |
                        Remove-ADUser -Confirm:$false -ErrorAction SilentlyContinue
                }
                else {
                    # Put a real roster account back to the lab baseline: unknown
                    # password, must change at next logon.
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
    Invoke-CaseCleanup
    Remove-Item -LiteralPath $marker -Force -ErrorAction SilentlyContinue
    return
}

# --- plant -----------------------------------------------------------------
if (-not (Test-Path $stateDir)) { New-Item -ItemType Directory -Path $stateDir -Force | Out-Null }
Invoke-CaseCleanup

# The inert "DLL" rundll32's command line names. Never loaded: rundll32 is created
# suspended and terminated before it is ever resumed.
$dllPath = Join-Path $stateDir $dll
Set-Content -LiteralPath $dllPath -Value "PurveX training artifact. Benign. Not a real DLL. Never loaded or executed." -Encoding ASCII

# Ensure the actor exists and holds a known burst password, so the chain runs AS
# the actor and Sysmon records its name on every process event.
$nb  = (Get-ADDomain).NetBIOSName
$pw  = New-BurstPassword
$sec = ConvertTo-SecureString $pw -AsPlainText -Force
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

# The token-and-parent spawn helper. Spawn() does a type-8 logon for the actor and
# creates one process under that primary token with CreateProcessAsUser, using a
# STARTUPINFOEX whose PROC_THREAD_ATTRIBUTE_PARENT_PROCESS names the parent we want
# on the event (so ParentImage is genuine). CREATE_SUSPENDED makes a process that
# exists as a valid parent without running; Resume() is never called on those, and
# Kill() terminates them. The last Win32 error is read inside the compiled method.
if (-not ('PurveX.Chain' -as [type])) {
Add-Type -Namespace PurveX -Name Chain -MemberDefinition @'
[StructLayout(LayoutKind.Sequential)]
public struct PROCINFO { public IntPtr hProc, hThread; public int pid, tid; }
[StructLayout(LayoutKind.Sequential, CharSet=CharSet.Unicode)]
public struct STARTUPINFOEX {
  public int cb; public string r1; public string desk; public string title;
  public int x,y,xs,ys,xcc,ycc,fill,flags; public short sw, r2;
  public IntPtr r3, si, so, se; public IntPtr lpAttributeList;
}
[DllImport("advapi32.dll", SetLastError=true, CharSet=CharSet.Unicode)]
static extern bool LogonUser(string u, string d, string p, int type, int prov, out IntPtr tok);
[DllImport("advapi32.dll", SetLastError=true, CharSet=CharSet.Unicode)]
static extern bool CreateProcessAsUser(IntPtr tok, string app, System.Text.StringBuilder cmd, IntPtr pa, IntPtr ta, bool inh, int flags, IntPtr env, string dir, ref STARTUPINFOEX si, out PROCINFO pi);
[DllImport("kernel32.dll", SetLastError=true)]
static extern bool InitializeProcThreadAttributeList(IntPtr list, int count, int flags, ref IntPtr size);
[DllImport("kernel32.dll", SetLastError=true)]
static extern bool UpdateProcThreadAttribute(IntPtr list, int flags, IntPtr attr, ref IntPtr val, IntPtr size, IntPtr prev, IntPtr ret);
[DllImport("kernel32.dll", SetLastError=true)]
static extern void DeleteProcThreadAttributeList(IntPtr list);
[DllImport("kernel32.dll", SetLastError=true)]
static extern IntPtr OpenProcess(int access, bool inh, int pid);
[DllImport("kernel32.dll", SetLastError=true)]
static extern bool CloseHandle(IntPtr h);

const int PROC_THREAD_ATTRIBUTE_PARENT_PROCESS = 0x00020000;
const int EXTENDED_STARTUPINFO_PRESENT = 0x00080000;
const int CREATE_SUSPENDED = 0x00000004;
const int CREATE_NO_WINDOW = 0x08000000;
const int CREATE_UNICODE_ENVIRONMENT = 0x00000400;
const int PROCESS_CREATE_PROCESS = 0x0080;

// Returns "ok:<pid>" or "<stage>-fail:<err>". parentPid 0 means no chosen parent.
public static string Spawn(string user, string domain, string pass, string app, string cmdline, int parentPid, bool suspended) {
  IntPtr tok;
  if(!LogonUser(user, domain, pass, 8, 3, out tok)) return "logon-fail:" + Marshal.GetLastWin32Error();
  IntPtr hParent = IntPtr.Zero, list = IntPtr.Zero;
  try {
    STARTUPINFOEX si = new STARTUPINFOEX();
    si.cb = Marshal.SizeOf(typeof(STARTUPINFOEX));
    si.desk = @"winsta0\default";
    int flags = EXTENDED_STARTUPINFO_PRESENT | CREATE_NO_WINDOW;
    if(suspended) flags |= CREATE_SUSPENDED;
    IntPtr size = IntPtr.Zero;
    InitializeProcThreadAttributeList(IntPtr.Zero, 1, 0, ref size);
    list = Marshal.AllocHGlobal(size);
    if(!InitializeProcThreadAttributeList(list, 1, 0, ref size)) return "attr-init-fail:" + Marshal.GetLastWin32Error();
    if(parentPid != 0) {
      hParent = OpenProcess(PROCESS_CREATE_PROCESS, false, parentPid);
      if(hParent == IntPtr.Zero) return "open-parent-fail:" + Marshal.GetLastWin32Error();
      IntPtr hp = hParent;
      if(!UpdateProcThreadAttribute(list, 0, (IntPtr)PROC_THREAD_ATTRIBUTE_PARENT_PROCESS, ref hp, (IntPtr)IntPtr.Size, IntPtr.Zero, IntPtr.Zero))
        return "attr-set-fail:" + Marshal.GetLastWin32Error();
    }
    si.lpAttributeList = list;
    PROCINFO pi;
    bool ok = CreateProcessAsUser(tok, app, new System.Text.StringBuilder(cmdline), IntPtr.Zero, IntPtr.Zero, false, flags, IntPtr.Zero, null, ref si, out pi);
    int err = Marshal.GetLastWin32Error();
    if(ok){ CloseHandle(pi.hProc); CloseHandle(pi.hThread); return "ok:" + pi.pid; }
    return "spawn-fail:" + err;
  }
  finally {
    if(list != IntPtr.Zero){ DeleteProcThreadAttributeList(list); Marshal.FreeHGlobal(list); }
    if(hParent != IntPtr.Zero) CloseHandle(hParent);
    CloseHandle(tok);
  }
}
'@
}

$ps = Join-Path (Join-Path $env:SystemRoot "System32") "WindowsPowerShell\v1.0\powershell.exe"
$explorer = Join-Path $env:SystemRoot "explorer.exe"
$rundll = Join-Path (Join-Path $env:SystemRoot "System32") "rundll32.exe"

# The encoded PowerShell. It decodes to a line that names the download URL and the
# next-stage file, then only writes an inert local copy to %TEMP%. Nothing is
# fetched; the URL is recovered by the student from the recorded -enc blob.
$inner = "`$u = 'http://$ip/$stage'; `$dst = Join-Path `$env:TEMP '$stage'; Set-Content -LiteralPath `$dst -Value 'PurveX training artifact. Benign. Never executed. Inert stand-in for the next stage.' -Encoding ASCII"
$enc = [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($inner))

$startedAt = (Get-Date).ToUniversalTime()

# 1) explorer.exe, suspended, as the actor -- the double-click's shell. Only ever
#    the parent image on rundll32's event; never resumed.
$explorerPid = 0
$r1 = [PurveX.Chain]::Spawn($actor, $nb, $pw, $explorer, "explorer.exe", 0, $true)
if ($r1 -like "ok:*") { $explorerPid = [int]($r1.Substring(3)) }
else { Write-Host "  explorer parent spawn: $r1" -ForegroundColor Yellow }

# 2) rundll32.exe update.dll,Start, suspended, parent = explorer, as the actor.
#    Its process-creation event carries the command line (f6) and ParentImage
#    (f5). Never resumed, so update.dll is never loaded.
$rundllPid = 0
if ($explorerPid -ne 0) {
    $r2 = [PurveX.Chain]::Spawn($actor, $nb, $pw, $rundll, ("rundll32.exe `"$dllPath`",Start"), $explorerPid, $true)
    if ($r2 -like "ok:*") { $rundllPid = [int]($r2.Substring(3)) }
    else { Write-Host "  rundll32 spawn: $r2" -ForegroundColor Yellow }
}

# 3) powershell.exe -enc <blob>, running, parent = rundll32, as the actor. This one
#    actually runs the inert decoded line (writes the stand-in file to %TEMP%).
$psRes = "not-run"
if ($rundllPid -ne 0) {
    $psRes = [PurveX.Chain]::Spawn($actor, $nb, $pw, $ps, ("powershell.exe -NoProfile -ExecutionPolicy Bypass -enc $enc"), $rundllPid, $false)
    if ($psRes -notlike "ok:*") { Write-Host "  powershell spawn: $psRes" -ForegroundColor Yellow }
}

# Give powershell a moment to write the file, then tear down the two suspended
# holders (never resumed, so nothing of theirs ever executed).
Start-Sleep -Seconds 3
foreach ($p in @($rundllPid, $explorerPid)) {
    if ($p -ne 0) { try { Stop-Process -Id $p -Force -ErrorAction SilentlyContinue } catch { } }
}

# Let Sysmon flush the process-creation events, then read the burst time back from
# the actor's rundll32 event, so the record's clock is the telemetry, not a guess.
Start-Sleep -Seconds 8
$finishedAt = (Get-Date).ToUniversalTime()

$firstEvent = $null
try {
    $evs = Get-WinEvent -FilterHashtable @{ LogName = "Microsoft-Windows-Sysmon/Operational"; Id = 1; StartTime = $startedAt.ToLocalTime() } -ErrorAction SilentlyContinue
    foreach ($e in $evs) {
        $x = [xml]$e.ToXml(); $d = @{}
        foreach ($n in $x.Event.EventData.Data) { $d[$n.Name] = $n.'#text' }
        if ($d['Image'] -notlike "*\rundll32.exe") { continue }
        if ($d['User'] -and $d['User'] -notlike "*$actor") { continue }
        if (-not $firstEvent -or $e.TimeCreated -lt $firstEvent) { $firstEvent = $e.TimeCreated }
    }
}
catch { Write-Host "  Could not read back Sysmon 1 events: $($_.Exception.Message)" -ForegroundColor Yellow }
$burstTime  = if ($firstEvent) { $firstEvent.ToUniversalTime() } else { $startedAt }
$burstStart = $burstTime.ToString("HH:mm")
$spawnedOk  = if ($psRes -like "ok:*") { 1 } else { 0 }

# The run record: the ground truth the grading checks against. flags carry the
# accepted answers for the ten questions; matching is case- and
# punctuation-insensitive.
$record = [ordered]@{
    week       = 4
    variant    = "R-1072-E1"
    actor      = $actor
    host       = $env:COMPUTERNAME
    commands   = @(
        "explorer.exe -> rundll32.exe $dll,Start",
        "rundll32.exe -> powershell.exe -enc <base64>",
        "powershell.exe -> GET http://$ip/$stage  (named in the decoded command)",
        "$stage written to %TEMP%"
    )
    tactic     = "Execution"
    tacticId   = "TA0002"
    burstStart = $burstStart
    actorCreated = $actorCreated
    spawnedOk  = $spawnedOk
    flags      = [ordered]@{
        f1  = @($actor, ($actor -replace '\.', ''))
        f2  = @("powershell.exe", "powershell")
        f3  = @($ip, ($ip -replace '\.', ''))
        f4  = @($stage, ($stage -replace '\.', ''))
        f5  = @("explorer.exe", "explorer")
        f6  = @($dll, ($dll -replace '\.', ''))
        f7  = @("-enc", "enc", "encodedcommand", "-encodedcommand")
        f8  = @("%temp%", "temp")
        f9  = @("1")
        f10 = @("execution", "TA0002")
    }
    plantedAt  = $startedAt.ToString("o")
    finishedAt = $finishedAt.ToString("o")
}
$record | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $marker -Encoding UTF8
Write-Host ("Case Week 4 planted: explorer -> rundll32 " + $dll + " -> powershell -enc as " + $actor + " on " + $env:COMPUTERNAME + " (burst " + $burstStart + " UTC, spawnedOk " + $spawnedOk + ").")
