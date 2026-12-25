import type { RecordData } from "@overprint/contract"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { LoadingLines, ProblemNote } from "@/components/problem.tsx"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { useMetadata, useRecord } from "@/lib/queries.ts"
import { RecordForm } from "./record-form.tsx"

/** A create or edit form for any object, in a side sheet. */
export function RecordFormSheet({ object, recordId, onClose, onSaved }: { object: string; recordId?: string | undefined; onClose: () => void; onSaved: (record: RecordData) => void }) {
  const queries = useQueryClient()
  const metadata = useMetadata(object)
  const detail = useRecord(object, recordId)
  const ready = metadata.data && (!recordId || detail.data)
  const label = metadata.data?.object.label.toLowerCase() ?? "record"

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-xl">
        <SheetHeader>
          <SheetTitle className="text-xl">{recordId ? `Edit ${detail.data?.record.name ?? label}` : `New ${label}`}</SheetTitle>
          <SheetDescription>{metadata.data?.object.description}</SheetDescription>
        </SheetHeader>
        <div className="px-4 pb-8">
          {metadata.isError ? <ProblemNote error={metadata.error} /> : detail.isError ? <ProblemNote error={detail.error} /> : !ready ? <LoadingLines rows={6} /> : (
            <RecordForm metadata={metadata.data} record={detail.data?.record} onCancel={onClose}
              onSaved={(record) => {
                for (const group of ["records", "screen", "storage"]) void queries.invalidateQueries({ queryKey: [group] })
                toast.success(recordId ? `${record.name} saved` : `${record.name} created`)
                onSaved(record)
              }} />
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
