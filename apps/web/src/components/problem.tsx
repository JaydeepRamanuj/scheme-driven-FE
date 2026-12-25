import { CircleAlert } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { problemOf } from "@/lib/api.ts"
import { cn } from "@/lib/utils"

/** One way to show a failed request, because the API has one way to describe it. */
export function ProblemNote({ error, onRetry, className }: { error: unknown; onRetry?: () => void; className?: string }) {
  const { title, detail } = problemOf(error)
  return (
    <div role="alert" className={cn("flex items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm", className)}>
      <CircleAlert className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
      <div className="space-y-1">
        <p className="font-semibold">{title}</p>
        {detail && <p className="text-muted-foreground">{detail}</p>}
        {onRetry && <Button variant="outline" size="sm" className="mt-2" onClick={onRetry}>Try again</Button>}
      </div>
    </div>
  )
}

export const LoadingLines = ({ rows = 5 }: { rows?: number }) => (
  <div role="status" aria-busy aria-label="Loading" className="space-y-3 p-1">
    {Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="h-8 w-full" />)}
  </div>
)
