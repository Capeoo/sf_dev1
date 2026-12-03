/* Lessons, Day 5: user interface. Plus Day 6 exam strategy. */
(window.LESSONS = window.LESSONS || []).push(
{
  id: "l22", day: 5, domain: "ui", mins: 30, title: "Lightning Web Components: the basics",
  summary: "Anatomy of a component, template syntax, decorators and lifecycle.",
  key: [
    "A component = folder with <code>.html</code>, <code>.js</code>, optional <code>.css</code> and <code>.js-meta.xml</code>.",
    "<code>@api</code> = public property/method; plain fields are already <strong>reactive</strong>; <code>@track</code> only for nested object/array mutation.",
    "Lifecycle: <code>constructor</code> → <code>connectedCallback</code> → <code>render</code> → <code>renderedCallback</code> → <code>disconnectedCallback</code>.",
    "Data flows <strong>down</strong> by properties, <strong>up</strong> by events.",
    "Directive <code>lwc:if</code> / <code>lwc:else</code>; <code>for:each</code> needs a <code>key</code>."
  ],
  sections: [
    { h: "Anatomy of a component", html: `
      <p>Folder <code>myCard</code> becomes the tag <code>&lt;c-my-card&gt;</code> (camelCase folder to kebab-case tag, <code>c</code> is the default namespace). Files:</p>
      <ul>
        <li><code>myCard.html</code>: the template, wrapped in <code>&lt;template&gt;</code>.</li>
        <li><code>myCard.js</code>: an ES module with a class that extends <code>LightningElement</code>.</li>
        <li><code>myCard.css</code>: styles scoped to the component.</li>
        <li><code>myCard.js-meta.xml</code>: API version, <code>isExposed</code>, and <code>targets</code> (e.g. <code>lightning__RecordPage</code>, <code>lightning__AppPage</code>, <code>lightning__HomePage</code>) that say where it can be used in App Builder.</li>
      </ul>`,
      code: `<!-- myCard.html -->
<template>
    <lightning-card title="Greeting">
        <p class="slds-p-around_small">Hello, {name}!</p>
        <lightning-button label="Say hi" onclick={handleClick}></lightning-button>
    </lightning-card>
</template>`
    },
    { h: "The JavaScript class", html: `<p>Public properties are marked <code>@api</code>. Fields are reactive when reassigned (since 2020). Methods referenced from the template as <code>{handleClick}</code> become event handlers.</p>`,
      code: `import { LightningElement, api } from 'lwc';

export default class MyCard extends LightningElement {
    @api recordId;          // set by the page (record pages inject it)
    name = 'World';

    handleClick() {
        this.name = 'Salesforce';      // reassignment re-renders
    }
}` },
    { h: "Decorators", html: `
      <table>
        <tr><th>Decorator</th><th>Meaning</th></tr>
        <tr><td><code>@api</code></td><td>Public: exposed to the parent or to App Builder (<code>@api</code> properties are read-only inside the component that receives them).</td></tr>
        <tr><td><code>@wire</code></td><td>Reactively reads data from a wire adapter or Apex.</td></tr>
        <tr><td><code>@track</code></td><td>Needed only to observe mutations <em>inside</em> an object or array; assignment of a field is already tracked.</td></tr>
      </table>` },
    { h: "Template syntax", html: `
      <ul>
        <li><strong>Binding:</strong> <code>{property}</code> or a getter. No JavaScript expressions in templates: compute in a getter.</li>
        <li><strong>Conditionals:</strong> <code>lwc:if={cond}</code>, <code>lwc:elseif</code>, <code>lwc:else</code> (older <code>if:true</code>/<code>if:false</code> still work).</li>
        <li><strong>Lists:</strong> <code>for:each={items} for:item="item"</code> with a unique <code>key={item.Id}</code> on the first element. <code>iterator:it</code> gives <code>first</code>/<code>last</code>.</li>
        <li><strong>Events:</strong> <code>onclick={handler}</code>, <code>onchange</code>, and custom events like <code>onselected</code>.</li>
        <li><strong>Data attributes:</strong> <code>data-id={x.Id}</code> read as <code>event.target.dataset.id</code>.</li>
      </ul>`,
      code: `<template for:each={contacts} for:item="c">
    <li key={c.Id} data-id={c.Id} onclick={pick}>{c.Name}</li>
</template>` },
    { h: "Lifecycle hooks", html: `
      <ol>
        <li><code>constructor()</code>: component created. Call <code>super()</code> first; do not access properties or children.</li>
        <li><code>connectedCallback()</code>: inserted into the DOM. Fetch data, subscribe to channels. May run more than once if the component is moved.</li>
        <li><code>render()</code> (optional): choose a template.</li>
        <li><code>renderedCallback()</code>: after every render. Avoid state changes that cause re-renders (infinite loop risk).</li>
        <li><code>disconnectedCallback()</code>: removed from the DOM. Unsubscribe, clear timers.</li>
        <li><code>errorCallback(error, stack)</code>: catches errors from child components.</li>
      </ol>
      <p>Access elements in your own template with <code>this.template.querySelector(...)</code> (the component uses shadow DOM, with synthetic shadow in Lightning Experience).</p>` }
  ],
  traps: [
    "<strong>No JavaScript in template expressions.</strong> <code>{a + b}</code> is invalid; use a getter.",
    "A <code>for:each</code> without <code>key</code> is an error.",
    "<code>@track</code> is <strong>not</strong> required to make a primitive field reactive.",
    "You cannot change the value of a property that came in through <code>@api</code> from inside the child. Dispatch an event instead."
  ]
},
{
  id: "l23", day: 5, domain: "ui", mins: 30, title: "LWC data: wire, Apex and Lightning Data Service",
  summary: "Getting and saving data in a component, with and without Apex.",
  key: [
    "<strong>Lightning Data Service (LDS)</strong> needs no Apex and enforces CRUD, FLS and sharing for you.",
    "<code>@wire</code> + Apex needs <code>@AuraEnabled(cacheable=true)</code>, which <strong>cannot do DML</strong>.",
    "Call DML Apex <strong>imperatively</strong>, with a non-cacheable <code>@AuraEnabled</code> method.",
    "Reactive wire parameters use the <code>$</code> prefix: <code>'$recordId'</code>.",
    "Use <code>refreshApex</code> to re-fetch wired Apex data."
  ],
  sections: [
    { h: "Lightning Data Service", html: `
      <p>LDS caches records on the client, shares them across components and respects CRUD/FLS/sharing. Options:</p>
      <ul>
        <li><strong>Base components:</strong> <code>lightning-record-form</code> (fastest, auto layout), <code>lightning-record-edit-form</code> (custom field arrangement), <code>lightning-record-view-form</code> (read-only custom layout).</li>
        <li><strong>Wire adapters</strong> from <code>lightning/uiRecordApi</code>: <code>getRecord</code>, <code>getFieldValue</code>; <code>lightning/uiObjectInfoApi</code>: <code>getObjectInfo</code>, <code>getPicklistValues</code>.</li>
        <li><strong>Functions:</strong> <code>createRecord</code>, <code>updateRecord</code>, <code>deleteRecord</code>, <code>getRecordNotifyChange</code>.</li>
      </ul>`,
      code: `import { LightningElement, api, wire } from 'lwc';
import { getRecord, getFieldValue } from 'lightning/uiRecordApi';
import NAME_FIELD from '@salesforce/schema/Account.Name';

export default class AccName extends LightningElement {
    @api recordId;
    @wire(getRecord, { recordId: '$recordId', fields: [NAME_FIELD] }) account;
    get name() { return getFieldValue(this.account.data, NAME_FIELD); }
}` },
    { h: "Calling Apex: wire or imperative", html: `
      <p>Apex methods must be <code>public static</code> (or global) and annotated <code>@AuraEnabled</code>.</p>
      <ul>
        <li><strong>Wire</strong> (read-only, cacheable, reactive): the method must be <code>@AuraEnabled(cacheable=true)</code>; the component gets <code>{ data, error }</code>.</li>
        <li><strong>Imperative</strong>: import the method and call it; it returns a Promise. Required whenever the method performs DML or you want to control when it runs.</li>
      </ul>`,
      code: `// Apex
public with sharing class ContactCtrl {
    @AuraEnabled(cacheable=true)
    public static List<Contact> getContacts(Id accountId) {
        return [SELECT Id, Name FROM Contact WHERE AccountId = :accountId WITH USER_MODE];
    }
    @AuraEnabled
    public static void rename(Id id, String last) {
        update new Contact(Id = id, LastName = last);   // DML: NOT cacheable
    }
}

// LWC
import getContacts from '@salesforce/apex/ContactCtrl.getContacts';
import rename from '@salesforce/apex/ContactCtrl.rename';
import { refreshApex } from '@salesforce/apex';

@wire(getContacts, { accountId: '$recordId' }) wiredContacts;   // reactive

async save() {
    try {
        await rename({ id: this.selectedId, last: this.last });
        await refreshApex(this.wiredContacts);          // re-fetch wired data
    } catch (e) { /* e.body.message */ }
}` },
    { h: "Feedback and navigation", html: `
      <ul>
        <li><strong>Toast messages:</strong> <code>ShowToastEvent</code> from <code>lightning/platformShowToastEvent</code>.</li>
        <li><strong>Navigation:</strong> <code>NavigationMixin</code> with <code>type: 'standard__recordPage'</code>, <code>standard__objectPage</code>, <code>standard__webPage</code>, etc.</li>
        <li><strong>Schema imports:</strong> <code>@salesforce/schema/Account.Name</code>, user Id <code>@salesforce/user/Id</code>, labels <code>@salesforce/label/c.Name</code>, static resources <code>@salesforce/resourceUrl/name</code>.</li>
        <li>Throw <code>AuraHandledException</code> in Apex for a clean message; read it as <code>error.body.message</code>.</li>
      </ul>` }
  ],
  traps: [
    "A method with <code>cacheable=true</code> <strong>cannot update records</strong>. For DML, drop <code>cacheable</code> and call imperatively.",
    "<code>@wire</code> reactive parameters need the <code>'$'</code> prefix as a string, e.g. <code>'$recordId'</code>.",
    "LDS handles CRUD/FLS for you. Plain Apex does not unless you enforce it.",
    "<code>lightning-record-form</code> auto-lays out fields. For a custom layout, use <code>record-edit-form</code>."
  ]
},
{
  id: "l24", day: 5, domain: "ui", mins: 25, title: "LWC communication and testing",
  summary: "Events, public methods, Lightning Message Service, slots and Jest.",
  key: [
    "<strong>Parent to child:</strong> <code>@api</code> properties and methods.",
    "<strong>Child to parent:</strong> <code>CustomEvent</code> dispatched from the child.",
    "<strong>Unrelated components:</strong> Lightning Message Service (LMS).",
    "Event names: lowercase letters, no spaces or hyphens by convention (<code>onselected</code>).",
    "Unit test with <strong>Jest</strong> (<code>@salesforce/sfdx-lwc-jest</code>)."
  ],
  sections: [
    { h: "Parent to child", html: `<p>Pass data via public properties; call child behaviour via a public method.</p>`,
      code: `<!-- parent.html -->
<c-child title="Hello" onselected={handleSelected}></c-child>

// parent.js: call a child's @api method
this.template.querySelector('c-child').reset();

// child.js
@api title;
@api reset() { this.value = ''; }` },
    { h: "Child to parent: custom events", html: `<p>The child dispatches a <code>CustomEvent</code>; data travels in <code>detail</code>. By default the event does <em>not</em> bubble beyond its parent; set <code>bubbles</code>/<code>composed</code> when you need it to cross shadow boundaries (use sparingly).</p>`,
      code: `// child.js
handleClick(e) {
    this.dispatchEvent(new CustomEvent('selected', { detail: { id: e.target.dataset.id } }));
}
// parent.js
handleSelected(event) { this.selectedId = event.detail.id; }` },
    { h: "Unrelated components: Lightning Message Service", html: `
      <p>LMS publishes and subscribes across LWC, Aura and Visualforce on the same page. Define a message channel (<code>MyChannel.messageChannel-meta.xml</code>), then publish/subscribe with <code>lightning/messageService</code> and wire <code>MessageContext</code>.</p>`,
      code: `import { publish, subscribe, MessageContext } from 'lightning/messageService';
import CHANNEL from '@salesforce/messageChannel/MyChannel__c';

@wire(MessageContext) messageContext;
send() { publish(this.messageContext, CHANNEL, { recordId: this.id }); }
connectedCallback() {
    this.sub = subscribe(this.messageContext, CHANNEL, (m) => { this.id = m.recordId; });
}` },
    { h: "Slots, composition and testing", html: `
      <ul>
        <li><strong>Slots:</strong> <code>&lt;slot&gt;&lt;/slot&gt;</code> lets a parent inject markup into a child (named slots with <code>slot="header"</code>).</li>
        <li><strong>Jest:</strong> create the element with <code>createElement('c-my-card', { is: MyCard })</code>, append to <code>document.body</code>, assert on the DOM, and mock wire adapters and Apex with the test utilities. Run in Node, not in Salesforce.</li>
        <li><strong>Lightning App Builder:</strong> expose a component with <code>isExposed</code> and <code>targets</code>; add configurable properties via <code>&lt;targetConfigs&gt;</code>.</li>
      </ul>` }
  ],
  traps: [
    "A child cannot set a parent's property directly. It must <strong>dispatch an event</strong>.",
    "Two components with <strong>no parent-child relationship</strong> use <strong>Lightning Message Service</strong>, not custom events.",
    "Jest tests run outside Salesforce, so they are not Apex tests and do not affect Apex coverage."
  ]
},
{
  id: "l25", day: 5, domain: "ui", mins: 20, title: "Visualforce",
  summary: "Server-rendered pages and controllers: still on the exam, mostly in the controller questions.",
  key: [
    "A page is <code>&lt;apex:page&gt;</code>, bound by <code>standardController</code>, <code>extensions</code> or <code>controller</code>.",
    "<strong>Standard controller</strong> = CRUD for free; <strong>extension</strong> adds logic; <strong>custom controller</strong> replaces both.",
    "Inputs and buttons need an <code>&lt;apex:form&gt;</code>.",
    "View state limit is <strong>170 KB</strong>; use <code>transient</code> to lighten it.",
    "Use <code>recordSetVar</code> for list controllers."
  ],
  sections: [
    { h: "Pages and expressions", html: `<p>Merge fields use <code>{!expression}</code> to read controller properties and globals (<code>{!$User.Name}</code>, <code>{!$CurrentPage.parameters.id}</code>).</p>`,
      code: `<apex:page standardController="Account" extensions="AccExt">
    <apex:form>
        <apex:pageBlock title="{!Account.Name}">
            <apex:inputField value="{!Account.Phone}"/>
            <apex:commandButton action="{!save}" value="Save"/>
            <apex:pageMessages/>
        </apex:pageBlock>
    </apex:form>
</apex:page>` },
    { h: "Controllers", html: `
      <ul>
        <li><strong>Standard controller:</strong> provides <code>save</code>, <code>edit</code>, <code>delete</code>, <code>cancel</code> and the record. List version with <code>recordSetVar</code>.</li>
        <li><strong>Controller extension:</strong> a class with a constructor taking <code>ApexPages.StandardController</code>; adds methods and properties.</li>
        <li><strong>Custom controller:</strong> a class you write entirely; <strong>runs in system mode</strong>, so declare <code>with sharing</code> and enforce CRUD/FLS yourself.</li>
        <li>Methods named <code>getX()</code> / <code>setX()</code> or properties give <code>{!x}</code>; action methods can return a <code>PageReference</code> to navigate.</li>
      </ul>`,
      code: `public with sharing class AccExt {
    private final Account acc;
    public AccExt(ApexPages.StandardController sc) { acc = (Account) sc.getRecord(); }
    public PageReference goHome() { return new PageReference('/home/home.jsp'); }
}` },
    { h: "Other facts", html: `
      <ul>
        <li><strong>View state</strong> holds form state; max 170 KB. Mark large, non-persistent variables <code>transient</code>.</li>
        <li><strong>Partial refresh:</strong> <code>rerender</code>, <code>apex:actionFunction</code>, <code>apex:actionSupport</code>.</li>
        <li><strong>PDF output:</strong> <code>renderAs="pdf"</code>.</li>
        <li><strong>Static resources:</strong> <code>$Resource.name</code>.</li>
        <li><strong>JavaScript remoting:</strong> <code>@RemoteAction</code> methods.</li>
        <li><strong>Testing:</strong> <code>Test.setCurrentPage(Page.MyPage)</code> and instantiate the controller in the test.</li>
        <li><strong>Security:</strong> <code>JSENCODE</code>, <code>HTMLENCODE</code> to prevent XSS.</li>
      </ul>` }
  ],
  traps: [
    "<code>apex:inputField</code> and <code>apex:commandButton</code> must sit inside an <code>apex:form</code>.",
    "Custom controllers run in <strong>system mode</strong>. Standard controllers respect the user's permissions.",
    "Extensions <strong>add to</strong> a standard controller; they do not replace it."
  ]
},
{
  id: "l26", day: 5, domain: "ui", mins: 15, title: "Aura and Lightning pages",
  summary: "Awareness-level coverage of Aura, and how components reach the user in Lightning Experience.",
  key: [
    "<strong>LWC is the recommended framework</strong>; Aura is the older one that still exists.",
    "Aura can <strong>contain</strong> LWC, but LWC cannot contain Aura.",
    "Aura events: <strong>component events</strong> (bubble up) and <strong>application events</strong> (publish-subscribe).",
    "Expose components through <strong>Lightning App Builder</strong>, quick actions, and Experience Cloud."
  ],
  sections: [
    { h: "Aura basics", html: `
      <ul>
        <li>An Aura bundle has a <code>.cmp</code> markup file, controller, helper, style, renderer and more. Attributes: <code>&lt;aura:attribute name="x" type="String"/&gt;</code>. Expressions: <code>{!v.x}</code>.</li>
        <li>Client-side controller calls Apex via <code>$A.enqueueAction(action)</code>.</li>
        <li>Interfaces expose it: <code>force:hasRecordId</code>, <code>flexipage:availableForAllPageTypes</code>.</li>
        <li><strong>Component events</strong> are handled by the component or its parents (bubbling/capture); <strong>application events</strong> are broadcast to any handler.</li>
      </ul>` },
    { h: "Where components appear", html: `
      <ul>
        <li><strong>Lightning App Builder:</strong> App, Home and Record pages; components need <code>isExposed</code> and a matching target. <strong>Dynamic Forms</strong> make fields configurable per page.</li>
        <li><strong>Quick actions:</strong> object-specific actions can launch an LWC (action), a screen flow or a Visualforce page.</li>
        <li><strong>Experience Cloud:</strong> sites for customers and partners using LWC.</li>
        <li><strong>Salesforce mobile app</strong> renders Lightning pages too.</li>
      </ul>` },
    { h: "Choosing a UI technology", html: `
      <table>
        <tr><th>Need</th><th>Pick</th></tr>
        <tr><td>New custom UI in Lightning Experience</td><td>LWC</td></tr>
        <tr><td>Simple record form with no code</td><td>Standard page / Dynamic Forms</td></tr>
        <tr><td>Guided, no-code process UI</td><td>Screen flow</td></tr>
        <tr><td>PDF generation, legacy page</td><td>Visualforce</td></tr>
        <tr><td>Maintain an existing Aura component</td><td>Aura (wrap LWC inside it if modernising)</td></tr>
      </table>` }
  ],
  traps: [
    "Direction of nesting: <strong>Aura &rarr; LWC</strong> works; LWC &rarr; Aura does not.",
    "New development defaults to <strong>LWC</strong>."
  ]
},
{
  id: "l27", day: 6, domain: "fund", mins: 15, title: "Exam strategy and common traps",
  summary: "How to read the questions, pace yourself, and the list of traps from the whole course in one place.",
  key: [
    "60 scored questions in 105 minutes: about <strong>1.7 minutes each</strong>. Flag and move on.",
    "Read the <strong>last sentence first</strong>, then the scenario. Look for words like <em>best</em>, <em>first</em>, <em>most efficient</em>.",
    "Eliminate options that break a limit or a best practice before choosing.",
    "For 'choose two' questions, both must be right."
  ],
  sections: [
    { h: "Reading the question", html: `
      <ul>
        <li>Find the real ask: the last sentence usually says what is wanted.</li>
        <li>Spot constraints: <em>without code</em>, <em>in bulk</em>, <em>only for this user</em>, <em>deployable</em>.</li>
        <li>Cross out answers that: put SOQL/DML in a loop, catch <code>LimitException</code>, use hard-coded Ids, or reach for code when Flow would do.</li>
        <li>Code snippets: look first for a bulk problem, a missing <code>static</code>, a wrong context variable, or an unqueried field.</li>
      </ul>` },
    { h: "The top traps in one list", html: `
      <ol>
        <li><code>with sharing</code> does not enforce CRUD/FLS.</li>
        <li><code>LimitException</code> cannot be caught.</li>
        <li>Roll-up summary needs master-detail.</li>
        <li>Before triggers edit <code>Trigger.new</code> directly; after triggers cannot.</li>
        <li><code>Trigger.newMap</code> is not available in before insert.</li>
        <li><code>@future</code>: static, void, primitives only.</li>
        <li>Queueable: complex types, returns Id, chains.</li>
        <li><code>cacheable=true</code> Apex cannot do DML.</li>
        <li>Mixed DML: setup vs non-setup in one transaction is an error.</li>
        <li>Callout after uncommitted DML is an error.</li>
        <li>75% overall coverage plus some coverage on every trigger.</li>
        <li>Developer sandboxes have no data; only Full has all production data.</li>
        <li>Change Sets only between connected orgs.</li>
        <li>Parent-to-child SOQL uses the plural relationship name.</li>
        <li>SOSL returns a list of lists.</li>
        <li>No JavaScript expressions in LWC templates.</li>
        <li><code>stopTest()</code> forces async work to run.</li>
      </ol>` },
    { h: "Pacing and day-of checklist", html: `
      <ul>
        <li>First pass: answer everything you are sure of; flag the rest. Leave 15 minutes at the end for flagged questions.</li>
        <li>Never leave a question blank. There is no penalty for guessing.</li>
        <li>Online proctored: clear desk, quiet room, stable internet, valid ID, and run the system check beforehand.</li>
        <li>Sleep. A rested brain beats a final cram.</li>
      </ul>` }
  ],
  traps: [
    "Do not change a correct answer because of a vague feeling. Change only if you spot a specific reason.",
    "A very long scenario is often decided by one constraint buried in it."
  ]
}
);
