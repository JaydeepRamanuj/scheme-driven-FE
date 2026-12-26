import { objectBundleSchema, type CheckResult, type ObjectBundle, type StudioState, type VersionSummary } from "@overprint/contract"
import { compareBundles } from "../metadata/changes.ts"
import type { PublishedVersion } from "../metadata/registry.ts"
import type { EventBus } from "../platform/events.ts"
import { forbidden, notFound, ProblemError } from "../platform/problem.ts"
import type { Session } from "../platform/session.ts"
import type { World } from "../world.ts"

/** Changing the shape of the product: draft, check, publish, roll back. */
export class Studio {
  readonly #world: World
  readonly #events: EventBus

  constructor(world: World, events: EventBus) {
    this.#world = world
    this.#events = events
  }

  #open(session: Session, object: string) {
    if (!session.role.customise) throw forbidden(`${session.role.label} can't change the data model`, "Switch to a role that can customise.")
    const entry = this.#world.metadata.entry(session.tenant.id, object)
    const live = entry?.versions.at(-1)
    if (!entry || !live) throw notFound(`Object "${object}"`)
    return { entry, live }
  }

  #summary = (published: PublishedVersion, latest: number): VersionSummary => {
    const { bundle: _bundle, ...summary } = published
    return { ...summary, live: published.version === latest }
  }

  #parse(object: string, input: unknown): ObjectBundle {
    const parsed = objectBundleSchema.safeParse(input)
    if (!parsed.success) {
      const issue = parsed.error.issues[0]!
      throw new ProblemError(422, "invalid-definition", "This definition isn't valid", { detail: `${issue.path.join(" → ")}: ${issue.message}` })
    }
    if (parsed.data.object.apiName !== object) throw new ProblemError(422, "invalid-definition", "An object's API name can't change")
    return parsed.data
  }

  #check(session: Session, live: ObjectBundle | null, draft: ObjectBundle): CheckResult {
    const { metadata, records } = this.#world
    const changes = compareBundles(live, draft, {
      org: session.tenant.id,
      registry: metadata,
      count: (test) => records.countWhere(session.tenant.id, draft.object.apiName, test),
    })
    const order = { blocked: 0, warning: 1, safe: 2 }
    changes.sort((a, b) => order[a.severity] - order[b.severity])
    return { changes, canPublish: changes.length > 0 && changes.every((change) => change.severity !== "blocked") }
  }

  state(session: Session, object: string): StudioState {
    const { entry, live } = this.#open(session, object)
    return {
      live: live.bundle,
      draft: entry.draft,
      versions: entry.versions.map((published) => this.#summary(published, live.version)).reverse(),
      roles: session.tenant.roles.map(({ id, label }) => ({ id, label })),
      objects: this.#world.metadata.list(session.tenant.id).map(({ bundle }) => ({ apiName: bundle.object.apiName, label: bundle.object.label })),
    }
  }

  /** A dry run: what would publishing this do? Saves nothing. */
  check(session: Session, object: string, input: unknown): CheckResult {
    const { live } = this.#open(session, object)
    return this.#check(session, live.bundle, this.#parse(object, input))
  }

  /** Saving a draft always works if it parses, even when it couldn't be published yet. */
  saveDraft(session: Session, object: string, input: unknown): CheckResult {
    const { live } = this.#open(session, object)
    const draft = this.#parse(object, input)
    this.#world.metadata.setDraft(session.tenant.id, object, draft)
    return this.#check(session, live.bundle, draft)
  }

  discardDraft(session: Session, object: string) {
    this.#open(session, object)
    this.#world.metadata.setDraft(session.tenant.id, object, null)
  }

  // #region publish-draft
  publish(session: Session, object: string, note: string, basedOn: number): VersionSummary {
    const { entry, live } = this.#open(session, object)
    if (!entry.draft) throw new ProblemError(409, "no-draft", "There is nothing to publish")
    if (basedOn !== live.version) {
      throw new ProblemError(409, "stale-draft", "Someone published while you were editing", { detail: `Version ${live.version} is live now. Reload and check your changes against it.` })
    }
    // Check again here. The draft was checked when saved, but data may have changed since.
    const check = this.#check(session, live.bundle, entry.draft)
    if (!check.canPublish) {
      const reason = check.changes.find((change) => change.severity === "blocked")
      throw new ProblemError(422, "blocked", reason?.title ?? "The draft is the same as the live version", reason ? { detail: reason.detail } : {})
    }
    return this.#release(session, entry.draft, note, check)
  }

  /** Going back is going forward: the old bundle becomes the newest version. */
  rollback(session: Session, object: string, version: number): VersionSummary {
    const { entry, live } = this.#open(session, object)
    const target = entry.versions.find((published) => published.version === version)
    if (!target) throw notFound(`Version ${version}`)
    if (target === live) throw new ProblemError(409, "already-live", `Version ${version} is already live`)
    return this.#release(session, target.bundle, `Rolled back to version ${version}`, this.#check(session, live.bundle, target.bundle))
  }

  #release(session: Session, bundle: ObjectBundle, note: string, check: CheckResult): VersionSummary {
    const published = this.#world.metadata.publish(session.tenant.id, bundle, { role: session.role.label, note, changes: check.changes })
    this.#events.publish({ kind: "metadata", tenant: session.tenant.id, object: bundle.object.apiName, version: published.version })
    return this.#summary(published, published.version)
  }
  // #endregion

  /** A new object starts with a name field, a form and a list, so it works straight away. */
  createObject(session: Session, input: { label: string; labelPlural: string; description: string }): { apiName: string } {
    if (!session.role.customise) throw forbidden(`${session.role.label} can't change the data model`)
    const words = input.label.normalize("NFD").replace(/[^a-zA-Z0-9 ]/g, "").trim().split(/\s+/)
    const apiName = words.map((word, i) => (i === 0 ? word.toLowerCase() : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())).join("")
    if (this.#world.metadata.live(session.tenant.id, apiName)) throw new ProblemError(422, "taken", "That name is taken", { fieldErrors: { label: `There is already an object called "${apiName}"` } })

    const parsed = objectBundleSchema.safeParse({
      object: { apiName, ...input, icon: "shapes", nameField: "name", fields: [{ apiName: "name", label: "Name", type: "text", required: true, maxLength: 80 }] },
      layout: { sections: [{ id: "main", title: "Details", items: [{ field: "name", span: 2 }] }] },
      views: [{ id: "all", label: `All ${input.labelPlural.toLowerCase()}`, columns: ["name"], sort: { field: "name", direction: "asc" } }],
    })
    if (!parsed.success) throw new ProblemError(422, "invalid-definition", "Pick a different name", { fieldErrors: { label: "Start with a letter and keep it under 40 characters" } })
    this.#release(session, parsed.data, "First version", this.#check(session, null, parsed.data))
    return { apiName }
  }
}
