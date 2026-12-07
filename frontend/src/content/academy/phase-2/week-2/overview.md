<div class="academy-question">
<span class="academy-question__tag">Essential Question</span>
<p>When a SIEM fires, can you check the host and the account against the log before you decide what happened?</p>
</div>

### Overview

Last week you worked a malware alert on a single endpoint. This week turns to the logs behind every alert, so that when one fires, you read three things before anything else:

- the host
- the account
- the log

Only once you've read all three do you decide whether the activity fits this environment.

Because the alerts this week name objects in your Phase 1 directory, finish the Phase 1 Home Lab first, including the Range download of `Build-Environment.ps1`.

As a quick check, ask yourself where `alex.rivera` belongs. If you don't already know, go back and learn the directory before you start on the queue.

<div class="pv-ref">
<p class="pv-ref__term">Windows security events worth knowing</p>
<dl>
<dt>4624 / 4625</dt><dd>Sign-in success / failure</dd>
<dt>4672</dt><dd>Admin rights assigned to a session</dd>
<dt>4688</dt><dd>A new process started</dd>
<dt>4740</dt><dd>An account was locked out</dd>
<dt>4104</dt><dd>PowerShell script block, the decoded command</dd>
<dt>Where</dt><dd>Windows: Event Viewer, Security log · Linux: <code>journalctl -u ssh</code></dd>
</dl>
</div>
