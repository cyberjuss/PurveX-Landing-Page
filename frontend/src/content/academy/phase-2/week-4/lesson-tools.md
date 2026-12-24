### Tools You'll Use

This week you sort sign-in events by their fields. The pattern from Week 1 still works. Pull the events with Get-WinEvent, then read named fields out of each event's XML so you can group and count them.

**Failed sign-ins grouped by account and reason** shows the shape of a password attack at a glance:

```powershell
Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4625} | ForEach-Object {
  $x = [xml]$_.ToXml(); $d = @{}
  $x.Event.EventData.Data | ForEach-Object { $d[$_.Name] = $_.'#text' }
  [pscustomobject]@{ Time=$_.TimeCreated; Account=$d.TargetUserName; SubStatus=$d.SubStatus; LogonType=$d.LogonType }
} | Group-Object Account, SubStatus | Select-Object Count, Name
```

**Lockouts** are a single event ID:

```powershell
Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4740} | Select-Object TimeCreated, Message
```

**Successful sign-ins** use the same XML pattern with Id 4624. Filter out the computer's own sign-ins, which end in $, so the people and service accounts stand out:

```powershell
Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4624} -MaxEvents 2000 | ForEach-Object {
  $x = [xml]$_.ToXml(); $d = @{}
  $x.Event.EventData.Data | ForEach-Object { $d[$_.Name] = $_.'#text' }
  [pscustomobject]@{ Time=$_.TimeCreated; Account=$d.TargetUserName; LogonType=$d.LogonType }
} | Where-Object { $_.Account -notlike '*$' } | Select-Object -First 30
```

**Kerberos service tickets** are 4769. Read the service and the encryption type:

```powershell
Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4769} | ForEach-Object {
  $x = [xml]$_.ToXml(); $d = @{}
  $x.Event.EventData.Data | ForEach-Object { $d[$_.Name] = $_.'#text' }
  [pscustomobject]@{ Time=$_.TimeCreated; Service=$d.ServiceName; Encryption=$d.TicketEncryptionType; By=$d.TargetUserName }
} | Where-Object Encryption -eq '0x17'
```

**Get-ADUser** shows which accounts carry an SPN, and whether they are enabled:

```powershell
Get-ADUser -Filter 'servicePrincipalName -like "*"' -Properties servicePrincipalName, Enabled, Description |
  Select-Object SamAccountName, Enabled, servicePrincipalName, Description
```

**Try it.** Run the SPN query and look at the list.

<details class="lk-answer">
<summary>What you should see</summary>

The accounts that run services, each with one or more SPNs. Read the Description of svc-reports. It still allows only RC4, the way most service accounts did before domains required AES. A service account with an SPN and RC4 is the classic Kerberoasting target, and it is the one this week's case closes.

</details>

```match
prompt: Match each event ID to what it records.
4625 = A failed sign-in
4740 = An account was locked out
4624 = A successful sign-in
4769 = A Kerberos service ticket was requested
```
