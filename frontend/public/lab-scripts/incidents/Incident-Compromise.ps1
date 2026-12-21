# A staff account is compromised: failed sign-ins then a success (4625s then a 4624).
# The student should disable the account to contain it. Undo re-enables it.
# -Sam picks who this shift targets (defaults to jamie.torres).
param([switch]$Undo, [string]$Sam = "jamie.torres", [string]$Password = "PurveX-Lab-2026!")
$ErrorActionPreference = "Continue"
. "$PSScriptRoot\Incident-Common.ps1"
$sam = $Sam
if (-not (Confirm-User $sam)) { return }

if ($Undo) {
    Enable-ADAccount -Identity $sam -ErrorAction SilentlyContinue
    return
}

# Staff accounts start with a random password that must be changed at first
# sign-in, so the default above never signs in: the "success" was a fifth
# failure and no 4624 was ever written. Give the account a fresh password of
# its own for this run, set before the guesses so the log reads 4625 x4, 4624.
if ($Password -eq "PurveX-Lab-2026!") {
    $Password = "Pvx-" + (-join ((48..57) + (65..90) + (97..122) | Get-Random -Count 16 | ForEach-Object { [char]$_ })) + "-9k"
}
Set-ADAccountPassword -Identity $sam -Reset -NewPassword (ConvertTo-SecureString $Password -AsPlainText -Force) -ErrorAction SilentlyContinue
Set-ADUser -Identity $sam -ChangePasswordAtLogon $false -ErrorAction SilentlyContinue

# Several failures, then one real success, so the log shows the guess that worked.
Invoke-BadSignIn -Sam $sam -Times 4
Invoke-GoodSignIn -Sam $sam -Password $Password | Out-Null
