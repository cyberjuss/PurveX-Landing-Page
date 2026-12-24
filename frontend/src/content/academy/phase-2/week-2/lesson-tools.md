### Tools You'll Use

This week you examine a file without running it, so every tool here only reads. Work in a PowerShell window on your domain controller, and use full paths so you are never relying on what Explorer chooses to show.

**Format-Hex** shows a file's bytes. The first line is all you need for the signature:

```powershell
Format-Hex -Path "C:\PurveX\Shares\IT\settlement-upload.ps1" | Select-Object -First 1
```

Each row shows an offset, then sixteen bytes in hex, then the same bytes as text. The first two or four bytes are the signature from A File's Real Type.

**Get-FileHash** produces the fingerprint. SHA-256 is the default, but naming it keeps your notes unambiguous:

```powershell
Get-FileHash -Path "C:\PurveX\Shares\IT\settlement-upload.ps1" -Algorithm SHA256
```

**Get-Item** shows a file's size and timestamps, which matter more next week:

```powershell
Get-Item -LiteralPath "C:\PurveX\Shares\IT\settlement-upload.ps1" | Select-Object Name, Length, LastWriteTime
```

### Looking Things Up

**VirusTotal** (virustotal.com) checks a file against dozens of antivirus engines and keeps a record of every file anyone has submitted. Search by hash, never by uploading. An uploaded file can be downloaded by the service's paying users, so uploading a client document or an internal script leaks it to strangers.

**NVD** (nvd.nist.gov) shows a CVE's description, CVSS score and vector. **CISA's KEV catalog** (cisa.gov/known-exploited-vulnerabilities-catalog) shows whether it is being exploited and when CISA added it.

**Try it.** Run Format-Hex on `C:\PurveX\Shares\IT\settlement-upload.ps1`, the script from Phase 1, Week 2.

<details class="lk-answer">
<summary>What you should see</summary>

The first bytes spell the start of the script's own text, because a PowerShell script is a plain text file with no binary signature. Text files have no magic bytes, which is itself a clue. If a file claiming to be a PDF opens as readable text, it is not a PDF.

</details>

```match
prompt: Match each question to the tool that answers it.
What is this file really? = Format-Hex
Is this the same file as the one in the report? = Get-FileHash
Has anyone else seen this file? = VirusTotal, searched by hash
Is this flaw being used in real attacks? = CISA's KEV catalog
```
