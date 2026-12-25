/** Seed dates are relative to today, so "due tomorrow" is always tomorrow. */
export const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10)
