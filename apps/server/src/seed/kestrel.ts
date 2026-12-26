import type { Expression } from "@overprint/contract"
import { day } from "./dates.ts"
import type { TenantSeed } from "./types.ts"

const status = { var: "status" }
const moving: Expression = { op: "in", args: [status, ["booked", "inTransit", "delayed"]] }
const needsAttention: Expression = {
  op: "or",
  args: [{ op: "eq", args: [status, "delayed"] }, { op: "and", args: [moving, { op: "lt", args: [{ var: "dueOn" }, { op: "today", args: [] }] }] }],
}

type Row = [ref: string, status: string, carrier: string, from: string, to: string, mode: string, service: string, out: number, due: number, kg: number, price: number, cost: number, reason?: string]

const shipments: Row[] = [
  ["KF-2041", "inTransit", "car_nord", "dep_rtm", "dep_ham", "road", "express", -1, 1, 840, 1450, 990],
  ["KF-2042", "delayed", "car_alba", "dep_lyo", "dep_mil", "road", "standard", -4, -1, 2150, 2380, 1890, "customs"],
  ["KF-2043", "booked", "car_nord", "dep_ham", "dep_gdn", "rail", "fullTrain", 2, 6, 18400, 9600, 7150],
  ["KF-2044", "inTransit", "car_meri", "dep_val", "dep_rtm", "sea", "container", -6, 5, 22100, 6200, 4380],
  ["KF-2045", "delivered", "car_orbi", "dep_mil", "dep_lyo", "air", "nextFlight", -5, -3, 65, 1890, 1410],
  ["KF-2046", "delayed", "car_meri", "dep_val", "dep_mil", "sea", "shared", -9, 2, 5400, 2150, 1720, "weather"],
  ["KF-2047", "booked", "car_tern", "dep_rtm", "dep_lyo", "road", "standard", 1, 4, 3100, 1980, 1510],
  ["KF-2048", "inTransit", "car_tern", "dep_ham", "dep_rtm", "road", "standard", -2, 0, 1280, 1120, 830],
  ["KF-2049", "delivered", "car_nord", "dep_gdn", "dep_ham", "rail", "wagon", -12, -7, 9800, 5400, 3980],
  ["KF-2050", "booked", "car_orbi", "dep_rtm", "dep_mil", "air", "economy", 3, 6, 210, 2240, 1690],
  ["KF-2051", "inTransit", "car_alba", "dep_mil", "dep_val", "road", "express", -1, 1, 460, 1760, 1230],
  ["KF-2052", "cancelled", "car_tern", "dep_lyo", "dep_ham", "road", "standard", -3, 1, 900, 1340, 1010],
  ["KF-2053", "delayed", "car_nord", "dep_gdn", "dep_rtm", "rail", "wagon", -8, -2, 14200, 7300, 5890, "vehicle"],
  ["KF-2054", "booked", "car_meri", "dep_rtm", "dep_val", "sea", "container", 5, 14, 19800, 5850, 4120],
  ["KF-2055", "delivered", "car_alba", "dep_lyo", "dep_val", "road", "standard", -7, -4, 1750, 1540, 1150],
  ["KF-2056", "inTransit", "car_orbi", "dep_ham", "dep_mil", "air", "nextFlight", 0, 1, 38, 1320, 980],
  ["KF-2057", "booked", "car_tern", "dep_val", "dep_lyo", "road", "express", 1, 2, 620, 1690, 1240],
  ["KF-2058", "delivered", "car_meri", "dep_rtm", "dep_gdn", "sea", "shared", -18, -9, 7200, 3100, 2240],
]

