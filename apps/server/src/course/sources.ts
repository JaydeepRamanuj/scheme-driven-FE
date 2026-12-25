import type { Source } from "@overprint/contract"

const summary = "summary" as const

/**
 * Where company claims come from. "summary" means the claim was checked against
 * search extracts of the page, because the build environment couldn't open it.
 */
export const sources: Source[] = [
  { id: "airbnb-ghost", publisher: "Airbnb Engineering", title: "A Deep Dive into Airbnb's Server-Driven UI System (2021)", url: "https://medium.com/airbnb-engineering/a-deep-dive-into-airbnbs-server-driven-ui-system-842244c5f5", basis: summary },
  { id: "airbnb-infoq", publisher: "InfoQ", title: "Airbnb's Server-Driven UI Platform", url: "https://www.infoq.com/news/2021/07/airbnb-server-driven-ui", basis: summary },
  { id: "netflix-infoq", publisher: "InfoQ", title: "Netflix's use of server-driven UI, QCon London 2024", url: "https://www.infoq.com/news/2024/07/netflix-server-driven-ui", basis: summary },
  { id: "netflix-talk", publisher: "InfoQ", title: "Server-Driven UI: Mobile and Beyond (talk by Christopher Luu)", url: "https://www.infoq.com/presentations/server-ui-mobile", basis: summary },
  { id: "yelp-chaos", publisher: "Yelp Engineering", title: "CHAOS: Yelp's Unified Framework for Server-Driven UI (2024)", url: "https://engineeringblog.yelp.com/2024/03/chaos-yelps-unified-framework-for-server-driven-ui.html", basis: summary },
  { id: "yelp-backend", publisher: "Yelp Engineering", title: "Exploring CHAOS: Building a Backend for Server-Driven UI (2025)", url: "https://engineeringblog.yelp.com/2025/07/chaos-inside-yelps-sdui-framework.html", basis: summary },
  { id: "yelp-consistent", publisher: "Yelp Engineering", title: "How Yelp Keeps Server-Driven UI Consistent Across Four Platforms (2026)", url: "https://engineeringblog.yelp.com/2026/04/keeping-server-driven-ui-consistent-across-platforms.html", basis: summary },
  { id: "doordash", publisher: "DoorDash Engineering", title: "Improving Development Velocity with Generic, Server-Driven UI Components (2021)", url: "https://careersatdoordash.com/?p=5364", basis: summary },
  { id: "zalando", publisher: "Zalando Engineering", title: "Transitioning to Appcraft: Evolution of Zalando's Server-Driven UI Framework (2024)", url: "https://engineering.zalando.com/posts/2024/05/appcraft.html", basis: summary },
  { id: "duolingo", publisher: "Duolingo", title: "Server-Driven UI", url: "https://blog.duolingo.com/server-driven-ui/", basis: summary },
  { id: "shop-app", publisher: "Shopify Engineering", title: "Server-Driven UI in the Shop App", url: "https://shopify.engineering/server-driven-ui-in-shop-app", basis: summary },
  { id: "shopify-definitions", publisher: "Shopify", title: "About metafield definitions", url: "https://shopify.dev/docs/apps/build/metafields/definitions", basis: summary },
  { id: "shopify-update", publisher: "Shopify", title: "metafieldDefinitionUpdate", url: "https://shopify.dev/docs/api/admin-graphql/latest/mutations/metafieldDefinitionUpdate", basis: summary },
  { id: "shopify-invalid", publisher: "Shopify Help Center", title: "Fixing metafield validation errors", url: "https://help.shopify.com/en/manual/custom-data/metafields/fixing-metafield-validation-errors", basis: summary },
  { id: "sf-multitenant", publisher: "Salesforce", title: "The Force.com Multitenant Architecture", url: "https://developer.salesforce.com/wiki/multi_tenant_architecture", basis: summary },
  { id: "sf-uiapi", publisher: "Salesforce", title: "Get Started with User Interface API", url: "https://developer.salesforce.com/docs/atlas.en-us.uiapi.meta/uiapi/", basis: summary },
  { id: "sf-fieldvalue", publisher: "Salesforce", title: "User Interface API: Field Value", url: "https://developer.salesforce.com/docs/atlas.en-us.264.0.uiapi.meta/uiapi/ui_api_responses_field_value.htm", basis: summary },
  { id: "sf-layout", publisher: "Salesforce", title: "User Interface API: Get Record Layout Metadata", url: "https://developer.salesforce.com/docs/atlas.en-us.uiapi.meta/uiapi/ui_api_resources_record_layout.htm", basis: summary },
  { id: "sf-etag", publisher: "Salesforce", title: "User Interface API: Authentication, Versioning, Limits, ETag, and More", url: "https://developer.salesforce.com/docs/atlas.en-us.uiapi.meta/uiapi/ui_api_get_started_intro.htm", basis: summary },
  { id: "stripe-versioning", publisher: "Stripe", title: "APIs as infrastructure: future-proofing Stripe with versioning (2017)", url: "https://stripe.com/blog/api-versioning", basis: summary },
  { id: "stripe-docs", publisher: "Stripe", title: "How API versioning works", url: "https://docs.stripe.com/api/versioning", basis: summary },
  { id: "thoughtworks", publisher: "Thoughtworks Technology Radar", title: "Server-driven UI", url: "https://www.thoughtworks.com/en-us/radar/techniques/server-driven-ui", basis: summary },
  { id: "jsonforms", publisher: "JSON Forms", title: "Documentation", url: "https://jsonforms.io/docs/", basis: summary },
  { id: "statsig", publisher: "Statsig", title: "How evaluation works", url: "https://docs.statsig.com/sdks/how-evaluation-works", basis: summary },
  { id: "launchdarkly", publisher: "LaunchDarkly", title: "How to update the flag salt", url: "https://support.launchdarkly.com/hc/en-us/articles/36961986486811-How-to-update-the-flag-salt", basis: summary },
  { id: "lyft-api", publisher: "InfoQ", title: "Lyft's API design with Envoy and protobuf (talk)", url: "https://www.infoq.com/presentations/api-envoy", basis: summary },
  { id: "lyft-live", publisher: "InfoQ", title: "How Lyft uses Live Activities", url: "https://www.infoq.com/news/2024/04/lyft-live-activities-ios", basis: summary },
  { id: "a2ui", publisher: "Google Developers Blog", title: "Introducing A2UI: An open project for agent-driven interfaces", url: "https://developers.googleblog.com/en/introducing-a2ui-an-open-project-for-agent-driven-interfaces/", basis: summary },
  { id: "a2ui-10", publisher: "Google Developers Blog", title: "A2UI 1.0", url: "https://developers.googleblog.com/en/a2ui-1-0-generative-ui", basis: summary },
]
