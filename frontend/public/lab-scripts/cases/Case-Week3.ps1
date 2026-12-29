# Case-Week3.ps1 -- Phase 2, Week 3 (Delivery): plant the smuggled-download
# telemetry the console case grades.
#
# What the student takes apart: how the Week 2 container reached the firm without
# the mail filter ever seeing it. The answer is HTML smuggling -- a web page whose
# own script rebuilds the file in the browser, so it lands on disk as a download
# rather than a scanned attachment. The ten flags read off the delivery: the
# process that wrote the file (the browser itself), the lookalike page it came
# from, the day it landed, how many machines it reached, the file type, the
# mark-of-the-web ZoneId, the technique name, the Sysmon event that records the
# web mark, the folder it landed in, and Initial Access.
#
# How this stays honest. A real browser writes the file. The plant launches the
# machine's own msedge.exe headless, drives it over the DevTools protocol, and has
# it download an inert ISO from a page served on loopback -- so Sysmon event 11
# genuinely shows msedge.exe creating ...\Downloads\Q3_Rebalance_Summary.iso, which
# is the whole point of flag 1 ("a mailed attachment is written by the mail client;
# this was written by the browser"). Two things are simulated, both on purpose:
#   * The page is served from http://127.0.0.1 so NOTHING external is ever
#     contacted. The lookalike domain secure-purvex-docs.com is fictional and must
#     stay fictional; the plant never resolves or reaches it.
#   * The mark-of-the-web stream is written with that lookalike as its HostUrl.
#     Headless browsers do not reliably attach a mark of the web, and the real
#     origin here is loopback, so the plant writes the exact ZoneId=3 / HostUrl a
#     genuine smuggled download would carry. The file is a real browser download;
#     only the recorded origin is the scenario's.
#
# Nothing here attacks anything and nothing runs. The ISO is plain text with an
# .iso extension, the page only reassembles that text into a download, and the
# browser runs headless with a throwaway profile that is deleted afterwards. The
# state this changes: one file in a Downloads folder (and that folder, if the
# plant had to create it), all removed by -Undo.
#
# Runs as the caller (SYSTEM over SSM, or an admin by hand). The delivery is to a
# recipient, not an acting attacker account, so no impersonation is needed.
param([switch]$Undo)
$ErrorActionPreference = "Continue"

$stateDir  = Join-Path $env:ProgramData "PurveX"
$marker    = Join-Path $stateDir "case-week3.json"

$account   = "sam.whitfield"                       # the recipient the case names
$dlDir     = "C:\Users\$account\Downloads"
$isoName   = "Q3_Rebalance_Summary.iso"
$isoPath   = Join-Path $dlDir $isoName
$sourceUrl = "https://secure-purvex-docs.com/q3/rebalance"   # fictional lookalike, never contacted
$sourceHost = "secure-purvex-docs.com"

# Everything this plant leaves behind, reversed in one place: the downloaded
# ISO, the folders the plant had to create (removed only if still empty), any
# throwaway Edge profile a prior run left in TEMP, and the marker. Used by -Undo
# and, as a self-clean, at the head of every plant so a re-open starts clean.
function Invoke-CaseCleanup {
    Remove-Item -LiteralPath $isoPath -Force -ErrorAction SilentlyContinue
    # Remove the Downloads folder and the profile root only if the plant left
    # them empty (it created them for a profile that was not logged in).
    foreach ($p in @($dlDir, "C:\Users\$account")) {
        if (Test-Path $p) {
            $kids = @(Get-ChildItem -LiteralPath $p -Force -ErrorAction SilentlyContinue)
            if ($kids.Count -eq 0) { Remove-Item -LiteralPath $p -Force -ErrorAction SilentlyContinue }
        }
    }
    # Throwaway Edge profiles from any run that was interrupted before its finally
    # block could delete them.
    Get-ChildItem -LiteralPath $env:TEMP -Filter "pvx-edge-*" -Directory -ErrorAction SilentlyContinue |
        Remove-Item -Recurse -Force -ErrorAction SilentlyContinue
    Remove-Item -LiteralPath $marker -Force -ErrorAction SilentlyContinue
}

