### Tools You'll Use

Everything this phase needs is already on your domain controller. Phase 1's build script installed Sysmon and planted the evidence each week's case asks about, so open your lab, sign in as an administrator and keep a PowerShell window open as administrator too.

**Event Viewer** (Win+R, then `eventvwr.msc`) is where you will start. The Security log is under Windows Logs, and **Filter Current Log** in the right-hand pane narrows it to one event ID. Typing `4625` there shows only failed sign-ins, and opening one shows its fields on the Details tab, under Friendly View.

Event Viewer is good for reading one event closely, but it is slow when you need to compare fifty. **Get-WinEvent** in PowerShell does the comparing. This command pulls every failed sign-in and lays out the fields from the last lesson side by side:

```powershell
Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4625} | ForEach-Object {
  $d = @{}; ([xml]$_.ToXml()).Event.EventData.Data | ForEach-Object { $d[$_.Name] = $_.'#text' }
  [pscustomobject]@{ Time = $_.TimeCreated; Account = $d.TargetUserName; SubStatus = $d.SubStatus; LogonType = $d.LogonType; Source = $d.IpAddress }
} | Format-Table -AutoSize
```

The middle line is the part worth understanding. Every Windows event stores its fields as XML, and that line reads each field into a table by name, so `$d.SubStatus` is the Sub Status and `$d.TargetUserName` is the account that was tried. You will reuse that pattern for every event ID in this phase.

### Sysmon

**Sysmon** is a free Microsoft tool that records far more detail than the Security log does. On your lab it records two things: every process that starts (event ID 1) and every network connection a process makes (event ID 3). Its log lives in Event Viewer under Applications and Services Logs, then Microsoft, Windows, Sysmon, Operational.

Each process event records the program that ran, its full command line, the account that ran it and the program that started it:

| Field | What it tells you |
| :---- | :---- |
| Image | The program that ran |
| CommandLine | Exactly what was typed or passed to it |
| ParentImage | The program that started it |
| User | The account it ran as |

To read the newest process events in PowerShell:

```powershell
Get-WinEvent -LogName 'Microsoft-Windows-Sysmon/Operational' -FilterXPath '*[System[EventID=1]]' -MaxEvents 20 |
  Select-Object TimeCreated, Message | Format-List
```

**Try it.** Run `whoami` in your PowerShell window, then run the Sysmon command above. Near the top you should find a process event for `whoami.exe`.

<details class="lk-answer">
<summary>What you should see</summary>

An event whose Image is `C:\Windows\System32\whoami.exe`, whose ParentImage is `powershell.exe`, and whose User is the account you are signed in as. You have just produced a piece of evidence and found it again, which is the loop this whole phase runs on.

</details>

```match
prompt: Match each question to the place you would answer it.
Who tried to sign in and why did it fail? = Security log, event 4625
Which program ran and what started it? = Sysmon, event ID 1
Which program connected out and where to? = Sysmon, event ID 3
```
