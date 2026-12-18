### Using AI as a Co-Analyst in the SIEM

Week 1 covered the shift at a career level: AI now does more of the first pass, and the job has moved toward checking its work instead of doing the first read yourself. Inside the SIEM, that shift has a specific shape. Products like Microsoft Sentinel ship an AI assistant that can turn a plain-English question into a KQL query, summarize what an incident's alerts have in common, and draft a first-pass explanation of what happened. You'll write KQL by hand this phase because you need to be able to read what the assistant hands you, not because the assistant doesn't exist.

Treat an AI-drafted query the same way you'd treat a query a new hire handed you: read it before you run it. A natural-language request can be ambiguous in ways the assistant resolves by guessing, and it guesses by producing something that looks syntactically right whether or not it is. A query that filters the wrong table, uses the wrong field name for a sign-in's result code, or quietly drops a time-window clause will run without complaining and hand back a result that looks like an answer. The TRACE method from Week 4 is what you check it against: does it hunt the right technique, read the right table and time window, count the right thing and set a threshold you can defend, the way you would have written it yourself, or does it just look plausible at a glance?

The same caution applies to an AI-drafted incident summary. An assistant that correlates alerts into one case is doing real work, the same triage work Week 1 described AI taking over. What it's not doing is confirming the conclusion against the raw evidence the way you would. A summary that says "this account was compromised" should send you to the actual 4625s and 4624s to see if that holds up, the same way a colleague's claim would, not stand on its own because a machine wrote it with confidence. Confidence in the writing is not evidence in the finding.

None of this means treating AI as something to avoid. A drafted query that's 80% right still saves the ten minutes it takes to write five lines of KQL from a blank page, and a drafted summary that's mostly accurate is still a faster start than a raw alert queue. The risk isn't using it. The risk is skipping the check, because the moment you stop reading what it hands you is the moment it stops being a co-analyst and starts being the analyst, without anyone having decided that on purpose.

<div class="pv-ref">
<p class="pv-ref__term">AI inside the SIEM</p>
<dl>
<dt>Does well</dt><dd>Drafts a KQL query from plain English, summarizes related alerts into one case</dd><dt>Can get wrong</dt><dd>The wrong table, the wrong field, a missing time window, all while looking correct</dd><dt>Your check</dt><dd>Read the query against TRACE, confirm the summary against the raw events</dd><dt>Risk</dt><dd>Trusting the confident answer instead of checking it</dd></dl>
</div>
