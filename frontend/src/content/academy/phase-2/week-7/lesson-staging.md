```predict
prompt: An attacker wants 5,000 client files. Why gather them into one archive before sending?
* One transfer is faster and less noticeable than 5,000 :: A single compressed file is smaller and leaves one connection instead of thousands.
Sending the 5,000 files one at a time would actually blend in better with normal traffic :: Spread out over hours it might. But gathering them into one place first is a separate decision from how fast they leave. The archive answers whether you are leaving one compressed connection and one artifact to be found, or five thousand.
why: Staging is the step between finding data and taking it. It is often the last place the data can be caught inside the network.
```

### Staging and Exfiltration
<!-- art: move -->

Attackers rarely send stolen files one by one. They gather them first, in a place they can reach easily, and usually compress them into one archive. ATT&CK calls the gathering **Data Staged** (T1074), with Local Data Staging (T1074.001) for a folder on one system. Compressing it is Archive Collected Data (T1560).

Staging tends to happen in predictable places:

- **Shares or folders the attacker can write to** and few people look at, such as IT or temp folders
- **The attacker's own foothold**, the host where their implant runs
- **Names chosen to look routine**, such as export, backup or archive

Then comes **Exfiltration** (TA0010). The most common routes are the C2 channel itself, Exfiltration Over C2 Channel (T1041), and an ordinary cloud storage service, Exfiltration to Cloud Storage (T1567.002). Both use traffic the firm already allows, which is why staged data is so much easier to catch than data in transit.

```check
prompt: A file named staged-export.zip appears on the IT share. Nobody in IT made it. Which technique does it suggest?
level: 2
* Data Staged: Local Data Staging (T1074.001) :: Data gathered into one place on the network, ready to be taken out.
Exfiltration Over C2 Channel (T1041) :: That would be the data leaving. A file still on the share has not left yet.
Scheduled Task (T1053.005) :: A task is persistence. This is gathered data.
why: Staging is the gap between Collection and Exfiltration. Finding it there means the data may still be inside.
```

### Is It Really an Archive?

The name says zip, but you learned in Week 2 that names lie. Every real zip file starts with the same two bytes, `50 4B`, the letters PK, from the initials of the format's creator. A file named .zip that does not start with PK is something else, and you need to know what before you decide how serious it is.

In your lab, the staged file is a stand-in with a training note inside, so it starts with different bytes. In a real case, a file that is not what its name says can be an encrypted container, a renamed database, or simply a text list of the files the attacker plans to take. Each answer changes what you report.

<div class="pv-ref">
<p class="pv-ref__term">Staged data checklist</p>
<dl>
<dt>Where</dt><dd>Which share or folder, and does that data belong there?</dd>
<dt>What</dt><dd>Its real type from the first bytes · <code>50 4B</code> for a real zip</dd>
<dt>When</dt><dd>LastWriteTime, and how it fits the intrusion's timeline</dd>
<dt>Left?</dt><dd>Network logs for transfers of a similar size after that time</dd>
<dt>Contain</dt><dd>Move it to Quarantine, never delete, and record its hash</dd>
</dl>
</div>

```check
prompt: The staged file's first bytes are 50 75 72 76. What does that tell you?
level: 2
* It is not a real zip, whatever its name says :: A zip starts with 50 4B. These bytes are plain text, so the file is something else.
It is a damaged zip :: A damaged zip still starts with PK. These bytes are a different kind of file.
It is an encrypted zip :: Encrypted zips still start with PK. Only the contents inside are encrypted.
why: The first bytes settle what a file really is, exactly as they did for the disguised attachment in Week 2.
```

### Containing Staged Data

Staged data is both the thing at risk and evidence of what the attacker wanted. So you take it out of reach without destroying it. Move it to a quarantine folder that only the response team can read, record its hash and where it came from, and leave the original location empty so nothing can collect it.

```order
prompt: Put the handling of a staged archive in order.
level: 2
Record its location, hash and LastWriteTime
Move it to Quarantine
Check network logs for any transfer after it was written
Find out where its contents came from and who could read them
```
