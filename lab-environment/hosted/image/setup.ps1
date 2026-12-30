# Runs on the image builder through EC2 user data, once per boot, in stages:
#   0: install AD DS and create purvexfinancial.local (the server restarts)
#   1: build PurveX Financial with the ticket-queue objects, tune for speed, shut down
# build-image.ps1 fills in the __PLACEHOLDERS__, prints the RANGE: progress lines
# from the serial console, and saves the stopped server as the lab image.

$ErrorActionPreference = "Stop"
$dir = "C:\ProgramData\PurveX"
New-Item -ItemType Directory -Path $dir -Force | Out-Null
Start-Transcript -Path "$dir\image-setup.log" -Append

# Progress goes to the log and to the serial console, which AWS shows as the console output.
function Say([string]$Text) {
    $line = "RANGE: $(Get-Date -Format 'HH:mm:ss') $Text"
    Write-Host $line
    try {
        $port = New-Object System.IO.Ports.SerialPort "COM1", 115200
        $port.Open()
        $port.WriteLine($line)
        $port.Close()
    }
    catch { }
}

$stageFile = "$dir\image-stage.txt"
$stage = if (Test-Path $stageFile) { (Get-Content $stageFile -Raw).Trim() } else { "0" }
Say "setup stage $stage"

if ($stage -eq "0") {
    try {
        Install-WindowsFeature -Name AD-Domain-Services -IncludeManagementTools | Out-Null
        Set-Content -Path $stageFile -Value "1"
        Say "creating the purvexfinancial.local forest; the server restarts next"
        Stop-Transcript
        Install-ADDSForest `
            -DomainName "purvexfinancial.local" `
            -DomainNetbiosName "PURVEXFINANCIAL" `
            -InstallDns:$true `
            -SafeModeAdministratorPassword (ConvertTo-SecureString '__DSRM_PASSWORD__' -AsPlainText -Force) `
            -Force:$true
    }
    catch { Say "FAILED in stage 0: $($_.Exception.Message)" }
    # The server restarts on its own. User data runs again after the restart.
    exit
}

if ($stage -eq "1") {
    try {
        # Active Directory needs a few minutes after the first domain boot.
        for ($i = 0; $i -lt 60; $i++) {
            try { Import-Module ActiveDirectory -ErrorAction Stop; Get-ADDomain -ErrorAction Stop | Out-Null; break }
            catch { Start-Sleep -Seconds 10 }
        }
        Say "Active Directory is up"

        # The domain controller is now the server's DNS. Send outside names to the AWS resolver,
        # which the lab firewall does not filter, so labs can reach Range without opening port 53.
        Set-DnsServerForwarder -IPAddress 169.254.169.253 -UseRootHint $false
        Clear-DnsClientCache
        Resolve-DnsName purvex.io -Type A -ErrorAction Stop | Out-Null
        Say "DNS resolves outside names through the AWS resolver"

        # The same public script students download, kept unlinked in the image.
        # Each student's lab links its own copy on first boot.
        New-Item -ItemType Directory -Path "$dir\image" -Force | Out-Null
        [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
        Invoke-WebRequest -Uri '__SCRIPT_URL__' -OutFile "$dir\image\Build-Environment.ps1" -UseBasicParsing
        Say "downloaded Build-Environment.ps1"

        # Shift incident scripts, fired later by Range through SSM. Baked into the image.
        $incidentBase = '__SCRIPT_URL__'.Replace("Build-Environment.ps1", "incidents")
        $incidentDir = "$dir\incidents"
        New-Item -ItemType Directory -Path $incidentDir -Force | Out-Null
        foreach ($f in @("Incident-Common.ps1", "Incident-Lockout.ps1", "Incident-Spray.ps1", "Incident-RogueAdmin.ps1", "Incident-ApprovedChange.ps1", "Incident-Compromise.ps1", "Incident-WeakPolicy.ps1", "Incident-Disable.ps1", "Incident-PreAuth.ps1", "Incident-AccessRequest.ps1", "Incident-Offboarding.ps1", "Incident-PwdNotReq.ps1", "Incident-Delegation.ps1", "Incident-PwdExpired.ps1", "Incident-WrongOU.ps1", "Incident-NoExpire.ps1", "Incident-DisableAudit.ps1", "Incident-Reversible.ps1", "Incident-RogueComputer.ps1", "Incident-Kerberoast.ps1", "Incident-DomainAdmins.ps1", "Incident-BackdoorAccount.ps1", "Incident-BruteForce.ps1", "Incident-AdminPSO.ps1", "Incident-DeptTransfer.ps1")) {
            try { Invoke-WebRequest -Uri "$incidentBase/$f" -OutFile "$incidentDir\$f" -UseBasicParsing } catch { Say "could not download $f" }
        }
        Say "downloaded incident scripts"

        $initial = ConvertTo-SecureString '__INITIAL_PASSWORD__' -AsPlainText -Force
        # The build script handles its own errors and reports what it skipped.
        $ErrorActionPreference = "Continue"
        & "$dir\image\Build-Environment.ps1" -IncludeCTF -InitialPassword $initial
        $ErrorActionPreference = "Stop"
        $users = (Get-ADUser -Filter * -SearchBase "OU=Departments,$((Get-ADDomain).DistinguishedName)").Count
        Say "built PurveX Financial ($users department accounts)"

        # Speed: no Server Manager at sign-in, no automatic updates (the image is rebuilt monthly),
        # Defender scans never scheduled (real-time protection stays on).
        # New-Item -Force on a registry key that exists tries to recreate it, so only create missing keys.
        foreach ($key in "HKLM:\SOFTWARE\Microsoft\ServerManager", "HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate\AU") {
            if (-not (Test-Path $key)) { New-Item -Path $key -Force | Out-Null }
        }
        Set-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\ServerManager" -Name "DoNotOpenServerManagerAtLogon" -Value 1 -Type DWord
        Get-ScheduledTask -TaskName "ServerManager" -ErrorAction SilentlyContinue | Disable-ScheduledTask | Out-Null
        Set-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate\AU" -Name "NoAutoUpdate" -Value 1 -Type DWord
        Set-Service -Name wuauserv -StartupType Disabled -ErrorAction SilentlyContinue
        Stop-Service -Name wuauserv -Force -ErrorAction SilentlyContinue
        Set-MpPreference -ScanScheduleDay 8 -DisableCatchupFullScan $true -DisableCatchupQuickScan $true -ErrorAction SilentlyContinue

        # Remote desktop on (the gateway connects over it), and hibernation for fast resume.
        Set-ItemProperty -Path "HKLM:\System\CurrentControlSet\Control\Terminal Server" -Name "fDenyTSConnections" -Value 0
        Enable-NetFirewallRule -DisplayGroup "Remote Desktop" -ErrorAction SilentlyContinue
        powercfg.exe /hibernate on
        Say "tuned for speed"

        # --- telemetry: Sysmon + Azure Arc agent, baked into the image ----------
        # The cases are investigated from the student's own Sentinel workspace, so
        # the domain controller has to ship two things: the Windows Security log
        # (captured by the Azure Monitor Agent through the data collection rule)
        # and Sysmon's richer process/network/file/registry/DNS events. Sysmon and
        # a config are installed here; the Arc agent is installed but NOT connected
        # (connecting needs a per-student token that only exists at first boot, and
        # no reusable secret is ever baked into the image). The Monitor Agent
        # arrives later as an Arc extension once the data collection rule is bound.
        #
        # The config logs the exact event IDs the answer keys look for -- process
        # create (1), network connect (3), file create (11), registry set (13) and
        # DNS query (22) -- and nothing else, so a student's workspace stays cheap.
        try {
            $sysDir = "$dir\sysmon"
            New-Item -ItemType Directory -Path $sysDir -Force | Out-Null
            $cfg = @'
<Sysmon schemaversion="4.90">
  <HashAlgorithms>SHA256</HashAlgorithms>
  <EventFiltering>
    <RuleGroup groupRelation="or"><ProcessCreate onmatch="exclude" /></RuleGroup>
    <RuleGroup groupRelation="or"><NetworkConnect onmatch="exclude" /></RuleGroup>
    <RuleGroup groupRelation="or"><FileCreate onmatch="exclude" /></RuleGroup>
    <RuleGroup groupRelation="or"><RegistryEvent onmatch="exclude" /></RuleGroup>
    <RuleGroup groupRelation="or"><DnsQuery onmatch="exclude" /></RuleGroup>
    <!-- Handle opened to LSASS: credential-theft detection (Week 7). Scoped to
         lsass so this stays cheap rather than logging every process access. -->
    <RuleGroup groupRelation="or">
      <ProcessAccess onmatch="include"><TargetImage condition="end with">lsass.exe</TargetImage></ProcessAccess>
    </RuleGroup>
    <ProcessTerminate onmatch="include" />
    <ImageLoad onmatch="include" />
    <CreateRemoteThread onmatch="include" />
    <RawAccessRead onmatch="include" />
    <FileCreateStreamHash onmatch="include" />
    <PipeEvent onmatch="include" />
    <WmiEvent onmatch="include" />
  </EventFiltering>
</Sysmon>
'@
            Set-Content -LiteralPath "$sysDir\sysmon-config.xml" -Value $cfg -Encoding UTF8
            Invoke-WebRequest -Uri "https://download.sysinternals.com/files/Sysmon.zip" -OutFile "$sysDir\Sysmon.zip" -UseBasicParsing
            Expand-Archive -LiteralPath "$sysDir\Sysmon.zip" -DestinationPath $sysDir -Force
            & "$sysDir\Sysmon64.exe" -accepteula -i "$sysDir\sysmon-config.xml"
            Say "installed Sysmon with the case telemetry config"
        }
        catch { Say "could not install Sysmon: $($_.Exception.Message)" }

        try {
            # The Connected Machine agent only. Each lab runs `azcmagent connect`
            # on first boot with its own short-lived onboarding token.
            Invoke-WebRequest -Uri "https://aka.ms/AzureConnectedMachineAgent" -OutFile "$dir\AzureConnectedMachineAgent.msi" -UseBasicParsing
            $p = Start-Process msiexec.exe -ArgumentList "/i `"$dir\AzureConnectedMachineAgent.msi`" /qn /l*v `"$dir\arc-install.log`"" -Wait -PassThru
            if ($p.ExitCode -ne 0) { throw "msiexec exited $($p.ExitCode)" }
            Say "installed the Azure Arc agent (not connected; each lab connects on first boot)"
        }
        catch { Say "could not install the Azure Arc agent: $($_.Exception.Message)" }

        Remove-Item -Path $stageFile -Force
        Say "IMAGE READY: resetting EC2Launch so each lab runs its own first-boot script, then shutting down"
        Stop-Transcript
        & "$env:ProgramFiles\Amazon\EC2Launch\EC2Launch.exe" reset --clean
        shutdown.exe /s /t 15 /f
    }
    catch {
        # Stay running so the log can be read. build-image.ps1 reports the failure.
        Say "FAILED in stage 1: $($_.Exception.Message)"
    }
}
