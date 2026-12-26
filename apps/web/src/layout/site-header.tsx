import { Menu, Moon, ScanEye, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { useState } from "react"
import { Link, NavLink } from "react-router"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Toggle } from "@/components/ui/toggle"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { requestLog } from "@/lib/api.ts"
import { cn } from "@/lib/utils"
import { xrayStore } from "@/xray/ink.tsx"
import { requestsOpen } from "@/xray/requests-panel.tsx"

const links = [
  { to: "/learn", label: "Course" },
  { to: "/product", label: "Product" },
  { to: "/studio", label: "Studio" },
  { to: "/companies", label: "Companies" },
  { to: "/decisions", label: "Decisions" },
]

export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 18" aria-hidden className={cn("h-[1.1rem]", className)}>
      <circle cx="9" cy="9" r="8.5" className="fill-schema" />
      <circle cx="19" cy="9" r="8.5" className="fill-data" />
      <path d="M14 2.13a8.5 8.5 0 0 1 0 13.74 8.5 8.5 0 0 1 0-13.74Z" className="fill-foreground" />
    </svg>
  )
}

export function SiteHeader() {
  const { resolvedTheme, setTheme } = useTheme()
  const xray = xrayStore.use()
  const requests = requestsOpen.use()
  const count = requestLog.use().length
  const [menu, setMenu] = useState(false)

  return (
    <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-[90rem] items-center gap-1 px-4">
        <Link to="/" className="mr-2 flex items-center gap-2 sm:mr-4 rounded-sm font-heading text-lg font-bold outline-none focus-visible:ring-3 focus-visible:ring-ring/50"><Mark /> Overprint</Link>
        <nav aria-label="Main" className="hidden items-center gap-0.5 md:flex">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} className={({ isActive }) => cn("rounded-md px-2.5 py-1.5 text-sm outline-none hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50", isActive && "bg-secondary font-semibold")}>{link.label}</NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1.5">
          <Tooltip>
            <TooltipTrigger asChild>
              <Toggle variant="outline" size="sm" pressed={xray} onPressedChange={(on) => xrayStore.set(on)}><ScanEye className="hidden sm:block" /> X-ray</Toggle>
            </TooltipTrigger>
            <TooltipContent>Show which parts of the screen are schema, data and rules</TooltipContent>
          </Tooltip>
          <Toggle variant="outline" size="sm" pressed={requests} onPressedChange={(on) => requestsOpen.set(on)}>Requests <span className="hidden text-muted-foreground tabular-nums sm:inline">{count}</span></Toggle>
          <Button variant="ghost" size="icon-sm" aria-label={resolvedTheme === "dark" ? "Use light theme" : "Use dark theme"} onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>{resolvedTheme === "dark" ? <Sun /> : <Moon />}</Button>
          <Sheet open={menu} onOpenChange={setMenu}>
            <SheetTrigger asChild><Button variant="ghost" size="icon-sm" className="md:hidden" aria-label="Open menu"><Menu /></Button></SheetTrigger>
            <SheetContent side="right" className="w-64 p-4">
              <SheetTitle>Overprint</SheetTitle>
              <SheetDescription className="sr-only">Pages</SheetDescription>
              <nav aria-label="Main, small screens" className="grid gap-1">
                {links.map((link) => <NavLink key={link.to} to={link.to} onClick={() => setMenu(false)} className={({ isActive }) => cn("rounded-md px-3 py-2.5", isActive && "bg-secondary font-semibold")}>{link.label}</NavLink>)}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
