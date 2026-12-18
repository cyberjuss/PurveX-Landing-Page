<div class="academy-question">
<span class="academy-question__tag">Essential Question</span>
<p>If Alex Rivera lives in the IT folder, does that folder decide what they can access?</p>
</div>

### Organizational Units (OUs)

An organizational unit is the folder an account lives in. It is more than a folder because permissions and Group Policy attach to it directly. The domain uses it both to record which department an account belongs to and to apply that department's rules.

Each of the five departments at PurveX Financial is its own organizational unit, with a `Users` sub-folder one level below it. IT also has a `Workstations` sub-folder, so the lab's one client machine sits under IT rather than next to the people.

<div class="ad-tree" aria-label="purvexfinancial.local directory">
  <div class="ad-tree__root">
    <span class="ad-tree__kind ad-tree__kind--domain">Domain</span>
    <strong>purvexfinancial.local</strong>
  </div>
  <div class="ad-tree__fork" aria-hidden="true"></div>
  <div class="ad-tree__map">
    <section class="ad-tree__pane">
      <header class="ad-tree__ou">
        <span class="ad-tree__kind">OU</span>
        <span class="ad-tree__name">Departments</span>
      </header>
      <div class="ad-tree__depts">
        <article class="ad-tree__dept">
          <h4>IT</h4>
          <div class="ad-tree__slot">
            <span>Users</span>
            <div class="ad-tree__chips">
              <span>Alex Rivera</span>
              <span>Priya Nair</span>
              <span>Noah Pereira</span>
              <span>Elena Garcia</span>
            </div>
          </div>
          <div class="ad-tree__slot">
            <span>Workstations</span>
            <div class="ad-tree__chips">
              <span>IT-WKS01</span>
            </div>
          </div>
        </article>
        <article class="ad-tree__dept">
          <h4>Compliance</h4>
          <div class="ad-tree__slot">
            <span>Users</span>
            <div class="ad-tree__chips">
              <span>Devon Brooks</span>
              <span>Morgan Lee</span>
              <span>Hana Suzuki</span>
            </div>
          </div>
        </article>
        <article class="ad-tree__dept">
          <h4>WealthManagement</h4>
          <div class="ad-tree__slot">
            <span>Users</span>
            <div class="ad-tree__chips">
              <span>Sam Whitfield</span>
              <span>Jamie Torres</span>
              <span>Liam Donnelly</span>
            </div>
          </div>
        </article>
        <article class="ad-tree__dept">
          <h4>Operations</h4>
          <div class="ad-tree__slot">
            <span>Users</span>
            <div class="ad-tree__chips">
              <span>Taylor Osei</span>
              <span>Riley Kwan</span>
              <span>Zoe Martin</span>
            </div>
          </div>
        </article>
        <article class="ad-tree__dept">
          <h4>FinanceAccounting</h4>
          <div class="ad-tree__slot">
            <span>Users</span>
            <div class="ad-tree__chips">
              <span>Jordan Ellis</span>
              <span>Omar Haddad</span>
            </div>
          </div>
        </article>
      </div>
    </section>
    <section class="ad-tree__pane ad-tree__pane--access">
      <header class="ad-tree__ou">
        <span class="ad-tree__kind">OU</span>
        <span class="ad-tree__name">AccessLevels</span>
      </header>
      <div class="ad-tree__groups">
        <div class="ad-tree__group">
          <span class="ad-tree__kind ad-tree__kind--group">Group</span>
          <strong>Server Admins</strong>
          <em>Level 2</em>
        </div>
        <div class="ad-tree__group">
          <span class="ad-tree__kind ad-tree__kind--group">Group</span>
          <strong>Helpdesk</strong>
          <em>Level 3</em>
        </div>
      </div>
    </section>
  </div>
</div>

Every account lives in exactly one OU, and the OU records where an account lives, not what it can access. That's why `AccessLevels` sits outside `Departments` on purpose:

<ul>
<li><code>Server Admins</code> and <code>Helpdesk</code> grant access across the whole domain, which is different from belonging to a department</li>
<li>Keeping them in a folder of their own stops you from mistaking a list of privileges for a team</li>
</ul>

OUs also let you hand out control in small pieces. For example, Helpdesk could be allowed to reset passwords only for accounts inside `OU=Users,OU=IT,OU=Departments`, leaving the rest of the domain untouched.

```sort
prompt: Does the account's OU decide this, or its groups?
level: 1
The OU decides: Which Group Policy settings reach the account | Which department folder the account lives in | Whose passwords Helpdesk can reset, when control is delegated there
Its groups decide: Which file shares the account can open | Whether the account holds admin rights
```