export const kestrel: TenantSeed = {
  menu: ["shipment", "carrier", "depot"],
  tenant: {
    id: "kestrel", name: "Kestrel Freight", industry: "Logistics", initials: "KF", locale: "en-IE",
    roles: [
      { id: "operations", label: "Operations lead", description: "Sees everything and can change the data model", customise: true, objects: { "*": "full" } },
      { id: "dispatcher", label: "Dispatcher", description: "Runs shipments. Can't see cost or margin", customise: false, objects: { "*": "read", shipment: "write" } },
      { id: "finance", label: "Finance", description: "Reads everything, including margin. Changes nothing", customise: false, objects: { "*": "read" } },
    ],
  },
  bundles: [
    {
      object: {
        apiName: "depot", label: "Depot", labelPlural: "Depots", icon: "warehouse", nameField: "name",
        description: "Places where goods are stored and handed over",
        fields: [
          { apiName: "name", label: "Name", type: "text", required: true, unique: true, maxLength: 60 },
          { apiName: "city", label: "City", type: "text", required: true },
          { apiName: "country", label: "Country", type: "select", required: true, options: [
            { value: "NL", label: "Netherlands" }, { value: "DE", label: "Germany" }, { value: "FR", label: "France" }, { value: "IT", label: "Italy" }, { value: "ES", label: "Spain" }, { value: "PL", label: "Poland" }] },
          { apiName: "pallets", label: "Pallet spaces", type: "number", required: true, min: 1 },
          { apiName: "occupied", label: "Occupied", type: "number", min: 0 },
          { apiName: "occupancy", label: "Occupancy", type: "formula", returns: "number", unit: "%", helpText: "Occupied spaces as a share of all spaces",
            expression: { op: "multiply", args: [100, { op: "divide", args: [{ var: "occupied" }, { var: "pallets" }] }] } },
          { apiName: "openedOn", label: "Opened", type: "date" },
        ],
        validationRules: [{ id: "occupied-fits", field: "occupied", message: "A depot can't hold more pallets than it has spaces", invalidWhen: { op: "gt", args: [{ var: "occupied" }, { var: "pallets" }] } }],
      },
      layout: { sections: [
        { id: "place", title: "Location", items: [{ field: "name", span: 2 }, { field: "city" }, { field: "country" }, { field: "openedOn" }] },
        { id: "space", title: "Space", items: [{ field: "pallets" }, { field: "occupied" }, { field: "occupancy" }] },
      ] },
      views: [{ id: "all", label: "All depots", columns: ["name", "city", "country", "pallets", "occupancy"], sort: { field: "occupancy", direction: "desc" } }],
    },
    {
      object: {
        apiName: "carrier", label: "Carrier", labelPlural: "Carriers", icon: "handshake", nameField: "name",
        description: "Companies that move goods for us",
        fields: [
          { apiName: "name", label: "Name", type: "text", required: true, unique: true, maxLength: 60 },
          { apiName: "tier", label: "Tier", type: "select", required: true, options: [{ value: "preferred", label: "Preferred", tone: "good" }, { value: "approved", label: "Approved", tone: "info" }, { value: "trial", label: "On trial", tone: "warn" }] },
          { apiName: "contactEmail", label: "Contact email", type: "email", required: true },
          { apiName: "onTime", label: "On-time rate", type: "number", unit: "%", min: 0, max: 100 },
          { apiName: "active", label: "Active", type: "boolean" },
          { apiName: "contractEnds", label: "Contract ends", type: "date" },
        ],
      },
      layout: { sections: [
        { id: "company", title: "Company", items: [{ field: "name", span: 2 }, { field: "contactEmail" }, { field: "active" }] },
        { id: "terms", title: "Agreement", items: [{ field: "tier" }, { field: "contractEnds", requiredWhen: { op: "neq", args: [{ var: "tier" }, "trial"] } }, { field: "onTime" }] },
      ] },
      views: [{ id: "all", label: "All carriers", columns: ["name", "tier", "onTime", "contractEnds", "active"], sort: { field: "onTime", direction: "desc" } }],
    },
    {
      object: {
        apiName: "shipment", label: "Shipment", labelPlural: "Shipments", icon: "package", nameField: "reference",
        description: "Goods moving from one depot to another",
        fields: [
          { apiName: "reference", label: "Reference", type: "text", required: true, unique: true, maxLength: 20 },
          { apiName: "status", label: "Status", type: "select", required: true, options: [
            { value: "booked", label: "Booked", tone: "neutral" }, { value: "inTransit", label: "In transit", tone: "info" }, { value: "delayed", label: "Delayed", tone: "bad" }, { value: "delivered", label: "Delivered", tone: "good" }, { value: "cancelled", label: "Cancelled", tone: "neutral" }] },
          { apiName: "carrier", label: "Carrier", type: "reference", to: "carrier", required: true },
          { apiName: "origin", label: "From", type: "reference", to: "depot", required: true },
          { apiName: "destination", label: "To", type: "reference", to: "depot", required: true },
          { apiName: "mode", label: "Transport", type: "select", required: true, options: [{ value: "road", label: "Road" }, { value: "rail", label: "Rail" }, { value: "sea", label: "Sea" }, { value: "air", label: "Air" }] },
          { apiName: "service", label: "Service", type: "select", helpText: "The choices depend on the transport",
            options: [{ value: "standard", label: "Standard" }, { value: "express", label: "Express" }, { value: "fullTrain", label: "Full train" }, { value: "wagon", label: "Single wagon" }, { value: "container", label: "Full container" }, { value: "shared", label: "Shared container" }, { value: "nextFlight", label: "Next flight out" }, { value: "economy", label: "Economy air" }],
            dependsOn: { field: "mode", allow: { road: ["standard", "express"], rail: ["fullTrain", "wagon"], sea: ["container", "shared"], air: ["nextFlight", "economy"] } } },
          { apiName: "leavesOn", label: "Leaves", type: "date", required: true },
          { apiName: "dueOn", label: "Due", type: "date", required: true },
          { apiName: "transitDays", label: "Transit time", type: "formula", returns: "number", unit: "days", expression: { op: "daysBetween", args: [{ var: "leavesOn" }, { var: "dueOn" }] } },
          { apiName: "delayReason", label: "Delay reason", type: "select", options: [{ value: "customs", label: "Customs hold" }, { value: "weather", label: "Weather" }, { value: "vehicle", label: "Vehicle breakdown" }, { value: "paperwork", label: "Missing paperwork" }] },
          { apiName: "weight", label: "Weight", type: "number", unit: "kg", min: 1, required: true },
          { apiName: "fragile", label: "Fragile", type: "boolean" },
          { apiName: "price", label: "Price", type: "currency", currency: "EUR", min: 0 },
          { apiName: "cost", label: "Cost", type: "currency", currency: "EUR", min: 0, access: { read: ["operations", "finance"], write: ["operations"] } },
          { apiName: "margin", label: "Margin", type: "formula", returns: "number", unit: "%", access: { read: ["operations", "finance"] }, helpText: "What is left of the price after cost",
            expression: { op: "multiply", args: [100, { op: "divide", args: [{ op: "subtract", args: [{ var: "price" }, { var: "cost" }] }, { var: "price" }] }] } },
          { apiName: "notes", label: "Notes", type: "longText", maxLength: 500 },
        ],
        validationRules: [
          { id: "due-after-leaving", field: "dueOn", message: "Due date can't be before the shipment leaves", invalidWhen: { op: "lt", args: [{ var: "dueOn" }, { var: "leavesOn" }] } },
          { id: "different-depots", field: "destination", message: "Choose a different depot from the one it leaves", invalidWhen: { op: "and", args: [{ op: "not", args: [{ op: "isBlank", args: [{ var: "origin" }] }] }, { op: "eq", args: [{ var: "origin" }, { var: "destination" }] }] } },
        ],
      },
      layout: { sections: [
        { id: "what", title: "Shipment", items: [{ field: "reference" }, { field: "status" }, { field: "delayReason", visibleWhen: { op: "eq", args: [status, "delayed"] }, requiredWhen: { op: "eq", args: [status, "delayed"] } }, { field: "weight" }, { field: "fragile" }] },
        { id: "route", title: "Route", items: [{ field: "origin" }, { field: "destination" }, { field: "leavesOn" }, { field: "dueOn" }, { field: "transitDays" }] },
        { id: "transport", title: "Transport", items: [{ field: "carrier", span: 2 }, { field: "mode" }, { field: "service" }] },
        { id: "money", title: "Money", items: [{ field: "price" }, { field: "cost" }, { field: "margin" }] },
        { id: "extra", title: "Notes", items: [{ field: "notes", span: 2 }] },
      ] },
      views: [
        { id: "active", label: "Active", columns: ["reference", "status", "origin", "destination", "carrier", "dueOn", "margin"], filter: moving, sort: { field: "dueOn", direction: "asc" } },
        { id: "attention", label: "Needs attention", columns: ["reference", "status", "delayReason", "carrier", "dueOn", "price"], filter: needsAttention, sort: { field: "dueOn", direction: "asc" } },
        { id: "board", label: "Board", type: "board", groupBy: "status", columns: ["reference", "destination", "dueOn"], sort: { field: "dueOn", direction: "asc" } },
        { id: "all", label: "All shipments", columns: ["reference", "status", "mode", "service", "origin", "destination", "weight", "price", "margin"], sort: { field: "reference", direction: "desc" } },
      ],
    },
  ],
  records: {
    depot: [
      { id: "dep_rtm", name: "Rotterdam Maasvlakte", city: "Rotterdam", country: "NL", pallets: 4200, occupied: 3910, openedOn: "2011-05-02" },
      { id: "dep_ham", name: "Hamburg Altona", city: "Hamburg", country: "DE", pallets: 2600, occupied: 1870, openedOn: "2014-09-15" },
      { id: "dep_lyo", name: "Lyon Corbas", city: "Lyon", country: "FR", pallets: 1500, occupied: 1190, openedOn: "2017-03-20" },
      { id: "dep_mil", name: "Milano Segrate", city: "Milan", country: "IT", pallets: 1900, occupied: 980, openedOn: "2016-11-07" },
      { id: "dep_val", name: "Valencia Puerto", city: "Valencia", country: "ES", pallets: 2100, occupied: 1720, openedOn: "2019-06-11" },
      { id: "dep_gdn", name: "Gdańsk Północ", city: "Gdańsk", country: "PL", pallets: 1200, occupied: 430, openedOn: "2022-02-01" },
    ],
    carrier: [
      { id: "car_nord", name: "Nordkap Rail & Road", tier: "preferred", contactEmail: "ops@nordkap.example", onTime: 96, active: true, contractEnds: day(210) },
      { id: "car_alba", name: "Alba Trasporti", tier: "approved", contactEmail: "dispatch@alba.example", onTime: 88, active: true, contractEnds: day(45) },
      { id: "car_meri", name: "Meridiana Shipping", tier: "preferred", contactEmail: "desk@meridiana.example", onTime: 91, active: true, contractEnds: day(320) },
      { id: "car_orbi", name: "Orbis Air Cargo", tier: "approved", contactEmail: "cargo@orbis.example", onTime: 94, active: true, contractEnds: day(120) },
      { id: "car_tern", name: "Tern Couriers", tier: "trial", contactEmail: "hello@tern.example", onTime: 79, active: true, contractEnds: null },
    ],
    shipment: shipments.map(([reference, state, carrier, origin, destination, mode, service, out, due, weight, price, cost, delayReason]) => ({
      id: `shp_${reference.slice(3)}`, reference, status: state, carrier, origin, destination, mode, service,
      leavesOn: day(out), dueOn: day(due), weight, price, cost, delayReason: delayReason ?? null, fragile: weight < 100, notes: null,
    })),
  },
  screens: [
    {
      id: "home", title: "Operations", subtitle: "What is moving today, and what isn't",
      sections: [
        { id: "alert", source: { kind: "banner", eyebrow: "Port notice", title: "Rotterdam is filling up", body: "The Maasvlakte depot has little space left. Route new road freight through Hamburg where the dates allow it.", tone: "warn", buttons: [{ label: "See depots", emphasis: "primary", action: { type: "navigate", to: { object: "depot" } } }] } },
        { id: "numbers", source: { kind: "counts", items: [
          { id: "moving", label: "Active shipments", object: "shipment", filter: moving, view: "active" },
          { id: "attention", label: "Need attention", object: "shipment", filter: needsAttention, tone: "bad", view: "attention" },
          { id: "today", label: "Due today", object: "shipment", filter: { op: "and", args: [moving, { op: "eq", args: [{ var: "dueOn" }, { op: "today", args: [] }] }] }, view: "active" },
          { id: "value", label: "Value in motion", object: "shipment", filter: moving, sum: "price", view: "active" },
        ] } },
        { id: "attention", source: { kind: "recordList", title: "Needs attention", object: "shipment", view: "attention", columns: ["status", "carrier", "dueOn"], emptyText: "Nothing is late. Enjoy it while it lasts." } },
        { id: "statuses", source: { kind: "breakdown", title: "Shipments by status", object: "shipment", groupBy: "status", unit: "shipments" } },
        { id: "depots", source: { kind: "capacity", title: "Fullest depots", object: "depot", used: "occupied", total: "pallets", unit: "pallets", limit: 4 } },
        { id: "shortcuts", roles: ["operations", "dispatcher"], source: { kind: "shortcuts", title: "Start something", items: [
          { id: "new", label: "Book a shipment", description: "Depot to depot, any transport", icon: "package", action: { type: "openForm", object: "shipment" } },
          { id: "carriers", label: "Check carriers", description: "Tiers and on-time rates", icon: "handshake", action: { type: "navigate", to: { object: "carrier" } } },
        ] } },
        { id: "activity", source: { kind: "activity", title: "Recent changes", emptyText: "Edits made since the server started appear here." } },
      ],
      layouts: {
        wide: { main: ["alert", "numbers", "attention", "statuses"], side: ["shortcuts", "depots", "activity"] },
        compact: { main: ["alert", "shortcuts", "numbers", "attention", "depots", "statuses", "activity"], side: [] },
      },
      experiment: { id: "home-lead", variants: [
        { name: "numbers-first", weight: 50 },
        { name: "work-first", weight: 50, statVariant: "strip",
          wide: { main: ["attention", "statuses", "alert", "activity"], side: ["numbers", "shortcuts", "depots"] },
          compact: { main: ["attention", "numbers", "shortcuts", "depots", "statuses", "alert", "activity"], side: [] } },
      ] },
    },
  ],
}
