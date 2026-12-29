# Case-Week5.ps1 -- Phase 2, Week 5 (Installation): plant the persistence
# telemetry the console case grades.
#
# What the student hunts: a foothold wires itself to restart three ways -- a
# registry Run key, a Windows service and a scheduled task -- all pointing at one
# inert file under a user profile's AppData, where honest software never runs
# from. The Run key set is a Sysmon registry event (13); the service install is
# Security event 4697; the task creation is Security event 4698. The ten flags
# read off those: the Run key name, how many mechanisms, the service, the shared
# payload, the task, event 4697, event 4698, the AppData location, Sysmon 13, and
# the Persistence tactic.
#
# Nothing here attacks anything and nothing runs. The "payload" is an inert file
# that is only ever pointed at, never executed -- the service and task are
# created for the install record alone, not to start anything. The state this
# changes: one Run key, one stopped service, one scheduled task and one file, all
# removed by -Undo. Two audit subcategories are enabled so the installs are
# recorded (and left enabled, because an audited host is the hardened state).
#
# Runs as the caller (SYSTEM over SSM, or an admin by hand): installing a service
# and reading the Security log both need rights a normal user does not have, and
# none of the ten flags is the acting account, so no actor impersonation is
# needed. The narrative account is carried in the record for the case's prose.
param([switch]$Undo)
$ErrorActionPreference = "Continue"

$stateDir = Join-Path $env:ProgramData "PurveX"
$marker   = Join-Path $stateDir "case-week5.json"

# The fixed variant this exemplar plants, matching the console's first sample.
$actor    = "sam.whitfield"
$runKey   = "OneDriveSync"
$service  = "EdgeSyncSvc"
$task     = "${service}Refresh"
$payload  = "msupdate.exe"
# A path that reads as a user profile (contains \AppData\), which is the point of
# flag 8: honest software starts from Program Files, this hides in a profile.
$profileDir = "C:\Users\$actor\AppData\Roaming\Microsoft\Edge"
$payloadPath = Join-Path $profileDir $payload
$runKeyPath  = "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Run"

# Everything this plant leaves behind, reversed in one place: the Run key, the
# scheduled task, the service (stopped then deleted), the payload and the marker,
# plus the profile folders the plant had to create (removed only if still empty).
# Used by -Undo and, as a self-clean, at the head of every plant. The self-clean
# matters here: sc.exe create silently no-ops if the service already exists, so a
# re-open without it would not re-fire the 4697 install event the case grades.
function Invoke-CaseCleanup {
    try { Remove-ItemProperty -Path $runKeyPath -Name $runKey -Force -ErrorAction SilentlyContinue } catch { }
    schtasks.exe /Delete /TN $task /F 2>$null | Out-Null
    # Stop first in case a later build ever makes it runnable; today it never starts.
    sc.exe stop $service 2>$null | Out-Null
    sc.exe delete $service 2>$null | Out-Null
    Remove-Item -LiteralPath $payloadPath -Force -ErrorAction SilentlyContinue
    # Walk the Edge profile path up and remove each level the plant created, but
    # only while it is empty, so a real profile is never touched.
    foreach ($p in @(
        $profileDir,
        "C:\Users\$actor\AppData\Roaming\Microsoft",
        "C:\Users\$actor\AppData\Roaming",
        "C:\Users\$actor\AppData",
        "C:\Users\$actor")) {
        if (Test-Path $p) {
            $kids = @(Get-ChildItem -LiteralPath $p -Force -ErrorAction SilentlyContinue)
            if ($kids.Count -eq 0) { Remove-Item -LiteralPath $p -Force -ErrorAction SilentlyContinue } else { break }
        }
    }
    Remove-Item -LiteralPath $marker -Force -ErrorAction SilentlyContinue
}

if ($Undo) {
    Invoke-CaseCleanup
    return
}

# --- plant -----------------------------------------------------------------
# Self-clean first: delete any prior service, task, Run key and payload so the
# install events fire again on a re-open and nothing stacks.
if (-not (Test-Path $stateDir))   { New-Item -ItemType Directory -Path $stateDir -Force | Out-Null }
Invoke-CaseCleanup
if (-not (Test-Path $profileDir)) { New-Item -ItemType Directory -Path $profileDir -Force | Out-Null }

# The inert payload. Never executed; the mechanisms only ever point at it.
Set-Content -LiteralPath $payloadPath -Value "PurveX training artifact. Benign. Never executed. Planted for a Phase 2 SOC case." -Encoding UTF8

