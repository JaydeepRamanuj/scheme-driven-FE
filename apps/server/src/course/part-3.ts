import type { LessonDraft } from "./course.ts"

export const partThree: LessonDraft[] = [
  {
    slug: "screens", part: "Screens described by data", minutes: 11,
    title: "When the server decides the screen",
    question: "How can a page's contents and order change without shipping a new client?",
    blocks: [
      { type: "prose", md: `
Field definitions can draw a form or a table. They can't draw a home page. "Three numbers, then a list of late shipments, then a chart" isn't a property of any object. It's a decision about a screen, and those decisions change all the time.

In server-driven UI the response *is* the screen: a list of sections, each with a type and ready-to-show data, plus a layout that says where they go.
` },
      { type: "demo", demo: "sections-lab", title: "Break a section, change the device", caption: "This is the real home screen response. Make one section fail and look at what survives. Switch to a phone and the server's other layout is used." },
      { type: "code", file: "packages/contract/src/screens.ts", region: "section-envelope", caption: "The shape of every screen." },
      { type: "prose", id: "how-big", title: "How big should a section be?", md: `
This is the decision that makes or breaks such a system. There are two ways to go wrong.

**Too small.** The server sends text, boxes, colours and padding. Now you've invented a worse HTML. Every screen is a huge tree, the server has opinions about pixels, and each client looks slightly wrong.

**Too big.** The server sends \`type: "homePage"\`. That's only a feature flag. Any real change needs a new client.

The useful size is something a designer would name: *a row of numbers*, *a list of records*, *a banner*. The server decides which ones, in what order, with what data. The client decides how each one looks and behaves.

You can see the same line in the \`tone\` property. The server says a number is \`bad\`. It never says red.
` },
      { type: "request", title: "The home screen", path: "/screens/home", lookFor: ["`sections` is a flat list. It says what exists.", "`layouts` refers to sections by id, once for wide screens and once for narrow ones.", "`meta.trace` explains why each section is there. You'd only send that to staff."] },
      { type: "company", company: "Airbnb", headline: "Sections, screens and actions",
        points: ["Its Ghost Platform gives clients three things: *sections* (independent groups of related components), *screens* (where and how sections appear) and *actions* (what happens on interaction).", "A screen has a layout per form factor that places sections by reference.", "Each section carries a component type as well as its data, so the same data can be drawn differently in another context. Clients register a component for each of those types."],
        sources: ["airbnb-ghost", "airbnb-infoq"], ourTake: "Our envelope, layouts and registry follow this closely. Our `variant` on number rows is a small version of their component type." },
      { type: "company", company: "Shopify", headline: "The Shop app's store screen",
        points: ["The client used to decide layout and components, so experiments waited for a weekly release.", "Now the server decides which sections appear, such as Best Sellers or New Arrivals, and whether each is a grid or a shelf.",
          "For layouts an old client doesn't know, they made the client responsible: it draws a default layout instead.", "On the server: templates, an orchestrator, a data-loading layer and GraphQL on top."],
        sources: ["shop-app"], ourTake: "Our server has the same parts under other names: a screen definition is the template, `composeScreen` is the orchestrator, and the resolvers load the data." },
      { type: "code", file: "apps/server/src/screens/compose.ts", region: "compose", caption: "Building a screen. Note that every section has its own try and catch." },
      { type: "prose", id: "isolate", title: "Sections fail alone, twice", md: `
A home page gathers data from many places. If any failure fails the page, the page is as reliable as its worst part.

On the server, all sections are built at the same time and each may fail alone. The failure is written to the trace and the rest is sent.

On the client, each section's data is checked right before it's drawn. Look at the comment on \`sectionEnvelopeSchema\` above: the envelope is strict, but \`data\` is deliberately \`unknown\`. If we validated the entire response at once, one section with a new shape would throw away six good ones.
` },
      { type: "code", file: "apps/web/src/sdui/screen-view.tsx", region: "render-section", caption: "Draw it, or draw its fallback, or draw nothing. Never crash." },
      { type: "company", company: "Yelp", headline: "One framework after several",
        points: ["Several product teams had each built their own server-driven framework. CHAOS replaced them with one, for web and mobile.", "A view's features are built in parallel, and each is wrapped in error handling. If one fails it is dropped and the rest stays, unless developers marked it as *essential*."],
        sources: ["yelp-chaos", "yelp-backend"], ourTake: "The *essential* flag is a good idea we left out. A checkout without its payment section shouldn't render at all." },
      { type: "costs", items: [
        { title: "Debugging crosses a border", detail: "\"Why is this button missing?\" may be answered on the server, in the data, in a version rule or in the client. Without a trace like ours, you guess." },
        { title: "The first paint waits for the network", detail: "Without the response there is no screen at all, so caching stops being optional." },
        { title: "Two teams must agree on every new section", detail: "It needs a contract, a resolver and a component before anyone sees anything." },
      ] },
      { type: "quiz", question: "Designers want the late-shipments number to be larger and red. Which side changes?", options: [
        { text: "The server adds `fontSize` and `color` to the section", correct: false, why: "From then on every client has to obey pixel values from a server that can't see its screen." },
        { text: "The client changes how `tone: \"bad\"` looks", correct: true, why: "The server already said what it means. How that meaning looks is the client's job, and every section using the tone improves with it." },
      ] },
    ],
  },
  {
    slug: "actions", part: "Screens described by data", minutes: 8,
    title: "Buttons described as data",
    question: "If the server sends the button, who decides what it does?",
    blocks: [
      { type: "prose", md: `
A screen made of data needs buttons made of data. A button can't carry a function, because functions don't survive JSON. So it carries a description of what to do, and the client has a small set of handlers.
` },
      { type: "code", file: "packages/contract/src/screens.ts", region: "actions", caption: "Everything a server response can ask the client to do." },
      { type: "demo", demo: "action-lab", title: "Run some actions", caption: "Each card is an action exactly as the server would send it. The last one doesn't exist in this client." },
      { type: "code", file: "apps/web/src/sdui/use-actions.tsx", region: "action-registry", caption: "The other registry: action type in, behaviour out. Like the fields, the compiler keeps it complete." },
      { type: "prose", id: "names", title: "Names, not URLs", md: `
An obvious design is \`{ type: "request", method: "POST", url: "/shipments/42/deliver" }\`. It's very flexible, and that is the problem.

Every URL becomes part of what old clients depend on, so you can't change your routes. And anyone who manages to alter a response can point your users' browsers, with their login, at any endpoint they like.

So an action names a **command**: \`shipment.deliver\`. What it means, who may use it and how it's done are decided on the server.
` },
      { type: "code", file: "apps/server/src/commands/commands.ts", region: "commands", caption: "Commands are ordinary server code. They reply with more actions, which we call effects." },
      { type: "prose", id: "effects", title: "The reply says what happens next", md: `
After "Mark as delivered" the client should show a message and reload some data. If the client decides that, this knowledge is baked into old versions. Here the command's reply is a list of actions, so the server can change what happens afterwards for everyone.
` },
      { type: "prose", id: "available", title: "Only offer what is possible", md: `
A delivered shipment can't be delivered again. The client could work that out from the status, and then the rule lives in two places.

Instead, a record arrives together with the buttons that make sense for it now, for this person. The client shows what it's given. The rule stays in one place.
` },
      { type: "code", file: "apps/server/src/commands/commands.ts", region: "record-buttons", caption: "Which buttons a record gets. The command still checks permissions itself: a hidden button is not security." },
      { type: "request", title: "A record with its buttons", path: "/objects/shipment/records/shp_2047", lookFor: ["`buttons` contains the action and the label.", "Send the header `X-Role: finance` and the list is empty."] },
      { type: "company", company: "Yelp", headline: "When the actions run out",
        points: ["Yelp uses CHAOS for the content of its AI Assistant's conversations.", "The assistant also needed text input and network requests, which the framework didn't have. Adding them would have delayed the launch, so navigation and message input stayed native and only the conversation is server-driven."],
        sources: ["yelp-assistant"], ourTake: "A sensible limit. When a screen is mostly live interaction, write it as code and put server-driven parts inside it." },
      { type: "quiz", question: "Why does `runCommand` carry an optional `confirm` text, when the client could ask \"Are you sure?\" itself?", options: [
        { text: "So the server can decide which commands need confirming, and with what words", correct: true, why: "Whether something is dangerous depends on the business. The client only knows how to show a question." },
        { text: "Because the client can't show dialogs", correct: false, why: "It can, and it does. It just doesn't know when one is needed." },
      ] },
    ],
  },
]
