import { createStore } from "./store.ts"

const KEY = "overprint.read"
const load = (): string[] => {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]")
    return Array.isArray(saved) ? saved.filter((slug) => typeof slug === "string") : []
  } catch {
    return []
  }
}
/** Which lessons have been finished in this browser. */
export const readStore = createStore<string[]>(load())
readStore.subscribe(() => localStorage.setItem(KEY, JSON.stringify(readStore.get())))
