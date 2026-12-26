import { Boxes, CalendarClock, Handshake, House, Package, Shapes, Stethoscope, UserRound, Warehouse, type LucideIcon } from "lucide-react"

/** The server sends a name from a shared vocabulary. The client owns the drawings. */
const icons: Record<string, LucideIcon> = {
  home: House, package: Package, warehouse: Warehouse, handshake: Handshake, stethoscope: Stethoscope, user: UserRound, calendar: CalendarClock, boxes: Boxes, shapes: Shapes,
}

export function NamedIcon({ name, className }: { name: string; className?: string }) {
  const Icon = (Object.hasOwn(icons, name) ? icons[name] : undefined) ?? Shapes
  return <Icon aria-hidden className={className} />
}
