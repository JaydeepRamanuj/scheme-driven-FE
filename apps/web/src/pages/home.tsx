import type { Field } from "@overprint/contract"
import { ArrowRight, Check } from "lucide-react"
import { useEffect, useId, useState, type CSSProperties, type ReactNode } from "react"
import { Link } from "react-router"
import { ProblemNote } from "@/components/problem.tsx"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Skeleton } from "@/components/ui/skeleton"
import { Choice, KESTREL, MARIGOLD } from "@/course/demos-metadata.tsx"
import { useLessons, useMetadata, useRecord } from "@/lib/queries.ts"
import { cn } from "@/lib/utils"
import { readStore } from "@/pages/learn.tsx"

const SUBJECTS = {
  shipment: { as: KESTREL, id: "shp_2041", fields: ["origin", "destination", "carrier", "dueOn", "price", "margin"], lead: "status" },
  appointment: { as: MARIGOLD, id: "app_314", fields: ["patient", "practitioner", "type", "room", "date", "fee"], lead: "status" },
}
type Layer = "schema" | "data" | "rule"

/** Three copies of one card. Each copy shows only what its plate would print. */
function Plates({ object }: { object: keyof typeof SUBJECTS }) {
  const { as, id, fields: names, lead } = SUBJECTS[object]
  const metadata = useMetadata(object, as)
  const detail = useRecord(object, id, as)
  if (metadata.isError || detail.isError) return <ProblemNote error={metadata.error ?? detail.error} />
  if (!metadata.data || !detail.data) return <Skeleton className="h-80 w-full" />

  const { record, buttons } = detail.data
  const fieldOf = (name: string): Field | undefined => metadata.data.object.fields.find((field) => field.apiName === name)
  const card = (layer: Layer) => {
    const ink = (owner: Layer, content: ReactNode, className?: string) => <span className={cn("inline-block", owner !== layer && "invisible", className)}>{content}</span>
    return (
      <div className="p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm">{ink("schema", metadata.data.object.label)}</p>
            <p className="font-heading text-3xl font-bold">{ink("data", record.name)}</p>
          </div>
          <p className="font-semibold">{ink("data", record.fields[lead]?.display)}</p>
        </div>
        <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
          {names.map((name) => {
            const field = fieldOf(name)
            return <div key={name}><dt className="text-sm">{ink("schema", field?.label)}</dt><dd className="font-semibold">{ink(field?.type === "formula" ? "rule" : "data", record.fields[name]?.display)}</dd></div>
          })}
        </dl>
        <p className="mt-6">{ink("rule", buttons[0]?.label ?? "No action possible", "rounded-md border-2 border-current px-3 py-1.5 text-sm font-semibold")}</p>
      </div>
    )
  }

  const plate = (layer: Layer, name: string) => (
    <div key={layer} aria-hidden className={cn("plate col-start-1 row-start-1 rounded-xl border", `plate-${layer}`)} style={{ "--ink": `var(--${layer})`, "--wash": `var(--${layer}-wash)` } as CSSProperties}>
      <span className={cn("plate-name absolute text-sm font-bold", layer === "schema" ? "-top-6 left-0" : layer === "data" ? "-top-6 right-0" : "-bottom-6 left-0")}>{name}</span>
      {card(layer)}
    </div>
  )
  return (
    <div className="grid" role="img" aria-label={`A card for ${record.name}, separated into three layers: labels from the schema, values from the data, and a button from the rules.`}>
      {plate("schema", "Schema")}{plate("data", "Data")}{plate("rule", "Rules")}
    </div>
  )
}

