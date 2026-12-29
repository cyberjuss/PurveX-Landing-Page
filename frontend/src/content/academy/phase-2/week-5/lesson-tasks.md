```predict
prompt: A scheduled task's name says "Office Telemetry". Where do you look to find out what it really does?
* Its action, the program and arguments it runs :: The name is a label anyone can type. The action is what actually happens.
Its name and description :: Both are free text written by whoever made the task.
why: A task has a name, a trigger and an action. Only the action tells you what it does, so analysts read it first.
```

### Reading a Scheduled Task
<!-- art: terminal -->

Every scheduled task has three parts that matter to an analyst, and each answers one question:

| Part | Question it answers | Where to read it |
| :---- | :---- | :---- |
| Action | What does it run? | `(Get-ScheduledTask name).Actions` |
| Trigger | When, and how often? | `(Get-ScheduledTask name).Triggers` |
| Principal | As whom, and with what rights? | `(Get-ScheduledTask name).Principal` |

The **action** is the one to read first. It is the program and the arguments, so a task that runs `powershell.exe` with `-WindowStyle Hidden` and an address in its command is telling you, in its own words, that it reaches out somewhere quietly.

The trigger tells you how persistent it is. A task that runs once at boot comes back after every restart. A task that repeats every few minutes comes back even if someone kills it, which is how a beacon keeps checking in.

The principal tells you how much damage it can do. A RunLevel of Highest means it runs with full administrator rights, which no telemetry upload needs.

<div class="pv-ref">
<p class="pv-ref__term">Is this task persistence?</p>
<dl>
<dt>Action</dt><dd>PowerShell or cmd · hidden window · an address or a download in the command</dd>
<dt>Trigger</dt><dd>Repeats every few minutes · at every boot or sign-in</dd>
<dt>Principal</dt><dd>RunLevel Highest · SYSTEM · when the job needs neither</dd>
<dt>Name</dt><dd>Borrowed from real software the firm may not even run</dd>
</dl>
</div>

```check
prompt: A task runs powershell.exe -WindowStyle Hidden -Command "Test-NetConnection 203.0.113.91 -Port 9443" every 15 minutes. What is it doing?
level: 2
* Checking whether it can reach an outside address on one port, over and over :: That is a check-in. Next week covers what that is called and how to cut it.
Updating Office :: Nothing in the command touches Office. It only tests a connection.
Collecting telemetry about the computer :: It sends nothing about the computer. It only tries to connect.
why: The action says exactly what happens, whatever the name claims. Reading the command line is the most reliable thing an analyst can do with a task.
```

### Tasks in the Logs

A task leaves evidence in two places when it runs. Sysmon records the process it starts, as event ID 1, and the parent of that process is the Task Scheduler service. On a Windows Server that parent shows as `svchost.exe`, because Task Scheduler runs inside a svchost process like many Windows services.

That parent is useful twice over. It confirms the process came from a task rather than from someone typing it, and it means any PowerShell whose parent is svchost.exe and whose command line holds an outside address deserves a look, even if you have not found the task yet.

The Security log can record task creation too, as **event 4698**, "A scheduled task was created", but only when Other Object Access Events auditing is turned on. Many networks never enable it, so the task itself and Sysmon are often all you have.

```check
prompt: Sysmon shows powershell.exe with a hidden window, started by svchost.exe, every 15 minutes. What started it?
level: 2
* A scheduled task :: Task Scheduler runs inside svchost.exe, and the repeating interval matches a task's trigger.
A user at the keyboard :: A user's commands are started by Explorer or a terminal, not svchost.exe, and not every 15 minutes.
A phishing attachment :: An attachment would be started by the mail program or Explorer, once.
why: The parent process and the rhythm together point to a task. That tells you where to look next, in Task Scheduler.
```

### Containing a Task

When you find a malicious task, keep the evidence before you change anything. Export the task with `Export-ScheduledTask`, which saves its full definition as XML. Then disable it, rather than deleting it, so the investigation can still read it and so nothing it was protecting breaks without warning.

```order
prompt: Put the handling of a malicious scheduled task in order.
level: 2
Read its action, trigger and principal
Export its full definition as evidence
Disable the task
Cut the connection it was making and look for other copies
```
