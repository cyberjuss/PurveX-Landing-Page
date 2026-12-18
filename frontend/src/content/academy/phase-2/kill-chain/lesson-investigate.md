### How You Investigate

You've already learned every piece of this. Week 1 gave you the 5 W's and taught you to classify an incident as a true or false positive before you escalate it. Week 3 gave you a baseline to measure against and the ATT&CK framework as a shared name for what you find. Week 4 gave you a way to turn a finding into a standing detection. What none of those weeks did yet is put the pieces in the order you use them, because until this week you were learning them one at a time.

Start with the alert or the finding, whichever brought you here. An alert comes from a detection someone already wrote, like the ones you built in Week 4. A finding comes from you going looking, the way a threat hunt does when no detection has fired. Either way, the first move is the same: establish the 5 W's from the evidence in front of you, not from what the alert's title suggests. Who is the account or host. What happened, stated as the event, not your guess about it. When, with a real timestamp. Where, meaning which machine or which part of the network. Why, meaning the reason code or context the log itself gives you, not a reason you've invented to make the story simpler.

Once you have those five answered, classify. Is this a true positive or a false alarm, and what evidence, not instinct, backs that call? Week 1's overnight-change ticket exists because a sign-in that looks exactly like an attack can turn out to be an approved change, and the only way to tell is checking the change record, not re-reading the alert more carefully. Get this step wrong and everything after it is wasted effort in the wrong direction.

If it's a true positive, place it. Which ATT&CK technique does the evidence match, and which Cyber Kill Chain stage does that technique belong to? This is the step the rest of this phase is built around, because knowing the stage tells you two things at once: how urgent this is, and what to check next. An intrusion caught at Delivery is cheaper to stop than one caught at Installation, and one you catch at Actions on Objectives has probably already cost something. The stage also tells you where to look for the rest of the chain: a Delivery-stage finding should make you go looking for what came next, not assume it stopped there.

Last, decide and document. Escalate, contain, or close, the way TRACE's Escalation step asked you to decide in advance. Then write it up so Tier 2 or the next analyst can act on it without redoing your work, the same documented account Week 1's 5 W's challenge asked you to produce. An investigation that ends in your own head helped nobody.

```order
prompt: Put these five steps of an investigation in the order you run them.
Establish the 5 W's from the evidence
Classify: true positive or false alarm
Place it: the ATT&CK technique and the kill chain stage
Decide: escalate, contain, or close
Document it for the next analyst
```

<div class="pv-ref">
<p class="pv-ref__term">The investigation method</p>
<dl>
<dt>1</dt><dd>5 W's from the evidence</dd><dt>2</dt><dd>Classify: true or false positive</dd><dt>3</dt><dd>Place it: technique and kill chain stage</dd><dt>4</dt><dd>Decide: escalate, contain, or close</dd><dt>5</dt><dd>Document for the next analyst</dd></dl>
</div>
