/* Lessons, Day 3: triggers, async Apex, integration. */
(window.LESSONS = window.LESSONS || []).push(
{
  id: "l13", day: 3, domain: "proc", mins: 25, title: "Triggers: events and context",
  summary: "When triggers fire and what data you have inside them.",
  key: [
    "Events: before/after <strong>insert, update, delete</strong>, plus after <strong>undelete</strong>.",
    "<strong>Before</strong>: edit <code>Trigger.new</code> without DML; Id is null on insert. <strong>After</strong>: Ids exist, records read-only.",
    "Triggers process records in <strong>chunks of 200</strong>.",
    "<code>Trigger.newMap</code> is missing in before insert; <code>Trigger.new</code> is missing in delete; <code>Trigger.old</code> is missing in insert and undelete.",
    "Use <code>addError()</code> to reject a record."
  ],
  sections: [
    { h: "Syntax and events", html: `<p>A trigger belongs to one object and lists the events it handles. It runs for any DML on that object from any source: UI, API, Flow, Apex, data loads.</p>`,
      code: `trigger AccountTrigger on Account (before insert, before update, after insert, after update) {
    // Trigger.operationType is an enum: BEFORE_INSERT, AFTER_UPDATE, ...
    if (Trigger.isBefore && Trigger.isInsert) { /* ... */ }
}` },
    { h: "Context variables", html: `
      <table>
        <tr><th>Context</th><th><code>new</code></th><th><code>old</code></th><th><code>newMap</code></th><th><code>oldMap</code></th><th>Edit new?</th></tr>
        <tr><td>before insert</td><td>yes</td><td>no</td><td>no</td><td>no</td><td>yes</td></tr>
        <tr><td>after insert</td><td>yes</td><td>no</td><td>yes</td><td>no</td><td>no</td></tr>
        <tr><td>before update</td><td>yes</td><td>yes</td><td>yes</td><td>yes</td><td>yes</td></tr>
        <tr><td>after update</td><td>yes</td><td>yes</td><td>yes</td><td>yes</td><td>no</td></tr>
        <tr><td>before delete</td><td>no</td><td>yes</td><td>no</td><td>yes</td><td>n/a</td></tr>
        <tr><td>after delete</td><td>no</td><td>yes</td><td>no</td><td>yes</td><td>n/a</td></tr>
        <tr><td>after undelete</td><td>yes</td><td>no</td><td>yes</td><td>no</td><td>no</td></tr>
      </table>
      <p>Others: <code>Trigger.isInsert / isUpdate / isDelete / isUndelete</code>, <code>isBefore / isAfter</code>, <code>Trigger.size</code>, <code>Trigger.operationType</code>, <code>Trigger.isExecuting</code>.</p>` },
    { h: "Before or after?", html: `
      <ul>
        <li><strong>Before</strong>: validate or default fields on the <em>same record</em>. Cheapest: no extra DML.</li>
        <li><strong>After</strong>: you need the record Id, or you create/update <em>related</em> records (children, parents, other objects).</li>
        <li>Detect a field change: compare <code>Trigger.new</code> with <code>Trigger.oldMap.get(rec.Id)</code>.</li>
      </ul>`,
      code: `for (Opportunity o : Trigger.new) {
    Opportunity old = Trigger.oldMap.get(o.Id);
    if (o.StageName != old.StageName && o.StageName == 'Closed Won') {
        // react to the change
    }
}` },
    { h: "Other facts", html: `
      <ul>
        <li>Merge fires delete on the losing records and update on the winner.</li>
        <li>Multiple triggers on one object run in no guaranteed order.</li>
        <li>A trigger can fire other triggers (via DML on other objects), up to a stack depth of 16.</li>
        <li>Triggers must be bulk-safe: they may receive up to 200 records at a time and be re-entered.</li>
      </ul>` }
  ],
  traps: [
    "To create child records that need the parent Id on a new parent, you need an <strong>after insert</strong> trigger.",
    "Trying to modify <code>Trigger.new</code> in an <strong>after</strong> trigger throws an error.",
    "Reading <code>Trigger.newMap</code> in <strong>before insert</strong> gives null (no Ids yet)."
  ]
},
{
  id: "l14", day: 3, domain: "proc", mins: 20, title: "Trigger best practices",
  summary: "Bulkification, the handler pattern and stopping recursion. Where most trigger questions come from.",
  key: [
    "<strong>One trigger per object</strong> that delegates to a handler class.",
    "<strong>Bulkify</strong>: collect Ids in a Set, one query into a Map, one DML on a List.",
    "Guard recursion with a <strong>static variable</strong> in a helper class.",
    "Test with <strong>200 records</strong>. If it passes at 200, it is probably bulk-safe.",
    "Do not hard-code Ids; use custom metadata, labels or queries."
  ],
  sections: [
    { h: "Bulkification", html: `<p>A trigger receives up to 200 records. Anything that runs once per record (query, DML, callout, async enqueue) multiplies by 200 and hits limits. Restructure so work is done once per <em>collection</em>.</p>`,
      code: `trigger ContactTrigger on Contact (after insert) {
    ContactTriggerHandler.afterInsert(Trigger.new);
}

public with sharing class ContactTriggerHandler {
    public static void afterInsert(List<Contact> contacts) {
        Set<Id> accIds = new Set<Id>();
        for (Contact c : contacts) {
            if (c.AccountId != null) accIds.add(c.AccountId);
        }
        // one query
        Map<Id, Account> accs = new Map<Id, Account>(
            [SELECT Id, Contact_Count__c FROM Account WHERE Id IN :accIds]);
        List<Account> toUpdate = new List<Account>();
        for (Contact c : contacts) {
            Account a = accs.get(c.AccountId);
            if (a != null) {
                a.Contact_Count__c = (a.Contact_Count__c == null ? 0 : a.Contact_Count__c) + 1;
                toUpdate.add(a);
            }
        }
        // one DML
        update toUpdate;
    }
}` },
    { h: "Logic-less trigger and handler", html: `
      <p>The trigger only decides <em>which</em> handler method to call. The handler class holds logic, is easier to unit test, can be reused from Batch/Queueable, and is where you put <code>with sharing</code>. Frameworks (e.g. a base <code>TriggerHandler</code> class) add bypass switches and ordering.</p>` },
    { h: "Controlling recursion", html: `
      <p>An update in an after trigger can re-fire the same trigger. Track what has run in a <strong>static</strong> variable: it lives for the whole transaction.</p>`,
      code: `public class TriggerGuard {
    private static Set<Id> processed = new Set<Id>();
    public static Boolean firstRun(Id recordId) {
        return processed.add(recordId);   // false if already present
    }
}` },
    { h: "More rules of thumb", html: `
      <ul>
        <li>Prefer <strong>before</strong> triggers for same-record changes (no DML).</li>
        <li>Use <code>Database.update(list, false)</code> if partial success is acceptable.</li>
        <li>Use Maps for lookups to avoid nested loops (CPU).</li>
        <li>Never put a callout in a trigger directly; call a future/Queueable method (with <code>callout=true</code> or <code>Database.AllowsCallouts</code>) <em>once per transaction</em>, not once per record.</li>
        <li>Consider a custom permission or custom metadata bypass so data loads can skip automation.</li>
        <li>If Flow can do it declaratively, prefer Flow, but do not mix a trigger and a flow doing the same job on one object without a plan.</li>
      </ul>` }
  ],
  traps: [
    "'Add a LIMIT 1 to the SOQL in the loop' or 'wrap it in try/catch' does not fix a query-in-loop. The fix is <strong>move it out and use a Map</strong>.",
    "A static Boolean is the standard recursion guard. An instance variable would be reset.",
    "Multiple triggers on one object is an anti-pattern because their order is undefined."
  ]
},
{
  id: "l15", day: 3, domain: "proc", mins: 20, title: "Asynchronous Apex: future and Queueable",
  summary: "Running work later, with higher limits and without blocking the user.",
  key: [
    "<code>@future</code>: <strong>static void</strong>, primitive parameters only, cannot be chained, no job Id.",
    "<strong>Queueable</strong>: accepts complex types via fields, returns a <strong>job Id</strong>, can <strong>chain</strong> another job.",
    "Both can make callouts when set up for it (<code>callout=true</code> / <code>Database.AllowsCallouts</code>).",
    "Both are good ways to escape <strong>mixed DML</strong>.",
    "Async code gets higher limits (SOQL 200, CPU 60 s, heap 12 MB)."
  ],
  sections: [
    { h: "@future methods", html: `
      <p>The oldest async tool. Methods must be <code>static</code>, return <code>void</code> and take only <strong>primitives or collections of primitives</strong> (you cannot pass an sObject, because the data may have changed by the time it runs: pass Ids and re-query). Add <code>callout=true</code> to allow HTTP callouts. A transaction may enqueue up to 50 future calls. You cannot chain one future method from another.</p>`,
      code: `public class Notifier {
    @future(callout=true)
    public static void sendToApi(Set<Id> accountIds) {
        List<Account> accs = [SELECT Id, Name FROM Account WHERE Id IN :accountIds];
        // callout using accs
    }
}` },
    { h: "Queueable Apex", html: `
      <p>Implement <code>Queueable</code>, put data in member variables (any type, including sObjects), and enqueue with <code>System.enqueueJob()</code>, which returns the job Id. It can enqueue <strong>one</strong> child job from <code>execute</code>, giving you chains for sequential work. Implement <code>Database.AllowsCallouts</code> to make callouts. Up to 50 jobs can be enqueued from one synchronous transaction. You can attach a <strong>Finalizer</strong> for cleanup/retry and add a delay with an enqueue option.</p>`,
      code: `public class ContactSync implements Queueable, Database.AllowsCallouts {
    private List<Contact> contacts;
    public ContactSync(List<Contact> c) { contacts = c; }
    public void execute(QueueableContext ctx) {
        // work with contacts; make callouts
        if (moreWork()) { System.enqueueJob(new ContactSync(nextBatch())); }
    }
}
Id jobId = System.enqueueJob(new ContactSync(myContacts));` },
    { h: "Compare", html: `
      <table>
        <tr><th></th><th>@future</th><th>Queueable</th></tr>
        <tr><td>Parameter types</td><td>Primitives and collections of primitives</td><td>Anything (member variables)</td></tr>
        <tr><td>Returns Id</td><td>No</td><td>Yes (<code>AsyncApexJob</code> Id)</td></tr>
        <tr><td>Chaining</td><td>No</td><td>Yes</td></tr>
        <tr><td>Monitoring</td><td>Limited</td><td>Apex Jobs page, <code>AsyncApexJob</code></td></tr>
        <tr><td>Declaration</td><td>Annotation on a static method</td><td>Class implements <code>Queueable</code></td></tr>
      </table>` }
  ],
  traps: [
    "A future method with an sObject or a custom class parameter does not compile. Pass Ids.",
    "<code>@future</code> methods <strong>cannot return a value</strong>.",
    "Salesforce recommends Queueable over future for new work."
  ]
},
{
  id: "l16", day: 3, domain: "proc", mins: 20, title: "Batch and Schedulable Apex",
  summary: "Processing large volumes in chunks, and running code on a timetable.",
  key: [
    "Batch methods: <strong>start</strong> (returns QueryLocator, up to 50 million rows), <strong>execute</strong> (per chunk), <strong>finish</strong>.",
    "Default scope <strong>200</strong>, max <strong>2,000</strong>. Each execute is its own transaction.",
    "Keep state across chunks with <code>Database.Stateful</code>.",
    "Schedulable: <code>execute(SchedulableContext)</code>, started with <code>System.schedule</code> and a CRON expression.",
    "Up to <strong>5</strong> batch jobs queued/active and <strong>100</strong> scheduled jobs."
  ],
  sections: [
    { h: "Batch Apex", html: `
      <p>Use Batch for data volumes too large for one transaction. <code>start</code> returns a <code>Database.QueryLocator</code> (or an <code>Iterable</code>); the platform slices the result into chunks (scope) and calls <code>execute</code> once per chunk with fresh governor limits; <code>finish</code> runs once at the end (send an email, chain another batch).</p>`,
      code: `public class DedupeBatch implements Database.Batchable<SObject>, Database.Stateful {
    private Integer processed = 0;     // kept across chunks (Stateful)

    public Database.QueryLocator start(Database.BatchableContext bc) {
        return Database.getQueryLocator('SELECT Id, Name FROM Account');
    }
    public void execute(Database.BatchableContext bc, List<Account> scope) {
        // process up to 'scope size' records
        processed += scope.size();
    }
    public void finish(Database.BatchableContext bc) {
        System.debug('Done: ' + processed);
    }
}
// Id jobId = Database.executeBatch(new DedupeBatch(), 100);   // scope 100` },
    { h: "Details worth knowing", html: `
      <ul>
        <li>Without <code>Database.Stateful</code>, member variables reset between chunks.</li>
        <li>Callouts in batch need <code>Database.AllowsCallouts</code>.</li>
        <li>Extra jobs beyond 5 wait in the <strong>Apex Flex Queue</strong> (up to 100 held jobs).</li>
        <li>Monitor with Setup &gt; Apex Jobs or <code>AsyncApexJob</code>. Abort with <code>System.abortJob(jobId)</code>.</li>
        <li>A failed chunk does not roll back earlier chunks.</li>
      </ul>` },
    { h: "Schedulable Apex", html: `
      <p>Implement <code>Schedulable</code> and register it with a CRON string: <em>Seconds Minutes Hours Day_of_month Month Day_of_week [Year]</em>. Use <code>?</code> where you do not care (day-of-month or day-of-week). A scheduled job typically just starts a batch. You can also schedule through Setup > Apex Classes > Schedule Apex.</p>`,
      code: `public class NightlyJob implements Schedulable {
    public void execute(SchedulableContext sc) {
        Database.executeBatch(new DedupeBatch());
    }
}
// every day at 02:00
System.schedule('Nightly dedupe', '0 0 2 * * ?', new NightlyJob());` },
    { h: "Choosing", html: `
      <table>
        <tr><th>Need</th><th>Use</th></tr>
        <tr><td>Small background job, simple</td><td>Queueable (or @future)</td></tr>
        <tr><td>Sequence of dependent jobs</td><td>Queueable chaining</td></tr>
        <tr><td>Thousands to millions of records</td><td>Batch</td></tr>
        <tr><td>Recurring or timed</td><td>Schedulable (often launching Batch)</td></tr>
      </table>` }
  ],
  traps: [
    "<code>start</code> returns a <strong>QueryLocator</strong> to lift the 50,000-row limit. A plain list in start is limited by normal limits.",
    "Without <code>Database.Stateful</code> your counters reset on each <code>execute</code> call.",
    "The maximum scope is <strong>2,000</strong>, the default is 200.",
    "A scheduled job runs as the user who scheduled it."
  ]
},
{
  id: "l17", day: 3, domain: "proc", mins: 20, title: "Callouts, web services and events",
  summary: "Talking to external systems and exposing your own endpoints. Light coverage on the exam but easy marks if you know the rules.",
  key: [
    "Use <strong>Named Credentials</strong> (<code>callout:Name</code>) to store endpoint and authentication safely.",
    "You <strong>cannot make a callout after DML with uncommitted work</strong> in the same transaction.",
    "Callouts are not allowed in tests: use <code>HttpCalloutMock</code>.",
    "Expose REST endpoints with <code>@RestResource</code> and <code>@HttpGet/@HttpPost</code>.",
    "<strong>Platform Events</strong> decouple publishers and subscribers."
  ],
  sections: [
    { h: "Making an HTTP callout", html: `<p>Use <code>Http</code>, <code>HttpRequest</code> and <code>HttpResponse</code>. The endpoint must be allowed by a <strong>Remote Site Setting</strong> or, better, a <strong>Named Credential</strong>, which also handles authentication.</p>`,
      code: `HttpRequest req = new HttpRequest();
req.setEndpoint('callout:My_Named_Credential/v1/items');   // no secrets in code
req.setMethod('GET');
req.setHeader('Accept', 'application/json');
req.setTimeout(30000);                                    // ms, max 120000
HttpResponse res = new Http().send(req);
if (res.getStatusCode() == 200) {
    Map<String, Object> data = (Map<String, Object>) JSON.deserializeUntyped(res.getBody());
}` },
    { h: "Rules to remember", html: `
      <ul>
        <li><strong>100 callouts</strong> per transaction, default timeout 10 s (max 120 s total).</li>
        <li>A callout after uncommitted DML throws: <em>You have uncommitted work pending</em>. Do callouts first, or move DML or the callout to separate transactions.</li>
        <li>Callouts are not allowed in a trigger's synchronous context. Hand off to <code>@future(callout=true)</code> or Queueable.</li>
        <li>JSON: <code>JSON.serialize</code>, <code>JSON.deserialize(str, Type)</code>, <code>JSON.deserializeUntyped</code>, <code>JSONParser</code>.</li>
      </ul>` },
    { h: "Exposing REST services", html: `<p>Annotate a global class with <code>@RestResource(urlMapping='/Orders/*')</code> and methods with <code>@HttpGet</code>, <code>@HttpPost</code>, <code>@HttpPut</code>, <code>@HttpPatch</code>, <code>@HttpDelete</code>. Methods are static. Access is under <code>/services/apexrest/</code>.</p>`,
      code: `@RestResource(urlMapping='/Orders/*')
global with sharing class OrderService {
    @HttpGet
    global static List<Order> getOrders() {
        return [SELECT Id, Status FROM Order LIMIT 20];
    }
}` },
    { h: "Events and other integration tools", html: `
      <ul>
        <li><strong>Platform Events</strong> (<code>MyEvent__e</code>): publish with <code>EventBus.publish()</code>; subscribe with an Apex trigger, flow or CometD client. Publishing is fire-and-forget; ideal for decoupling.</li>
        <li><strong>Change Data Capture</strong>: events for record changes.</li>
        <li><strong>Outbound Messages</strong>, <strong>External Services</strong> (declarative callouts from an OpenAPI spec), <strong>Apex SOAP</strong> (<code>webservice</code> keyword).</li>
      </ul>` }
  ],
  traps: [
    "Callout then DML is fine. <strong>DML then callout</strong> in the same transaction is the error.",
    "Remote Site Settings or a Named Credential are required before any callout works.",
    "Test classes cannot make real callouts. You must supply a mock."
  ]
}
);
