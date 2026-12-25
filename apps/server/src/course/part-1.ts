import type { LessonDraft } from "./course.ts"

export const partOne: LessonDraft[] = [
  {
    slug: "why", part: "The idea", minutes: 8,
    title: "Describe the screen, don't write it",
    question: "What problem makes a company move its forms and pages out of the code?",
    blocks: [
      { type: "prose", md: `
Imagine you sell software to 200 businesses. A freight company wants a "Delay reason" field. A clinic wants "Allergies", but receptionists mustn't see it. Next week a third customer wants something else.

If every form is a component someone wrote, each request is a ticket, a pull request and a deploy. With 200 customers you either say no all day or fill your code with \`if (customer === "kestrel")\`.

The way out is to stop writing screens and start **describing** them. The description is data. A server stores it and sends it, and one general renderer turns it into a screen. Adding a field becomes an edit to data, and data can change without a deploy.
` },
      { type: "demo", demo: "two-businesses", title: "One table component, two businesses", caption: "Switch the business. The component, the page and the API route stay the same. Only the metadata and records differ." },
      { type: "prose", id: "two-layers", title: "Two layers with similar names", md: `
People say "schema-driven" about two different things. Keep them apart and the rest of this course gets much easier.

**Metadata-driven UI.** The server describes the *data*: which fields exist, their types, their rules, how a form groups them. The client works out what to draw. This suits the many similar pages of business software.

**Server-driven UI.** The server describes the *screen*: a list of sections, their order, and what each button does. This suits home pages, dashboards and onboarding, where the arrangement itself keeps changing.

This project builds both. A shipment form is metadata-driven. The Operations home page is server-driven.
` },
      { type: "compare", title: "Four levels of describing", columns: ["Level", "What is data", "Example", "The price"], rows: [
        ["Hard-coded", "Nothing", "A signup page", "Every change is a deploy"],
        ["Metadata-driven", "Fields, rules, layouts", "Salesforce record pages", "You maintain a general renderer"],
        ["Server-driven", "Sections, order, actions", "Airbnb listing pages", "Old clients must cope with new sections"],
        ["Low-code builder", "Almost everything", "Internal tool builders", "You are building a programming environment"],
      ] },
      { type: "company", company: "DoorDash", headline: "Moved UI decisions to the backend to release faster",
        points: ["Wanted to rely more on backend releases and less on mobile releases, which wait for app stores.", "Different teams kept building near-identical views, because business logic and view logic were hard to keep apart while the company grew.", "It was their second attempt. One of the stated goals was fixing problems from an earlier server-driven design."],
        sources: ["doordash"], ourTake: "The reason to do this is organisational before it is technical: many teams, slow releases, repeated work. If you have none of those, a normal React page is better." },
      { type: "prose", id: "before", title: "What the first version of this project missed", md: `
The demo that used to live in this repository had a schema, a form renderer and a table renderer. It was a fair proof of the idea. But the schema was a TypeScript object inside the browser bundle, and the API calls were timers.

That means changing the schema still needed a deploy, which is the one thing a schema is supposed to avoid. Moving it behind a real API raises all the interesting questions:

- Who checks the data, now that the form isn't hand-written?
- How do you store fields that didn't exist yesterday?
- What happens to a browser tab that was opened last week?
- Who is allowed to change a schema, and how do they undo a mistake?

Each lesson takes one of them.
` },
      { type: "tryIt", title: "See it for yourself", steps: ["Open the product and look around as Kestrel Freight.", "Turn on **X-ray** in the header. Blue is schema, orange is data, green is rules.", "Change **Business** to Marigold Clinics. Nothing reloads and no other code runs."], link: { label: "Open the product", to: "/product" } },
      { type: "quiz", question: "A team wants to reorder their app's home page every week without releasing the app. Which layer fits?", options: [
        { text: "Metadata-driven UI", correct: false, why: "Metadata describes fields and records. It says nothing about which sections a home page has, or their order." },
        { text: "Server-driven UI", correct: true, why: "The arrangement of the screen is what keeps changing, so the arrangement should be data." },
        { text: "Neither, just deploy weekly", correct: false, why: "Reasonable on the web. In an app store, people update late or never, so old versions keep the old order." },
      ] },
    ],
  },
  {
    slug: "contract", part: "The idea", minutes: 9,
    title: "One contract for both sides",
    question: "How do two programs agree on a shape that keeps changing?",
    blocks: [
      { type: "prose", md: `
Once screens arrive as data, the shape of that data is the most important design in the system. The server writes it and the client reads it. If their ideas of a "field" drift apart, nothing fails at build time. Someone just sees a blank page.

So the shape gets its own package, \`packages/contract\`, and both sides import it.
` },
      { type: "code", file: "packages/contract/src/metadata.ts", region: "field-schema", caption: "Every kind of field this system understands. This is a discriminated union: `type` decides which other properties are allowed." },
      { type: "prose", id: "why-union", title: "Why a union and not one big object", md: `
The easy version is one object with everything optional: \`options?\`, \`min?\`, \`currency?\`, \`to?\`. Then a date with options is legal, a select without options is legal, and every reader has to guess.

With a union, impossible fields can't be written down. When code checks \`field.type === "select"\`, TypeScript knows \`field.options\` exists. When someone adds a type to this list, every \`switch\` and lookup that doesn't handle it stops compiling. Lesson 5 depends on that.
` },
      { type: "demo", demo: "contract-check", title: "Try to break the contract", caption: "Edit the field definition. This runs the same check the server runs before saving a definition." },
      { type: "prose", id: "runtime", title: "Types disappear, so check at runtime too", md: `
TypeScript types are gone once the code runs. A tab from last week, a proxy error page or a bug on the server can all send something your types never allowed.

That's why these are Zod schemas. The type is *inferred* from the schema with \`z.infer\`, so there is one definition doing two jobs. The server checks its own output before sending. The client checks each response before using it.

There's one place where the client deliberately checks less, and it matters. You'll meet it in the lesson on screens.
` },
      { type: "request", title: "The contract, for programs that don't speak TypeScript", path: "/contract/metadata", lookFor: ["This is standard JSON Schema, generated from the same Zod definition.", "A Python service or a mobile app can validate against it without sharing our code."] },
      { type: "company", company: "Airbnb", headline: "One shared schema for web, iOS and Android",
        points: ["Airbnb names a single, shared GraphQL schema across all three platforms as the key decision that let its system scale.", "Clients are written in TypeScript, Swift and Kotlin, but they receive the same sections and actions."],
        sources: ["airbnb-ghost"], ourTake: "The technology matters less than the word *single*. We use Zod because both our sides are TypeScript. With Swift and Kotlin clients you need a neutral format with code generation." },
      { type: "company", company: "Lyft", headline: "Protobuf, where size and strict types matter",
        points: ["Product engineers define models in protobuf, and client and server code is generated from them.", "Live Activities on iOS allow only 4 KB per update. Lyft uses protobuf to keep its server-driven content under the limit."],
        sources: ["lyft-api", "lyft-live"], ourTake: "JSON is easier to learn from because you can read it in the network tab. Protobuf wins when payload size is a hard limit." },
      { type: "compare", title: "Ways to share a contract", columns: ["Option", "Good at", "Watch out for"], rows: [
        ["Zod or similar", "One TypeScript codebase, runtime checks included", "Other languages need the exported JSON Schema"],
        ["GraphQL", "Many clients that each want different fields", "Gateway, code generation, a caching story to learn"],
        ["Protobuf", "Small payloads, many languages", "Unreadable on the wire"],
        ["Shared TypeScript types only", "Zero cost", "No protection once the code is running"],
      ] },
      { type: "quiz", question: "The server starts sending a new field type, `rating`. A client from before that change receives it. What should happen?", options: [
        { text: "The client's check fails and the page shows an error", correct: false, why: "That is what this project's metadata endpoint does today, and it is strict on purpose for a web app you can reload. For clients that can't update, you need the techniques in lesson 9." },
        { text: "The client skips what it doesn't know and shows the rest", correct: true, why: "This is the behaviour you want for clients you can't update. We build it for screens, where each section is checked separately." },
        { text: "The server should never add field types", correct: false, why: "Then the system could never grow. The skill is adding things without breaking readers." },
      ] },
    ],
  },
]
