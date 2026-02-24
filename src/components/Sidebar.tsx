import { NavLink } from "react-router-dom";
import type { OverviewItem } from "../types";

interface SidebarProps {
  items: OverviewItem[];
  loading: boolean;
}

export default function Sidebar({ items, loading }: SidebarProps) {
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
      <nav className="flex-1 overflow-y-auto px-3 py-4">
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
                  {item.title}
                </NavLink>
              </li>
            ))}
          </ul>
        )}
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