if ($Undo) {
    Invoke-CaseCleanup
    return
}

# --- plant -----------------------------------------------------------------
# Self-clean first: reverse any prior plant so a re-open never stacks a stale
# download or a stale mark-of-the-web stream, and no orphan profile is left behind.
if (-not (Test-Path $stateDir)) { New-Item -ItemType Directory -Path $stateDir -Force | Out-Null }
Invoke-CaseCleanup
if (-not (Test-Path $dlDir))    { New-Item -ItemType Directory -Path $dlDir -Force | Out-Null }

$startedAt = (Get-Date).ToUniversalTime()
$inert = "PurveX training artifact. Benign. No code, never executed. Planted for a Phase 2 SOC case."
$inertB64 = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($inert))

# Find the machine's own Edge. No Edge, no real download: fail loudly so a pod
# that cannot run the case says so, rather than planting a half-case.
$edge = $null
foreach ($p in @(
    "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
    "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe")) {
    if (Test-Path $p) { $edge = $p; break }
}
if (-not $edge) {
    Write-Error "Case Week 3 needs Microsoft Edge (msedge.exe) and it was not found. No file was planted."
    return
}

# A loopback page that smuggles the inert ISO: the script rebuilds the bytes in
# the browser and saves them as a download, with no attachment anywhere.
$html = @"
<!doctype html><html><body><script>
var b="$inertB64";
var raw=atob(b), a=new Uint8Array(raw.length);
for(var i=0;i<raw.length;i++){a[i]=raw.charCodeAt(i);}
var blob=new Blob([a],{type:"application/octet-stream"});
var u=URL.createObjectURL(blob);
var el=document.createElement("a");
el.href=u; el.download="$isoName";
document.body.appendChild(el); el.click();
</script></body></html>
"@
$htmlBytes = [Text.Encoding]::UTF8.GetBytes($html)

$listener = New-Object System.Net.HttpListener
$udd = Join-Path $env:TEMP ("pvx-edge-" + [Guid]::NewGuid().ToString("N"))
$dbg = 49733
$proc = $null
$downloaded = $false
$navUrl = $null

