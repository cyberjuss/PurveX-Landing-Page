```predict
prompt: Why do attackers prefer to hide persistence in places Windows already uses, like scheduled tasks?
* Because the place is normal, so one more entry looks normal too :: A server has dozens of legitimate tasks. One more with a plausible name blends in.
Because a task created by a regular process doesn't get logged the way an admin-created one does :: Task creation is audited the same way regardless of who creates it, when the right auditing is on. What actually hides the entry is the sheer number of legitimate tasks already there for it to blend into.
why: Persistence hides in plain sight. The skill is knowing what normally lives in each place well enough to spot the entry that does not belong.
```

### Ways Back In
<!-- art: door -->

Windows has many places that start things automatically, because legitimate software needs them. Updaters run on a schedule, services start at boot, and some programs start when a user signs in. Attackers use exactly the same places, which is why **persistence** is so hard to spot by its location alone.

These are the places you will check most often, with their ATT&CK sub-techniques:

| Place | What runs | ATT&CK |
| :---- | :---- | :---- |
| Scheduled tasks | A command on a timer or at an event such as sign-in | Scheduled Task (T1053.005) |
| Services | A program that starts with Windows, often as SYSTEM | Windows Service (T1543.003) |
| Run keys | A program that starts when a user signs in | Registry Run Keys (T1547.001) |
| Startup folder | A file that opens when a user signs in | Registry Run Keys / Startup Folder (T1547.001) |
| Accounts and groups | Nothing runs. A login or a privilege simply keeps working | Create Account (T1136), Account Manipulation (T1098) |

The first four are programs that come back. The last is different, and easy to miss. An attacker who adds their own account, or adds an existing account to an admin group, has **persistence with nothing to find on disk**.

```match
prompt: Match each finding to where it persists.
level: 2
A task named OfficeUpdater that runs every hour = Scheduled task
An entry under HKCU\Software\Microsoft\Windows\CurrentVersion\Run = Run key
A new service that starts at boot as SYSTEM = Service
A help desk account added to Domain Admins = Account manipulation
```

### What Makes an Entry Suspicious

None of these places is suspicious in itself. What you are looking for is an entry that does not fit, and the same few traits give attackers away again and again:

- **A name borrowed from real software**, such as Office, Windows, Update or Telemetry, that the real vendor does not use
- **PowerShell or cmd as the program**, often with flags that hide the window, such as `-WindowStyle Hidden`
- **A network address in the command**, especially one outside the firm
- **Created recently**, close to the time of the initial access
- **Running with the highest rights**, when the job it claims to do needs none

One trait is a lead. Three or four together, on an entry nobody in IT recognizes, is persistence until someone proves otherwise.

```check
prompt: A task named GoogleUpdateTaskMachineCore runs GoogleUpdate.exe from Program Files once a day. What is it most likely to be?
level: 2
* Google's own updater, which uses that name :: The name, the program and its location all match what the real software installs.
Persistence, because it runs every day :: Running on a schedule is what updaters are for. Nothing about it is out of place.
Persistence, because it is named after real software :: Borrowing a name is a trait, but here the program and path match the real thing.
why: Real software uses these places too. An entry is suspicious when its traits stop matching what it claims to be, not when it simply exists.
```
