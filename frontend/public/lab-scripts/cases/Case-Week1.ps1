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
# run AS that account, which is what puts its name on the Sysmon events) and a
# one-shot scheduled task used to run the burst. Both are undone by -Undo.
#
# Attribution uses a scheduled task rather than Start-Process -Credential on
# purpose: a task with a stored password gets a BATCH logon (type 4), which a
# non-admin may use on a domain controller, whereas interactive logon there is
# denied to ordinary users by default. Registering a task with a password also
# grants the account the batch-logon right automatically.
param([switch]$Undo)
$ErrorActionPreference = "Continue"
Import-Module ActiveDirectory -ErrorAction SilentlyContinue

$stateDir  = Join-Path $env:ProgramData "PurveX"
$marker    = Join-Path $stateDir "case-week1.json"
$burstPath = Join-Path $stateDir "case-week1-burst.ps1"
$taskName  = "PurveX-Case-Week1"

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
    # Remove the scheduled task and the burst script first.
    try { Unregister-ScheduledTask -TaskName $taskName -Confirm:$false -ErrorAction SilentlyContinue } catch { }
    Remove-Item -LiteralPath $burstPath -Force -ErrorAction SilentlyContinue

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

# Ensure the actor exists and can run a batch logon. Record whether we created
# it, so -Undo knows whether to delete it or just reset it back to baseline.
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

# Write the burst: the ordered, read-only commands with short gaps so the whole
# sweep lands inside one sub-two-minute window and the first one is clearly
# first. Each runs as an external process, so Sysmon records one event 1 per
# command with the actor on it.
$burst = @(
    'Start-Sleep -Seconds 2',
    '& hostname.exe | Out-Null',
    'Start-Sleep -Seconds 6',
    '& ipconfig.exe /all | Out-Null',
    'Start-Sleep -Seconds 6',
    '& net.exe user /domain | Out-Null',
    'Start-Sleep -Seconds 6',
    ('& net.exe group "' + $group + '" /domain | Out-Null'),
    'Start-Sleep -Seconds 6',
    '& nltest.exe /domain_trusts /all_trusts | Out-Null',
    'Start-Sleep -Seconds 6',
    '& arp.exe -a | Out-Null',
    'Start-Sleep -Seconds 6',
    '& net.exe share | Out-Null'
)
Set-Content -LiteralPath $burstPath -Value $burst -Encoding UTF8

# Run the burst as the actor through a one-shot scheduled task (batch logon).
$action   = New-ScheduledTaskAction -Execute "powershell.exe" -Argument ('-NonInteractive -NoProfile -ExecutionPolicy Bypass -File "' + $burstPath + '"')
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit (New-TimeSpan -Minutes 5)
Register-ScheduledTask -TaskName $taskName -Action $action -Settings $settings -User "$nb\$actor" -Password $pw -Force | Out-Null

$startedAt = (Get-Date).ToUniversalTime()
Start-ScheduledTask -TaskName $taskName

# Wait for the one-shot task to leave the Running state (finished), with a
# ceiling so a wedged task never hangs the dispatch.
Start-Sleep -Seconds 3
for ($i = 0; $i -lt 120; $i++) {
    $task = Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
    if (-not $task -or $task.State -ne "Running") { break }
    Start-Sleep -Seconds 2
}
$finishedAt = (Get-Date).ToUniversalTime()

# Clean the task and the burst script; the telemetry is already in the log.
try { Unregister-ScheduledTask -TaskName $taskName -Confirm:$false -ErrorAction SilentlyContinue } catch { }
Remove-Item -LiteralPath $burstPath -Force -ErrorAction SilentlyContinue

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
    plantedAt       = $startedAt.ToString("o")
    finishedAt      = $finishedAt.ToString("o")
}
$record | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath $marker -Encoding UTF8
Write-Host ("Case Week 1 planted: " + $commands.Count + " discovery commands as " + $actor + " on " + $env:COMPUTERNAME + ".")
