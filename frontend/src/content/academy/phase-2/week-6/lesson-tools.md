### Tools You'll Use

This week you follow a connection from the task that makes it to the rule that lets it out.

**The task's action** gives the destination and port in the attacker's own words:

```powershell
(Get-ScheduledTask -TaskName "OfficeTelemetryAgent").Actions | Select-Object Execute, Arguments
```

**Sysmon network connections** (event ID 3) show each attempt with the process behind it:

```powershell
Get-WinEvent -FilterHashtable @{LogName='Microsoft-Windows-Sysmon/Operational'; Id=3} -MaxEvents 500 |
  Where-Object Message -like '*203.0.113.91*' | Select-Object -First 3 TimeCreated, Message
```

**Outbound allow rules for one address** are found by reading each rule's address filter:

```powershell
Get-NetFirewallRule -Direction Outbound -Action Allow -Enabled True | ForEach-Object {
  $a = $_ | Get-NetFirewallAddressFilter
  $p = $_ | Get-NetFirewallPortFilter
  [pscustomobject]@{ Name = $_.DisplayName; Remote = ($a.RemoteAddress -join ','); Port = ($p.RemotePort -join ',') }
} | Where-Object Remote -ne 'Any'
```

**A scoped block** and **disabling an allow rule**:

```powershell
New-NetFirewallRule -DisplayName "INC-1075 Beacon Block" -Direction Outbound -Action Block -RemoteAddress 203.0.113.91 -Group "PurveX Lab"
Disable-NetFirewallRule -DisplayName "Rule Name"
```

**Try it.** Run the allow-rule command.

<details class="lk-answer">
<summary>What you should see</summary>

A short list of outbound allow rules that name a specific remote address, each in 203.0.113.0/24, the documentation range. Each one matches one of the lab's training tasks. In a real network this list should be short and every entry should have an owner. A rule nobody can explain is where you start.

</details>

```match
prompt: Match each question to where you find the answer.
Where does the task try to connect? = The task's Arguments
Did a process really make the connection? = Sysmon event 3
What lets the traffic out? = An outbound allow rule's address filter
How do you stop it without deleting evidence? = A scoped outbound block rule
```
