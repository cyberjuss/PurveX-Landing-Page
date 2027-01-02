# pod-diag.ps1 -- runs ON the lab pod (the Windows DC). Finds out why a pod did
# not onboard to Azure Arc (so its logs never reach the student's Sentinel
# workspace). Safe and read-only: it changes nothing, it only reads agent state,
# the first-boot log, the image-build log, and tests outbound connectivity.
#
# Do not run this by hand on the pod in normal use -- run-pod-diag.ps1 sends it
# over SSM from a machine with AWS credentials. See README.md in this folder.
$ErrorActionPreference = "Continue"
$out = "C:\ProgramData\PurveX\pod-diag.txt"
try { New-Item -ItemType Directory -Path (Split-Path $out) -Force | Out-Null } catch { }
try { Start-Transcript -Path $out -Force | Out-Null } catch { }
function Section($t) { Write-Output ""; Write-Output ("==== " + $t + " ====") }

Section "Azure Arc agent installed? (rules out cause b: agent missing from AMI)"
$azcm = Join-Path $env:ProgramFiles "AzureConnectedMachineAgent\azcmagent.exe"
Write-Output ("azcmagent.exe present: " + (Test-Path $azcm))
if (Test-Path $azcm) {
  Section "azcmagent version"; & $azcm version 2>&1
  Section "azcmagent show (connection state, resource name, last error)"; & $azcm show 2>&1
  Section "azcmagent check --location eastus (endpoint connectivity)"; & $azcm check --location eastus 2>&1
}

Section "First-boot UserData log -- did the connect step run? (cause a vs b/c)"
$hit = $false
foreach ($l in @(
  "C:\ProgramData\Amazon\EC2Launch\log\agent.log",
  "C:\ProgramData\Amazon\EC2-Windows\Launch\Log\UserdataExecution.log")) {
  if (Test-Path $l) {
    Write-Output ("--- " + $l + " ---")
    $m = Select-String -Path $l -Pattern "Arc", "azcmagent", "onboard", "telemetry", "Monitor Agent" -ErrorAction SilentlyContinue
    if ($m) { $hit = $true; $m | Select-Object -Last 40 | ForEach-Object { Write-Output $_.Line } }
    else { Write-Output "(no Arc/azcmagent lines in this log)" }
  }
}
if (-not $hit) { Write-Output ">> No Arc lines in UserData: the connect step never ran (server sent no Arc block, or the agent was absent so it was skipped)." }

Section "PurveX image/setup logs -- was the Arc agent installed at image build?"
Get-ChildItem "C:\ProgramData\PurveX\*.log" -ErrorAction SilentlyContinue | ForEach-Object {
  Write-Output ("--- " + $_.Name + " ---")
  $m = Select-String -Path $_.FullName -Pattern "Arc", "azcmagent", "Monitor", "Sysmon", "onboard" -ErrorAction SilentlyContinue
  if ($m) { $m | Select-Object -Last 30 | ForEach-Object { Write-Output $_.Line } } else { Write-Output "(no matching lines)" }
}

Section "Azure Monitor Agent extension present? (the log shipper, arrives after connect)"
$amaDir = "C:\Packages\Plugins\Microsoft.Azure.Monitor.AzureMonitorWindowsAgent"
Write-Output ("AMA extension dir present: " + (Test-Path $amaDir))
Get-Service -Name "AzureMonitorAgent" -ErrorAction SilentlyContinue | Format-Table Name, Status -AutoSize | Out-String | ForEach-Object { Write-Output $_ }

Section "Outbound HTTPS reachability (cause c: egress to Azure blocked?)"
foreach ($h in @("login.microsoftonline.com", "management.azure.com", "eastus.his.arc.azure.com", "gbl.his.arc.azure.com")) {
  $r = Test-NetConnection -ComputerName $h -Port 443 -WarningAction SilentlyContinue -ErrorAction SilentlyContinue
  Write-Output ($h + " :443 reachable=" + $r.TcpTestSucceeded)
}
Write-Output ""; Write-Output "==== diagnostic complete (full copy at $out) ===="
try { Stop-Transcript | Out-Null } catch { }
