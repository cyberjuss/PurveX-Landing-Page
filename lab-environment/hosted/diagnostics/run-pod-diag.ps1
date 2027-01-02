# run-pod-diag.ps1 -- runs on a machine WITH AWS credentials. Finds the running
# Windows instance(s) in a student's lab pod, sends pod-diag.ps1 to each over
# SSM, waits, and prints the result. Read-only. Needs pod-diag.ps1 beside it.
#
# Usage:
#   ./run-pod-diag.ps1                         # defaults to jduru213's user id
#   ./run-pod-diag.ps1 -AwsProfile soc-lab-admin
#   ./run-pod-diag.ps1 -UserId <other-user-id>
#
# IAM identity needs: ec2:DescribeInstances, ssm:SendCommand, ssm:GetCommandInvocation.
# The student's lab must be running (start it from the portal first if stopped).
param(
  [string]$UserId = "2e6ad997-65fc-440b-83bf-5617ed98bdb8",
  [string]$Region = "us-east-1",
  [string]$AwsProfile = ""
)
$ErrorActionPreference = "Stop"
$aws = @("--region", $Region, "--output", "json")
if ($AwsProfile) { $aws += @("--profile", $AwsProfile) }
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$diag = Join-Path $here "pod-diag.ps1"
if (-not (Test-Path $diag)) { throw "pod-diag.ps1 must sit next to this script." }

Write-Host "Finding running instances tagged casefile-user=$UserId ..."
$data = (& aws ec2 describe-instances @aws --filters "Name=tag:casefile-user,Values=$UserId" "Name=instance-state-name,Values=running") | ConvertFrom-Json
$targets = @()
foreach ($r in $data.Reservations) { foreach ($i in $r.Instances) {
  $role = ($i.Tags | Where-Object { $_.Key -eq "casefile-role" }).Value
  $plat = if ($i.Platform) { $i.Platform } else { "linux/other" }
  Write-Host ("  " + $i.InstanceId + "  role=" + $role + "  platform=" + $plat + "  launched=" + $i.LaunchTime)
  if ($plat -eq "windows") { $targets += $i.InstanceId }
} }
if ($targets.Count -eq 0) { throw "No running Windows instance for $UserId. Is the lab started?" }

$params = Join-Path $env:TEMP "pod-diag-params.json"
@{ commands = @((Get-Content -LiteralPath $diag -Raw)) } | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $params -Encoding ASCII
try {
  foreach ($iid in $targets) {
    Write-Host ("`n######## " + $iid + " ########")
    $cid = ((& aws ssm send-command @aws --instance-ids $iid --document-name "AWS-RunPowerShellScript" --timeout-seconds 300 --parameters "file://$params" --query "Command.CommandId") | ConvertFrom-Json)
    do {
      Start-Sleep -Seconds 5
      $inv = (& aws ssm get-command-invocation @aws --command-id $cid --instance-id $iid 2>$null) | ConvertFrom-Json
    } while ($inv.Status -eq "Pending" -or $inv.Status -eq "InProgress")
    Write-Host ("Status: " + $inv.Status)
    Write-Host "----- OUTPUT (inline; SSM caps this ~2500 chars) -----"
    Write-Host $inv.StandardOutputContent
    if ($inv.StandardErrorContent) { Write-Host "----- STDERR -----"; Write-Host $inv.StandardErrorContent }
    Write-Host "----- Full copy on the pod at C:\ProgramData\PurveX\pod-diag.txt -----"
  }
}
finally { Remove-Item -LiteralPath $params -Force -ErrorAction SilentlyContinue }
