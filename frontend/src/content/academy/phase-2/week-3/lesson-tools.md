### Tools You'll Use

This week's tools find where a file landed, when, and whether there are more copies. They all read without changing anything, so they are safe to run on evidence.

**Get-ChildItem** lists a folder with every name in full. Adding `-Recurse` searches every folder beneath it, which is how you sweep the shares:

```powershell
Get-ChildItem C:\PurveX\Shares -Recurse -File | Select-Object FullName, Length, LastWriteTime
```

**Get-FileHash** across a whole tree finds copies of one file even when they have been renamed, because the hash ignores the name:

```powershell
Get-ChildItem C:\PurveX\Shares -Recurse -File | Get-FileHash -Algorithm SHA256 |
  Where-Object Hash -eq "PASTE-THE-HASH-HERE" | Select-Object Path
```

**Get-Item -Stream** lists a file's data streams, which is where the Mark of the Web lives:

```powershell
Get-Item -LiteralPath "C:\PurveX\Shares\IT\settlement-upload.ps1" -Stream * | Select-Object Stream, Length
```

### Reading Headers

For email you will use the header text itself. In Outlook, open the message, then File, then Properties, and copy the Internet headers box. Microsoft's Message Header Analyzer, a free web tool, lays the same headers out as a table if a long block is hard to read.

**Try it.** Run the Get-Item stream command above on `settlement-upload.ps1`.

<details class="lk-answer">
<summary>What you should see</summary>

One stream, named `:$DATA`, which is the file's normal contents. There is no Zone.Identifier, because the script was created on the domain controller by the build script, not downloaded. That is what "no Mark of the Web" looks like, and it is the same thing you will see on any file that arrived on a share by a script or a gateway.

</details>

```match
prompt: Match each question to the command that answers it.
What is this file's full name? = Get-ChildItem
Are there renamed copies anywhere on the shares? = Get-ChildItem -Recurse piped to Get-FileHash
Will Windows warn before it opens? = Get-Item -Stream *
When did it land? = LastWriteTime from Get-Item
```
