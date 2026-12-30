<div class="academy-question">
<span class="academy-question__tag">Essential Question</span>
<p>An alert fires at six in the morning. What does a SOC analyst actually do before anyone says the word "attack"?</p>
</div>

```predict
prompt: An AI assistant has already summarized the alert and suggests closing it. What is the analyst's job now?
* Check the summary's facts against the evidence before agreeing with it :: The assistant is fast and usually helpful, but it can misread a time or name the wrong account. The analyst owns the decision, so the analyst checks.
Spot-check only the parts of the summary that look surprising or unusual :: An error does not announce itself by looking strange. A wrong account name or a misread timestamp can read as perfectly ordinary, which is exactly why it needs checking against the evidence rather than against your instinct for what looks off.
why: In 2026 much of the first read of an alert is done by AI. What stays with the analyst is checking it, deciding, and writing down why.
```

### Overview

In Phase 1 you learned the firm you protect, built its domain controller and worked its help desk. That work taught you what normal looks like at PurveX Financial. Phase 2 is about the other side of the desk. An attacker has picked the firm. Your job, as a **Tier 1 analyst** in the **security operations center (SOC)**, is to notice them, work out how far they got and stop them going further.

Before you follow an intrusion through the **Cyber Kill Chain**, this week sets up the job itself. Every week after this one hands you an alert and a lab full of evidence. Each one is worked the same way. Ask the right questions, check the answers against the evidence, decide what it means, and write it down so the next person can act on it.

We will cover:

<ul>
<li>What a SOC analyst does in 2026, and how AI has changed the work</li>
<li>The five Ws of an investigation (who, what, when, where and why)</li>
<li>Triage and escalation, how to decide what an alert is and who needs to know</li>
<li>Working with AI without handing it your judgment</li>
<li>Writing a ticket nobody has to ask you about</li>
<li>The numbers a SOC is measured by, and how a shift hands over</li>
</ul>

In the case, you will work your first alert from start to finish in your own lab. It is an overnight file on the Finance share, an AI summary that gets two facts wrong, and a ticket for Riley Grant, the Tier 2 lead.

```sort
prompt: Whose job is it in a modern SOC? Sort each task.
level: 1
The analyst: Deciding whether an alert is real | Checking an AI summary against the evidence | Choosing when to escalate
Tools and AI can help: Pulling every event from one account into a table | Drafting a first summary of an alert | Looking up a hash's reputation
```
