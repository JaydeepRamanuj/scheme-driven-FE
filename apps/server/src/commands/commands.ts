import type { Action, CommandResult, RawValues, ScreenButton } from "@overprint/contract"
import { todayIso } from "@overprint/contract"
import { z } from "zod"
import { permissionsFor } from "../metadata/access.ts"
import { invalid, notFound, ProblemError } from "../platform/problem.ts"
import type { Session } from "../platform/session.ts"
import type { RecordService } from "../records/records.ts"

interface CommandContext {
  session: Session
  records: RecordService
}

interface Command<P> {
  params: z.ZodType<P>
  /** Tenants that have this command. Others get a 404. */
  tenant: string
  run: (params: P, context: CommandContext) => Action[]
}

const define = <P>(command: Command<P>): Command<P> => command
const recordParams = z.object({ id: z.string() })
const refreshAll: Action = { type: "refresh", scope: "all" }

// #region commands
/**
 * Business operations with names. A button carries a name and a few
 * parameters. What the name means, and who may use it, is decided here.
 * The reply is a list of effects, so the server also decides what happens next.
 */
const commands = {
  "shipment.deliver": define({
    tenant: "kestrel",
    params: recordParams,
    run: ({ id }, { session, records }) => {
      const shipment = records.rawValues(session, "shipment", id)
      if (shipment.status === "delivered") throw new ProblemError(409, "already-delivered", "This shipment was already delivered")
      records.update(session, "shipment", id, { status: "delivered" })
      return [{ type: "showMessage", text: `${shipment.reference} marked as delivered`, tone: "good" }, refreshAll]
    },
  }),
  "shipment.depart": define({
    tenant: "kestrel",
    params: recordParams,
    run: ({ id }, { session, records }) => {
      const shipment = records.rawValues(session, "shipment", id)
      records.update(session, "shipment", id, { status: "inTransit" })
      return [{ type: "showMessage", text: `${shipment.reference} is on its way`, tone: "info" }, refreshAll]
    },
  }),
  "appointment.checkIn": define({
    tenant: "marigold",
    params: recordParams,
    run: ({ id }, { session, records }) => {
      const appointment = records.rawValues(session, "appointment", id)
      if (String(appointment.date) > todayIso()) throw new ProblemError(409, "too-early", "This appointment isn't today", { detail: "Check people in on the day they arrive." })
      records.update(session, "appointment", id, { status: "checkedIn" })
      return [{ type: "showMessage", text: `${appointment.code} checked in`, tone: "good" }, refreshAll]
    },
  }),
  "appointment.complete": define({
    tenant: "marigold",
    params: recordParams,
    run: ({ id }, { session, records }) => {
      const appointment = records.rawValues(session, "appointment", id)
      records.update(session, "appointment", id, { status: "completed" })
      return [{ type: "showMessage", text: `${appointment.code} completed`, tone: "good" }, refreshAll]
    },
  }),
}
// #endregion

export function runCommand(name: string, rawParams: unknown, context: CommandContext): CommandResult {
  const command = Object.hasOwn(commands, name) ? (commands[name as keyof typeof commands] as Command<unknown>) : undefined
  if (!command || command.tenant !== context.session.tenant.id) throw notFound(`Command "${name}"`)
  const params = command.params.safeParse(rawParams)
  if (!params.success) throw invalid({ _record: "The command is missing a parameter" })
  return { effects: command.run(params.data, context) }
}

// #region record-buttons
/**
 * The buttons on a record page, worked out from the record's current state.
 * The client doesn't know that a delivered shipment can't be delivered again.
 * It just isn't offered the button.
 */
export function buttonsFor(session: Session, object: string, id: string, values: RawValues): ScreenButton[] {
  if (!permissionsFor(session.role, object).edit) return []
  const button = (label: string, command: string, confirm?: { title: string; body: string; confirmLabel: string }): ScreenButton => ({
    label,
    emphasis: "secondary",
    action: { type: "runCommand", command, params: { id }, ...(confirm ? { confirm } : {}) },
  })

  if (session.tenant.id === "kestrel" && object === "shipment") {
    if (values.status === "booked") return [button("Mark as departed", "shipment.depart")]
    if (values.status === "inTransit" || values.status === "delayed") {
      return [button("Mark as delivered", "shipment.deliver", { title: "Mark as delivered?", body: `${values.reference} will move out of active shipments.`, confirmLabel: "Mark as delivered" })]
    }
  }
  if (session.tenant.id === "marigold" && object === "appointment") {
    if (values.status === "booked") return [button("Check in", "appointment.checkIn")]
    if (values.status === "checkedIn") return [button("Complete visit", "appointment.complete")]
  }
  return []
}
// #endregion
