### Tools You'll Use

This week's tools find data where it should not be, move it out of reach, and make sure the domain controller records the next attempt to steal its passwords.

**Files on a share** with their size and time:

```powershell
Get-ChildItem C:\PurveX\Shares\IT -File | Select-Object Name, Length, LastWriteTime
```

**A file's first bytes** settle what it really is, exactly as in Week 2:

```powershell
Format-Hex -LiteralPath "C:\PurveX\Shares\IT\filename" | Select-Object -First 1
```

**Quarantine** keeps a file without leaving it where others can reach it. Record its hash first:

```powershell
Get-FileHash -LiteralPath "C:\PurveX\Shares\IT\filename"
Move-Item -LiteralPath "C:\PurveX\Shares\IT\filename" -Destination C:\PurveX\Quarantine\
```

**Audit policy** shows whether the domain controller records directory access, and turns it on:

```powershell
auditpol /get /subcategory:"Directory Service Access"
auditpol /set /subcategory:"Directory Service Access" /success:enable
```

**Replication events** (4662), once auditing is on, filtered to the replication rights:

```powershell
Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4662} -MaxEvents 2000 |
  Where-Object Message -match '1131f6ad|1131f6aa' | Select-Object -First 5 TimeCreated, Message
```

**Try it.** Run the first auditpol command.

<details class="lk-answer">
<summary>What you should see</summary>

Most likely Directory Service Access set to No Auditing, which means a DCSync against this lab today would leave no 4662 behind. Fixing that is part of this week's case. If yours already shows Success, a policy has turned it on, and you have one less gap to close.

</details>

```match
prompt: Match each question to the tool that answers it.
Is that .zip really a zip? = Format-Hex
How do I keep it without leaving it on the share? = Move-Item to Quarantine
Would a DCSync be recorded? = auditpol /get
Who used the replication rights? = Event 4662
```