function Hero() {
  const id = useId()
  const [object, setObject] = useState<keyof typeof SUBJECTS>("shipment")
  // Starts as an ordinary card, then comes apart into its three layers.
  const [apart, setApart] = useState(0)
  const [dragging, setDragging] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setApart(100), 700)
    return () => clearTimeout(timer)
  }, [])

  return (
    <section className="mx-auto grid max-w-[90rem] items-center gap-x-16 gap-y-14 px-4 pt-12 pb-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:pt-16">
      <div className="max-w-xl">
        <h1 className="text-5xl leading-[1.02] font-bold tracking-tight sm:text-6xl">Screens, printed from a schema</h1>
        <p className="mt-6 text-lg leading-relaxed text-muted-foreground">Overprint is a working product and a course about how it works. No one wrote its forms and tables by hand. They arrive from an API as descriptions, the way Salesforce, Airbnb and Netflix build parts of their software.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button size="lg" className="h-11 px-5 text-base" asChild><Link to="/learn/why">Start the course<ArrowRight data-icon="inline-end" /></Link></Button>
          <Button size="lg" variant="outline" className="h-11 bg-card px-5 text-base" asChild><Link to="/product">Open the product</Link></Button>
        </div>
      </div>
      <div className="min-w-0">
        <div className="overflow-hidden px-8 pt-12 pb-16 sm:px-10">
          <div className={cn("plates", !dragging && "plates-ease")} style={{ "--register": 1 - apart / 100 } as CSSProperties}><Plates object={object} /></div>
        </div>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-4 px-8 sm:px-10">
          <Choice label="Record" value={object} onChange={setObject} options={[{ value: "shipment", label: "A shipment" }, { value: "appointment", label: "An appointment" }]} />
          <div className="flex min-w-56 flex-1 items-center gap-4">
            <span id={id} className="text-sm whitespace-nowrap">Pull the layers apart</span>
            <Slider aria-labelledby={id} value={[apart]} max={100} onValueChange={([next]) => { setDragging(true); setApart(next ?? 0) }} onValueCommit={() => setDragging(false)} />
          </div>
        </div>
      </div>
    </section>
  )
}

const INKS = [
  { name: "Schema", swatch: "bg-schema", text: "What exists and how it's arranged. Labels, types, order." },
  { name: "Data", swatch: "bg-data", text: "What is true right now. Names, dates, amounts." },
  { name: "Rules", swatch: "bg-rule", text: "What may happen. Conditions, calculations, buttons." },
]

export function Home() {
  const lessons = useLessons()
  const read = readStore.use()
  const parts = [...new Set(lessons.data?.map((lesson) => lesson.part))]
  return (
    <main>
      <Hero />
      <section className="border-y bg-card">
        <div className="mx-auto grid max-w-[90rem] gap-x-12 gap-y-6 px-4 py-8 md:grid-cols-[1.1fr_2fr]">
          <h2 className="max-w-sm text-xl font-semibold">Three colours, with one meaning each. Turn on X-ray anywhere to see them.</h2>
          <dl className="grid gap-6 sm:grid-cols-3">{INKS.map((ink) => <div key={ink.name}><dt className="flex items-center gap-2 font-semibold"><span className={cn("size-3.5 rounded-full", ink.swatch)} />{ink.name}</dt><dd className="mt-1 text-sm text-muted-foreground">{ink.text}</dd></div>)}</dl>
        </div>
      </section>
      <section className="mx-auto max-w-[90rem] px-4 py-14" aria-labelledby="outline">
        <h2 id="outline" className="text-3xl font-bold">The course</h2>
        <p className="mt-2 max-w-prose text-muted-foreground">Every lesson asks one question, shows the running answer, and reads the real code. Two hours if you try everything.</p>
        {lessons.isError && <ProblemNote error={lessons.error} className="mt-6" onRetry={() => void lessons.refetch()} />}
        <div className="mt-8 divide-y border-y">
          {parts.map((part) => (
            <div key={part} className="grid gap-x-12 gap-y-3 py-6 md:grid-cols-[1.1fr_2fr]">
              <h3 className="text-xl font-semibold">{part}</h3>
              <ol className="-mx-3">
                {lessons.data?.filter((lesson) => lesson.part === part).map((lesson) => (
                  <li key={lesson.slug}>
                    <Link to={`/learn/${lesson.slug}`} className="grid grid-cols-[1.75rem_1fr_auto] items-baseline gap-x-3 rounded-md px-3 py-2.5 outline-none hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50">
                      <span className="text-muted-foreground tabular-nums">{read.includes(lesson.slug) ? <Check className="size-4 self-center" aria-label="Read" /> : lesson.number}</span>
                      <span><span className="font-semibold">{lesson.title}</span><span className="block text-sm text-muted-foreground">{lesson.question}</span></span>
                      <span className="text-sm text-muted-foreground tabular-nums">{lesson.minutes} min</span>
                    </Link>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </section>
    </main>
  )
}
