```predict
prompt: A file is named Summary.pdf.exe. With Windows' default settings, what does a user see in File Explorer?
* Summary.pdf :: Explorer hides extensions it recognizes by default, so the real .exe ending disappears and .pdf is left looking like the extension.
Summary.pdf.exe :: That is the full name, but Explorer hides known extensions unless someone changes the setting.
why: One default setting does half the attacker's work for them. The real extension is hidden, and the fake one is left in plain view.
```

### Disguised Attachments
<!-- art: lie -->

Windows decides what to do with a file from its last extension, the letters after the final dot. File Explorer hides that extension by default for file types it recognizes, which is meant to make names tidier. It also means that a file named Summary.pdf.exe is displayed as Summary.pdf, and if the attacker gives it a PDF icon as well, nothing on screen says it is a program.

This trick is common enough to have its own ATT&CK sub-technique, **Masquerading: Double File Extension** (T1036.007). These are the variations you will meet:

- **Double extension**, such as Invoice_0923.pdf.exe, relying on the hidden last extension
- **A borrowed icon**, so a program shows a PDF or Word icon
- **Padding with spaces**, such as report.pdf followed by many spaces then .exe, so the end is cut off in a narrow window
- **A right-to-left override**, an invisible Unicode character that reverses the text after it, so a name ending in "fdp.exe" can be displayed ending in "exe.pdf"

The defense against all of them is the same. Read the full name in a place that does not tidy it up, such as PowerShell, and check what the file really is from its contents, as you did last week.

```check
prompt: Explorer shows Q3_Summary.pdf with a PDF icon. What is the quickest reliable way to see its real extension?
level: 1
* List the folder in PowerShell, which shows every name in full :: Get-ChildItem shows the whole name, including any extension Explorer hides.
Look at the icon :: The icon is part of the disguise. A program can carry any icon it likes.
Hover over the file in Explorer :: The tooltip shows the type Windows has registered, which can still mislead.
why: The display is tidied for convenience, and attackers exploit the tidying. A tool that shows the raw name removes the disguise.
```

### Mark of the Web

Windows has one more safety net for files from outside. When a browser or a mail program saves a file from the internet, it attaches a small hidden note to it, called the **Mark of the Web**. The note lives in an **alternate data stream** named **Zone.Identifier**, and it records that the file came from the internet zone. Windows and Office read it and show a warning, or block macros, before the file opens.

The note is easy to lose, though, and attackers know how:

- **Copying through some routes**, such as a script or a gateway saving the file onto a share, creates a new file without the note
- **Containers** such as some archive tools and disk images have not always passed the note on to the files inside
- **Files created locally** never had one in the first place

So the absence of a warning tells you very little. You check for the note yourself with `Get-Item -LiteralPath file -Stream *`, which lists every stream a file has. An ordinary local file has just one, called :$DATA. A file carrying the Mark of the Web also has Zone.Identifier.

<div class="pv-ref">
<p class="pv-ref__term">Is this file disguised?</p>
<dl>
<dt>Full name</dt><dd><code>Get-ChildItem folder | Select-Object Name</code></dd>
<dt>Real type</dt><dd><code>Format-Hex -LiteralPath file | Select-Object -First 1</code></dd>
<dt>Mark of the Web</dt><dd><code>Get-Item -LiteralPath file -Stream *</code> · look for Zone.Identifier</dd>
<dt>Fix the view</dt><dd>Explorer · View · Show · File name extensions</dd>
</dl>
</div>

```check
prompt: A suspicious .exe on the Wealth Management share has no Zone.Identifier stream. What does that mean?
level: 2
* Windows will not show its internet warning for it, whatever its real origin :: The warning depends on the note. A file without it looks local to Windows.
The file was definitely created inside the firm :: The note can be lost on the way. A missing note does not prove a local origin.
The file is safe :: The note records where a file came from, not whether it is harmful.
why: The Mark of the Web is a helpful signal when it is there and silent when it is not. A disguised file on a share is exactly the case where nobody gets warned.
```

### Containing a Delivery

When a disguised attachment is found, the order of your actions matters. The file is evidence, and other copies may be waiting in other places, so containment starts with scope rather than deletion:

- **Keep the original** where it is, or copy it to quarantine with its hash recorded
- **Find every copy**, by hash across shares and by the same message across mailboxes
- **Block the route**, such as the attachment type or the sending domain at the gateway
- **Warn the recipients** so nobody opens a copy that is still sitting in an inbox
- **Fix the display**, by showing file extensions for staff, so the next disguise does not work

```order
prompt: Put the containment of a disguised attachment in order.
level: 2
Record its hash and keep the original as evidence
Search the shares and mailboxes for every copy
Block the file type and sender at the mail gateway
Tell everyone who received a copy
```
