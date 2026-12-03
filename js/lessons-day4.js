/* Lessons, Day 4: testing, debugging, deployment. */
(window.LESSONS = window.LESSONS || []).push(
{
  id: "l18", day: 4, domain: "test", mins: 25, title: "Writing Apex tests",
  summary: "Test structure, coverage rules and assertions.",
  key: [
    "Mark test classes and methods with <code>@isTest</code>. Test methods are <code>static void</code>.",
    "<strong>75% overall</strong> coverage to deploy, <strong>all tests pass</strong>, and every trigger needs <strong>some</strong> coverage.",
    "Tests see <strong>no org data</strong> by default (<code>SeeAllData=false</code>). Create your own.",
    "<code>Test.startTest()</code> / <code>stopTest()</code> reset limits and run queued async work synchronously.",
    "Assert on outcomes with <code>Assert.areEqual</code>, not just to chase coverage."
  ],
  sections: [
    { h: "Structure", html: `
      <ul>
        <li>A test class is annotated <code>@isTest</code> (often <code>private</code>). Test methods are <code>@isTest static void</code>.</li>
        <li>Test data you create is <strong>rolled back</strong> when the test ends.</li>
        <li>Test classes do not count against the org's code size limit and do not count toward coverage.</li>
        <li>Run tests from Developer Console, Setup &gt; Apex Test Execution, VS Code or the CLI.</li>
      </ul>`,
      code: `@isTest
private class DiscountTest {
    @isTest static void appliesDiscount() {
        Opportunity o = new Opportunity(Name = 'T', StageName = 'Prospecting',
                                        CloseDate = Date.today(), Amount = 1000);
        insert o;

        Test.startTest();
        o.StageName = 'Closed Won';
        update o;
        Test.stopTest();

        Opportunity res = [SELECT Amount FROM Opportunity WHERE Id = :o.Id];
        Assert.areEqual(900, res.Amount, 'Discount should be applied');
    }
}` },
    { h: "Coverage rules", html: `
      <ul>
        <li>Production deployments of Apex need at least <strong>75% of Apex lines</strong> covered org-wide and <strong>all tests passing</strong>.</li>
        <li>Every <strong>trigger</strong> must have some coverage (more than 0%).</li>
        <li>Coverage is a floor, not a goal. Test <strong>positive</strong> cases, <strong>negative</strong> cases (expected errors), <strong>bulk</strong> (200 records), and <strong>permissions</strong> (<code>runAs</code>).</li>
        <li>Individual classes do not each need 75%.</li>
      </ul>` },
    { h: "Key test APIs", html: `
      <ul>
        <li><code>Test.startTest()</code> / <code>Test.stopTest()</code>: give a fresh set of governor limits for the code under test, and execute <strong>queued async jobs</strong> (future, Queueable, Batch) synchronously at <code>stopTest()</code>.</li>
        <li><code>@testSetup</code>: a method that creates data <strong>once</strong> per class for all test methods. Each test method gets the data, and its own changes are rolled back.</li>
        <li><code>Assert.areEqual</code>, <code>Assert.isTrue</code>, <code>Assert.isNotNull</code>, <code>Assert.fail</code> (and the older <code>System.assertEquals</code>).</li>
        <li><code>@isTest(SeeAllData=true)</code> exposes org data. Avoid it except for rare setup-object cases.</li>
      </ul>` }
  ],
  traps: [
    "Meeting 75% with no assertions passes deployment but is a bad test. The exam's 'best practice' answer includes assertions.",
    "<strong>Overall</strong> 75%, not per class, and triggers need <em>some</em> coverage.",
    "<code>stopTest()</code> is what forces async jobs to finish. Without it your assertions run too early."
  ]
},
{
  id: "l19", day: 4, domain: "test", mins: 20, title: "Test data, mocks and users",
  summary: "Factories, mocking callouts, running as a user, and testing async code.",
  key: [
    "Build data with a <strong>test data factory</strong> class, not hard-coded Ids.",
    "Mock callouts with <code>HttpCalloutMock</code> and <code>Test.setMock</code>.",
    "<code>System.runAs(user)</code> tests sharing and visibility, and avoids mixed-DML in tests.",
    "Test async by wrapping it in <code>startTest/stopTest</code>."
  ],
  sections: [
    { h: "Test data factory", html: `<p>A class annotated <code>@isTest</code> with static helper methods that build records (and optionally insert them) keeps tests short and consistent. Because it is <code>@isTest</code>, it does not count against your code limits and it is callable only from tests.</p>`,
      code: `@isTest
public class TestDataFactory {
    public static List<Account> makeAccounts(Integer n, Boolean doInsert) {
        List<Account> accs = new List<Account>();
        for (Integer i = 0; i < n; i++) accs.add(new Account(Name = 'Acc ' + i));
        if (doInsert) insert accs;
        return accs;
    }
}` },
    { h: "Mocking callouts", html: `<p>Tests cannot call external services. Provide a fake response by implementing <code>HttpCalloutMock</code> (or use <code>StaticResourceCalloutMock</code> / <code>MultiStaticResourceCalloutMock</code>), then register it with <code>Test.setMock</code> before the code that calls out.</p>`,
      code: `@isTest
global class ApiMock implements HttpCalloutMock {
    global HTTPResponse respond(HTTPRequest req) {
        HttpResponse res = new HttpResponse();
        res.setHeader('Content-Type', 'application/json');
        res.setBody('{"ok":true}');
        res.setStatusCode(200);
        return res;
    }
}
// in the test:
Test.setMock(HttpCalloutMock.class, new ApiMock());
Test.startTest();
MyService.callApi();
Test.stopTest();` },
    { h: "Users and permissions", html: `
      <ul>
        <li><code>System.runAs(u) { ... }</code> runs a block as another user, honouring that user's <strong>sharing</strong> and record visibility. It does not by itself enforce CRUD/FLS on system-mode code.</li>
        <li>Create users in the test (<code>new User(ProfileId = ..., ...)</code>) and assign permission sets with <code>PermissionSetAssignment</code> to test access.</li>
        <li>Wrap setup-object DML in <code>runAs</code> to avoid <strong>mixed DML</strong> errors in a test.</li>
      </ul>` },
    { h: "Testing other things", html: `
      <ul>
        <li><strong>Batch:</strong> call <code>Database.executeBatch</code> between <code>startTest</code>/<code>stopTest</code>; only one <code>execute</code> chunk runs in a test.</li>
        <li><strong>Schedulable:</strong> schedule between start/stop and assert the effects.</li>
        <li><strong>Visualforce controller:</strong> <code>Test.setCurrentPage(Page.MyPage)</code>.</li>
        <li><strong>Platform events:</strong> <code>Test.getEventBus().deliver()</code>.</li>
        <li><strong>SOSL:</strong> <code>Test.setFixedSearchResults(ids)</code>.</li>
      </ul>` }
  ],
  traps: [
    "A test that makes a real HTTP callout fails. The fix is a mock, not <code>SeeAllData</code>.",
    "<code>runAs</code> changes sharing context, not the pass/fail of coverage.",
    "A test factory must live in an <code>@isTest</code> class to stay out of production code size."
  ]
},
{
  id: "l20", day: 4, domain: "test", mins: 15, title: "Debugging and monitoring",
  summary: "Logs, the Developer Console and where to look when something breaks.",
  key: [
    "Set a <strong>trace flag</strong> and debug level for a user, then read the debug log.",
    "Levels: NONE, ERROR, WARN, INFO, DEBUG, FINE, FINER, <strong>FINEST</strong> (most verbose).",
    "<code>System.debug()</code> writes to the log. Use <code>LIMIT_USAGE_FOR_NS</code> to see limit consumption.",
    "<strong>Apex Replay Debugger</strong> in VS Code steps through a saved log."
  ],
  sections: [
    { h: "Debug logs", html: `
      <ul>
        <li>Create a trace flag in Setup &gt; Debug Logs (or Developer Console). It records for a user for a limited time and categories such as Apex Code, Database, Workflow, Validation, Callout.</li>
        <li>Logs are truncated at a maximum size and are kept only briefly, so reproduce, then read.</li>
        <li>Log events to look for: <code>USER_DEBUG</code>, <code>SOQL_EXECUTE_BEGIN</code>, <code>DML_BEGIN</code>, <code>EXCEPTION_THROWN</code>, <code>FATAL_ERROR</code>, <code>CUMULATIVE_LIMIT_USAGE</code>.</li>
      </ul>` },
    { h: "Tools", html: `
      <ul>
        <li><strong>Developer Console:</strong> log inspector, query editor, anonymous Apex, test runner, checkpoints, code editor.</li>
        <li><strong>VS Code + Salesforce Extensions:</strong> Apex Replay Debugger, run tests, deploy, org browser.</li>
        <li><strong>Flow debug:</strong> run a flow in debug mode in Flow Builder; failed flow emails.</li>
        <li><strong>Query Plan tool</strong> (Developer Console) shows which indexes a query would use.</li>
        <li><strong>Setup Audit Trail</strong> shows recent setup changes. <strong>Apex Exception Email</strong> is sent for unhandled exceptions.</li>
      </ul>` },
    { h: "Debugging habits", html: `
      <ul>
        <li>Reproduce with a small test and read the <strong>cumulative limit usage</strong> section first when you suspect limits.</li>
        <li>Use <code>Limits.getQueries()</code> / <code>getLimitQueries()</code> in code to watch consumption.</li>
        <li>For trigger/flow interactions, read the log in order: you can see the order of execution unfold.</li>
      </ul>` }
  ],
  traps: [
    "FINEST is the <strong>most</strong> verbose level, ERROR is the least (apart from NONE).",
    "<code>System.debug</code> output only appears in a log if a trace flag covers the running user."
  ]
},
{
  id: "l21", day: 4, domain: "test", mins: 25, title: "Environments and deployment",
  summary: "Sandboxes, scratch orgs, Change Sets, the CLI and packaging, and what each is for.",
  key: [
    "<strong>Developer / Developer Pro</strong> sandboxes copy metadata only. <strong>Partial</strong> adds a sample of data. <strong>Full</strong> copies everything.",
    "<strong>Change Sets</strong>: click-based, only between <em>connected</em> orgs, no version control, no deletions.",
    "<strong>Salesforce CLI</strong> + source control + CI/CD is the modern, repeatable path.",
    "<strong>Scratch orgs</strong> are disposable, created from a definition file, with source tracking.",
    "Production deploys with Apex run tests; coverage rules apply."
  ],
  sections: [
    { h: "Sandboxes", html: `
      <table>
        <tr><th>Type</th><th>Contents</th><th>Refresh</th><th>Use</th></tr>
        <tr><td>Developer</td><td>Metadata only, small storage</td><td>1 day</td><td>Individual dev and unit tests</td></tr>
        <tr><td>Developer Pro</td><td>Metadata only, more storage</td><td>1 day</td><td>Dev and QA with more data</td></tr>
        <tr><td>Partial Copy</td><td>Metadata + sample data (template)</td><td>5 days</td><td>UAT, integration testing</td></tr>
        <tr><td>Full</td><td>Complete copy of production</td><td>29 days</td><td>Performance, staging</td></tr>
      </table>
      <p>Refresh intervals and storage are plan-dependent; know the ordering and the metadata-only vs data distinction.</p>` },
    { h: "Ways to deploy", html: `
      <ul>
        <li><strong>Change Sets</strong>: build an outbound set in one org, validate and deploy the inbound set in the other. Orgs must share a <strong>deployment connection</strong> (e.g. production and its sandboxes). They cannot delete metadata and are not source-controlled.</li>
        <li><strong>Salesforce CLI (<code>sf</code>) and VS Code</strong>: retrieve and deploy source-format metadata (<code>sf project deploy start</code>), driven by <code>sfdx-project.json</code> and optional <code>package.xml</code>. Works with Git and CI/CD pipelines (e.g. GitHub Actions).</li>
        <li><strong>Metadata API / ANT:</strong> the underlying API and a legacy scripting tool.</li>
        <li><strong>Packages:</strong> <em>unlocked</em> (modular releases, source of truth in version control), <em>managed</em> (ISV, IP protected, upgradeable), created from a <strong>Dev Hub</strong>.</li>
      </ul>` },
    { h: "Scratch orgs and DX", html: `
      <p>A <strong>scratch org</strong> is a temporary, fully configurable org built from a <code>project-scratch-def.json</code> definition, usually with a lifespan of 1&ndash;30 days (default 7). It needs a <strong>Dev Hub</strong> org. Source tracking pushes and pulls changes. Salesforce DX (the developer experience) treats source in Git as the source of truth.</p>` },
    { h: "Deployment tests", html: `
      <ul>
        <li>Test levels: <code>NoTestRun</code> (sandbox/dev only), <code>RunSpecifiedTests</code>, <code>RunLocalTests</code> (all non-managed-package tests), <code>RunAllTestsInOrg</code>.</li>
        <li>Deployments to production that include Apex default to running local tests.</li>
        <li><strong>Validate</strong> first, then <strong>quick deploy</strong> the validated package without re-running tests (valid for 10 days).</li>
        <li>You cannot deploy a failing test or fall below 75% coverage.</li>
      </ul>` }
  ],
  traps: [
    "<strong>Developer</strong> and <strong>Developer Pro</strong> have <strong>no production data</strong>. Only Full has all data.",
    "Change Sets only move between orgs that have a deployment connection. They are not for unrelated orgs.",
    "Change Sets <strong>cannot delete</strong> components in the target.",
    "A scratch org needs a Dev Hub."
  ]
}
);
