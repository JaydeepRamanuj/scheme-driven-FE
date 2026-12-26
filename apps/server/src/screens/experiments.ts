import { createHash } from "node:crypto"

// #region assign
/**
 * Picks a variant without storing anything.
 *
 * Hashing the experiment id together with the device id always gives the same
 * number, so one person keeps seeing one variant. Including the experiment id
 * stops the same people from landing in group A of every experiment.
 */
export function assignVariant<V extends { name: string; weight: number }>(experimentId: string, device: string, variants: V[]): V {
  const hash = createHash("sha256").update(`${experimentId}:${device}`).digest()
  const total = variants.reduce((sum, variant) => sum + variant.weight, 0)
  let point = (hash.readUInt32BE(0) / 2 ** 32) * total
  for (const variant of variants) {
    point -= variant.weight
    if (point < 0) return variant
  }
  return variants.at(-1)!
}
// #endregion
