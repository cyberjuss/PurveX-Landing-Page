# Case-Week2.ps1 -- Phase 2, Week 2 (Weaponization): plant the caught-container
# telemetry the console case grades.
#
# What the student takes apart: an attachment named like a rebalance summary but
# actually a disk image (ISO), carrying a shortcut whose target quietly runs
# rundll32 against a hidden DLL, plus a decoy PDF to open in front of the victim.
# The container and its three contents are written to the Wealth Management share
# as file-create events (Sysmon 11, each with its SHA256), and the image carries
# a mark-of-the-web stream (Sysmon 15). The ten flags read off the files: the
# container type, the launcher the shortcut runs, the first eight of the DLL's
# hash, how many files are inside, the decoy, the DLL name, the protection the
# image bypasses, event 11, the export rundll32 calls, and Resource Development.
#
# Nothing here attacks anything and nothing runs. Every file is inert: the ".dll"
# and ".iso" are plain text with those extensions, the shortcut is a real .lnk
# whose target is never launched, and the "payload" has no code. The student
# analyses the files at rest, which is the whole point of catching a weapon before
# it is used. The state this changes: four files under the Wealth Management
# share, all removed by -Undo.
#
# Runs as the caller (SYSTEM over SSM, or an admin by hand). No flag is the acting
# account, so no impersonation is needed; the narrative sender is in the record.
param([switch]$Undo)
$ErrorActionPreference = "Continue"

$stateDir = Join-Path $env:ProgramData "PurveX"
$marker   = Join-Path $stateDir "case-week2.json"
$labRoot  = "C:\PurveX"
$share    = Join-Path $labRoot "Shares\WealthManagement"

$stem     = "Q3_Rebalance_Summary"
$iso      = "$stem.iso"
$lnk      = "$stem.lnk"
$dll      = "update.dll"
$pdf      = "$stem.pdf"
# The lookalike source the mark-of-the-web stream names, so f7 (the protection
# the image bypasses) has real telemetry behind it.
$sourceUrl = "https://secure-purvex-docs.com/q3/rebalance"

$files = @($iso, $lnk, $dll, $pdf)

# Everything this plant leaves behind, reversed in one place: the four files
# (each ADS stream goes with its file) and the marker. Used by -Undo and, as a
# self-clean, at the head of every plant so a re-open starts from a clean share.
function Invoke-CaseCleanup {
    foreach ($f in $files) { Remove-Item -LiteralPath (Join-Path $share $f) -Force -ErrorAction SilentlyContinue }
    Remove-Item -LiteralPath $marker -Force -ErrorAction SilentlyContinue
}

if ($Undo) {
    Invoke-CaseCleanup
    return
}

# --- plant -----------------------------------------------------------------
# Self-clean first: reverse any prior plant so a re-open never stacks files or
# leaves a stale mark-of-the-web stream behind.
if (-not (Test-Path $stateDir)) { New-Item -ItemType Directory -Path $stateDir -Force | Out-Null }
if (-not (Test-Path $share))    { New-Item -ItemType Directory -Path $share -Force | Out-Null }
Invoke-CaseCleanup

$startedAt = (Get-Date).ToUniversalTime()
$inert = "PurveX training artifact. Benign. No code, never executed. Planted for a Phase 2 SOC case."

# The container, named like a document. A mark-of-the-web stream marks it as
# downloaded from the lookalike source; packaging the real payload inside an
# image is what lets it dodge that mark once mounted (flag 7).
$isoPath = Join-Path $share $iso
Set-Content -LiteralPath $isoPath -Value $inert -Encoding UTF8
try {
    $zone = "[ZoneTransfer]`r`nZoneId=3`r`nReferrerUrl=$sourceUrl`r`nHostUrl=$sourceUrl"
    Set-Content -LiteralPath $isoPath -Stream "Zone.Identifier" -Value $zone -ErrorAction SilentlyContinue
}
catch { Write-Host "  Could not write the mark-of-the-web stream: $($_.Exception.Message)" -ForegroundColor Yellow }

