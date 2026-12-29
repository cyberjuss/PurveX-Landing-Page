```predict
prompt: A file was written at 01:00 and the alert about it fired at 01:05. An analyst first looked at the alert at 04:00. How long did it take the SOC to detect it?
* It depends on what the SOC counts as detected, so the definition has to be agreed first :: Some teams count from the event to the alert, others from the event to a person confirming it. The same night can give five minutes or three hours.
Five minutes, since that is when the alert actually fired :: An alert firing is one definition of detected. Many SOCs only stop the clock once a person has looked at it and confirmed something real is happening, which puts this closer to three hours.
why: SOC numbers are only useful when everyone measures them the same way. Before you report one, know where its clock starts and stops.
```

### Metrics and Shifts
<!-- art: gauge -->

A SOC is judged by numbers, and you will hear them in your first week. They matter to you because your tickets are where they come from, the time you opened a case, the time you escalated, the time it was closed.

| Metric | What it measures | Usually counted from, to |
| :---- | :---- | :---- |
| **MTTD**, mean time to detect | How long attacks go unnoticed | When it happened, to when the SOC knew |
| **MTTA**, mean time to acknowledge | How long alerts wait for a person | When the alert fired, to when someone picked it up |
| **MTTR**, mean time to respond | How long it takes to act | When the SOC knew, to when it was contained |
| **False positive rate** | How much of the queue is noise | Alerts closed as false, out of all alerts |

The R in MTTR can also stand for remediate or recover, so check which one your SOC means. "Mean" means average, across many cases. For one case you simply say "time to detect" and give the number. Always say which clock you used. "Six hours" means little. "Written 23:00, alert raised 05:00, six hours" can be checked.

```check
prompt: A file was written at 22:40 and the alert about it was raised at 04:10 the next morning. What is the time to detect, in minutes?
level: 2
* 330 :: From 22:40 to 04:10 is 5 hours and 30 minutes, which is 330 minutes.
5.5 :: That is the right length in hours. The question asked for minutes.
1,110 :: That counts forward from 04:10 to 22:40. Time to detect runs from the event to the alert.
why: Counting across midnight is where these sums usually go wrong. Count the minutes to midnight, then add the minutes after it.
```

### Alert Fatigue

When most alerts turn out to be nothing, people stop reading them carefully. That is **alert fatigue**, and it is how real attacks get closed by tired analysts as "same as the last fifty". The answer is not to try harder. It is to feed back. When a rule keeps firing on benign activity, say so in the ticket, so the detection engineers can tune it. A Tier 1 analyst who reports noisy rules makes the whole queue better.

### Shift Handover

A SOC runs day and night, so cases outlive shifts. The **handover** is the moment a case is most likely to be dropped, because the person who understood it is going home. A good handover covers, for every open case:

- **Where it stands:** the verdict so far, and how sure you are
- **What is waiting:** a call-back not yet returned, a result not yet in
- **What is due:** anything with a deadline, such as a payment run or a password reset at 09:00
- **What would change it:** the trigger that should make the next shift escalate at once

```order
prompt: Put a handover for one open case in a sensible order.
level: 1
Say what the case is and the verdict so far
Say what you are waiting for
Say what is due and when
Say what should make them escalate at once
```
