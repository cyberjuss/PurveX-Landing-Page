# Case-Week0.ps1 -- Phase 2, Week 0 (The SOC Analyst): plant the overnight
# file-write telemetry the console case grades.
#
# What the student hunts: one account writes a handful of files to the Finance
# share, one of them named like a vendor remittance but saved as plain text.
# Each write is recorded by Sysmon as a file-create (Event ID 11) carrying the
# file path, the account and the host. The ten flags read off those events: the
# flagged file, the minute it was written, the account, how many files landed in
# that minute, the host, the share, the file extension, event 11, whether the
# writes fell outside working hours, and the Masquerading technique.
#
# Nothing here attacks anything. The files are inert text left on a training
# share inside the student's own lab. The only state this changes: one lab
# account's password (so the writes are attributed to that account, the way a
# night-shift write would be) and a few files under C:\PurveX\Shares\Finance.
# Both are removed by -Undo.
#
# Attribution runs the writes under the actor through a one-shot scheduled task
# registered to run as that account (schtasks /ru), so Sysmon records the file
# creates with the actor's name. A scheduled task running as a domain user is an
# ordinary administrative mechanism; the caller needs only the rights to create
# the account, set its password and register the task, so this runs by hand or
# dispatched over SSM as SYSTEM.
param([switch]$Undo)
$ErrorActionPreference = "Continue"
Import-Module ActiveDirectory -ErrorAction SilentlyContinue

$stateDir = Join-Path $env:ProgramData "PurveX"
$marker   = Join-Path $stateDir "case-week0.json"
$labRoot  = "C:\PurveX"
$finance  = Join-Path $labRoot "Shares\Finance"

# The fixed variant this exemplar plants. The actor is a real-looking roster
# name; the files are the three the console lists, the last named like a vendor
# notice but written as plain .txt (the masquerade the case turns on).
$actor    = "nadia.farouk"
$actorCN  = "Nadia Farouk"
$files    = @(
    "Q3_close_checklist.txt",
    "Vendor_contacts_2026.txt",
    "LedgerLine_Remittance_Update.txt"
)
# The file the case treats as the flagged one (f1): the masqueraded remittance,
# always the last written so it is the newest row.
$flagged  = $files[-1]
$taskName = "PurveX-CaseWeek0"

function New-BurstPassword {
    # Clears the domain complexity rule every time and needs no quoting.
    "Pvx-" + (-join ((48..57) + (65..90) + (97..122) | Get-Random -Count 16 | ForEach-Object { [char]$_ })) + "-9k"
}

# Everything this plant leaves behind, reversed in one place: the attribution
# task, any leftover write scripts, the actor (deleted if the plant created it,
# else reset to baseline) and the planted files. Used by -Undo and, as a
# self-clean, at the head of every plant so a re-open starts from a clean host.
function Invoke-CaseCleanup {
    Unregister-ScheduledTask -TaskName $taskName -Confirm:$false -ErrorAction SilentlyContinue
    schtasks.exe /Delete /TN $taskName /F 2>$null | Out-Null
    # Any write script a prior run left behind if it was interrupted mid-plant.
    Get-ChildItem -LiteralPath $stateDir -Filter "w0-*.ps1" -ErrorAction SilentlyContinue |
        Remove-Item -Force -ErrorAction SilentlyContinue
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
                    # Back to baseline: a password nobody knows, must change at
                    # next logon -- the state every lab account ships with.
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
    foreach ($f in $files) { Remove-Item -LiteralPath (Join-Path $finance $f) -Force -ErrorAction SilentlyContinue }
    Remove-Item -LiteralPath $marker -Force -ErrorAction SilentlyContinue
}

if ($Undo) {
    Invoke-CaseCleanup
    return
}

# --- plant -----------------------------------------------------------------
# Self-clean first: reverse any prior plant so a re-open never stacks files,
# re-creates a duplicate task, or leaves the actor in an unknown state.
if (-not (Test-Path $stateDir)) { New-Item -ItemType Directory -Path $stateDir -Force | Out-Null }
Invoke-CaseCleanup
if (-not (Test-Path $finance))  { New-Item -ItemType Directory -Path $finance -Force | Out-Null }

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

