```predict
prompt: AI now handles a large share of first-look alert work in many SOCs. What has that done to the Tier 1 analyst's job?
* Shifted it from reading every alert toward checking, deciding and owning the case :: The repetitive first read is increasingly automated. The judgment about what it means, and the responsibility for it, stays with a person.
Made the role mostly unnecessary, since the alerts left for a person are the easy ones :: It is the opposite. The alerts an AI defers are usually the ambiguous or high-stakes ones, not the easy ones. Handing off the simple cases concentrates the hard judgment calls into the job, it does not shrink it.
why: The job has moved up a level. Less copying fields between screens, more deciding whether the evidence really says what the summary claims.
```

### The SOC Analyst in 2026
<!-- art: analyst -->

A **security operations center (SOC)** is the team that watches an organization's systems for attacks and responds when one is found. At PurveX Financial that means watching the domain controller, the file shares, the mail gateway and every staff laptop. The watch runs around the clock, looking for signs that someone is where they should not be.

The person in the first seat is the **SOC analyst**. Alerts arrive from tools such as Microsoft Defender, the firewall and the mail gateway. The analyst decides which ones are real, gathers the evidence that proves it, and either resolves the alert or hands it to someone who can do more. That last step matters as much as the first, because an alert that is understood but badly handed over is still a problem.

Most SOCs organize that work in tiers:

| Tier | Typical title | What they own |
| :---- | :---- | :---- |
| Tier 1 | SOC analyst | Triage: reading alerts, gathering facts, closing the false ones, escalating the real ones |
| Tier 2 | Incident responder | Investigation and containment of confirmed incidents |
| Tier 3 | Threat hunter or senior analyst | Looking for attacks no alert has caught, and the hardest cases |
| Engineering | Detection engineer | Writing and tuning the rules that create alerts in the first place |

**NIST**, the US standards body, publishes a widely used guide to this work. Its April 2025 revision, **SP 800-61 Rev. 3**, ties incident response to all six functions of its **Cybersecurity Framework 2.0**. The active response runs through Detect, Respond and Recover, and Tier 1 lives mostly in Detect, with the first steps of Respond.

At PurveX you sit at Tier 1. **Riley Grant**, the Tier 2 lead, is who you escalate to, and **Marcus Lee** in Threat Intel is who you ask about attackers and their tools.

### What AI Changed

The biggest change to this job in the last few years is AI. Security tools now ship with assistants that summarize an alert in plain language, pull related events together, suggest a query or draft the first lines of a ticket. Some SOCs go further and let AI agents work low-risk alerts end to end, passing anything uncertain to a person.

That has changed the Tier 1 job, not removed it. The repetitive part, reading raw fields and copying them between screens, is increasingly done for you. What is left is the part that needs a person:

- **Checking.** An assistant can misread a time, name the wrong account or miss the detail that makes an alert serious. You confirm its claims against the evidence before you rely on them.
- **Deciding.** Whether an alert is real, how serious it is and who needs to know are judgment calls, and the SOC holds a person responsible for them.
- **Owning.** The analyst stays with a case until it is resolved or properly handed over, rather than processing one alert and moving on.

Two large surveys from 2025 show both sides of this:

- **ISC2's 2025 workforce study** found AI was the most pressing skills need security professionals reported, named by 41% of them. Most also expect AI to create more specialized skills (73%) and to call for more strategic thinking (72%).
- **The SANS 2025 SOC survey** found AI tools at the bottom of SOC teams' satisfaction ratings. It also found that of the SOCs using AI tools, 42% ran them "out of the box", with no customization for their own environment.

So AI is now part of the job, and so is knowing when not to trust it.

```check
prompt: An AI agent closes forty low-risk alerts overnight and escalates three it was unsure about. What is the Tier 1 analyst's most important job in the morning?
level: 2
* Work the three uncertain alerts, and spot-check some of the forty that were closed :: The uncertain ones need a person's judgment, and checking a sample of the closed ones is how a team learns whether the agent can be trusted.
Re-investigate all forty closed alerts from scratch :: That undoes the time the agent saved. A sample is enough to find out whether it is making mistakes.
Nothing, because the agent has already handled the queue :: Three alerts are waiting for exactly the judgment the agent did not have.
why: When AI does the first pass, the analyst's work moves to the cases it could not settle, and to checking that the ones it did settle were settled correctly.
```

### What Makes a Good Analyst

Tools change every year. These habits do not:

- **Curiosity.** You ask what else is true if this alert is true, and go and look.
- **Knowing normal.** You recognize an odd sign-in because you know what an ordinary one looks like at this firm. Phase 1 gave you that.
- **Precision.** You write 02:14 and jordan.ellis, not "late at night" and "someone in Finance".
- **Calm escalation.** You escalate when the evidence says so, early and clearly, without either sitting on it or raising the alarm over nothing.

```match
prompt: Match each person at PurveX to what you would take to them.
Riley Grant, Tier 2 Lead = A confirmed incident that needs containing
Marcus Lee, Threat Intel = A question about an attacker's tools or past campaigns
Alex Rivera, IT = A change to an account or a server that IT owns
```
