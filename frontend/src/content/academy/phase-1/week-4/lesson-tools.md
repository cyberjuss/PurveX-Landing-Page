### Tools You'll Use

This week's challenge is an access review, which means gathering evidence from the Security log and then fixing group membership in Active Directory.

For the evidence, you'll use **Event Viewer**. Open it with Win+R and `eventvwr.msc`, go to **Windows Logs → Security**, then choose **Filter Current Log** and type the event ID you want. The two you'll use most are these:

| Event ID | What it records |
| :---- | :---- |
| 4624 | A successful sign-in |
| 4625 | A failed sign-in, where the **Account Name** and **Sub Status** fields tell you who and why |

When you need a count rather than a list, `Get-WinEvent` runs the same search in PowerShell.

For the fixes, these Active Directory commands cover everything the challenge asks of you:

| Command | What it does |
| :---- | :---- |
| `Get-ADGroupMember "<group>"` | Lists everyone in a group |
| `Get-ADPrincipalGroupMembership <user>` | Lists every group a user belongs to |
| `Remove-ADGroupMember` | Takes a user out of a group |
| `Disable-ADAccount <user>` | Stops an account signing in, while keeping it for the record |

**Try it:** filter the Security log for 4624 and find the sign-in from when you logged on to your domain controller today.

<details class="lk-answer">
<summary>What you should see</summary>

A 4624 event with your account name and a time that matches when you signed in. Open it and find the **Logon Type**: 2 means you were at the keyboard, and 10 means Remote Desktop. Then run `Get-ADPrincipalGroupMembership alex.rivera | Select-Object Name` and check it against The Environment tab, where Alex holds IT Users and IT Admins. Comparing what the directory says with what it should say is how the challenge starts.

</details>


```match
prompt: Match each tool to the review question it answers.
Event Viewer, event 4625 = Has someone been guessing this password?
Get-ADGroupMember = Who holds Domain Admins?
Get-ADPrincipalGroupMembership = What can this one user reach?
```

<div class="pv-tolab">
<span class="pv-tolab__label">Take it to the lab</span>
<a href="/range/phase-1/week-4#the-quarterly-access-review">Challenge · The Quarterly Access Review</a>
<span class="pv-tolab__skill">Proves · Give an account only the access its job needs</span>
</div>
