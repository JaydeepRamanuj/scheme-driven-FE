import type { LessonDraft } from "./course.ts"

export const partTwo: LessonDraft[] = [
  {
    slug: "storage", part: "Data described by data", minutes: 10,
    title: "Store anything without a migration",
    question: "Where do you put a field that didn't exist a minute ago?",
    blocks: [
      { type: "prose", md: `
Normally each kind of thing gets a table, and each field gets a column. Adding a field means \`ALTER TABLE\`, which means a migration, which means an engineer.

That can't work when customers add fields themselves. With 200 customers each adding a few, you'd run migrations all day, and every customer's table would be different.

The trick is to stop storing shape in the database. Use one table with columns that mean nothing, and keep the meaning somewhere else, as data.
` },
      { type: "demo", demo: "storage", title: "The same record, stored and understood", caption: "Real rows from the running server. Point at a column to see which field it holds. That mapping is the only thing that makes the row readable." },
      { type: "code", file: "apps/server/src/records/flex-store.ts", region: "flex-row", caption: "One row type for every object of every customer." },
      { type: "prose", id: "canonical", title: "Everything is text, in one agreed format", md: `
Slot 3 might hold a status for shipments and a phone number for patients, so the column can't have a type. Every value is stored as text in one canonical format: \`1450\`, \`2026-12-24\`, \`1\` for true.

On the way out, metadata says what the text means. Without metadata, a row is noise.
` },
      { type: "code", file: "apps/server/src/records/flex-store.ts", region: "canonical", caption: "Values go in as text. The field definition supplies the type on the way back." },
      { type: "prose", id: "publish", title: "Adding a field is one line", md: `
Look at what publishing a new field does to storage: it takes the next free slot number. No table changes. Existing rows aren't touched. They have nothing in that slot, which reads as empty.

Removing a field doesn't free its slot either. The values stay, unmapped, so rolling back brings them back.
` },
      { type: "code", file: "apps/server/src/metadata/registry.ts", region: "publish", caption: "Publishing appends a version and assigns slots. Nothing is altered." },
      { type: "company", company: "Salesforce", headline: "The original: a database that stores its own schema",
        points: ["`MT_Objects` has a row per object, `MT_Fields` a row per field, and each field maps to a numbered flex column in `MT_Data`.", "All flex columns are variable-length strings. The platform keeps values in a canonical format and converts them when reading and writing.", "One slot can serve many fields, as long as each belongs to a different object.", "Ordinary database indexes are useless on mixed columns, so values that need fast lookup are copied into `MT_Indexes`, which has real string, number and date columns."],
        sources: ["sf-multitenant"], ourTake: "Our store imitates `MT_Data` and skips `MT_Indexes`, so every sort reads every row. That's fine for 18 shipments and hopeless for 18 million." },
      { type: "compare", title: "What to choose for your own project", columns: ["Approach", "Pick it when", "The catch"], rows: [
        ["A table per object", "Your team defines the fields", "Every new field is a migration"],
        ["A JSON column (`jsonb`)", "Customers add fields and you have one modern database", "Indexes and constraints per customer need care"],
        ["Generic flex columns", "Huge numbers of customers on shared tables", "You rebuild typing, indexing and constraints yourself"],
        ["A row per value", "Records are sparse, with thousands of possible fields", "Reading one record means joining many rows"],
      ] },
      { type: "costs", items: [
        { title: "The database stops helping you", detail: "No foreign keys, no unique constraints, no typed columns. In this project the record service checks all three by hand." },
        { title: "Debugging needs a decoder", detail: "Opening the table tells you nothing. You need a tool that joins rows with metadata, like the one above." },
        { title: "Reporting gets harder", detail: "Analysts can't query it directly. Real platforms export to a normal warehouse." },
      ] },
      { type: "quiz", question: "Someone removes the Weight field and publishes. What happens to the 18 stored weights?", options: [
        { text: "They are deleted", correct: false, why: "Publishing never touches rows. Deleting would also make rollback impossible." },
        { text: "They stay in their slot but nothing maps to it", correct: true, why: "The slot assignment is kept too, so adding the field back makes the values readable again." },
        { text: "They move to another slot", correct: false, why: "Slots never move. Moving them would rewrite every row." },
      ] },
    ],
  },
  {
    slug: "api", part: "Data described by data", minutes: 9,
    title: "One API for every object",
    question: "What do endpoints look like when you don't know what they will serve?",
    blocks: [
      { type: "prose", md: `
A classic API has \`/shipments\` and \`/patients\`, each with its own controller. Ours can't, because someone may create "Service visits" this afternoon and expect it to work.

So the object's name becomes a parameter. There is one set of routes and one service behind them.
` },
      { type: "code", file: "apps/server/src/app.ts", region: "generic-routes", caption: "All reading and writing of business data, for every customer. There are no other record routes." },
      { type: "prose", id: "two-families", title: "Why metadata and records have separate endpoints", md: `
A page needs both, so why not send them together?

Because they change at different speeds. A definition changes perhaps weekly. Records change every minute. Together, every small data change would resend the whole definition. Apart, the client keeps the definition and only asks "is it still the same?", which lesson 10 makes almost free.

Within metadata we go the other way. The definition, the form layout and the list views are always needed together and published together, so one request returns all three.
` },
      { type: "request", title: "What a client needs to draw shipments", path: "/metadata/shipment", lookFor: ["`object.fields` says what exists. `layout` says how the form is arranged. `views` says which lists there are.", "`permissions` is already worked out for the caller. The client never decides who may edit.", "There is no slot number anywhere. Storage is nobody else's business."] },
      { type: "request", title: "The records", path: "/objects/shipment/records?view=attention&limit=2", lookFor: ["Every field is a pair: `value` for the machine, `display` for people.", "`carrier` holds an id in `value` and the carrier's name in `display`, so the table needs no second request."] },
      { type: "prose", id: "pairs", title: "Why every value comes with its text", md: `
A client could format €1,450 itself. But then the web table, the mobile card, the PDF export and the email each have their own idea of how money looks, and they'll disagree.

Sending both settles it once. You sort and compare with \`value\` and show \`display\`. It costs some bytes, which is a fair price for not having four date formats.
` },
      { type: "code", file: "apps/server/src/records/format.ts", region: "format-value", caption: "The one place where values become text." },
      { type: "company", company: "Salesforce", headline: "An API made for building screens",
        points: ["User Interface API exists so that people building their own screens don't have to work out layouts, picklists, field-level security and sharing. Those are already applied to the response.", "Each field value has `value` and `displayValue`. The second is formatted and can be localised.", "The layout endpoint takes a mode (Create, Edit or View), because the same object can show different fields in each."],
        sources: ["sf-uiapi", "sf-fieldvalue", "sf-layout"], ourTake: "Our `value` and `display` pair is copied from here. We have a single layout for all modes, which is simpler and less flexible." },
      { type: "prose", id: "errors", title: "One error shape", md: `
A generic form needs generic errors. Every failure in this API is a *problem* object, following RFC 9457, with a \`fieldErrors\` map when specific fields are wrong.

The form reads \`fieldErrors\`, finds the inputs with those names and puts the messages beside them. It needs no knowledge of the object for that either.
` },
      { type: "code", file: "packages/contract/src/records.ts", region: "problem", caption: "The only error format the client has to understand." },
      { type: "code", file: "apps/server/src/records/records.ts", region: "update", caption: "Saving. The revision number stops two people from silently overwriting each other." },
      { type: "tryIt", title: "Cause an edit conflict", steps: ["Open the same shipment in two browser tabs and press **Edit** in both.", "Change the weight in the first tab and save.", "Change something in the second tab and save. It is refused, because it was based on an older revision."], link: { label: "Open a shipment", to: "/product/o/shipment/shp_2041" } },
      { type: "quiz", question: "Why does the server refuse `?sort=cost` for a dispatcher, when it wouldn't show the cost anyway?", options: [
        { text: "Sorting is slow", correct: false, why: "It would take the same time as any other sort." },
        { text: "The order of the rows would reveal the hidden values", correct: true, why: "Sort by cost and you learn which shipment is the most expensive. With filters you could even guess the exact number. Hidden fields have to be hidden from every input as well." },
        { text: "Dispatchers can't sort", correct: false, why: "They can sort by any field they can see." },
      ] },
    ],
  },
  {
    slug: "renderer", part: "Data described by data", minutes: 10,
    title: "One form for every object",
    question: "How does a component draw a form nobody wrote?",
    blocks: [
      { type: "prose", md: `
Here's the part most people picture when they hear "schema-driven": a component that takes a definition and draws a form. The core of it is small. It rests on one idea called a **registry**.

A registry is a lookup table from a *type* to a component. The renderer walks through the layout, looks up each field's type and draws what it finds.
` },
      { type: "code", file: "apps/web/src/metadata/field-registry.tsx", region: "field-registry", caption: "One entry per field type. There is no entry per field and never will be." },
      { type: "demo", demo: "field-gallery", title: "Definition in, control out", caption: "Each row is a definition, the input it becomes, and how the saved value is shown. Change a value to see it formatted." },
      { type: "prose", id: "complete", title: "A registry the compiler keeps complete", md: `
Look at its type: \`{ [T in FieldType]: FieldRenderer<FieldOf<T>> }\`. It says every field type must have an entry, and the entry must accept exactly that kind of field.

Add \`"rating"\` to the contract and this file stops compiling until someone decides how a rating looks. That turns "we forgot a case" from a production bug into a red line in the editor.
` },
      { type: "code", file: "apps/web/src/metadata/record-form.tsx", region: "record-form", caption: "The whole form component. Search it for the word shipment: a test fails if it ever appears." },
      { type: "prose", id: "layout-split", title: "Why the layout is separate from the fields", md: `
You could give each field an \`order\` and a \`width\`. It works until someone wants two forms for the same object, or a field that is required on one form and optional on another.

So we keep two descriptions. The **object** says what is true about the data anywhere: this is a date, this must be unique. The **layout** says how one form presents it: this goes beside that, show it only when delayed.
` },
      { type: "company", company: "JSON Forms", headline: "The same split, as an open-source library",
        points: ["A JSON Schema describes the data and a separate UI Schema describes the layout.", "Renderers are registered with *testers*. Each tester looks at an element and returns a rank, and the highest rank draws it.", "There are separate registries for full renderers and for simpler *cells* used inside tables."],
        sources: ["jsonforms"], ourTake: "Ranked testers let you override one specific field without touching the rest. Our plain lookup is easier to read but has no override. If you need one, use testers." },
      { type: "company", company: "Shopify", headline: "Without a definition there is nothing to edit",
        points: ["Metafields are custom data on products, orders and so on. A *definition* gives one its type, validation and access rules.", "Without a definition, a metafield is an untyped string that the Shopify admin can't validate or edit."],
        sources: ["shopify-definitions"], ourTake: "A good way to see what a definition buys you. The data can exist without it, but nobody can draw a control for it." },
      { type: "costs", items: [
        { title: "Average forms, by design", detail: "A general renderer draws every form equally well, which means none perfectly. Checkout or onboarding deserves its own hand-written page." },
        { title: "Special cases pull hard", detail: "Someone will ask for one odd field on one form. Each `if` you add to the renderer is paid for by every other form. Add a field type instead, or build that page by hand." },
      ] },
      { type: "tryIt", title: "Add a field without touching code", steps: ["Open Shipments in Studio.", "Add a **Choice** field called *Customs broker* and give it two options.", "Watch the preview, then publish.", "Open the product and create a shipment. Your field is there, and the API already validates it."], link: { label: "Open Studio", to: "/studio/shipment" } },
      { type: "quiz", question: "A customer wants phone numbers to be clickable. Where does the change belong?", options: [
        { text: "In RecordForm, checking whether the field is called `phone`", correct: false, why: "The renderer would start to know about particular fields. The next customer calls it `mobile`." },
        { text: "In the contract as a new `phone` type, plus a registry entry", correct: true, why: "Every phone field for every customer gets it, and the compiler lists each place that has to handle the new type." },
        { text: "In the server's display text, as an HTML link", correct: false, why: "Then the server is writing markup. A mobile client couldn't use it, and you'd have to trust that HTML." },
      ] },
    ],
  },
  {
    slug: "rules", part: "Data described by data", minutes: 10,
    title: "Rules that travel as data",
    question: "How do you put logic in a schema without putting code in it?",
    blocks: [
      { type: "prose", md: `
Fields and layouts get you a form. Then someone says: *"Only show Delay reason when the shipment is delayed. And then it's required."*

Now the schema needs logic. The tempting answer is to store a bit of JavaScript and evaluate it. Don't. Whoever can edit a schema could then run code in every user's browser, and your server would have to run that JavaScript as well.

Instead, write the rule as a small tree of data.
` },
      { type: "code", file: "packages/contract/src/expression.ts", region: "expression-schema", caption: "The entire language: values, variables and a fixed list of operators." },
      { type: "demo", demo: "rule-playground", title: "Change the record, watch the rules", caption: "These are the shipment object's real rules, evaluated in your browser as you change the values." },
      { type: "code", file: "packages/contract/src/expression.ts", region: "evaluate", caption: "The evaluator. It can only reach the values it is given." },
      { type: "prose", id: "two-gates", title: "The same rule, checked twice", md: `
The browser checks rules so people get an answer while typing. The server checks them because a browser can't be trusted: anyone can call the API directly.

Usually those are two implementations, in two languages, and they slowly drift apart. The form accepts something the API rejects, or worse, the other way round. Here both import \`validateRecord\` from the contract package, so they agree because they are the same function.
` },
      { type: "code", file: "packages/contract/src/rules.ts", region: "validate-record", caption: "Called on every keystroke by the form and on every save by the API." },
      { type: "demo", demo: "two-gates", title: "Switch off the browser's checks", caption: "Enter more occupied spaces than the depot has. With browser checks off, the request really goes out and the server refuses it with the same message." },
      { type: "company", company: "Salesforce", headline: "Two sources of \"required\", and dependent picklists",
        points: ["Whether a field is required on a form comes from the *layout item*, which can be stricter than the field itself.", "Picklists can depend on another field. The API returns the allowed values together with the controlling field's values, so a client can narrow the choices without asking again."],
        sources: ["sf-layout", "sf-uiapi"], ourTake: "Our `requiredWhen` on layout items and `dependsOn` on selects follow both ideas. Try Transport and Service on the shipment form." },
      { type: "compare", title: "How much language do you need?", columns: ["Option", "Can express", "Risk"], rows: [
        ["Fixed properties (`min`, `max`)", "The usual checks", "Runs out quickly"],
        ["`showWhen: { field, equals }`", "One condition", "The first \"and\" breaks it"],
        ["An expression tree, as here", "Conditions and simple sums", "Hard to write by hand, so it needs a builder"],
        ["A formula language with text syntax", "What spreadsheet users expect", "You maintain a parser and good error messages"],
        ["JavaScript strings", "Everything", "Everything"],
      ] },
      { type: "costs", items: [
        { title: "The language wants to grow", detail: "Every request will be for one more operator. Each is easy alone. After fifty you own a programming language with no debugger. Say no early." },
        { title: "Rules can point at things that are gone", detail: "Remove a field and a rule may still mention it. That's why Studio checks every rule before publishing." },
      ] },
      { type: "quiz", question: "Delay reason is hidden because the status is Booked, but the record still has an old, invalid value in it. Should saving fail?", options: [
        { text: "Yes, invalid data is invalid data", correct: false, why: "The person would see an error about a field that isn't on their screen, with no way to fix it." },
        { text: "No, hidden fields are skipped", correct: true, why: "You can't ask someone to fix what they can't see. If the field becomes visible again, it's checked again." },
      ] },
    ],
  },
]
