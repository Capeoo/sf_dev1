/* Lessons, Day 1. Section `code` is plain text (escaped at render time). */
(window.LESSONS = window.LESSONS || []).push(
{
  id: "l01", day: 1, domain: "fund", mins: 15, title: "The platform: multitenancy and limits",
  summary: "Why Salesforce works the way it does, and why governor limits shape every line of Apex you write.",
  key: [
    "Many customers (tenants) share one infrastructure, so resources are protected by <strong>governor limits</strong>.",
    "Limits apply <strong>per transaction</strong>. Breaking one throws a <code>LimitException</code> that cannot be caught.",
    "Salesforce is <strong>metadata-driven</strong>: objects, fields, page layouts and code are all stored as metadata.",
    "Use the MVC mindset: objects/fields are the model, Lightning/Visualforce the view, Apex/Flow the controller.",
    "<strong>Clicks before code</strong>: use declarative tools first; write code when they cannot do the job."
  ],
  sections: [
    { h: "What multitenant means", html: `
      <p>Every customer org runs on shared servers and a shared database, separated logically by an Org Id. The platform guarantees that one org cannot slow down its neighbours. It does that with <strong>governor limits</strong>: runtime caps on how many queries, DML statements, CPU seconds and so on one transaction may use.</p>
      <p>A <strong>transaction</strong> is one unit of work from start to commit, for example one trigger invocation chain, one Apex REST call, or one Batch <code>execute</code> chunk. Each transaction gets a fresh set of limits.</p>
      <p>If you exceed a limit, the platform throws <code>System.LimitException</code>. It <strong>cannot</strong> be caught with try/catch, and the whole transaction rolls back.</p>` },
    { h: "Metadata-driven development", html: `
      <p>Everything you build (custom objects, fields, layouts, flows, Apex classes, LWCs) is stored as metadata. The runtime reads that metadata to render pages and run logic. This is why you can change the data model without recompiling anything, and why deployment tools move <em>metadata</em> between orgs.</p>` },
    { h: "Declarative first, then programmatic", html: `
      <p>Salesforce guidance is to solve a requirement with configuration if you can. Declarative tools are faster to build, easier to maintain by admins, and automatically upgraded by Salesforce. Code is for what they cannot do: complex logic, heavy bulk processing, custom UI, complex integrations.</p>
      <ul>
        <li><strong>Declarative:</strong> custom fields, validation rules, formulas, roll-up summaries, Flow, page layouts, permission sets.</li>
        <li><strong>Programmatic:</strong> Apex (classes, triggers), Lightning Web Components, Aura, Visualforce, REST/SOAP services.</li>
      </ul>` },
    { h: "MVC on the platform", html: `
      <table><tr><th>MVC role</th><th>Salesforce</th></tr>
      <tr><td>Model</td><td>Objects, fields, relationships (the schema)</td></tr>
      <tr><td>View</td><td>Lightning Web Components, Aura, Visualforce, page layouts</td></tr>
      <tr><td>Controller</td><td>Apex classes and triggers, Flow, standard controllers</td></tr></table>` },
    { h: "Release cadence", html: `<p>Salesforce ships three major releases a year (Spring, Summer, Winter). Apex and API versions are tied to releases, and existing code keeps running on the API version it was saved with.</p>` }
  ],
  traps: [
    "Governor limits are <strong>per transaction</strong>, not per user, not per day. (API request limits are a separate, rolling 24-hour limit.)",
    "A <code>LimitException</code> is not catchable. A question offering 'wrap it in try/catch' as the fix is wrong.",
    "When both a declarative and a code option fit, 'declarative first' is usually the expected answer."
  ]
},
{
  id: "l02", day: 1, domain: "fund", mins: 20, title: "Objects, fields and relationships",
  summary: "The data model: object types, field types, and the relationship types that questions love to compare.",
  key: [
    "Custom objects and fields end in <code>__c</code>; custom relationship names end in <code>__r</code> when you traverse them in SOQL.",
    "<strong>Master-detail</strong>: cascade delete, inherited owner/sharing, enables roll-up summary, max 2 per object.",
    "<strong>Lookup</strong>: optional, independent child; no roll-ups (without code/Flow).",
    "<strong>Many-to-many</strong> = a junction object with two master-detail fields.",
    "<strong>External IDs</strong> support upsert and are indexed."
  ],
  sections: [
    { h: "Objects and fields", html: `
      <p><strong>Standard objects</strong> ship with Salesforce (Account, Contact, Opportunity, Lead, Case). <strong>Custom objects</strong> you create end with <code>__c</code>, as do their custom fields. Useful field types: Text, Picklist (and multi-select picklist), Number, Currency, Date, Checkbox, Formula, Auto Number, Roll-up Summary, Geolocation, Email, Phone, URL.</p>
      <ul>
        <li><strong>Formula fields</strong> are calculated on read, read-only, not stored.</li>
        <li><strong>Roll-up summary fields</strong> aggregate child records (COUNT, SUM, MIN, MAX) onto the <em>master</em>.</li>
        <li><strong>External ID</strong> fields hold the key from another system. They are indexed and used by upsert and data loads.</li>
        <li><strong>Record types</strong> let different users see different picklist values, page layouts and business processes on the same object.</li>
      </ul>` },
    { h: "Relationship types", html: `
      <table>
        <tr><th></th><th>Lookup</th><th>Master-detail</th></tr>
        <tr><td>Parent required?</td><td>No (can be optional)</td><td>Yes</td></tr>
        <tr><td>Delete the parent</td><td>Children remain (field cleared) unless you restrict the delete</td><td>Children are deleted (cascade)</td></tr>
        <tr><td>Child owner</td><td>Its own</td><td>Inherited from the master (no Owner field)</td></tr>
        <tr><td>Sharing</td><td>Own sharing</td><td>Controlled by the master</td></tr>
        <tr><td>Roll-up summary on parent</td><td>No</td><td>Yes</td></tr>
        <tr><td>Limit per object</td><td>&ndash;</td><td>2 master-detail fields</td></tr>
      </table>
      <ul>
        <li><strong>Many-to-many:</strong> a <em>junction object</em> with two master-detail relationships (the first one you create is the primary and decides the look and feel).</li>
        <li><strong>Hierarchical:</strong> a special lookup from an object to itself, available on User.</li>
        <li><strong>Self-relationship:</strong> a lookup to the same custom object (e.g. parent task).</li>
        <li><strong>External lookup</strong> and <strong>indirect lookup</strong> link to external objects.</li>
      </ul>` },
    { h: "Relationship names in code", html: `
      <p>Standard relationships use the field name without Id (<code>Contact.Account</code>) and plural child names (<code>Account.Contacts</code>). For custom relationship fields, replace <code>__c</code> with <code>__r</code> to traverse to the parent, and use the plural <em>child relationship name</em> (usually ending <code>__r</code>) to go down.</p>`,
      code: `// child to parent (traverse the lookup with __r)
SELECT Name, Account__r.Name FROM Invoice__c

// parent to child (subquery uses the child relationship name)
SELECT Name, (SELECT Name FROM Invoices__r) FROM Account` },
    { h: "Schema tools", html: `<p><strong>Schema Builder</strong> is a drag-and-drop view of objects and relationships. <strong>Object Manager</strong> in Setup is where you edit fields, layouts, record types, validation rules and triggers for one object.</p>` }
  ],
  traps: [
    "Roll-up summary fields need <strong>master-detail</strong>. For a lookup, the answer is Flow or Apex.",
    "A detail record in master-detail has <strong>no Owner field</strong>: it inherits from the master.",
    "Many-to-many is <em>two master-detail</em>, not two lookups.",
    "Custom relationship traversal uses <code>__r</code>, but the raw ID field is <code>__c</code>."
  ]
},
{
  id: "l03", day: 1, domain: "fund", mins: 20, title: "Declarative automation and when to code",
  summary: "Flow, validation rules and formulas: what you can do without Apex, and how Flow and Apex work together.",
  key: [
    "<strong>Record-triggered Flow</strong> is the strategic automation tool. Workflow Rules and Process Builder are legacy.",
    "<strong>Before-save</strong> flows update the triggering record fast (no DML); <strong>after-save</strong> flows can create or update related records.",
    "A <strong>validation rule</strong> blocks a save when its formula evaluates to <code>true</code>.",
    "Flow can call Apex through an <code>@InvocableMethod</code>; Apex can start flows too.",
    "Choose code for complex logic, heavy volumes, custom integration or custom UI."
  ],
  sections: [
    { h: "Flow types", html: `
      <ul>
        <li><strong>Record-triggered flow</strong>: runs when a record is created, updated or deleted. Choose <em>before save</em> (fast field updates on the same record, no extra DML) or <em>after save</em> (create/update related records, send emails, call Apex, make callouts).</li>
        <li><strong>Screen flow</strong>: guided UI for users.</li>
        <li><strong>Autolaunched flow</strong>: no UI; called from Apex, other flows, REST, buttons.</li>
        <li><strong>Scheduled-triggered flow</strong>: runs on a schedule against a batch of records.</li>
        <li><strong>Platform event-triggered flow</strong>: reacts to platform events.</li>
      </ul>
      <p>Salesforce has retired new creation of Workflow Rules and Process Builder in favour of Flow, so expect questions to treat Flow as the modern answer.</p>` },
    { h: "Validation rules, formulas, approvals", html: `
      <ul>
        <li><strong>Validation rule:</strong> a formula that returns <code>true</code> when the data is <em>invalid</em>; it shows an error message and blocks the save.</li>
        <li><strong>Formula field:</strong> a calculated read-only value, including cross-object references to parent fields.</li>
        <li><strong>Approval process:</strong> routes a record to approvers with steps, entry criteria and actions.</li>
        <li><strong>Duplicate and matching rules:</strong> detect or block duplicates.</li>
      </ul>` },
    { h: "Flow and Apex together", html: `
      <p>Expose an Apex method to Flow with <code>@InvocableMethod</code>. It must be <code>static</code>, takes a <em>List</em> of inputs and returns a List, so it is bulk-safe by design.</p>`,
      code: `public with sharing class SendWelcome {
    @InvocableMethod(label='Send welcome' description='Sends a welcome email')
    public static void run(List<Id> contactIds) {
        // bulk logic here
    }
}` },
    { h: "Choosing the tool", html: `
      <table>
        <tr><th>Need</th><th>Reach for</th></tr>
        <tr><td>Set a field when another field changes</td><td>Before-save record-triggered flow</td></tr>
        <tr><td>Block bad data</td><td>Validation rule</td></tr>
        <tr><td>Create related records, notify</td><td>After-save flow</td></tr>
        <tr><td>Complex algorithm, huge volumes, callouts with custom handling</td><td>Apex (trigger, Queueable, Batch)</td></tr>
        <tr><td>Custom UI beyond standard components</td><td>Lightning Web Component</td></tr>
      </table>` }
  ],
  traps: [
    "A validation rule fires when the formula is <strong>true</strong>, not false.",
    "An invocable method takes a <strong>List</strong>. If the option shows a single-record parameter, it is wrong.",
    "Before-save flows do not need DML to change the triggering record. After-save is for <em>related</em> records."
  ]
},
{
  id: "l04", day: 1, domain: "fund", mins: 25, title: "The security model",
  summary: "Four layers of access (org, object, field, record) and how Apex fits in, including the sharing-keyword and CRUD/FLS confusion.",
  key: [
    "Layers: <strong>org</strong> (login, IP) → <strong>object</strong> (CRUD) → <strong>field</strong> (FLS) → <strong>record</strong> (sharing).",
    "<strong>OWD</strong> is the baseline. Role hierarchy, sharing rules, manual sharing and teams only <strong>open</strong> access.",
    "Apex runs in <strong>system mode</strong>: CRUD and FLS are <em>not</em> enforced unless you ask.",
    "<code>with sharing</code> enforces <strong>record sharing only</strong>.",
    "Enforce CRUD/FLS with <code>WITH USER_MODE</code>, <code>WITH SECURITY_ENFORCED</code>, <code>stripInaccessible</code> or <code>isAccessible()</code>."
  ],
  sections: [
    { h: "Object and field access", html: `
      <p><strong>Profiles</strong> and <strong>permission sets</strong> grant object permissions (Create, Read, Edit, Delete, View All, Modify All) and field-level security (read, edit). Each user has exactly one profile and any number of permission sets (or permission set groups). Best practice: keep profiles minimal, extend with permission sets.</p>
      <ul><li><strong>View All / Modify All</strong> on an object override sharing for that object.</li><li><strong>View All Data / Modify All Data</strong> do so for every object.</li></ul>` },
    { h: "Record access", html: `
      <p>Start with <strong>Organization-Wide Defaults (OWD)</strong> for each object: <em>Private</em>, <em>Public Read Only</em>, <em>Public Read/Write</em>, or <em>Controlled by Parent</em>. OWD is the most restrictive baseline. Then <strong>open up</strong> access with:</p>
      <ol>
        <li><strong>Role hierarchy</strong>: managers see records of their reports (can be switched off per object for custom objects).</li>
        <li><strong>Sharing rules</strong>: owner-based or criteria-based rules that share with roles, groups or territories.</li>
        <li><strong>Manual sharing</strong>: a record owner shares one record with a user or group.</li>
        <li><strong>Teams</strong> (account, opportunity, case) and <strong>territories</strong>.</li>
        <li><strong>Apex managed sharing</strong>: Apex inserts rows into the <code>__Share</code> object for a custom object.</li>
      </ol>
      <p>You can never use these to <em>restrict</em> access below OWD.</p>` },
    { h: "Security inside Apex", html: `
      <p>Apex code runs in <strong>system mode</strong> by default: it can read and write records and fields regardless of the user's permissions. The sharing keyword on a class only controls <em>record-level</em> sharing:</p>
      <ul>
        <li><code>with sharing</code>: respect the running user's sharing rules.</li>
        <li><code>without sharing</code>: ignore them.</li>
        <li><code>inherited sharing</code>: take the caller's mode (and default to <code>with sharing</code> when it is the entry point).</li>
        <li><strong>No keyword:</strong> behaves like the caller when invoked from another class, but is insecure as an entry point. Always declare one.</li>
      </ul>
      <p>To enforce CRUD and field-level security:</p>`,
      code: `// 1. Query in user mode (fails if the user cannot read a field)
List<Account> a1 = [SELECT Id, Name FROM Account WITH USER_MODE];

// 2. Older equivalent that throws on inaccessible fields
List<Account> a2 = [SELECT Id, Name FROM Account WITH SECURITY_ENFORCED];

// 3. DML in user mode
Database.insert(new Account(Name = 'X'), AccessLevel.USER_MODE);

// 4. Silently strip fields the user cannot read
SObjectAccessDecision d = Security.stripInaccessible(AccessType.READABLE, records);
List<SObject> safe = d.getRecords();

// 5. Manual checks
if (Schema.sObjectType.Account.isAccessible()) { /* ... */ }` },
    { h: "Injection and output safety", html: `
      <ul>
        <li><strong>SOQL injection:</strong> use bind variables (<code>:var</code>); for dynamic SOQL use <code>String.escapeSingleQuotes()</code>.</li>
        <li><strong>XSS in Visualforce:</strong> use <code>JSENCODE</code>, <code>HTMLENCODE</code> and <code>URLENCODE</code>.</li>
      </ul>` }
  ],
  traps: [
    "<code>with sharing</code> does <strong>not</strong> enforce CRUD or FLS. This is the most-tested trap in the whole exam.",
    "Sharing rules, role hierarchy and manual shares can only <strong>grant</strong> access; only OWD (and profiles) restrict.",
    "Apex runs in system mode. 'The user cannot see the field, so the query will fail' is false unless USER_MODE or SECURITY_ENFORCED is used.",
    "Aura/LWC Lightning Data Service enforces CRUD/FLS for you; plain Apex does not."
  ]
},
{
  id: "l05", day: 1, domain: "proc", mins: 15, title: "Order of execution",
  summary: "What happens, in order, when a record is saved. Essential for any trigger/flow/validation question.",
  key: [
    "System validation → <strong>before-save flows</strong> → <strong>before triggers</strong> → custom validation → save (uncommitted) → <strong>after triggers</strong> → ... → <strong>after-save flows</strong> → commit.",
    "Before triggers see the data before validation rules run, so they can fix values.",
    "A workflow field update re-fires before/after update triggers <strong>once</strong>.",
    "Nothing is committed until the end, so any failure rolls everything back."
  ],
  sections: [
    { h: "The sequence", html: `
      <ol>
        <li>Load the original record (or initialise for an insert). New values overwrite.</li>
        <li>System validation: required fields, field formats, field lengths.</li>
        <li><strong>Before-save record-triggered flows.</strong></li>
        <li><strong>Before triggers.</strong></li>
        <li>System validation again, then <strong>custom validation rules</strong>.</li>
        <li><strong>Duplicate rules.</strong></li>
        <li>The record is saved to the database, <em>but not yet committed</em>.</li>
        <li><strong>After triggers.</strong></li>
        <li>Assignment rules, auto-response rules, then <strong>workflow rules</strong>. If a workflow field update changes the record, before and after update triggers fire again once.</li>
        <li>Escalation rules, then <strong>after-save record-triggered flows</strong> (and legacy processes).</li>
        <li>Roll-up summary and cross-object updates: the parent record goes through its own save procedure.</li>
        <li>Criteria-based sharing evaluation, then <strong>commit</strong>.</li>
        <li>Post-commit logic: emails, async Apex jobs (queued).</li>
      </ol>` },
    { h: "What follows from it", html: `
      <ul>
        <li>You can set field values on <code>Trigger.new</code> in a <em>before</em> trigger with no DML, because the save has not happened yet.</li>
        <li>In an <em>after</em> trigger the record has an Id but is read-only. Updating <em>the same record</em> needs DML and can re-fire triggers (recursion risk).</li>
        <li>If any step throws an unhandled error, the <strong>entire transaction rolls back</strong>, including earlier triggers' work.</li>
        <li>Multiple triggers on one object run in an <strong>undefined order</strong>, which is why you use one trigger per object.</li>
      </ul>` }
  ],
  traps: [
    "Validation rules run <strong>after</strong> before-triggers (and before-save flows), so triggers can correct a value that would otherwise fail validation.",
    "After-save flows and after triggers both run after the save, and the commit is last.",
    "The field-update re-fire happens <strong>once</strong>, not repeatedly."
  ]
},
{
  id: "l06", day: 1, domain: "fund", mins: 15, title: "Configuration data and data tools",
  summary: "Custom settings, custom metadata, custom labels and the data loading tools.",
  key: [
    "<strong>Custom Metadata Types</strong> (<code>__mdt</code>): deployable config <em>records</em>, packageable.",
    "<strong>Custom Settings</strong>: cached config data (list or hierarchy), data not deployed with metadata.",
    "<strong>Custom Labels</strong>: translatable text used in Apex, VF and LWC.",
    "<strong>Data Import Wizard</strong> (smaller, UI) vs <strong>Data Loader</strong> (large volumes, CLI, delete/export)."
  ],
  sections: [
    { h: "Where to keep configuration", html: `
      <table>
        <tr><th></th><th>Custom Metadata Type</th><th>Custom Setting</th></tr>
        <tr><td>Records deploy as metadata</td><td>Yes</td><td>No (data)</td></tr>
        <tr><td>Packageable with records</td><td>Yes</td><td>Definition only</td></tr>
        <tr><td>Accessible in Apex</td><td>SOQL on <code>Type__mdt</code>, or <code>getAll()</code>/<code>getInstance()</code></td><td><code>Setting__c.getInstance()</code>, <code>getAll()</code></td></tr>
        <tr><td>Per-user / per-profile values</td><td>No</td><td>Yes (hierarchy settings)</td></tr>
        <tr><td>Use in formulas / validation</td><td>Yes</td><td>Yes (hierarchy)</td></tr>
      </table>
      <p><strong>Custom labels</strong> hold text that can be translated and referenced as <code>System.Label.My_Label</code> in Apex, <code>{!$Label.c.My_Label}</code> in Visualforce, and <code>@salesforce/label/c.My_Label</code> in LWC.</p>` },
    { h: "Loading and moving data", html: `
      <ul>
        <li><strong>Data Import Wizard</strong>: browser wizard for common objects, up to 50,000 records, supports duplicate matching.</li>
        <li><strong>Data Loader</strong>: client app for large volumes (millions of rows), supports insert, update, upsert, delete, hard delete and export. Uses the SOAP or Bulk API. Can be scripted.</li>
        <li><strong>Data Export service</strong>: scheduled full backups as CSV.</li>
        <li><strong>Workbench</strong> and APIs (REST, SOAP, Bulk) for developer-style access.</li>
        <li>Use an <strong>External ID</strong> to upsert and to relate records without looking up Salesforce Ids.</li>
      </ul>` }
  ],
  traps: [
    "Need config <em>records</em> that move with a deployment? <strong>Custom Metadata Types</strong>, not custom settings.",
    "Need per-user or per-profile values? A <strong>hierarchy custom setting</strong>.",
    "Large volumes or deletes: <strong>Data Loader</strong>, not the Import Wizard."
  ]
}
);
