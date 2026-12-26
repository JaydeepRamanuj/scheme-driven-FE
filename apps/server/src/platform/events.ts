/** Something changed. Says what, never sends the new data: clients re-ask for it with their own permissions. */
export type LiveEvent =
  | { kind: "metadata"; tenant: string; object: string; version: number }
  | { kind: "records"; tenant: string; object: string }
  | { kind: "reset"; tenant: "*" }

type Listener = (event: LiveEvent) => void

export class EventBus {
  #listeners = new Set<Listener>()

  subscribe(listener: Listener) {
    this.#listeners.add(listener)
    return () => void this.#listeners.delete(listener)
  }

  publish(event: LiveEvent) {
    for (const listener of this.#listeners) listener(event)
  }
}
