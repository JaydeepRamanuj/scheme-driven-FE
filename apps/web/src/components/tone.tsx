import type { Tone } from "@overprint/contract"
import { cn } from "@/lib/utils"

export const toneText: Record<Tone, string> = {
  neutral: "text-tone-neutral", info: "text-tone-info", good: "text-tone-good", warn: "text-tone-warn", bad: "text-tone-bad",
}
export const toneFill: Record<Tone, string> = {
  neutral: "bg-tone-neutral", info: "bg-tone-info", good: "bg-tone-good", warn: "bg-tone-warn", bad: "bg-tone-bad",
}

/** Each tone has its own shape, so meaning never depends on seeing colour. */
export function ToneMark({ tone, className }: { tone: Tone; className?: string }) {
  const shape = {
    neutral: <circle cx="6" cy="6" r="4" fill="none" stroke="currentColor" strokeWidth="1.75" />,
    info: <><circle cx="6" cy="6" r="4" fill="none" stroke="currentColor" strokeWidth="1.75" /><path d="M6 2a4 4 0 0 1 0 8Z" fill="currentColor" /></>,
    good: <circle cx="6" cy="6" r="4.75" fill="currentColor" />,
    warn: <path d="M6 1 11.2 10.4H.8Z" fill="currentColor" />,
    bad: <path d="M6 .8 11.2 6 6 11.2.8 6Z" fill="currentColor" />,
  }[tone]
  return <svg viewBox="0 0 12 12" aria-hidden className={cn("size-2.5 shrink-0", toneText[tone], className)}>{shape}</svg>
}

export function ToneLabel({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return <span className="inline-flex items-center gap-1.5 whitespace-nowrap"><ToneMark tone={tone} />{children}</span>
}
