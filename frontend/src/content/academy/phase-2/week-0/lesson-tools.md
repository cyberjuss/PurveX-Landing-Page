### Tools You'll Use

Everything this phase needs is already on your domain controller. Phase 1's build script plants the evidence each week's case asks about, so open your lab, sign in as an administrator and keep a PowerShell window open as administrator too. This week's case needs only PowerShell and a calculator.

### Files: What, When and Where

**Get-ChildItem** lists a folder. Adding a few properties turns it into a first look at what is there and when it changed:

```powershell
Get-ChildItem C:\PurveX\Shares\Finance | Sort-Object LastWriteTime |
  Format-Table Name, Length, CreationTime, LastWriteTime -AutoSize
```

`LastWriteTime` is when the file's contents last changed. `CreationTime` is when this copy of the file was created on the disk. Copying a file gives the copy a new CreationTime, but moving it on the same disk does not. Both times are shown in the server's local time zone.

**Get-Content** reads a text file without opening it in an editor, which is the safe way to look inside something you do not trust:

```powershell
Get-Content -LiteralPath "C:\PurveX\Shares\Finance\file-name.txt"
```

Use `-LiteralPath` whenever a path might contain characters such as `[` or `]`, which PowerShell would otherwise treat as a pattern.

### Who: the File's Owner and the Account

Every file on a Windows drive records an **owner**. That is normally the account that created it, although files created by an administrator are often owned by the Administrators group instead. **Get-Acl** reads it:

```powershell
(Get-Acl -LiteralPath "C:\PurveX\Shares\Finance\file-name.txt").Owner
```

The answer comes back as `DOMAIN\account`. The owner is the account, not the person. It tells you which account to look up next, not who was at the keyboard.

**Get-ADUser** looks that account up in the directory. Asking for the Description and a few other properties gives you the context a ticket needs, such as the person's role and working hours:

```powershell
Get-ADUser account.name -Properties Description, Title, Department, Enabled |
  Format-List Name, SamAccountName, Title, Department, Enabled, Description
```

**Try it.** Run the Get-ADUser command for `alex.rivera`, the IT account you met in Phase 1.

<details class="lk-answer">
<summary>What you should see</summary>

Alex Rivera's name, title and department, `Enabled : True`, and the Description the build script gave the account. That one command answers "who is this account, and should it be doing this?" for almost every case in this phase.

</details>

### Moving Evidence to Quarantine

When a file should not be acted on, but must not be destroyed, it goes to `C:\PurveX\Quarantine`. **Move-Item** moves it there and keeps its owner and timestamps:

```powershell
Move-Item -LiteralPath "C:\PurveX\Shares\Finance\file-name.txt" -Destination C:\PurveX\Quarantine\
```

Moving is not deleting. The file is out of reach of the people who might act on it, and still there for whoever investigates next.

```match
prompt: Match each question to the command that answers it.
What does the file say? = Get-Content
Which account owns the file? = Get-Acl
What is this account's role and working hours? = Get-ADUser
When did the file last change? = Get-ChildItem
```
