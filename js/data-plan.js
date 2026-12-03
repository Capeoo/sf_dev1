/*
 * 7-day plan. Lessons are attached to days via their `day` field (js/lessons-*.js).
 * Here each day has a goal and "labs/practice" tasks. Task ids must stay stable.
 */
window.PLAN = [
  {
    day: 1, title: "Platform, data model and security", hours: 4,
    goal: "Understand how the platform works, how data is modelled and secured, and learn the order of execution.",
    tasks: [
      { id: "d1t1", text: "Sign up for a free Developer Edition org on your own device", link: "https://developer.salesforce.com/signup" },
      { id: "d1t2", text: "Lab: create a custom object with a master-detail child and a roll-up summary field" },
      { id: "d1t3", text: "Lab: build a before-save record-triggered flow that sets a field, and a validation rule" },
      { id: "d1t4", text: "Flashcards: go through Day 1 cards (lessons 1 to 6)" }
    ]
  },
  {
    day: 2, title: "Apex core: SOQL, DML and limits", hours: 4,
    goal: "Write Apex comfortably: collections, SOQL/SOSL, DML and exceptions. Memorise the limits.",
    tasks: [
      { id: "d2t1", text: "Lab: write a class with parent-to-child and child-to-parent SOQL; print with System.debug (Execute Anonymous)" },
      { id: "d2t2", text: "Lab: upsert records on an External ID; use Database.insert(list, false) and read the SaveResult" },
      { id: "d2t3", text: "Lab: trigger a LimitException on purpose (SOQL in a loop), then fix it" },
      { id: "d2t4", text: "Flashcards: Day 2 cards (lessons 7 to 12)" }
    ]
  },
  {
    day: 3, title: "Triggers and asynchronous Apex", hours: 4.5,
    goal: "Write bulk-safe triggers with a handler class and pick the right async tool.",
    tasks: [
      { id: "d3t1", text: "Lab: write a bulkified Contact trigger with a handler class that counts contacts on the Account" },
      { id: "d3t2", text: "Lab: write a Queueable and chain a second job" },
      { id: "d3t3", text: "Lab: write a Batch with Database.Stateful, run it with scope 50, then schedule it" },
      { id: "d3t4", text: "Flashcards: Day 3 cards (lessons 13 to 17)" }
    ]
  },
  {
    day: 4, title: "Testing, debugging and deployment", hours: 4,
    goal: "Write real tests, know the coverage rules, and know how code moves between orgs.",
    tasks: [
      { id: "d4t1", text: "Lab: write a TestDataFactory and tests for your Day 2-3 code (200 records, positive and negative cases)" },
      { id: "d4t2", text: "Lab: test a callout with HttpCalloutMock and Test.setMock" },
      { id: "d4t3", text: "Lab: use System.runAs with a limited user; read a debug log" },
      { id: "d4t4", text: "Flashcards: Day 4 cards (lessons 18 to 21)" }
    ]
  },
  {
    day: 5, title: "User interface: LWC, Visualforce, Aura", hours: 5,
    goal: "Build a working LWC that calls Apex and talks to a parent. Understand Visualforce controllers and Aura.",
    tasks: [
      { id: "d5t1", text: "Lab: build an LWC with @api, @wire (Apex) and a CustomEvent to a parent", link: "https://developer.salesforce.com/docs/platform/lwc/overview" },
      { id: "d5t2", text: "Lab: call an @AuraEnabled method imperatively, then via @wire, and compare" },
      { id: "d5t3", text: "Lab: make a Visualforce page with a standard controller and an extension" },
      { id: "d5t4", text: "Flashcards: Day 5 cards (lessons 22 to 26)" }
    ]
  },
  {
    day: 6, title: "Mock exam 1 and gap repair", hours: 4,
    goal: "Simulate the real thing, then fix what the results expose.",
    tasks: [
      { id: "d6t1", text: "Take the 60-question Mock Exam in the Quiz tab under the full timer, no notes" },
      { id: "d6t2", text: "Review every wrong or guessed answer and read its explanation" },
      { id: "d6t3", text: "Re-read the lessons linked from 'Weak lessons' on the Quiz page" },
      { id: "d6t4", text: "Drill the 'Review missed' mode until it is mostly green" },
      { id: "d6t5", text: "Take one external practice exam (Focus on Force, Udemy or similar)" }
    ]
  },
  {
    day: 7, title: "Mock exam 2, light review, rest", hours: 3,
    goal: "Confirm you are consistently above the pass line, then protect your sleep.",
    tasks: [
      { id: "d7t1", text: "Take Mock Exam again; target 75%+ (pass line is 68%)" },
      { id: "d7t2", text: "Read the Cheat sheet: limits, order of execution, trigger context, async" },
      { id: "d7t3", text: "Flashcards: only cards marked 'Again'" },
      { id: "d7t4", text: "Check the official exam guide for current length, passing score and fee", link: "https://trailhead.salesforce.com/credentials/platformdeveloperi" },
      { id: "d7t5", text: "Book the exam; prepare ID and a quiet room if online proctored; stop studying by evening" }
    ]
  }
];