try {
    # Serve on a wildcard binding so the browser can reach the page by the
    # lookalike name (resolved to loopback for this one launch, below). That is
    # what lets the browser's own download record the lookalike as the source, so
    # Sysmon event 15 carries one honest origin and never leaks 127.0.0.1. Port 80
    # keeps the recorded URL clean; fall back to a high port if 80 is taken.
    $port = 0
    foreach ($try in @(80, 49732)) {
        try {
            $l2 = New-Object System.Net.HttpListener
            $l2.Prefixes.Add("http://+:$try/")
            $l2.Start()
            $listener = $l2; $port = $try; break
        } catch { try { $l2.Close() } catch { } }
    }
    if ($port -eq 0) { throw "Could not bind an HTTP listener on port 80 or 49732." }
    $portPart = if ($port -eq 80) { "" } else { ":$port" }
    $navUrl = "http://$sourceHost$portPart/q3/rebalance"

    # Launch the real Edge, headless, with a throwaway profile and DevTools open.
    # --host-resolver-rules maps the lookalike to loopback for this launch only,
    # so nothing external is contacted and no hosts file is touched.
    $edgeArgs = @(
        "--headless=new", "--disable-gpu", "--no-sandbox", "--no-first-run",
        "--disable-features=DownloadBubble,DownloadBubbleV2",
        "--host-resolver-rules=MAP $sourceHost 127.0.0.1",
        "--user-data-dir=$udd", "--remote-debugging-port=$dbg", "about:blank")
    $proc = Start-Process -FilePath $edge -ArgumentList $edgeArgs -PassThru -WindowStyle Hidden

    # Find the page target's DevTools socket.
    $wsUrl = $null
    for ($i = 0; $i -lt 40 -and -not $wsUrl; $i++) {
        Start-Sleep -Milliseconds 300
        try {
            $targets = Invoke-RestMethod -Uri "http://127.0.0.1:$dbg/json" -TimeoutSec 2 -ErrorAction Stop
            $page = $targets | Where-Object { $_.type -eq "page" } | Select-Object -First 1
            if ($page) { $wsUrl = $page.webSocketDebuggerUrl }
        } catch { }
    }
    if (-not $wsUrl) { throw "Edge DevTools did not come up on port $dbg." }

    # Drive the download over CDP: allow downloads to the recipient's folder,
    # then navigate to the smuggling page, which clicks its own link.
    $ws = New-Object System.Net.WebSockets.ClientWebSocket
    $ws.ConnectAsync([Uri]$wsUrl, [Threading.CancellationToken]::None).Wait(5000) | Out-Null
    function Send-Cdp($ws, $id, $method, $paramsJson) {
        $msg = '{"id":' + $id + ',"method":"' + $method + '"' + $(if ($paramsJson) { ',"params":' + $paramsJson } else { "" }) + '}'
        $bytes = [Text.Encoding]::UTF8.GetBytes($msg)
        $seg = [System.ArraySegment[byte]]::new($bytes)
        $ws.SendAsync($seg, [System.Net.WebSockets.WebSocketMessageType]::Text, $true, [Threading.CancellationToken]::None).Wait(3000) | Out-Null
    }
    $dlEsc = $dlDir.Replace('\', '\\')
    Send-Cdp $ws 1 "Page.enable" $null
    Send-Cdp $ws 2 "Page.setDownloadBehavior" ('{"behavior":"allow","downloadPath":"' + $dlEsc + '"}')
    Send-Cdp $ws 3 "Page.navigate" ('{"url":"' + $navUrl + '"}')

    # Serve requests and watch for the file, up to ~30s.
    $deadline = (Get-Date).AddSeconds(30)
    while ((Get-Date) -lt $deadline) {
        $task = $listener.GetContextAsync()
        if ($task.Wait(500)) {
            $ctx = $task.Result
            $resp = $ctx.Response
            try {
                $resp.ContentType = "text/html"
                $resp.OutputStream.Write($htmlBytes, 0, $htmlBytes.Length)
            } catch { }
            $resp.Close()
        }
        if ((Test-Path $isoPath) -and -not (Test-Path ($isoPath + ".crdownload"))) { $downloaded = $true; break }
    }
    try { $ws.Dispose() } catch { }
}
catch {
    Write-Host "  Browser delivery failed: $($_.Exception.Message)" -ForegroundColor Yellow
}
finally {
    if ($proc) { try { Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue } catch { } }
    # Headless Edge spawns child processes; kill only the ones launched with our
    # throwaway profile so any real Edge on the box is left alone. Get-Process has
    # no command line in PowerShell 5.1, so match it through CIM.
    try {
        Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" -ErrorAction SilentlyContinue |
            Where-Object { $_.CommandLine -like "*$udd*" } |
            ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    } catch { }
    try { if ($listener.IsListening) { $listener.Stop() }; $listener.Close() } catch { }
    Start-Sleep -Milliseconds 500
    Remove-Item -LiteralPath $udd -Recurse -Force -ErrorAction SilentlyContinue
}

if (-not $downloaded) {
    Write-Error "Case Week 3: the browser did not write $isoName. No case was planted; nothing to grade."
    return
}

# The mark of the web. The browser writes its own when it downloads, naming the
# lookalike (resolved to loopback) with the internet zone -- which is exactly the
# telemetry the case wants, so it is kept as is. Only if that stream is missing or
# does not read as ZoneId=3 from the lookalike does the plant normalise it, so a
# host that classifies the download differently still grades.
$have = ""
try { $have = (Get-Content -LiteralPath $isoPath -Stream "Zone.Identifier" -ErrorAction SilentlyContinue) -join "`n" } catch { }
if (-not ($have -match "ZoneId=3" -and $have -match [Regex]::Escape($sourceHost))) {
    try {
        $zone = "[ZoneTransfer]`r`nZoneId=3`r`nReferrerUrl=$sourceUrl`r`nHostUrl=$sourceUrl"
        Set-Content -LiteralPath $isoPath -Stream "Zone.Identifier" -Value $zone -ErrorAction SilentlyContinue
    }
    catch { Write-Host "  Could not write the mark-of-the-web stream: $($_.Exception.Message)" -ForegroundColor Yellow }
}

# Let Sysmon flush file-create and stream-create events, then read the delivery
# back so the answer key is the telemetry, not a guess.
Start-Sleep -Seconds 8
$finishedAt = (Get-Date).ToUniversalTime()

$writer = "msedge.exe"
$landed = $startedAt.ToString("yyyy-MM-dd")
$folder = "Downloads"
$firstWrite = $null
$machines = @{}
try {
    $evs = Get-WinEvent -FilterHashtable @{ LogName = "Microsoft-Windows-Sysmon/Operational"; Id = 11; StartTime = $startedAt.ToLocalTime() } -ErrorAction SilentlyContinue
    foreach ($e in $evs) {
        $x = [xml]$e.ToXml(); $d = @{}
        foreach ($n in $x.Event.EventData.Data) { $d[$n.Name] = $n.'#text' }
        if ($d['TargetFilename'] -notlike "*\Downloads\$isoName") { continue }
        if ($d['Image']) { $writer = Split-Path $d['Image'] -Leaf }
        $machines[$e.MachineName] = $true
        if (-not $firstWrite -or $e.TimeCreated -lt $firstWrite) { $firstWrite = $e.TimeCreated }
    }
}
catch { Write-Host "  Could not read back Sysmon 11 events: $($_.Exception.Message)" -ForegroundColor Yellow }
if ($firstWrite) { $landed = $firstWrite.ToUniversalTime().ToString("yyyy-MM-dd") }
$burstTime  = if ($firstWrite) { $firstWrite.ToUniversalTime() } else { $startedAt }
$burstStart = $burstTime.ToString("HH:mm")
$hostCount  = if ($machines.Count -gt 0) { $machines.Count } else { 1 }

$writerStem = $writer.Replace(".exe", "")
$sourceStem = $sourceHost.Replace(".", "").Replace("-", "")

# The run record. commands retraces the delivery; flags carry the writer, source
# and scope the plant actually produced.
$record = [ordered]@{
    week       = 3
    variant    = "R-1074-D1"
    actor      = $account
    host       = $env:COMPUTERNAME
    commands   = @(
        "$writer -> $sourceHost",
        "Blob write: Downloads\$isoName",
        "Zone.Identifier ZoneId=3 - $sourceHost",
        "Mounted: $isoName"
    )
    tactic     = "Initial Access"
    tacticId   = "TA0001"
    burstStart = $burstStart
    flags      = [ordered]@{
        f1  = @($writer, $writerStem)
        f2  = @($sourceHost, $sourceStem)
        f3  = @($landed, ($landed -replace '-', ''))
        f4  = @([string]$hostCount, (@("", "one", "two", "three", "four")[$hostCount]))
        f5  = @("iso")
        f6  = @("3", "zoneid3")
        f7  = @("html smuggling", "htmlsmuggling", "smuggling")
        f8  = @("15")
        f9  = @($folder)
        f10 = @("initial access", "ta0001")
    }
    plantedAt  = $startedAt.ToString("o")
    finishedAt = $finishedAt.ToString("o")
}
$record | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $marker -Encoding UTF8
Write-Host ("Case Week 3 planted: " + $isoName + " written by " + $writer + " to " + $account + "'s Downloads on " + $env:COMPUTERNAME + " (source " + $sourceHost + ", burst " + $burstStart + " UTC, " + $hostCount + " machine(s)).")
