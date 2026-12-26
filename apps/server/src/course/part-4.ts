import type { LessonDraft } from "./course.ts"

export const partFour: LessonDraft[] = [
  {
    slug: "versions", part: "Running it for real", minutes: 11,
    title: "Old clients never go away",
    question: "How do you change a format that software from last year is still reading?",
    blocks: [
      { type: "prose", md: `
On the web you can nearly force everyone onto the newest version. Nearly: tabs stay open for weeks. In app stores you can't. People keep versions for years.

Every one of those clients will ask your server for a screen today, and it only knows the sections that existed when it was built. This is the hardest part of server-driven UI, and the part most tutorials leave out.
` },
      { type: "demo", demo: "old-clients", title: "Run an old build against today's server", caption: "Choose a build. It really uses the components that build had. Then stop it from telling the server its version, and watch the client defend itself." },
      { type: "prose", id: "two-problems", title: "Two different problems", md: `
**A section that didn't exist.** In October we added \`capacity\`, a list of meters. A June client has no component for it. No rewriting of the data can fix that.

**A section whose shape changed.** In June, number rows went from \`{ title, number }\` to \`{ label, value, display }\`. A March client has the component but can't read the new data.

The first needs a **fallback**. The second needs a **translation**.
` },
      { type: "code", file: "apps/server/src/screens/compose.ts", region: "capacity-with-fallback", caption: "A new section brings its own fallback, made from a section every client already has." },
      { type: "code", file: "apps/server/src/screens/versions.ts", region: "version-changes", caption: "Each breaking change is a small module that knows how to undo itself." },
      { type: "code", file: "apps/server/src/screens/versions.ts", region: "walk-back", caption: "Start from today's format and step back in time until the client's version is reached." },
      { type: "prose", id: "why-back", title: "Why walk backwards", md: `
The alternative is \`if (version < "2026-06-01")\` spread through the code that builds screens. After a few years nobody dares touch it.

Walking back keeps the mess in one file. The code that builds screens only knows today's format. An old format is a chain of small steps, and when nobody uses a version any more, you delete its step.

Notice a detail in the test for this: the fallback for \`capacity\` is itself a number row in *today's* format. For a March client it has to be translated as well, which works because fallbacks go through the same chain.
` },
      { type: "company", company: "Stripe", headline: "Dated versions and change modules",
        points: ["Versions are named after dates. Each breaking change is wrapped in a module with its documentation, a transformation and the resources it affects.", "A response is built in the newest format, then walked back through the modules until it reaches the version the caller is on.", "Since September 2024, monthly releases contain no breaking changes, and breaking ones come twice a year.", "Stripe says plainly that each old version has a cost: more code to understand and maintain."],
        sources: ["stripe-versioning", "stripe-docs"], ourTake: "Stripe does this for a data API. It fits screens just as well, since a screen response is an API response." },
      { type: "company", company: "Netflix", headline: "New components bring a fallback",
        points: ["Its Growth team uses server-driven UI for customer messages on mobile, web and TV, built as a wrapper around the company's design system.", "A new component must define a fallback made from baseline components, which every client is guaranteed to have.", "Fallbacks can have fallbacks. The server keeps going until it reaches something the client asked for.",
          "Netflix names the costs as well: old apps that will never be updated, harder debugging with more layers in between, and weak offline support."],
        sources: ["netflix-infoq", "netflix-talk"], ourTake: "Asked what he would do differently, the speaker put settling the baseline components earlier on the list. Decide which sections are yours, and never break them." },
      { type: "company", company: "Yelp", headline: "Versions per component",
        points: ["Component types carry a version, for example `chaos.button.v1`.", "Each client sends the version of its *spec*, a list of the components it supports, such as `android@23.0`. The server looks up which version of each component is safe to send.", "A breaking change raises the major version, and the tooling then generates an empty `migrate()` method that turns the new version into the old one. Filling it in is strongly recommended. Until someone does, it throws an error.", "For whole features, developers list what a client must support for each variant. The first variant that fits is used, and if none fits the feature is left out."],
        sources: ["yelp-chaos", "yelp-backend", "yelp-consistent"], ourTake: "`migrate()` is our `undo` for a single component. That scales better when many teams add components. One date for everything, as we do, is easier to think about." },
      { type: "company", company: "Zalando", headline: "Moved versioning to the server",
        points: ["In its first framework, server and clients exchanged schema versions, which led to a few incidents. In its successor, Appcraft, the logic stays on the server, which can also switch off a faulty component for particular app versions.", "It also moved from large tiles to small primitives with flexible layout."],
        sources: ["zalando"], ourTake: "Note the second point. Zalando went for smaller building blocks than we did. That gives more freedom and leaves less to each client." },
      { type: "company", company: "Duolingo", headline: "Keep the old screen, refresh only its data",
        points: ["A response has two parts: the *UI configuration* (screens, components, styles) and the *data model* (texts, prices, values).", "The client stores the UI configuration, which it is known to be able to display.", "If a client is too old for the newest configuration, the server sends only the data model. The client draws its stored layout with fresh prices and texts.", "Their reason: no version checks scattered through the backend."],
        sources: ["duolingo"], ourTake: "A third way, next to translation and fallback, and the least work per change. The price is that old clients stay on an old design. It needs layout and data to be separate, and our sections mix the two." },
      { type: "quiz", question: "A March client is told about the `capacity` section. What does it receive?", options: [
        { text: "The section as it is, which it ignores", correct: false, why: "That only happens if it doesn't tell the server its version. Then it draws the fallback if it can read it." },
        { text: "The fallback, translated to the March format", correct: true, why: "The October step swaps in the fallback. The June step then rewrites its items to `title` and `number`." },
        { text: "An error asking people to update", correct: false, why: "The easy way out, and sometimes the right one for very old versions. But it takes the screen away from someone who only wanted to see their shipments." },
      ] },
    ],
  },
  {
    slug: "caching", part: "Running it for real", minutes: 8,
    title: "Fast, and never stale",
    question: "If every screen needs a definition first, isn't everything slower?",
    blocks: [
      { type: "prose", md: `
A hand-written form is in the bundle. Ours has to be fetched before anything can appear. Done naively, that adds a wait to every page.

But definitions rarely change. So keep them, and ask a much cheaper question each time: *is this still the one you have?*
` },
      { type: "demo", demo: "etag-lab", title: "Ask twice", caption: "Ask for the definition a few times and compare the sizes. Then change the definition and ask again." },
      { type: "prose", id: "etag", title: "How the question works", md: `
The server sends each response with an **ETag**, a fingerprint of its contents. The client keeps both. Next time it sends the fingerprint back in \`If-None-Match\`. If the contents would be the same, the server answers \`304 Not Modified\` with no body.

It still costs a round trip, but you never show an outdated form. For a shorter wait, show the saved copy at once and correct it if the answer is different. TanStack Query does that for us in this app.
` },
      { type: "code", file: "apps/server/src/platform/etag.ts", region: "conditional-json", caption: "The server's half." },
      { type: "code", file: "apps/web/src/lib/api.ts", region: "etag-cache", caption: "The client's half. Browsers can do this by themselves. We do it by hand so you can watch it in the Requests panel." },
      { type: "prose", id: "vary", title: "The line that prevents a data leak", md: `
Look at \`Vary\` in the server code. The URL \`/metadata/shipment\` gives a different answer to an operations lead than to a dispatcher.

A shared cache in between, such as a CDN, normally looks only at the URL. It could store the lead's version and hand it to a dispatcher, cost fields and all. \`Vary\` tells it which headers matter, and \`private\` tells it not to store this at all.

The client has the same trap. That's why its cache key contains who is asking.
` },
      { type: "company", company: "Salesforce", headline: "The same mechanism in its UI API",
        points: ["Responses carry an ETag that identifies that representation, and a new one is generated when it changes.", "Clients send it in `If-None-Match` and get a 304 when nothing changed."],
        sources: ["sf-etag"], ourTake: "Nothing special is needed. This is ordinary HTTP, used where it pays off most." },
      { type: "prose", id: "push", title: "Telling clients that something changed", md: `
Asking works when someone opens a page. What about a page that's already open when an admin publishes?

The server keeps a connection open to each browser and sends a short note: *shipment changed*. It doesn't send the new definition. Different people may see different versions of it, so each client asks for its own copy through the normal route, with its own permissions.
` },
      { type: "code", file: "apps/server/src/app.ts", region: "live-events", caption: "Server-sent events: one-way, over ordinary HTTP, with automatic reconnects in the browser." },
      { type: "tryIt", title: "Watch it happen", steps: ["Open Shipments in the product in one tab, and Studio in another.", "Rename a field in Studio and publish.", "Look at the first tab. The column heading has already changed."], link: { label: "Open Studio", to: "/studio/shipment" } },
      { type: "quiz", question: "Why not simply let browsers keep definitions for an hour (`max-age=3600`)?", options: [
        { text: "It would be slower", correct: false, why: "It would be faster: no request at all for an hour." },
        { text: "People would fill in an outdated form for up to an hour after a change", correct: true, why: "They'd miss a new required field and only learn about it when the server refuses to save. If you need that speed, put a version in the URL, so a new version is a new address." },
      ] },
    ],
  },
  {
    slug: "people", part: "Running it for real", minutes: 10,
    title: "Same address, different people",
    question: "How does one definition serve someone who may see less, or someone in a test group?",
    blocks: [
      { type: "prose", md: `
Two people open the same page and should get different things. Sometimes because one of them isn't *allowed* to see something. Sometimes because you're *testing* two versions. Both are solved in the same place: the server shapes the response before it leaves.
` },
      { type: "demo", demo: "roles", title: "One shipment, three roles", caption: "The same record requested three times with a different role. Compare the Money section." },
      { type: "prose", id: "removed", title: "Removed, not hidden", md: `
The easy mistake is sending everything with \`hidden: true\` and letting the client hide it. The value is then in the network tab for anyone who looks.

Here, a field you may not read is removed from the definition, the form, the lists, the records, the history and the rules. It also can't be used for sorting or filtering. The client doesn't hide the cost. It has never heard of it.
` },
      { type: "code", file: "apps/server/src/metadata/access.ts", region: "metadata-for", caption: "Cutting a definition down to what one role may know about." },
      { type: "prose", id: "leaks", title: "Leaks come from the side", md: `
Direct access is easy to block. The surprises are indirect. *Margin* is calculated from price and cost, so anyone who sees margin and price can work out the cost. It has to be restricted too.

A person will forget that, so Studio warns when a formula reads a restricted field without being restricted itself. Whenever you spot a mistake that people will keep making, let the tool look for it.
` },
      { type: "company", company: "Salesforce", headline: "Permissions applied before the response",
        points: ["Its User Interface API checks field-level security, sharing and object permissions for you.", "What comes back is already limited to what the current user may see, so someone building a custom screen can't forget it."],
        sources: ["sf-uiapi"], ourTake: "The best security feature is one that the next developer can't leave out by accident." },
      { type: "prose", id: "experiments", title: "Testing two versions of a screen", md: `
Because the server arranges the screen, a test is just two arrangements. Our Operations page has two: numbers first, or late shipments first. No client release was needed to start it, and none is needed to end it.

One question remains: who gets which? You want each person to always get the same one, but storing a choice for every visitor is a lot of bookkeeping. So don't store it. Calculate it.
` },
      { type: "code", file: "apps/server/src/screens/experiments.ts", region: "assign", caption: "The same device and experiment always give the same number, so nothing needs storing." },
      { type: "demo", demo: "experiment-lab", title: "Assign some visitors", caption: "Each dot is a visitor with a random id, really requested from the server. Ask again for the same visitors and nobody changes sides." },
      { type: "company", company: "Statsig and LaunchDarkly", headline: "The same trick, as a service",
        points: ["Statsig hashes the user id together with a *salt* that belongs to the rule, using SHA-256, and divides the result into buckets.", "The salt is why the same person can land in different groups in different experiments.", "LaunchDarkly works with a salt as well, and warns that changing it reassigns people."],
        sources: ["statsig", "launchdarkly"], ourTake: "We use the experiment's id as the salt. The hash decides who sees what. Measuring which version is better is a separate and harder job that this project doesn't do." },
      { type: "quiz", question: "You remove the experiment id from the hash and use only the device id. What goes wrong?", options: [
        { text: "People switch groups on every visit", correct: false, why: "The device id is stable, so each person still gets a stable answer." },
        { text: "The same people end up in the first group of every experiment", correct: true, why: "Each experiment would split visitors along the same line, so the effects of different tests get mixed up." },
      ] },
    ],
  },
  {
    slug: "publishing", part: "Running it for real", minutes: 9,
    title: "Publishing is a deploy",
    question: "Editing a schema changes production in one click. How do you make that safe?",
    blocks: [
      { type: "prose", md: `
We removed the deploy from the process. We also removed what comes with it: a pull request, a test run, a review, a way back.

A schema change can break production just as badly as code. It needs the same protection, in a form that fits data.
` },
      { type: "compare", title: "The same safety, two worlds", columns: ["For code", "For a schema, here"], rows: [
        ["A branch", "A draft that nobody else sees"],
        ["Continuous integration", "A check that compares draft and live"],
        ["Code review", "A list of what will change, in plain words"],
        ["Release number", "An immutable version"],
        ["Revert", "Publishing an old version again"],
        ["Commit message", "A note in the history"],
      ] },
      { type: "demo", demo: "change-review", title: "Propose a change and read the review", caption: "Pick a change to the Shipment object. It's sent to the real check, which looks at the actual records. Nothing is saved." },
      { type: "prose", id: "levels", title: "Safe, check first, blocked", md: `
A check that only says yes or no isn't much help. Three levels are:

**Safe.** Adding an optional field, renaming a label. Nothing that worked stops working.

**Check first.** Making a field required when 14 records have no value. Allowed, but a person should decide, and the number helps them to.

**Blocked.** Changing a field from number to text, or removing a field that a rule still uses. No confirmation makes that work, so it isn't offered.

As with code, *adding* is safe and *removing or tightening* rarely is.
` },
      { type: "code", file: "apps/server/src/metadata/changes.ts", region: "compare-field", caption: "What may happen to one field. Note that it counts affected records instead of just warning." },
      { type: "company", company: "Shopify", headline: "What can change about a definition",
        points: ["A definition's type, namespace, key and owner type identify it and can't be changed.", "Changing its validations starts a background job that checks the values already stored.", "Values that no longer pass are listed as needing fixes, and the merchant corrects them."],
        sources: ["shopify-update", "shopify-invalid"], ourTake: "We block type changes for the same reason. With 18 records we can check on the spot. With millions you need Shopify's background job." },
      { type: "code", file: "apps/server/src/studio/studio.ts", region: "publish-draft", caption: "Publishing and rolling back. The check runs again at publish time, because data may have changed since the draft was saved." },
      { type: "prose", id: "forward", title: "Going back is going forward", md: `
Rolling back from version 7 to 5 could move a pointer back to 5. Then what is the next version called, and what does the history say happened?

So rolling back publishes the contents of 5 as version 8. History only ever grows, and it tells the truth: we were on 7, and then we went back.
` },
      { type: "tryIt", title: "Make a mistake and undo it", steps: ["In Studio, remove **Weight** from Shipments. Read the warning.", "Publish, and see that it's gone from the product.", "Open **History** and roll back to version 1.", "The field returns with all its values."], link: { label: "Open Studio", to: "/studio/shipment" } },
      { type: "costs", items: [
        { title: "You are now building an internal product", detail: "The editor, the checks and the history take more work than the renderer. Many teams start with definitions in git and no editor at all, which is often enough." },
        { title: "Two sources of truth", detail: "Some definitions come from your code and some from customers. Sooner or later you'll ship a field that a customer already created under the same name. Real platforms give custom names a prefix or namespace." },
      ] },
      { type: "quiz", question: "Which change to a published field is safe without looking at the data?", options: [
        { text: "Making it optional", correct: true, why: "Loosening a rule can't make a valid record invalid." },
        { text: "Lowering its highest allowed value", correct: false, why: "Records above the new limit can't be saved until someone changes them. You have to count them first." },
        { text: "Removing one of its options", correct: false, why: "Records may still use that option." },
      ] },
    ],
  },
  {
    slug: "limits", part: "Running it for real", minutes: 9,
    title: "When not to do this",
    question: "What does it cost, and who should leave it alone?",
    blocks: [
      { type: "prose", md: `
Everything so far makes this look like a good idea. For the right problem it is. For most apps it isn't, and knowing the difference is worth more than knowing how to build it.
` },
      { type: "company", company: "Thoughtworks", headline: "Back to \"Trial\", with a warning",
        points: ["Its Technology Radar once described seeing \"horrendous, overly configurable messes\" that didn't deliver what was promised.", "In April 2026 server-driven UI is rated *Trial*, because more teams succeed with it and patterns from companies like Airbnb and Lyft have made it less complex.", "It still asks for a strong business case, warns about a \"god-protocol\" that nobody can maintain, and advises using it for the most dynamic parts of an app instead of everything."],
        sources: ["thoughtworks"], ourTake: "Read that as a checklist: a business case, a small protocol, and only the parts that really change." },
      { type: "prose", id: "god-protocol", title: "How it goes wrong", md: `
It hardly ever fails on day one. It fails like this:

1. The renderer works, and everyone is pleased.
2. One screen needs slightly more space, so sections get \`paddingTop\`.
3. One customer needs an odd condition, so the rules get five more operators.
4. One form needs a wizard, so layouts get steps, then branches.
5. The schema for a page is now longer than the component it replaced. It has no types, no tests and no debugger, and one person understands it.

Each step was reasonable. What was missing is someone saying *this page is special, build it by hand*. A good system makes that easy and doesn't treat it as a defeat.
` },
      { type: "compare", title: "A quick test", columns: ["Question", "If yes", "If no"], rows: [
        ["Do customers need different fields?", "Metadata-driven, almost certainly", "Normal forms are fine"],
        ["Do you have more than about 20 similar forms?", "A form renderer pays for itself", "Write them. It's quicker"],
        ["Are your users on versions you can't update?", "Server-driven screens help a lot", "On the web you can just deploy"],
        ["Do people who don't code need to change screens?", "You need an editor too, so plan for it", "Keep definitions in git"],
        ["Is this screen unique and important?", "Write it by hand, always", "It may fit the renderer"],
      ] },
      { type: "prose", id: "start-small", title: "If you do need it, start here", md: `
Build it in this order, and stop as soon as your problem is solved.

1. **A contract** for fields, in git, with types and runtime checks.
2. **A registry and one form renderer.** Replace three real forms with it. If that hurts, stop here.
3. **Definitions from an API**, so a change doesn't need a client release.
4. **Rules**, with as few operators as you can manage.
5. **Permissions on the server**, before the first outside customer.
6. **Server-driven sections**, for one screen that really keeps changing.
7. **An editor**, last, when editing files has clearly become the bottleneck.

The demo you showed your manager was steps 1 and 2. That was the right place to begin.
` },
      { type: "company", company: "Google", headline: "The same pattern, for AI agents",
        points: ["A2UI is an open protocol that lets an AI agent describe an interface, which the app draws with its own components.", "It is a declarative data format and not executable code.", "The client has a *catalog* of approved components, and the agent can only ask for those. Catalogs are versioned, and the client says which ones it supports.", "Android offers a Jetpack Compose renderer for it, and version 1.0 has been announced."],
        sources: ["a2ui", "a2ui-10"], ourTake: "You know all of this by now: a contract, a registry, version negotiation, and no code over the wire. The author of the screen has changed from a server to a model, and the pattern hasn't." },
      { type: "tryIt", title: "Where to go from here", steps: ["Add a `rating` field type. Start in `packages/contract/src/metadata.ts` and follow the compiler errors.", "Add an `essential` flag to sections, so a screen refuses to load without them, as Yelp does.", "Split sections into layout and data, so an old client can keep its layout and receive only new data, as Duolingo does.", "Read the decisions behind this project and disagree with one of them."], link: { label: "Read the decisions", to: "/decisions" } },
      { type: "quiz", question: "You're building an app with nine forms for your own team. What should you do?", options: [
        { text: "Build this whole system. It'll be useful later", correct: false, why: "You would spend months on versioning and an editor for nine forms." },
        { text: "Write the nine forms with a good form library", correct: true, why: "If a tenth and an eleventh look the same, extract what they share. You'll know what to extract, because you've written it nine times." },
        { text: "Buy a low-code tool", correct: false, why: "It can be a fair choice for internal tools, but it's a big commitment for nine forms that a React developer finishes in a week or two." },
      ] },
    ],
  },
]
