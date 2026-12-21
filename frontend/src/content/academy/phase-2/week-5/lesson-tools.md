### Tools You'll Use

This week you inspect what runs on its own and who has rights they should not.

**Get-ScheduledTask** lists every task. Hiding Microsoft's own tasks, which live under `\Microsoft\`, leaves a short list worth reading in full:

```powershell
Get-ScheduledTask | Where-Object TaskPath -notlike '\Microsoft\*' |
  Select-Object TaskName, State, @{n='Runs'; e={ $_.Actions.Execute + ' ' + $_.Actions.Arguments }}
```

**One task in detail**, its trigger and its principal:

```powershell
$t = Get-ScheduledTask -TaskName "TaskName"
$t.Triggers | Select-Object StartBoundary, @{n='Every'; e={ $_.Repetition.Interval }}
$t.Principal | Select-Object UserId, RunLevel
```

The repetition interval is written in a standard time format: `PT15M` means a period of time of 15 minutes, and `PT1H` means one hour.

**Sysmon** shows what the task actually started, and its parent:

```powershell
Get-WinEvent -FilterHashtable @{LogName='Microsoft-Windows-Sysmon/Operational'; Id=1} -MaxEvents 500 |
  Where-Object Message -like '*203.0.113.91*' | Select-Object -First 1 -ExpandProperty Message
```

**Get-ADGroupMember** lists who holds a privilege, and adding each member's Description shows whether anyone wrote down why:

```powershell
Get-ADGroupMember "Server Admins" | Get-ADUser -Properties Description, whenChanged |
  Select-Object SamAccountName, whenChanged, Description
```

**Remove-ADGroupMember** takes a privilege away without touching the account:

```powershell
Remove-ADGroupMember -Identity "Server Admins" -Members someone -Confirm:$false
```

**Try it.** Run the first command and read the list.

<details class="lk-answer">
<summary>What you should see</summary>

A handful of tasks outside the Microsoft folder. Several of them run `powershell.exe` with a hidden window and an address in 203.0.113.0/24. They are the lab's training artifacts, and their descriptions say so, which a real attacker's would not. One of them borrows Office's name, and that is the one this week's case is about.

</details>

```match
prompt: Match each question to where you find the answer.
What does the task run? = Its action
How often does it run? = Its trigger's repetition interval
With what rights? = Its principal's RunLevel
Who added the account to the group? = Event 4728 on the domain controller
```