# Record the installs. 4697 (service) needs "Security System Extension"; 4698
# (scheduled task) needs "Other Object Access Events". Both off by default on a
# member DC, so enable them, then plant.
& auditpol.exe /set /subcategory:"Security System Extension" /success:enable /failure:disable | Out-Null
& auditpol.exe /set /subcategory:"Other Object Access Events" /success:enable /failure:disable | Out-Null
Start-Sleep -Seconds 1

$startedAt = (Get-Date).ToUniversalTime()

# 1) Run key -- a registry value under ...\CurrentVersion\Run, named to look like
#    a real updater, pointing at the payload. Sysmon records this as event 13.
New-ItemProperty -Path $runKeyPath -Name $runKey -Value $payloadPath -PropertyType String -Force -ErrorAction SilentlyContinue | Out-Null

# 2) Service -- installed and left DISABLED. The install alone is Security event
#    4697, which fires regardless of start type. Disabled (not demand) matters for
#    safety: a service runs as LocalSystem and this one's binary sits under a
#    user-writable profile path, so a startable service there would be a standing
#    privilege-escalation path (overwrite the file, start the service, run as
#    SYSTEM). Disabled cannot be started, so the install record is produced with no
#    such path left behind. The payload is inert anyway and -Undo removes it all.
sc.exe create $service binPath= "`"$payloadPath`"" start= disabled DisplayName= "Edge Sync Service" 2>$null | Out-Null

# 3) Scheduled task -- created at logon, pointing at the same payload, then left
#    disabled. The creation is Security event 4698 (fires on create); disabling it
#    means it never launches the profile-path binary at a logon. The payload is
#    inert, and -Undo removes the task.
schtasks.exe /Create /TN $task /TR "`"$payloadPath`"" /SC ONLOGON /RL LIMITED /F 2>$null | Out-Null
schtasks.exe /Change /TN $task /DISABLE 2>$null | Out-Null

# Let Sysmon and the Security log flush before reading back the burst time.
Start-Sleep -Seconds 8
$finishedAt = (Get-Date).ToUniversalTime()

# The burst time, from the Run key's own Sysmon 13 event where we can read it,
# otherwise the moment we began. The student sees the same event in Sentinel.
$firstEvent = $null
try {
    $evs = Get-WinEvent -FilterHashtable @{ LogName = "Microsoft-Windows-Sysmon/Operational"; Id = 13; StartTime = $startedAt.ToLocalTime() } -ErrorAction SilentlyContinue
    foreach ($e in $evs) {
        $x = [xml]$e.ToXml(); $d = @{}
        foreach ($n in $x.Event.EventData.Data) { $d[$n.Name] = $n.'#text' }
        if ($d['TargetObject'] -notlike "*\CurrentVersion\Run\$runKey") { continue }
        if (-not $firstEvent -or $e.TimeCreated -lt $firstEvent) { $firstEvent = $e.TimeCreated }
    }
}
catch { Write-Host "  Could not read back Sysmon 13 events: $($_.Exception.Message)" -ForegroundColor Yellow }
$burstTime  = if ($firstEvent) { $firstEvent.ToUniversalTime() } else { $startedAt }
$burstStart = $burstTime.ToString("HH:mm")

# The run record: the three mechanism names, the shared payload, the AppData
# location and the three event ids, as the plant set them. These are the accepted
# answers for the ten flags; matching is case- and punctuation-insensitive.
$record = [ordered]@{
    week       = 5
    variant    = "R-1070-L"
    actor      = $actor
    host       = $env:COMPUTERNAME
    commands   = @(
        "Reg set: ...\CurrentVersion\Run\$runKey",
        "Service installed: $service  (4697)",
        "Task created: $task  (4698)",
        "All three -> $profileDir\$payload"
    )
    tactic     = "Persistence"
    tacticId   = "TA0003"
    burstStart = $burstStart
    flags      = [ordered]@{
        f1  = @($runKey)
        f2  = @("3", "three")
        f3  = @($service)
        f4  = @($payload, ($payload -replace '\.', ''))
        f5  = @($task)
        f6  = @("4697")
        f7  = @("4698")
        f8  = @("appdata", "%appdata%", "user profile", "profile")
        f9  = @("13")
        f10 = @("persistence", "TA0003")
    }
    plantedAt  = $startedAt.ToString("o")
    finishedAt = $finishedAt.ToString("o")
}
$record | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $marker -Encoding UTF8
Write-Host ("Case Week 5 planted: Run key " + $runKey + ", service " + $service + ", task " + $task + " all pointing at " + $payloadPath + " on " + $env:COMPUTERNAME + " (burst " + $burstStart + " UTC).")
