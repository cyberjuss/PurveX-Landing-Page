# Pod Arc-onboarding diagnostic

When lab pods boot but no logs reach a student's Sentinel workspace, the usual
cause is that the pod never onboarded to Azure Arc, so the Azure Monitor Agent
and its data collection rule never attached. These two scripts find out which of
three things went wrong, from the pod itself.

## When to use

- A student's workspace (`log-purvex-<userid8>`) stays empty after the lab has
  been up for 20+ minutes.
- No `casefile-<userid8>` machine appears under `rg-purvex-soc` in Azure Arc.

## Run it

On a machine with working AWS credentials (IAM identity needs
`ec2:DescribeInstances`, `ssm:SendCommand`, `ssm:GetCommandInvocation`), with the
student's lab **running**:

```powershell
cd lab-environment/hosted/diagnostics
./run-pod-diag.ps1                     # defaults to jduru213's user id
# ./run-pod-diag.ps1 -AwsProfile soc-lab-admin
# ./run-pod-diag.ps1 -UserId <other-user-id>
```

`run-pod-diag.ps1` finds the running Windows instance(s) in the pod (by the
`casefile-user` tag), sends `pod-diag.ps1` over SSM, and prints the result. A
full copy is also written on the pod at `C:\ProgramData\PurveX\pod-diag.txt`
(SSM truncates the inline output around 2500 characters).

Everything here is read-only. Nothing on the pod is changed.

## Read the result

- **`azcmagent.exe present: False`** -> the AMI never got the Arc agent (the image
  build's install step failed silently). Fix: rebuild the AMI and confirm the
  agent installs (`lab-environment/hosted/image/setup.ps1` installs it).
- **Agent present, but no Arc lines in the UserData log** -> the first-boot
  connect step never ran: the server emitted no Arc block. Check `mintArcToken`
  in `frontend/src/lib/academy-hosted.ts` at runtime (its token call failing
  returns null silently, which drops the connect step).
- **Connect lines present with an error, or `reachable=False` / `azcmagent check`
  failures** -> the pod can't reach Azure. Open outbound 443 to the Azure/Arc
  endpoints in the pod security group (Terraform under
  `lab-environment/hosted/`).

Azure-side checks already confirmed the onboarding service principal
(`purvex-arc-onboarding`) holds the "Azure Connected Machine Onboarding" role,
its secret is current, and Vercel's `HOSTED_LAB_ARC_CLIENT_ID` /
`HOSTED_LAB_ARC_CLIENT_SECRET` match it -- so the fault is pod-side, which is
what this diagnostic isolates.
