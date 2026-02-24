import { NavLink } from "react-router-dom";
import type { OverviewItem } from "../types";
import { useSchema } from "../context/SchemaContext";

interface SidebarProps {
  items: OverviewItem[];
  loading: boolean;
}

export default function Sidebar({ items, loading }: SidebarProps) {
  const { hasOverride } = useSchema();
  return (
    <aside className="fixed top-0 left-0 h-screen w-60 flex flex-col bg-[#0c0e16] border-r border-white/5 z-40">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-white/5 flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
          <svg
            className="w-4 h-4 text-white"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 6h16M4 10h16M4 14h16M4 18h16"
            />
          </svg>
        </div>
        <div>
          <p className="text-sm font-bold text-white leading-none">
            AdminBuilder
          </p>
          <p className="text-[10px] text-slate-500 mt-0.5">Schema Driven</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
        {/* Schema Builder */}
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-600 px-2 mb-2">
            Tools
          </p>
          <NavLink
            to="/schema-builder"
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ` +
              (isActive
                ? "bg-violet-500/15 text-violet-300 border border-violet-500/20"
                : "text-slate-400 hover:text-slate-200 hover:bg-white/5")
            }
          >
            <svg
              className="w-3.5 h-3.5 shrink-0"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
            Schema Builder
          </NavLink>
          <NavLink
            to="/learn"
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ` +
              (isActive
                ? "bg-violet-500/15 text-violet-300 border border-violet-500/20"
                : "text-slate-400 hover:text-slate-200 hover:bg-white/5")
            }
          >
            <svg
              className="w-3.5 h-3.5 shrink-0"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
              />
            </svg>
            How It Works
          </NavLink>
        </div>

        {/* Divider */}
        <div className="border-t border-white/5" />

        {/* Master Entities */}
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-600 px-2 mb-3">
            Master Entities
          </p>
          {loading ? (
            <div className="space-y-2 px-2">
              {[...Array(5)].map((_, i) => (
                <div
                  key={i}
                  className="h-9 rounded-lg bg-white/5 animate-pulse"
                  style={{ animationDelay: `${i * 80}ms` }}
                />
              ))}
            </div>
          ) : (
            <ul className="space-y-0.5">
              {items.map((item) => (
                <li key={item.id}>
                  <NavLink
                    to={item.path}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ` +
                      (isActive
                        ? "bg-indigo-500/15 text-indigo-300 border border-indigo-500/20"
                        : "text-slate-400 hover:text-slate-200 hover:bg-white/5")
                    }
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70" />
                    <span className="flex-1">{item.title}</span>
                    {hasOverride(item.id) && (
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-violet-400 shrink-0"
                        title="Schema modified"
                      />
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          )}
        </div>
      </nav>

      {/* Footer badge */}
      <div className="px-5 py-4 border-t border-white/5">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs text-slate-500">Demo Mode</span>
        </div>
      </div>
    </aside>
  );
}
