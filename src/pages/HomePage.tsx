export default function HomePage() {
  return (
    <div className="p-8 flex flex-col items-center justify-center min-h-[80vh] text-center">
      {/* Icon */}
      <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-500/30 to-violet-600/30 border border-indigo-500/20 flex items-center justify-center mb-6 shadow-xl shadow-indigo-500/10">
        <svg
          className="w-10 h-10 text-indigo-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
          />
        </svg>
      </div>

      <h1 className="text-3xl font-bold text-white mb-3">
        Metadata-Driven Admin Builder
      </h1>
      <p className="text-slate-400 max-w-lg leading-relaxed mb-8">
        A frontend prototype demonstrating how admin pages can be generated
        dynamically from schema definitions — no hardcoded page components per
        entity.
      </p>

      {/* Architecture cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full max-w-2xl">
        {[
          {
            step: "01",
            title: "Overview API",
            desc: "Returns the list of master entities with routing metadata.",
            color: "indigo",
          },
          {
            step: "02",
            title: "Structure API",
            desc: "Returns schema: columns, form fields, and allowed actions.",
            color: "violet",
          },
          {
            step: "03",
            title: "Data API",
            desc: "Returns actual records array for the selected entity.",
            color: "sky",
          },
        ].map(({ step, title, desc, color }) => (
          <div
            key={step}
            className={`p-4 rounded-xl bg-${color}-500/5 border border-${color}-500/10 text-left`}
          >
            <span
              className={`text-xs font-bold text-${color}-500 tracking-widest`}
            >
              STEP {step}
            </span>
            <p className={`text-sm font-semibold text-${color}-300 mt-2 mb-1`}>
              {title}
            </p>
            <p className="text-xs text-slate-500 leading-relaxed">{desc}</p>
          </div>
        ))}
      </div>

      <p className="text-xs text-slate-600 mt-8">
        Select a master entity from the sidebar to get started →
      </p>
    </div>
  );
}
