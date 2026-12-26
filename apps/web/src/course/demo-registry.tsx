import type { ComponentType } from "react"
import { ActionLab, EtagLab, OldClients, SectionsLab } from "./demos-screens.tsx"
import { ContractCheck, FieldGallery, RulePlayground, StorageDemo, TwoBusinesses, TwoGates } from "./demos-metadata.tsx"
import { ChangeReview, ExperimentLab, Roles } from "./demos-running.tsx"

/** Lessons name a demo. The server doesn't know what it looks like. */
export const demoRegistry: Partial<Record<string, ComponentType>> = {
  "two-businesses": TwoBusinesses,
  "contract-check": ContractCheck,
  "storage": StorageDemo,
  "field-gallery": FieldGallery,
  "rule-playground": RulePlayground,
  "two-gates": TwoGates,
  "sections-lab": SectionsLab,
  "action-lab": ActionLab,
  "old-clients": OldClients,
  "etag-lab": EtagLab,
  "roles": Roles,
  "experiment-lab": ExperimentLab,
  "change-review": ChangeReview,
}
