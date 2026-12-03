/* Lessons, Day 2: Apex core. */
(window.LESSONS = window.LESSONS || []).push(
{
  id: "l07", day: 2, domain: "proc", mins: 25, title: "Apex language basics",
  summary: "Types, control flow, classes, interfaces and modifiers. You know OOP already, so this lesson highlights what differs from Java.",
  key: [
    "Apex is Java-like, strongly typed, <strong>case-insensitive</strong> and runs only on the platform.",
    "Use <code>Decimal</code> for money, <code>Integer</code> is 32-bit, <code>Long</code> is 64-bit; <code>Id</code> is a typed record Id.",
    "Default access is <code>private</code>. Use <code>global</code> only for packages/web services.",
    "Static variables live for <strong>one transaction</strong>, not across users or requests.",
    "Safe navigation <code>?.</code> and null coalescing <code>??</code> avoid null checks."
  ],
  sections: [
    { h: "Types and variables", html: `
      <p>Primitive types: <code>Boolean, Integer, Long, Double, Decimal, String, Date, Datetime, Time, Id, Blob, Object</code>. Everything defaults to <code>null</code> (including Boolean and Integer), so initialise or null-check. Strings are case-insensitive for <code>==</code> but case-sensitive for <code>.equals()</code> and Set/Map keys.</p>
      <p>Use <code>final</code> for constants. Use <code>enum</code> for fixed sets. <code>sObject</code> types (<code>Account</code>, <code>Invoice__c</code>) are first-class types.</p>`,
      code: `Decimal price = 19.99;
Integer qty = 3;
Decimal total = price * qty;          // 59.97
String name = null;
String safe = name ?? 'Unknown';      // null coalescing
Integer len = name?.length();         // safe navigation: null, not an error
final Integer MAX = 200;` },
    { h: "Control flow", html: `
      <p><code>if / else</code>, <code>switch on</code> (sObject type, enum, string, integer, Id), and three loops: classic <code>for</code>, for-each, and the <strong>SOQL for loop</strong>. <code>break</code> and <code>continue</code> work as in Java.</p>`,
      code: `switch on opp.StageName {
    when 'Closed Won' { /* ... */ }
    when 'Closed Lost', 'On Hold' { /* ... */ }
    when else { /* ... */ }
}
for (Account a : [SELECT Id FROM Account]) { }   // SOQL for loop` },
    { h: "Classes, interfaces, inheritance", html: `
      <ul>
        <li>Access: <code>private</code> (default), <code>protected</code>, <code>public</code>, <code>global</code>.</li>
        <li><code>virtual</code> allows extension, <code>abstract</code> requires subclasses to implement, <code>override</code> replaces a parent method.</li>
        <li>A class can <code>extend</code> one class and <code>implements</code> many interfaces.</li>
        <li>Properties: <code>public String name { get; set; }</code>.</li>
        <li><strong>Static</strong> members belong to the class; static variables persist for the duration of the transaction only.</li>
        <li>Inner classes are allowed (one level). Instance <code>this</code>, parent <code>super</code>.</li>
        <li>Apex is single-threaded per transaction and has no multithreading.</li>
      </ul>`,
      code: `public virtual class Shape {
    public virtual Decimal area() { return 0; }
}
public class Square extends Shape {
    private Decimal side;
    public Square(Decimal s) { side = s; }
    public override Decimal area() { return side * side; }
}` },
    { h: "Where Apex runs", html: `<p>Triggers, classes called from Flow, LWC/Aura (<code>@AuraEnabled</code>), Visualforce controllers, REST/SOAP web services, Batch/Queueable/Schedulable, anonymous Apex in Developer Console, and test classes. Each entry point starts a transaction with its own limits.</p>` }
  ],
  traps: [
    "Apex identifiers and keywords are <strong>case-insensitive</strong>; <code>Set&lt;String&gt;</code> and <code>String.equals</code> are not.",
    "A Boolean field or variable that was never set is <code>null</code>, not <code>false</code>.",
    "Static variables reset at the start of each transaction. They do not persist between requests, so do not use them as a cache across users."
  ]
},
{
  id: "l08", day: 2, domain: "proc", mins: 20, title: "Collections and sObjects",
  summary: "List, Set and Map, plus the generic sObject and dynamic access. The raw material for bulk-safe code.",
  key: [
    "<strong>List</strong> = ordered with duplicates, <strong>Set</strong> = unique and unordered, <strong>Map</strong> = key to value.",
    "<code>Map.get</code> on a missing key returns <code>null</code> (no exception).",
    "<code>new Map&lt;Id, Account&gt;([SELECT ...])</code> builds an Id-keyed map in one step.",
    "An sObject in memory is not saved until you run DML. After <code>insert</code>, its Id is populated.",
    "Reading a field you did not query throws <code>SObjectException</code>."
  ],
  sections: [
    { h: "The three collections", html: `
      <ul>
        <li><strong>List&lt;T&gt;</strong>: index from 0, <code>add</code>, <code>get</code>, <code>size</code>, <code>isEmpty</code>, <code>sort</code> (use <code>Comparable</code> for custom types). Array syntax <code>list[0]</code> also works.</li>
        <li><strong>Set&lt;T&gt;</strong>: no duplicates, no order. <code>add</code>, <code>contains</code>, <code>remove</code>, <code>addAll</code>, <code>retainAll</code>. Ideal for collecting Ids to use in a query.</li>
        <li><strong>Map&lt;K,V&gt;</strong>: <code>put</code>, <code>get</code>, <code>containsKey</code>, <code>keySet</code>, <code>values</code>. A <code>Map&lt;Id, SObject&gt;</code> can be built straight from a query or list.</li>
      </ul>`,
      code: `Set<Id> accIds = new Set<Id>();
for (Contact c : contacts) { accIds.add(c.AccountId); }

Map<Id, Account> accs = new Map<Id, Account>(
    [SELECT Id, Name FROM Account WHERE Id IN :accIds]);

// Group child records by parent
Map<Id, List<Contact>> byAcc = new Map<Id, List<Contact>>();
for (Contact c : contacts) {
    if (!byAcc.containsKey(c.AccountId)) {
        byAcc.put(c.AccountId, new List<Contact>());
    }
    byAcc.get(c.AccountId).add(c);
}` },
    { h: "sObjects", html: `
      <p>Every object is an <code>sObject</code>. You can use the specific type or the generic one, and set fields with dot notation or <code>put</code>/<code>get</code>.</p>`,
      code: `Account a = new Account(Name = 'Acme');
insert a;                        // a.Id is now populated

SObject s = a;
String n = (String) s.get('Name');
s.put('Description', 'Dynamic');

Contact c = [SELECT Id, Account.Name FROM Contact LIMIT 1];
String parentName = c.Account?.Name;     // relationship traversal` },
    { h: "Dynamic Apex and describe (awareness level)", html: `
      <p>Schema describe lets you inspect objects and fields at runtime: <code>Account.SObjectType.getDescribe()</code>, <code>Schema.getGlobalDescribe()</code> (expensive), <code>Account.Name.getDescribe()</code>. Dynamic instantiation: <code>Type.forName('MyClass').newInstance()</code>. Use these for generic frameworks, not everyday code.</p>` }
  ],
  traps: [
    "Querying <code>SELECT Id FROM Account</code> then reading <code>acc.Name</code> throws <code>SObjectException</code>, not null.",
    "Sets of Strings are case-sensitive. 'abc' and 'ABC' are different members.",
    "<code>Map.get</code> returns null for a missing key. Check <code>containsKey</code> when null is a valid value."
  ]
},
{
  id: "l09", day: 2, domain: "proc", mins: 25, title: "SOQL in depth",
  summary: "Filtering, relationship queries, aggregates and the patterns questions test most.",
  key: [
    "<strong>Parent-to-child</strong> = subquery on the plural child relationship name. <strong>Child-to-parent</strong> = dot notation.",
    "Bind variables use a colon (<code>:ids</code>) and are the safe way to filter.",
    "Aggregates return <code>AggregateResult</code>; use aliases and <code>getValue</code>/<code>get</code>.",
    "Max <strong>50,000 rows</strong> and <strong>100 queries</strong> per synchronous transaction.",
    "A query assigned to a single sObject needs exactly one row, or it throws <code>QueryException</code>."
  ],
  sections: [
    { h: "Anatomy", html: `
      <p><code>SELECT fields FROM Object [WHERE ...] [WITH USER_MODE] [GROUP BY ...] [HAVING ...] [ORDER BY ... ASC|DESC] [LIMIT n] [OFFSET n] [FOR UPDATE]</code></p>
      <ul>
        <li>Operators: <code>= != &lt; &gt; &lt;= &gt;= LIKE IN NOT IN INCLUDES EXCLUDES</code> (the last two for multi-select picklists). <code>LIKE</code> uses <code>%</code> and <code>_</code>.</li>
        <li>Date literals: <code>TODAY</code>, <code>YESTERDAY</code>, <code>THIS_MONTH</code>, <code>LAST_N_DAYS:30</code>, <code>NEXT_WEEK</code>.</li>
        <li><code>FOR UPDATE</code> locks the rows for the transaction. <code>ALL ROWS</code> includes deleted records and archived activities.</li>
        <li><code>Database.countQuery</code> and <code>SELECT COUNT() FROM ...</code> return a count without loading records.</li>
      </ul>` },
    { h: "Relationship queries", html: `<p>Four shapes to recognise at a glance:</p>`,
      code: `// child to parent: dot notation, up to 5 levels
SELECT Id, LastName, Account.Name, Account.Owner.Name FROM Contact

// parent to child: subquery on the child relationship name
SELECT Id, Name, (SELECT LastName FROM Contacts) FROM Account

// semi-join: parents that have children
SELECT Id FROM Account WHERE Id IN (SELECT AccountId FROM Opportunity)

// anti-join: parents with no children
SELECT Id FROM Account WHERE Id NOT IN (SELECT AccountId FROM Opportunity)` },
    { h: "Aggregates and grouping", html: `<p>Functions: <code>COUNT, COUNT_DISTINCT, SUM, AVG, MIN, MAX</code>. Fields not in an aggregate must be in <code>GROUP BY</code>. Filter groups with <code>HAVING</code>, rows with <code>WHERE</code>.</p>`,
      code: `AggregateResult[] rows = [
    SELECT AccountId a, COUNT(Id) c, SUM(Amount) s
    FROM Opportunity GROUP BY AccountId HAVING COUNT(Id) > 1];
for (AggregateResult r : rows) {
    Id acc = (Id) r.get('a');
    Integer n = (Integer) r.get('c');
    Decimal total = (Decimal) r.get('s');
}` },
    { h: "Using results", html: `
      <ul>
        <li><strong>Bind variables:</strong> <code>WHERE Id IN :idSet</code>, <code>WHERE Name = :nameVar</code>, bind to a Set or List.</li>
        <li><strong>SOQL for loops</strong> pull records in chunks of 200, reducing heap use: <code>for (Account a : [SELECT ...])</code>.</li>
        <li><strong>Single record:</strong> <code>Account a = [SELECT Id FROM Account WHERE Id = :id];</code> throws <code>QueryException</code> for 0 or 2+ rows. Safer to use a List and check <code>isEmpty()</code>.</li>
        <li><strong>Selective queries</strong> use indexed fields (Id, Name, OwnerId, CreatedDate, lookup and master-detail fields, External IDs, unique fields). Non-selective filters on large tables fail in triggers.</li>
      </ul>` }
  ],
  traps: [
    "<code>(SELECT LastName FROM Contact)</code> is wrong in a subquery. Use the <strong>plural relationship name</strong> <code>Contacts</code>.",
    "SOQL returns <code>List&lt;sObject&gt;</code> (or a single sObject). SOSL returns <code>List&lt;List&lt;sObject&gt;&gt;</code>.",
    "<code>WHERE</code> filters rows, <code>HAVING</code> filters groups after aggregation.",
    "A SOQL for loop does <strong>not</strong> lift the 50,000-row limit."
  ]
},
{
  id: "l10", day: 2, domain: "proc", mins: 15, title: "SOSL and dynamic SOQL",
  summary: "Text search across objects, and building queries from strings safely.",
  key: [
    "SOSL searches many objects and fields for text and returns <code>List&lt;List&lt;SObject&gt;&gt;</code>.",
    "Use SOSL for keyword search across objects; SOQL to filter by exact field values.",
    "Dynamic SOQL uses <code>Database.query()</code>. Protect it with bind variables or <code>escapeSingleQuotes</code>.",
    "<strong>20 SOSL queries</strong> per transaction."
  ],
  sections: [
    { h: "SOSL", html: `
      <p>Syntax: <code>FIND 'term' IN ALL FIELDS RETURNING Object(fields WHERE ...), Object2(...) LIMIT n</code>. Search groups: <code>ALL FIELDS</code>, <code>NAME FIELDS</code>, <code>EMAIL FIELDS</code>, <code>PHONE FIELDS</code>, <code>SIDEBAR FIELDS</code>. Wildcards: <code>*</code> (any characters) and <code>?</code> (one character). Search is case-insensitive.</p>`,
      code: `List<List<SObject>> res = [FIND 'Acme*' IN NAME FIELDS
    RETURNING Account(Id, Name), Contact(Id, LastName)];
List<Account> accs = (List<Account>) res[0];   // order matches RETURNING
List<Contact> cons = (List<Contact>) res[1];` },
    { h: "Dynamic SOQL", html: `
      <p>Build the query as a String and run <code>Database.query(str)</code>. Use it when object or field names are not known until runtime.</p>`,
      code: `String name = userInput;
// BEST: bind variable (works with Database.query for locals)
List<Account> a = Database.query('SELECT Id FROM Account WHERE Name = :name');

// If you must concatenate, escape the value
String safe = String.escapeSingleQuotes(userInput);
String q = 'SELECT Id FROM Account WHERE Name = \\'' + safe + '\\'';

// Newer, explicit binds and user mode
Map<String, Object> binds = new Map<String, Object>{ 'n' => name };
List<Account> b = Database.queryWithBinds(
    'SELECT Id FROM Account WHERE Name = :n', binds, AccessLevel.USER_MODE);` },
    { h: "SOSL or SOQL?", html: `
      <table>
        <tr><th>Use SOQL when</th><th>Use SOSL when</th></tr>
        <tr><td>You know the object and need to filter by field values</td><td>You search for a word across multiple objects and fields</td></tr>
        <tr><td>You need relationships, aggregates, GROUP BY</td><td>You want search-engine style matching (wildcards, fuzzy)</td></tr>
        <tr><td>You need up to 50,000 rows</td><td>You need a small ranked set (each list capped at 2,000)</td></tr>
      </table>` }
  ],
  traps: [
    "SOSL result is a list of <strong>lists</strong>, ordered as in the <code>RETURNING</code> clause.",
    "String concatenation of user input into SOQL is the injection risk. Bind variables or <code>escapeSingleQuotes</code> are the fix."
  ]
},
{
  id: "l11", day: 2, domain: "proc", mins: 25, title: "DML and the Database class",
  summary: "Saving data: statements vs Database methods, upsert, partial success, savepoints and locking.",
  key: [
    "DML statements are <strong>all-or-nothing</strong>; <code>Database.xxx(records, false)</code> allows <strong>partial success</strong>.",
    "<code>upsert</code> matches on <strong>Id or an External ID</strong>.",
    "Limits: <strong>150</strong> DML statements and <strong>10,000</strong> rows per transaction. DML goes outside loops.",
    "<strong>Mixed DML</strong> (setup + non-setup objects) in one transaction is not allowed.",
    "Deleted records go to the Recycle Bin and can be <code>undelete</code>d."
  ],
  sections: [
    { h: "Statements and Database methods", html: `
      <p>DML operations: <code>insert, update, upsert, delete, undelete, merge</code>. The statement form throws a <code>DmlException</code> on any failure and rolls back the whole call. The <code>Database</code> class gives you control with an <code>allOrNone</code> flag and returns result objects.</p>`,
      code: `Database.SaveResult[] results = Database.insert(accounts, false);
for (Integer i = 0; i < results.size(); i++) {
    if (!results[i].isSuccess()) {
        for (Database.Error err : results[i].getErrors()) {
            System.debug(accounts[i].Name + ': ' + err.getMessage());
        }
    }
}` },
    { h: "Upsert, merge, relationships", html: `
      <ul>
        <li><strong>upsert</strong> inserts or updates by record Id or by an External ID field: <code>upsert recs Account.External_Id__c;</code> <code>UpsertResult.isCreated()</code> tells you which.</li>
        <li><strong>merge</strong> combines up to three records of the same type into one master.</li>
        <li>Insert parents first, then children using the parent's new Id. Or relate by External ID without a query: <code>new Contact(Account = new Account(External_Id__c = 'A1'))</code>.</li>
      </ul>` },
    { h: "Savepoints, locking, mixed DML", html: `
      <ul>
        <li><code>Savepoint sp = Database.setSavepoint(); ... Database.rollback(sp);</code> undoes DML since the savepoint (each counts toward limits).</li>
        <li><code>SELECT ... FOR UPDATE</code> locks rows; concurrent updates can fail with <code>UNABLE_TO_LOCK_ROW</code>.</li>
        <li><strong>Mixed DML:</strong> setup objects (User, Group, PermissionSet, etc.) and non-setup objects (Account, Contact, custom) cannot be changed in the same transaction. Fix: split into an <code>@future</code> or Queueable job. In tests, wrap one side in <code>System.runAs</code>.</li>
        <li>Deleted records stay in the Recycle Bin (15 days); <code>undelete</code> restores them.</li>
      </ul>` },
    { h: "DML and triggers", html: `<ul>
        <li>Bulk-safe pattern: build a <code>List</code>, run <strong>one</strong> DML after the loop.</li>
        <li>Never DML on records in <code>Trigger.new</code> inside before triggers (just assign fields). In an after trigger, updating the same record fires triggers again.</li>
        <li>Flows and validation errors can also surface as <code>DmlException</code>.</li></ul>` }
  ],
  traps: [
    "Statement DML (<code>insert recs;</code>) is all-or-nothing. If a question needs <em>some</em> records to succeed, it is <code>Database.insert(recs, false)</code>.",
    "DML inside a loop is wrong even if each statement is small: the <strong>150-statement</strong> limit is per transaction.",
    "Mixed DML error: the answer is to separate the transactions (<code>@future</code> / Queueable), not to catch the exception.",
    "<code>upsert</code> does <strong>not</strong> need a query first."
  ]
},
{
  id: "l12", day: 2, domain: "proc", mins: 20, title: "Exceptions and governor limits",
  summary: "Handling errors, and the limit numbers to memorise.",
  key: [
    "Catch specific exceptions first: <code>DmlException</code>, <code>QueryException</code>, <code>NullPointerException</code>...",
    "<code>LimitException</code> <strong>cannot be caught</strong>.",
    "Limits (sync): SOQL <strong>100</strong>, rows <strong>50,000</strong>, DML <strong>150</strong>, DML rows <strong>10,000</strong>, CPU <strong>10 s</strong>, heap <strong>6 MB</strong>, callouts <strong>100</strong>.",
    "Async doubles SOQL to <strong>200</strong>, CPU to <strong>60 s</strong>, heap to <strong>12 MB</strong>.",
    "Use <code>record.addError()</code> in triggers to block a save with a message."
  ],
  sections: [
    { h: "Exceptions", html: `
      <p><code>try { } catch (SpecificException e) { } catch (Exception e) { } finally { }</code>. Order catch blocks from most to least specific.</p>
      <table>
        <tr><th>Exception</th><th>Typical cause</th></tr>
        <tr><td><code>DmlException</code></td><td>DML failure (validation rule, required field, trigger <code>addError</code>)</td></tr>
        <tr><td><code>QueryException</code></td><td>Single-record query returned 0 or many rows</td></tr>
        <tr><td><code>NullPointerException</code></td><td>Dereferencing null</td></tr>
        <tr><td><code>ListException</code></td><td>Index out of bounds on a List</td></tr>
        <tr><td><code>MathException</code></td><td>Divide by zero</td></tr>
        <tr><td><code>SObjectException</code></td><td>Reading a field that was not queried</td></tr>
        <tr><td><code>CalloutException</code></td><td>Callout failure or illegal callout</td></tr>
        <tr><td><code>TypeException</code></td><td>Invalid conversion</td></tr>
        <tr><td><code>AuraHandledException</code></td><td>Throw to give an LWC/Aura a clean error message</td></tr>
        <tr><td><code>LimitException</code></td><td>Governor limit exceeded (not catchable)</td></tr>
      </table>`,
      code: `public class InvoiceException extends Exception {}   // custom: name ends in Exception

try {
    insert acc;
} catch (DmlException e) {
    System.debug(e.getNumDml() + ' failed: ' + e.getDmlMessage(0));
} finally {
    // always runs
}

// In a trigger: block the save
for (Account a : Trigger.new) {
    if (a.Name == null) a.Name.addError('Name is required');
}` },
    { h: "The limits table", html: `
      <table>
        <tr><th>Limit (per transaction)</th><th>Synchronous</th><th>Asynchronous</th></tr>
        <tr><td>SOQL queries</td><td>100</td><td>200</td></tr>
        <tr><td>Rows from SOQL</td><td>50,000</td><td>50,000</td></tr>
        <tr><td>SOSL queries</td><td>20</td><td>20</td></tr>
        <tr><td>DML statements</td><td>150</td><td>150</td></tr>
        <tr><td>Rows by DML</td><td>10,000</td><td>10,000</td></tr>
        <tr><td>CPU time</td><td>10,000 ms</td><td>60,000 ms</td></tr>
        <tr><td>Heap</td><td>6 MB</td><td>12 MB</td></tr>
        <tr><td>Callouts</td><td>100</td><td>100</td></tr>
      </table>
      <p>Check usage with the <code>Limits</code> class: <code>Limits.getQueries()</code> and <code>Limits.getLimitQueries()</code> (and similar for DML, CPU, heap).</p>` },
    { h: "Staying under the limits", html: `
      <ul>
        <li>No SOQL or DML in loops. Query once into a Map, DML once on a List.</li>
        <li>Select only the fields you need; add filters and <code>LIMIT</code>.</li>
        <li>Use SOQL for loops for big result sets (heap), and Batch Apex for volumes beyond a single transaction.</li>
        <li>Move heavy or callout-heavy work to async Apex.</li>
        <li>Avoid nested loops over big collections (CPU time). Prefer Maps for lookups.</li>
      </ul>` }
  ],
  traps: [
    "You cannot catch a <code>LimitException</code>. 'Catch it and continue' is never correct.",
    "Limits are <strong>per transaction</strong>. Each Batch <code>execute</code> call is a fresh transaction.",
    "Custom exception class names must end in <code>Exception</code>."
  ]
}
);
