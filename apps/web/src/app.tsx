import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { ThemeProvider } from "next-themes"
import { createBrowserRouter, Outlet, RouterProvider, ScrollRestoration } from "react-router"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { SiteHeader } from "@/layout/site-header.tsx"
import { ApiProblem } from "@/lib/api.ts"
import { useLiveUpdates } from "@/lib/queries.ts"
import { Home } from "@/pages/home.tsx"
import { ObjectListRoute, ProductShell, RecordPage, ScreenPage } from "@/pages/product.tsx"
import { cn } from "@/lib/utils"
import { XrayLens } from "@/xray/ink.tsx"
import { RequestsPanel, requestsOpen } from "@/xray/requests-panel.tsx"

const queries = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5_000,
      // Asking again won't change a 403 or a 404.
      retry: (attempts, error) => attempts < 2 && !(error instanceof ApiProblem && error.problem.status >= 400 && error.problem.status < 500),
    },
  },
})

function Root() {
  useLiveUpdates()
  const open = requestsOpen.use()
  return (
    <div className={cn("min-h-dvh", open && "pb-[44vh]")}>
      <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-foreground focus:px-3 focus:py-2 focus:text-background">Skip to content</a>
      <SiteHeader />
      <div id="content"><Outlet /></div>
      <RequestsPanel />
      <XrayLens />
      <ScrollRestoration getKey={(location) => location.pathname} />
    </div>
  )
}

// The course and Studio load when first opened, so the product stays small.
const learn = () => import("@/pages/learn.tsx")
const reference = () => import("@/pages/reference.tsx")
const studio = () => import("@/studio/studio-page.tsx")

const router = createBrowserRouter([
  {
    element: <Root />,
    hydrateFallbackElement: <p className="p-6 text-sm text-muted-foreground">Loading…</p>,
    children: [
      { path: "/", element: <Home /> },
      { path: "/learn", lazy: async () => ({ Component: (await learn()).LearnIndex }) },
      { path: "/learn/:slug", lazy: async () => ({ Component: (await learn()).LessonPage }) },
      { path: "/companies", lazy: async () => ({ Component: (await reference()).CompaniesPage }) },
      { path: "/decisions", lazy: async () => ({ Component: (await reference()).DecisionsPage }) },
      { path: "/studio", lazy: async () => ({ Component: (await studio()).StudioIndex }) },
      { path: "/studio/:object", lazy: async () => ({ Component: (await studio()).StudioObjectPage }) },
      {
        path: "/product",
        element: <ProductShell />,
        children: [
          { index: true, element: <ScreenPage /> },
          { path: "s/:screen", element: <ScreenPage /> },
          { path: "o/:object", element: <ObjectListRoute /> },
          { path: "o/:object/:id", element: <RecordPage /> },
        ],
      },
      { path: "*", element: <main className="mx-auto max-w-xl px-4 py-24"><h1 className="text-3xl font-bold">There's no page here</h1><p className="mt-3 text-muted-foreground">Check the address, or pick a section from the menu above.</p></main> },
    ],
  },
])

export function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange scriptProps={{ type: "application/json" }}>
      <QueryClientProvider client={queries}>
        <TooltipProvider delayDuration={300}>
          <RouterProvider router={router} />
          <Toaster position="top-center" />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  )
}
