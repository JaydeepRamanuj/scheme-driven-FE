import { commandResultSchema, type Action, type ActionType, type Target } from "@overprint/contract"
import { useQueryClient } from "@tanstack/react-query"
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react"
import { useNavigate } from "react-router"
import { toast } from "sonner"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { api, problemOf } from "@/lib/api.ts"
import { RecordFormSheet } from "@/metadata/record-form-sheet.tsx"

type ActionOf<T extends ActionType> = Extract<Action, { type: T }>
type RunCommand = ActionOf<"runCommand">

/** Turns "the shipment list, attention view" into this app's URL. */
export function urlFor(target: Target): string {
  if ("screen" in target) return target.screen === "home" ? "/product" : `/product/s/${target.screen}`
  const base = `/product/o/${target.object}`
  return target.recordId ? `${base}/${target.recordId}` : target.view ? `${base}?view=${target.view}` : base
}

const ActionContext = createContext<(action: Action) => void>(() => {})
export const useAction = () => useContext(ActionContext)

export function ActionProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const queries = useQueryClient()
  const [form, setForm] = useState<{ object: string; recordId?: string | undefined } | null>(null)
  const [question, setQuestion] = useState<RunCommand | null>(null)

  const run = useCallback((action: Action) => {
    const execute = async ({ command, params }: RunCommand) => {
      try {
        const { effects } = await api(`/commands/${command}`, { method: "POST", body: params, schema: commandResultSchema })
        effects.forEach(run)
      } catch (error) {
        const { title, detail } = problemOf(error)
        toast.error(title, { description: detail })
      }
    }

    // #region action-registry
    /** Everything a server response can make this app do. Nothing else is possible. */
    const handlers: { [T in ActionType]: (action: ActionOf<T>) => void } = {
      navigate: ({ to }) => void navigate(urlFor(to)),
      openForm: ({ object, recordId }) => setForm({ object, recordId }),
      runCommand: (command) => (command.confirm ? setQuestion(command) : void execute({ ...command })),
      showMessage: ({ text, tone }) => void (tone === "good" ? toast.success(text) : tone === "bad" ? toast.error(text) : toast(text)),
      refresh: ({ scope }) => {
        const groups = scope === "all" ? ["screen", "records"] : scope === "screen" ? ["screen"] : ["records"]
        groups.forEach((group) => void queries.invalidateQueries({ queryKey: [group] }))
      },
    }
    const handler = handlers[action.type] as ((action: Action) => void) | undefined
    if (handler) handler(action)
    else toast("This needs a newer version of the app. Reload the page to update.")
    // #endregion
  }, [navigate, queries])

  const confirmed = useMemo(() => question && { ...question, confirm: undefined }, [question])

  return (
    <ActionContext value={run}>
      {children}
      {form && <RecordFormSheet object={form.object} recordId={form.recordId} onClose={() => setForm(null)} onSaved={(record) => { setForm(null); void navigate(urlFor({ object: record.object, recordId: record.id })) }} />}
      <AlertDialog open={question !== null} onOpenChange={(open) => !open && setQuestion(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{question?.confirm?.title}</AlertDialogTitle>
            <AlertDialogDescription>{question?.confirm?.body}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => confirmed && run(confirmed as Action)}>{question?.confirm?.confirmLabel}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </ActionContext>
  )
}
