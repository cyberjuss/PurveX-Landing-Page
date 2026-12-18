<div class="ad-brief">
<p class="rd-kicker">Briefing</p>
<h3>A New Hire's First Week</h3>
<p class="ad-brief__ask">Can you fix Maya Okafor's account one call at a time until it is the way it should have started?</p>
<p>Maya joined Wealth Management on Monday, and HR's import put the account in the wrong department.</p>
<ul>
<li>Why Maya cannot sign in and what each call needs</li>
<li>Where the account sits and which groups it belongs to</li>
<li>What the raw attributes say about it</li>
</ul>
<p>Maya's account sits in Wealth Management with the right access.</p>
<p>Week Two brings a second new hire, Theo Marsh, and the same HR import makes a harder mess.</p>
</div>

<div class="ad-progress">
<div class="ad-progress__track"><div id="ad-progress-bar" class="ad-progress__bar"></div></div>
<span id="ad-progress-label" class="ad-progress__label">0 / 20 solved</span>
</div>

<div class="ad-mission" data-id="dk-01" data-attempts="0">
<span class="ad-mission__num">Call 01 · Warm-up · Find an Account · Monday · INC-1094</span>
<h4>Find the Caller</h4>
<p><strong>Jordan Ellis · Finance · Monday · 8:40 AM</strong><br>"The new expense system won't let me approve my team's reports, and it's showing the wrong job title for me. IT says it copies titles from Active Directory. Can you tell me what it has?"</p>
<p><strong>Task:</strong> Use Find to open <code>jordan.ellis</code> without browsing the folders, and report the Title on the account.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Find the Caller" placeholder="a job title" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{staff-accountant}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Find works from any folder you start in, so there's no need to know which department OU holds the account. The title lives on the Organization tab.</p>
<ul>
<li>In Active Directory Users and Computers, right-click the domain and choose Find.</li>
<li>Keep Users, Contacts, and Groups selected. Type <code>jordan.ellis</code> and click Find Now.</li>
<li>Open the result and read Title on the Organization tab.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Get-ADUser jordan.ellis -Properties Title | Select-Object Name, Title</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="finance-accounting-users|financeaccounting|finance-and-accounting">That's the department, not the title. Read the Title field on the Organization tab.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{Staff Accountant}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Most calls start with a name, and Find gets you to the right account in seconds, whichever folder it lives in. Other systems often read fields like Title straight from the directory, so a wrong value there spreads further than you might expect.</p>
</div>
<div>
<span>What to do</span>
<p>Open the account with Find, confirm it's the right person by checking the folder and the title, and only then answer the caller or make a change.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="dk-02" data-attempts="0">
<span class="ad-mission__num">Call 02 · Warm-up · Unlock or Reset · Monday · INC-1094</span>
<h4>Reset and Force a Change</h4>
<p><strong>Maya Okafor · Wealth Management · Monday · 9:05 AM</strong><br>"Hi it's my first day. HR read me a temporary password over the phone but I wrote it down wrong and I don't know what it is."</p>
<p><strong>Task:</strong> Give Maya a new temporary password and make sure it has to be changed at the next sign-in.<br>Then type <code>unlock</code> or <code>reset</code> for the fix this call needed.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Reset and Force a Change" placeholder="unlock or reset" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{reset}" data-accept="reset-password|password-reset">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>The deciding question from the Unlock or Reset tab is whether the caller still knows the password. Maya doesn't.</p>
<ul>
<li>Use Find to open <code>maya.okafor</code>.</li>
<li>Right-click the account and choose Reset Password.</li>
<li>Enter a new temporary password and tick User must change password at next logon.</li>
<li>Click OK.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Set-ADAccountPassword maya.okafor -Reset -NewPassword (Read-Host -AsSecureString "New temporary password")</code></li>
<li><code>Set-ADUser maya.okafor -ChangePasswordAtLogon $true</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="unlock|unlocked">Unlocking only helps someone who still knows the password. Maya doesn't know it, so an unlocked account still won't let Maya in.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{reset}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>A temporary password has been seen by at least two people, you and the caller. Forcing a change at the next sign-in makes sure it stops working the moment the real owner is in.</p>
</div>
<div>
<span>What to do</span>
<p>Reset the password, tick the box that forces a change, and give the new temporary password to the caller only after confirming who they are.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="dk-03" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Call 03 · Warm-up · Unlock or Reset · Tuesday · INC-1094</span>
<h4>Locked, Not Forgotten</h4>
<p><strong>Maya Okafor · Wealth Management · Tuesday · 8:52 AM</strong><br>"I know my new password. Caps Lock was on and I mistyped it a few times. Now it says my account is locked."<br><strong>A</strong> Unlock the account and leave the password alone<br><strong>B</strong> Reset the password and force another change<br><strong>C</strong> Enable the account</p>
<p><strong>Task:</strong> Select the fix that matches this call and enter the corresponding letter.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Locked, Not Forgotten" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{a}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Ask the same question as yesterday: does Maya still know the password this time?</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="b">Maya still knows the password, so a reset throws away a perfectly good one and adds another temporary password to the world.</div>
<div class="ad-miss" data-guess="c">Locked and disabled are different settings. Nothing here says the account was disabled, only that too many wrong passwords locked it.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{a}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Resetting when an unlock would do creates an unnecessary new temporary password. Tick Unlock account on the Account tab, and confirm Account is disabled isn't also checked.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="dk-04" data-attempts="0">
<span class="ad-mission__num">Call 04 · Apply it · Move an Account · Wednesday · INC-1094</span>
<h4>Put Maya in the Right Folder</h4>
<p><strong>Sam Whitfield · Wealth Management · Wednesday · 10:15 AM</strong><br>"Maya can't see any of our team's settings and the screen lock is behaving like it does for Operations. HR says Maya was hired into Wealth Management so can you check where the account lives?"</p>
<p><strong>Task:</strong> Move <code>maya.okafor</code> into Departments › WealthManagement › Users.<br>Report the department OU the account was in before you moved it.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Put Maya in the Right Folder" placeholder="a department OU" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{operations}" data-accept="ou=operations|operations-users">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Read the folders above the account before you move it, because once it's moved, the old location is gone from view.</p>
<ul>
<li>Use Find to locate <code>maya.okafor</code> and note the folder shown in the In Folder column.</li>
<li>Right-click the account, choose Move, and select Departments → WealthManagement → Users.</li>
<li>Open that folder and confirm Maya is listed there.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Get-ADUser maya.okafor | Select-Object DistinguishedName</code></li>
<li><code>Get-ADUser maya.okafor | Move-ADObject -TargetPath "OU=Users,OU=WealthManagement,OU=Departments,$((Get-ADDomain).DistinguishedName)"</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="wealthmanagement|wealth-management|users">That's where the account belongs now. Report the department it was sitting in before the move.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{Operations}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The OU decides which department's policies reach an account, which is why Maya was getting Operations' screen lock. Changing the title or department fields wouldn't have fixed that, because policy follows the folder.</p>
</div>
<div>
<span>What to do</span>
<p>Move the account and confirm it in the new folder. This is only half of a transfer, because access comes from groups, and that's the next call.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="dk-05" data-attempts="0">
<span class="ad-mission__num">Call 05 · Apply it · Move an Account · Wednesday · INC-1094</span>
<h4>Finish the Access Half</h4>
<p><strong>Sam Whitfield · Wealth Management · Wednesday · 10:40 AM</strong><br>"Thanks for moving Maya. The screen lock is correct now but Maya still can't open our team's shared files and can still open Operations' files."</p>
<p><strong>Task:</strong> Add maya.okafor to the Wealth Management department group and take Maya out of the Operations one.<br>Report the group you added.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Finish the Access Half" placeholder="a group name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{wealth-management-users}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Moving an account changes where it lives, not what it can reach. Each department has a standard access group, listed on the Groups tab.</p>
<ul>
<li>Open maya.okafor's Properties and go to Member Of.</li>
<li>Click Add and add <code>Wealth Management Users</code>.</li>
<li>Select <code>Operations Users</code> and click Remove.</li>
<li>Click OK, then reopen Member Of to confirm both changes stuck.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Add-ADGroupMember -Identity "Wealth Management Users" -Members maya.okafor</code></li>
<li><code>Remove-ADGroupMember -Identity "Operations Users" -Members maya.okafor -Confirm:$false</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="operations-users">That's the group you removed. Report the one you added.</div>
<div class="ad-miss" data-guess="all-employees|domain-users">That group doesn't decide department access. Report the Wealth Management department group you added.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{Wealth Management Users}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Leaving the old group in place is how access piles up over a career. One transfer later, Maya would hold two departments' files, and nobody would remember why.</p>
</div>
<div>
<span>What to do</span>
<p>Make every transfer one change with three parts: move the account, add the new department group and remove the old one. Then read Member Of again to confirm.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="dk-06" data-attempts="0">
<span class="ad-mission__num">Call 06 · Apply it · Move an Account · Wednesday · INC-1094</span>
<h4>Record the Ticket</h4>
<p><strong>Alex Rivera · IT · Wednesday · 11:00 AM</strong><br>"Please note on Maya's account what was fixed and under which ticket (DESK-2001) so nobody has to rediscover it later. While you're there confirm the title is correct."</p>
<p><strong>Task:</strong> Write a Description on maya.okafor that includes <code>DESK-2001</code>.<br>Report the name of the Properties tab that holds the Title field.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Record the Ticket" placeholder="a tab name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{organization}" data-accept="organisation|organization-tab">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>The Description is on the General tab. Title, Department and Company sit together on a different tab.</p>
<ul>
<li>Open maya.okafor's Properties.</li>
<li>On the General tab, set Description to something like "Client Advisor, Wealth Management. OU and groups corrected under DESK-2001."</li>
<li>Click through the tabs until you find Title, and note the tab's name.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Set-ADUser maya.okafor -Description "Client Advisor, Wealth Management. OU and groups corrected under DESK-2001."</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="general">The General tab holds the Description you just wrote. Title lives on another tab.</div>
<div class="ad-miss" data-guess="account">The Account tab holds sign-in settings. Look for the tab that holds Title and Department.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{Organization}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>A Description that names the ticket turns the account into its own record. The next technician who opens it can see what changed and where to read more, instead of guessing.</p>
</div>
<div>
<span>What to do</span>
<p>Write the ticket number into the Description whenever you make a change that someone might later question, and keep the Organization fields accurate, since other systems read them.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="dk-07" data-attempts="0">
<span class="ad-mission__num">Call 07 · Apply it · Read the Account · Thursday · INC-1094</span>
<h4>Read the Raw Attribute</h4>
<p><strong>Alex Rivera · IT · Thursday · 9:30 AM</strong><br>"I'd like proof that Monday's forced password change is still waiting and not just a memory of ticking the box. The friendly tabs won't show it but the raw attribute will."</p>
<p><strong>Task:</strong> Turn on Advanced Features and open maya.okafor from the tree.<br>Report what the Attribute Editor shows for <code>pwdLastSet</code>.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Read the Raw Attribute" placeholder="a value" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{never}" data-accept="0|(never)|zero">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Ticking User must change password at next logon sets <code>pwdLastSet</code> to a special value meaning the password has to be replaced before it can be used. The Attribute Editor shows that value in words.</p>
<ul>
<li>In Active Directory Users and Computers, open View and turn on Advanced Features.</li>
<li>Browse to Departments → WealthManagement → Users and open maya.okafor from there, not from Find.</li>
<li>Open the Attribute Editor tab and find <code>pwdLastSet</code>.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Get-ADUser maya.okafor -Properties pwdLastSet, PasswordExpired | Select-Object pwdLastSet, PasswordExpired</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="#">A real date or a large number means a password was set and kept. If you see one, redo Monday's reset with User must change password at next logon ticked, then read it again.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{(never)}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The raw attribute is proof, while a remembered checkbox is only a claim. When an auditor or an investigator asks whether a password was really forced to change, <code>pwdLastSet</code> is the answer you can show them.</p>
</div>
<div>
<span>What to do</span>
<p>Read the Attribute Editor whenever a friendly tab leaves you guessing, and filter it to show only attributes with values so you aren't scrolling past blanks.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="dk-08" data-attempts="0">
<span class="ad-mission__num">Call 08 · Apply it · Read the Account · Thursday · INC-1094</span>
<h4>The Missing Tab</h4>
<p><strong>Quinn Harper · IT · Thursday · 10:10 AM</strong><br>"I'm trying to read IT-WKS01's last logon. I found it with Find and opened it but the tab everyone keeps mentioning isn't there."</p>
<p><strong>Task:</strong> Open IT-WKS01 once from Find and once from the tree.<br>Report the name of the tab that only appears when you open it from the tree.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for The Missing Tab" placeholder="a tab name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{attribute-editor}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>The Read the Account tab warned about this quirk. Make sure Advanced Features is still on, then compare the two windows tab by tab.</p>
<ul>
<li>Open Find, switch to Computers, find <code>IT-WKS01</code> and open it. Note the tabs.</li>
<li>Close it, browse to Departments → IT → Workstations, and open IT-WKS01 from there.</li>
<li>Name the tab that appears only the second time.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="member-of|general|operating-system">That tab appears both ways. Look for the one that shows raw attributes such as lastLogon.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{Attribute Editor}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Many new technicians conclude that a value isn't recorded when the tab that holds it simply didn't load. Knowing the quirk saves you from reporting "no data" on an object that has it.</p>
</div>
<div>
<span>What to do</span>
<p>Use Find to locate an object, then open it from the tree when you need raw attributes. PowerShell with <code>-Properties</code> works too, and shows the same values.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="dk-09" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Call 09 · Stretch · Read the Account · Friday · INC-1094</span>
<h4>Which Last Logon to Trust</h4>
<p><strong>Alex Rivera · IT · Friday · 9:00 AM</strong><br>"Next year we're adding a second domain controller. After that which attribute should Quinn read to see when an account last signed in anywhere in the domain? A short lag is fine."<br><strong>A</strong> <code>lastLogon</code><br><strong>B</strong> <code>lastLogonTimestamp</code><br><strong>C</strong> <code>whenCreated</code></p>
<p><strong>Task:</strong> Select the attribute shared between domain controllers and enter the corresponding letter.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Which Last Logon to Trust" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{b}" data-accept="lastlogontimestamp">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>The Read the Account tab described one of these as kept separately on each domain controller, and another as shared but able to lag by up to 14 days.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a|lastlogon">lastLogon is kept separately on each domain controller, so with two of them you'd have to read both and take the later time.</div>
<div class="ad-miss" data-guess="c|whencreated">whenCreated tells you when the account was made, not when anyone last used it.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{b}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Use <code>lastLogonTimestamp</code> for a quick check on recent activity, since reading <code>lastLogon</code> from just one domain controller can make an active account look dormant or a dormant one look active, and only pull <code>lastLogon</code> from every domain controller when you need the exact time.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="dk-10" data-attempts="0">
<span class="ad-mission__num">Call 10 · Stretch · Close the Week · Friday · INC-1094</span>
<h4>Close the Transfer</h4>
<p><strong>Sam Whitfield · Wealth Management · Friday · 4:30 PM</strong><br>"Maya says everything works now. Before you close the ticket can you say what had to be true for the account to count as fixed?"<br><strong>A</strong> The Title and the Description match the new role<br><strong>B</strong> The password was reset and the account is unlocked<br><strong>C</strong> The folder above the account and its Member Of both match the new department</p>
<p><strong>Task:</strong> Confirm Maya's account sits in Wealth Management's Users folder and group, is out of Operations Users, and is enabled.<br>Then select what a finished transfer needs and enter the corresponding letter.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Close the Transfer" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{c}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>The Move an Account tab ended with this exact question. Think about which two things decide what policy reaches an account and what it can open.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a">Title and Description help people read the account, but neither one changes its policy or access.</div>
<div class="ad-miss" data-guess="b">Those fixed this week's sign-in calls. A transfer is about where the account lives and what it can reach.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{c}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The folder decides which policies reach the account, and Member Of decides what it can open. A transfer that fixes only one of the two leaves Maya with either the wrong settings or the wrong access, and either way the old department's rules come along.</p>
</div>
<div>
<span>What to do</span>
<p>Close a transfer only after reading both: the folders above the account and every group on Member Of. Record what you changed in the Description under the ticket number, as you did this week.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="dk-11" data-attempts="0">
<span class="ad-mission__num">Call 11 · Apply it · Move an Account · Monday · INC-1095</span>
<h4>The Same Mistake Twice</h4>
<p><strong>Priya Nair · IT · Monday · 9:15 AM</strong><br>"We have a new hire starting today, Theo Marsh, joining us in IT as a Systems Support Technician. HR's import ran again this morning and after last week I don't trust where it drops new accounts. Can you check where the account actually landed before Theo's first shift?"</p>
<p><strong>Task:</strong> Move <code>theo.marsh</code> into Departments › IT › Users.<br>Report the department OU the account was sitting in before you moved it.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for The Same Mistake Twice" placeholder="a department OU" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{operations}" data-accept="ou=operations|operations-users">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Read the folder above the account before you move it, the same way you did for Maya.</p>
<ul>
<li>Use Find to locate <code>theo.marsh</code> and note the folder shown in the In Folder column.</li>
<li>Right-click the account, choose Move, and select Departments → IT → Users.</li>
<li>Open that folder and confirm Theo is listed there.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Get-ADUser theo.marsh | Select-Object DistinguishedName</code></li>
<li><code>Get-ADUser theo.marsh | Move-ADObject -TargetPath "OU=Users,OU=IT,OU=Departments,$((Get-ADDomain).DistinguishedName)"</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="it|it-users">That's where the account belongs now. Report the department it was sitting in before the move.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{Operations}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The same import error that hit Maya last week just hit Theo too. Until the OU is fixed, a systems support account inherits Operations' policies instead of IT's, which is backwards for someone about to carry IT access.</p>
</div>
<div>
<span>What to do</span>
<p>Move the account and confirm it in the new folder. The group still has to follow, and this one is trickier: Theo's role needs IT Users, not IT Admins.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="dk-12" data-attempts="0">
<span class="ad-mission__num">Call 12 · Apply it · Move an Account · Monday · INC-1095</span>
<h4>Right Group, Not Too Much Group</h4>
<p><strong>Alex Rivera · IT · Monday · 10:30 AM</strong><br>"Thanks for moving Theo. Now fix the access side: Theo needs IT Users for the department tools, nothing more. I've seen new IT hires get handed the admin group out of habit and I don't want that happening here."</p>
<p><strong>Task:</strong> Add <code>theo.marsh</code> to IT Users and take the account out of Operations Users.<br>Report the admin-level group you correctly left untouched.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Right Group, Not Too Much Group" placeholder="a group name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{it-admins}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>IT Users and IT Admins are two different rows on the Groups tab. Theo's title is Systems Support Technician, not administrator, so only one of them belongs here.</p>
<ul>
<li>Open theo.marsh's Properties, go to Member Of, add IT Users, remove Operations Users.</li>
<li>Check that IT Admins is not also listed.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Add-ADGroupMember -Identity "IT Users" -Members theo.marsh</code></li>
<li><code>Remove-ADGroupMember -Identity "Operations Users" -Members theo.marsh -Confirm:$false</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="it-users">That's the group you just added. Report the admin-level group you deliberately left out.</div>
<div class="ad-miss" data-guess="operations-users">That's the group you removed. Report the group with more access than Theo's role needs.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{IT Admins}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Handing out admin rights by habit is how a help desk account quietly becomes a domain-wide risk. Theo's job doesn't need IT Admins, so adding it anyway would hand over far more than this transfer calls for.</p>
</div>
<div>
<span>What to do</span>
<p>Add exactly the group the role needs and stop there. When you're not sure, check the job title against what a group actually grants before you add it.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="dk-13" data-attempts="0">
<span class="ad-mission__num">Call 13 · Hard call · Read the Account · Tuesday · INC-1095</span>
<h4>The Flag Nobody Flagged</h4>
<p><strong>Quinn Harper · IT · Tuesday · 9:05 AM</strong><br>"Security's onboarding scan flagged theo.marsh overnight. The account is marked Password not required, and nobody set that on purpose. Can you find the setting and correct it?"</p>
<p><strong>Task:</strong> Open <code>theo.marsh</code> from the tree and read <code>userAccountControl</code> on the Attribute Editor tab. Report the flag it lists next to NORMAL_ACCOUNT, then clear it.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for The Flag Nobody Flagged" placeholder="a flag name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{passwd_notreqd}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>The Account tab has no checkbox for this one, so it has to be read and fixed on the raw attribute.</p>
<ul>
<li>Keep Advanced Features on and open theo.marsh from the tree, not from Find, so the Attribute Editor tab shows.</li>
<li>Find <code>userAccountControl</code>. It shows a hex value followed by the flags that add up to it.</li>
<li>To clear the extra flag, set <code>userAccountControl</code> to <code>512</code>, a normal enabled account.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Set-ADAccountControl -Identity theo.marsh -PasswordNotRequired $false</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="pwdlastset|neverexpires|password-never-expires">That's a different setting. Read <code>userAccountControl</code> and report the flag listed beside NORMAL_ACCOUNT.</div>
<div class="ad-miss" data-guess="password-not-required|pwdnotrequired|passwordnotrequired">That's the scan's wording. Report the flag name exactly as the Attribute Editor writes it.</div>
<div class="ad-miss" data-guess="normal_account|normalaccount|512|544|0x220">That's the base flag or the total. Report the other flag in the list.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{PASSWD_NOTREQD}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>PASSWD_NOTREQD tells the domain not to hold this account to the password policy, so it can be given a blank password. Nobody chose that for Theo. The import set it, and the console's tabs never show it.</p>
</div>
<div>
<span>What to do</span>
<p>Clear the flag and confirm <code>userAccountControl</code> now reads 512. Clearing it doesn't change the current password, so Call 15's forced change still matters. Check the sign-in log for anything on this account before Theo's first day.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="dk-14" data-attempts="0">
<span class="ad-mission__num">Call 14 · Hard call · Close the Transfer · Tuesday · INC-1095</span>
<h4>Three Checks Before Go-Live</h4>
<p><strong>Alex Rivera · IT · Tuesday · 4:00 PM</strong><br>"Theo starts tomorrow. Before I sign off, confirm the account three ways: the folder, the groups, and the flag from this morning. Then tell me which one of the three would have done the most damage left alone."<br><strong>A</strong> The Password not required flag left set on the account<br><strong>B</strong> The wrong department OU, which applied the wrong policies<br><strong>C</strong> Being left in Operations Users instead of IT Users</p>
<p><strong>Task:</strong> Confirm theo.marsh's OU, group membership, and the password flag are all correct.<br>Then select the one that would have done the most damage and enter the corresponding letter.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Three Checks Before Go-Live" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{a}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Weigh what each mistake actually exposes, not just how many steps it took to fix.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="b">An incorrect OU can apply the wrong policies. Which finding directly changes the account's password requirement?</div>
<div class="ad-miss" data-guess="c">An old group can grant unwanted permissions. Which finding directly changes the account's password requirement?</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{a}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The Password not required flag weakens the account's credential requirements, though the flag alone does not prove that a blank-password sign-in would succeed. Unlike an OU or group correction, this finding directly affects account authentication and should be cleared and verified.</p>
</div>
<div>
<span>What to do</span>
<p>On every transfer, read the OU, read Member Of, and read the flags together. Any one of them wrong is a problem, and this is what happens when more than one is wrong at once.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="dk-15" data-attempts="0">
<span class="ad-mission__num">Call 15 · Hard call · Unlock or Reset · Wednesday · INC-1095</span>
<h4>Force It Without Touching It</h4>
<p><strong>Priya Nair · IT · Wednesday · 8:30 AM</strong><br>"Theo's account is clean now, but nobody has called about a forgotten password this time. Our checklist says every transferred account gets a forced change at next sign-in regardless, so new access never rides in on an old password. Can you set that without resetting anything Theo hasn't even used yet?"</p>
<p><strong>Task:</strong> Require <code>theo.marsh</code> to change the password at next sign-in, without resetting the password itself. Report the option you ticked.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Force It Without Touching It" placeholder="what you ticked" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{change-password-at-next-logon}" data-accept="user-must-change-password-at-next-logon|changepasswordatlogon">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Reset Password and the "must change" box are two separate things. Theo's temporary password still works. Only the requirement to change it is missing.</p>
<ul>
<li>Open theo.marsh's Account tab and tick User must change password at next logon, without resetting the password.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Set-ADUser theo.marsh -ChangePasswordAtLogon $true</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="reset-password|password-reset|reset">Resetting throws away a password Theo hasn't even used yet. The checklist only asks you to force a change, not pick a new one.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{Change password at next logon}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>A transferred account that keeps a password someone else chose is a password one more person still knows. Forcing a change, even with no complaint on file, closes that out before it becomes a ticket.</p>
</div>
<div>
<span>What to do</span>
<p>Tick the box and stop there. A reset is for a password that's forgotten or compromised, not a routine part of onboarding.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="dk-16" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Call 16 · Escalation · Judgment Call · Wednesday · INC-1095</span>
<h4>Just In Case</h4>
<p><strong>Priya Nair · IT · Wednesday · 2:00 PM</strong><br>"Theo's manager asked a favor: leave the old Operations Users membership in place too, in case the transfer falls through this week. It's not hurting anything today, is it?"<br><strong>A</strong> Leave Operations Users in place until the transfer is certain<br><strong>B</strong> Remove it now; add it back if the transfer actually falls through<br><strong>C</strong> Remove it, but only once Theo has signed in with the new access at least once</p>
<p><strong>Task:</strong> Select the appropriate response, then enter the corresponding letter.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Just In Case" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{b}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Weigh what keeping an unneeded group costs against how hard it would be to add back later.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a">"Just in case" is how access that's never used again stays on an account for years. Nobody audits a membership nobody remembers adding.</div>
<div class="ad-miss" data-guess="c">Waiting for a sign-in adds a condition the checklist never asked for, and it leaves the extra access in place for no reason in the meantime.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{b}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Every "just in case" membership is access nobody is watching, on an account that may never need it. Removing it now costs nothing, and it's far easier to add a group back than to find one that's quietly been there for years.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="dk-17" data-attempts="0">
<span class="ad-mission__num">Call 17 · Escalation · Read the Account · Thursday · INC-1095</span>
<h4>Does One Group Imply the Other</h4>
<p><strong>Alex Rivera · IT · Thursday · 9:45 AM</strong><br>"A ticket from the service desk claims that being in IT Users quietly carries whatever IT Admins can do, since they're both IT groups. Before I push back on it, check it against Theo's own account."</p>
<p><strong>Task:</strong> Check theo.marsh's Member Of tab and IT Admins' Members tab.<br>Report whether membership in IT Users carries IT Admins rights along with it.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Does One Group Imply the Other" placeholder="yes or no" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{no}" data-accept="false|not-automatically">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Groups don't inherit each other's rights because their names are related. Membership is only ever what the Members or Member Of tab actually lists.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="yes">Check the Members tab on IT Admins itself. If theo.marsh isn't listed there, IT Users granted nothing past what IT Users itself allows.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{No}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>If this ticket's claim were true, every department's base group would secretly double as its admin group, and least privilege would mean nothing. Access is only ever what a Member Of tab actually lists, never what a group's name implies.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="dk-18" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Call 18 · Escalation · Judgment Call · Thursday · INC-1095</span>
<h4>Just For Today</h4>
<p><strong>Quinn Harper · IT · Thursday · 3:40 PM</strong><br>"Theo needs to install something on his own workstation and asked for local admin rights just for today, no ticket, he'll tell me when he's done so I can take it back."<br><strong>A</strong> Decline until there's a ticket, then grant it through a group<br><strong>B</strong> Grant it today, remove it when he says he's done<br><strong>C</strong> Grant it, and write yourself a note to remove it next week</p>
<p><strong>Task:</strong> Select the appropriate response, then enter the corresponding letter.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Just For Today" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{a}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Think about what happens to this grant if Theo forgets to say he's done, or you forget the note.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="b">An access change that depends on someone remembering to ask for it back almost never gets taken back. That's how "just for today" becomes permanent.</div>
<div class="ad-miss" data-guess="c">A note to yourself is not a record anyone else can audit, and it relies on you remembering it next week.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{a}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Access granted outside a ticket has no record anyone else can check, and no one but you knows it exists. A request with no paper trail and no expiry is exactly how admin rights outlive the reason they were given.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="dk-19" data-attempts="0">
<span class="ad-mission__num">Call 19 · Escalation · Access Review · Friday · INC-1094</span>
<h4>The Audit Comes Back to Maya</h4>
<p><strong>Sam Whitfield · Wealth Management · Friday · 10:00 AM</strong><br>"Compliance is running a surprise access review this week, and maya.okafor's account came up again since it's on file as a fix from last month. Can you confirm nothing drifted since you closed that ticket?"</p>
<p><strong>Task:</strong> Confirm maya.okafor is still in Wealth Management's Users folder and group, still out of Operations Users, and still enabled.<br>Report what you had to change to make that true today.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for The Audit Comes Back to Maya" placeholder="what changed" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{nothing}" data-accept="none|no-changes">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>A correctly closed transfer doesn't drift on its own. If everything from the original fix is still where you left it, there's nothing left to do here but confirm it.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="#">If you found something to fix, something else moved maya.okafor since last month, and that's worth a ticket of its own. A clean account needs no change at all.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{Nothing}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>An access review only earns trust when most accounts come back clean. Theo's account needed three fixes because it started wrong, while Maya's needs none because it was closed out properly the first time.</p>
</div>
<div>
<span>What to do</span>
<p>Confirm it the same way you closed it: the folder, Member Of, and enabled. A review that checks only one of the three can still miss something.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="dk-20" data-attempts="0">
<span class="ad-mission__num">Call 20 · Stretch · Close the Week · Friday · INC-1095</span>
<h4>Close the Second Transfer</h4>
<p><strong>Alex Rivera · IT · Friday · 4:45 PM</strong><br>"Theo's first week went fine. Before I close INC-1095, say what this transfer needed that Maya's didn't."<br><strong>A</strong> The folder above the account and Member Of both matching the new department<br><strong>B</strong> A forced password change at next logon before Theo's first sign-in<br><strong>C</strong> The folder, every group, and any flag the import set, checked together</p>
<p><strong>Task:</strong> Confirm theo.marsh sits in IT's Users folder and group, is out of Operations Users, has no password-not-required flag, and must change the password at next logon.<br>Then select what this transfer needed that Maya's didn't, and enter the corresponding letter.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Close the Second Transfer" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{c}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Maya's problem was only ever the folder and the group. Theo's import broke a third thing neither of those checks would ever catch.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a">That's what closed Maya's ticket. Theo's account needed that and something neither the folder nor Member Of would ever show you.</div>
<div class="ad-miss" data-guess="b">That fixed one call this week, but it's not what made this transfer harder to close than Maya's.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{c}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>An import error isn't limited to where an account lives or what it belongs to. This one also touched a security flag that neither the folder nor Member Of would ever reveal, so closing it meant reading the account three different ways, not two.</p>
</div>
<div>
<span>What to do</span>
<p>Treat every transfer as more than a folder and a group. Read the account's flags too, especially on a new hire, since that's exactly the kind of mistake an OU check alone will never catch.</p>
</div>
</div>
</div>
</div>