# The write itself, as a short script the actor's task runs. Plain text files,
# written one after another so they share the same minute. The content is inert
# and says what it is.
$writeScript = Join-Path $stateDir ("w0-" + ([guid]::NewGuid().ToString("N")) + ".ps1")
$fileList    = ($files | ForEach-Object { "'" + $_ + "'" }) -join ","
$writeBody = @"
`$ErrorActionPreference = 'SilentlyContinue'
`$dir = '$finance'
foreach (`$n in @($fileList)) {
  Set-Content -LiteralPath (Join-Path `$dir `$n) -Value 'PurveX training artifact. Benign. Planted for a Phase 2 SOC case.' -Encoding UTF8
  Start-Sleep -Milliseconds 300
}
"@
Set-Content -LiteralPath $writeScript -Value $writeBody -Encoding UTF8

# Run the writes as the actor via a one-shot scheduled task, so Sysmon's User
# field on each Event 11 is the actor the student is hunting. The task is
# registered through the Task Scheduler API (Register-ScheduledTask), not
# schtasks /RP: the account's password is passed in-process to the scheduler and
# never lands on a child process command line, where Sysmon's own Event 1 (and
# the forwarded Sentinel copy) would record it in cleartext. Removed straight after.
$startedAt = (Get-Date).ToUniversalTime()
$action = New-ScheduledTaskAction -Execute "powershell.exe" -Argument ('-NoProfile -ExecutionPolicy Bypass -File "' + $writeScript + '"')
try {
    Register-ScheduledTask -TaskName $taskName -Action $action -User "$nb\$actor" -Password $pw -RunLevel Limited -Force -ErrorAction Stop | Out-Null
    Start-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
}
catch { Write-Host "  Could not register the attribution task: $($_.Exception.Message)" -ForegroundColor Yellow }

# Let the task run and Sysmon flush its file-create events before reading back.
Start-Sleep -Seconds 12
$finishedAt = (Get-Date).ToUniversalTime()
Unregister-ScheduledTask -TaskName $taskName -Confirm:$false -ErrorAction SilentlyContinue
Remove-Item -LiteralPath $writeScript -Force -ErrorAction SilentlyContinue

# Read the ground truth back out of the Sysmon operational log: the actor's
# file-create events (Event 11) under the Finance share, the count in the burst
# minute, and when the flagged file landed. The student queries the forwarded
# copy in their workspace; this is the same data, locally.
$writeCount = 0
$firstWrite = $null
try {
    $evs = Get-WinEvent -FilterHashtable @{ LogName = "Microsoft-Windows-Sysmon/Operational"; Id = 11; StartTime = $startedAt.ToLocalTime() } -ErrorAction SilentlyContinue
    foreach ($e in $evs) {
        $x = [xml]$e.ToXml()
        $d = @{}
        foreach ($n in $x.Event.EventData.Data) { $d[$n.Name] = $n.'#text' }
        if ($d['TargetFilename'] -notlike "*\Shares\Finance\*") { continue }
        if ($d['User'] -and ($d['User'] -notlike "*$actor")) { continue }
        $writeCount++
        if (-not $firstWrite -or $e.TimeCreated -lt $firstWrite) { $firstWrite = $e.TimeCreated }
    }
}
catch { Write-Host "  Could not read back Sysmon 11 events: $($_.Exception.Message)" -ForegroundColor Yellow }

# Fall back to what we wrote if the log read came back empty (agent lag), so the
# case still has a coherent record rather than zeros.
if ($writeCount -lt 1) { $writeCount = $files.Count }
$burstTime  = if ($firstWrite) { $firstWrite.ToUniversalTime() } else { $startedAt }
$burstStart = $burstTime.ToString("HH:mm")
$ext        = ($flagged.Split(".")[-1])

# Timing flag, from the real burst hour rather than a narrative clock: a normal
# working day is 07:00-19:00, so a write outside that is "outside". A daytime
# run honestly reads "inside"; the console copy no longer asserts a fixed hour.
$hour    = $burstTime.Hour
$timing  = if ($hour -lt 7 -or $hour -ge 19) { "outside" } else { "inside" }

# The run record. flags carries the accepted answer for each of the ten flags,
# as the plant set or observed them; matching is case- and punctuation-
# insensitive on the server, so plain values need no spelling variants. host
# answers get "dc01" added automatically where they name the pod.
$record = [ordered]@{
    week       = 0
    variant    = "R-1096-L"
    actor      = $actor
    host       = $env:COMPUTERNAME
    commands   = ($files | ForEach-Object { "Finance\$_" })
    tactic     = "Defense Evasion"
    tacticId   = "TA0005"
    burstStart = $burstStart
    flags      = [ordered]@{
        f1  = @($flagged)
        f2  = @($burstStart)
        f3  = @($actor)
        f4  = @([string]$writeCount)
        f5  = @($env:COMPUTERNAME)
        f6  = @("Finance")
        f7  = @($ext)
        f8  = @("11")
        f9  = @($timing)
        f10 = @("Masquerading", "T1036")
    }
    actorCreated = $actorCreated
    plantedAt    = $startedAt.ToString("o")
    finishedAt   = $finishedAt.ToString("o")
}
$record | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $marker -Encoding UTF8
Write-Host ("Case Week 0 planted: " + $writeCount + " files written to the Finance share as " + $actor + " on " + $env:COMPUTERNAME + " (burst " + $burstStart + " UTC, " + $timing + " hours).")
