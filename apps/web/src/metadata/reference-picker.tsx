import type { FieldOf } from "@overprint/contract"
import { Check, ChevronsUpDown } from "lucide-react"
import { useDeferredValue, useState } from "react"
import { Button } from "@/components/ui/button"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useRecord, useRecords } from "@/lib/queries.ts"
import { cn } from "@/lib/utils"
import type { InputProps } from "./field-registry.tsx"
import { useFieldSession } from "./field-session.ts"

/**
 * Picks a record of any object. It reads the target object from the field
 * definition and searches through the same generic list endpoint as the tables.
 */
export function ReferencePicker({ field, value, onChange, id, invalid, disabled, describedBy }: InputProps<FieldOf<"reference">>) {
  const as = useFieldSession()
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState("")
  const q = useDeferredValue(search)
  const results = useRecords(field.to, { q, limit: "20" }, { enabled: open, ...(as ? { as } : {}) })
  const selected = useRecord(field.to, typeof value === "string" ? value : undefined, as)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button id={id} type="button" variant="outline" role="combobox" aria-expanded={open} aria-invalid={invalid} aria-describedby={describedBy} disabled={disabled} className={cn("w-full justify-between border-input bg-card font-normal", !value && "text-muted-foreground")}>
          <span className="truncate">{value ? (selected.data?.record.name ?? "Loading…") : "Choose"}</span>
          <ChevronsUpDown className="text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) min-w-60 p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput placeholder="Search" value={search} onValueChange={setSearch} />
          <CommandList>
            <CommandEmpty>{results.isPending ? "Loading…" : "No matches"}</CommandEmpty>
            <CommandGroup>
              {results.data?.records.map((record) => (
                <CommandItem key={record.id} value={record.id} onSelect={() => { onChange(record.id); setOpen(false) }}>
                  {record.name}
                  <Check className={cn("ml-auto", record.id !== value && "invisible")} />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