# The hidden DLL: inert, but given the hidden attribute like the real thing. Its
# SHA256 is the fingerprint the student blocks (flag 3).
$dllPath = Join-Path $share $dll
Set-Content -LiteralPath $dllPath -Value ($inert + " (payload stand-in)") -Encoding UTF8
try { (Get-Item -LiteralPath $dllPath -Force).Attributes = 'Hidden' } catch { }

# The decoy the victim is meant to see.
Set-Content -LiteralPath (Join-Path $share $pdf) -Value $inert -Encoding UTF8

# The shortcut. A real .lnk whose target is rundll32 and whose argument names the
# DLL and its export -- exactly what the student reads to answer flags 2, 6 and 9.
# It is never launched.
try {
    $sh = New-Object -ComObject WScript.Shell
    $sc = $sh.CreateShortcut((Join-Path $share $lnk))
    $sc.TargetPath = "$env:SystemRoot\System32\rundll32.exe"
    $sc.Arguments  = "$dll,Start"
    $sc.Description = "Q3 Rebalance Summary"
    $sc.Save()
}
catch { Write-Host "  Could not write the shortcut: $($_.Exception.Message)" -ForegroundColor Yellow }

# The fingerprint the case blocks: the first eight of the DLL's SHA256, as the
# student reads it off the DLL's file-create event.
$dllHash = ""
try { $dllHash = (Get-FileHash -LiteralPath $dllPath -Algorithm SHA256).Hash.Substring(0, 8) } catch { }

# Let Sysmon flush its file-create events before reading back the burst time.
Start-Sleep -Seconds 8
$finishedAt = (Get-Date).ToUniversalTime()

$firstWrite = $null
try {
    $evs = Get-WinEvent -FilterHashtable @{ LogName = "Microsoft-Windows-Sysmon/Operational"; Id = 11; StartTime = $startedAt.ToLocalTime() } -ErrorAction SilentlyContinue
    foreach ($e in $evs) {
        $x = [xml]$e.ToXml(); $d = @{}
        foreach ($n in $x.Event.EventData.Data) { $d[$n.Name] = $n.'#text' }
        if ($d['TargetFilename'] -notlike "*\Shares\WealthManagement\*") { continue }
        if (-not $firstWrite -or $e.TimeCreated -lt $firstWrite) { $firstWrite = $e.TimeCreated }
    }
}
catch { Write-Host "  Could not read back Sysmon 11 events: $($_.Exception.Message)" -ForegroundColor Yellow }
$burstTime  = if ($firstWrite) { $firstWrite.ToUniversalTime() } else { $startedAt }
$burstStart = $burstTime.ToString("HH:mm")

# The run record. commands lists the container then its three contents, so the
# console's "files inside" count (commands.length - 1) is three. flags carries
# the DLL fingerprint the plant actually produced, not a fixed sample.
$record = [ordered]@{
    week       = 2
    variant    = "R-1074-L"
    actor      = "MailGateway.exe"
    host       = $env:COMPUTERNAME
    commands   = @(
        "WealthManagement\$iso",
        "-> $lnk -> rundll32.exe $dll,Start",
        "-> $dll  (hidden)",
        "-> $pdf  (decoy)"
    )
    tactic     = "Resource Development"
    tacticId   = "TA0042"
    burstStart = $burstStart
    flags      = [ordered]@{
        f1  = @("iso")
        f2  = @("rundll32.exe", "rundll32")
        f3  = @($dllHash)
        f4  = @("3", "three")
        f5  = @("pdf", ".pdf")
        f6  = @($dll, ($dll -replace '\.', ''))
        f7  = @("mark of the web", "motw")
        f8  = @("11")
        f9  = @("Start")
        f10 = @("resource development", "TA0042")
    }
    plantedAt  = $startedAt.ToString("o")
    finishedAt = $finishedAt.ToString("o")
}
$record | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $marker -Encoding UTF8
Write-Host ("Case Week 2 planted: " + $iso + " and three contents on the Wealth Management share, " + $env:COMPUTERNAME + " (DLL " + $dllHash + ", burst " + $burstStart + " UTC).")
