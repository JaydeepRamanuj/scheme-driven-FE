import { createContext, useContext } from "react"
import type { SessionOverride } from "@/lib/queries.ts"

/** Lets a lesson show a form as another tenant or role without changing yours. */
const FieldSession = createContext<SessionOverride | undefined>(undefined)
export const FieldSessionProvider = FieldSession.Provider
export const useFieldSession = () => useContext(FieldSession)
