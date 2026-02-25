export type HttpMethod = "POST" | "PATCH" | "DELETE";
export type ToastPhase = "loading" | "success";

export interface ApiToastState {
  phase: ToastPhase;
  method: HttpMethod;
  endpoint: string;
  body?: Record<string, unknown>;
}

interface ApiToastProps extends ApiToastState {}

const METHOD_STYLES: Record<HttpMethod, { badge: string; glow: string }> = {
  POST: {
    badge: "bg-indigo-500/20 text-indigo-300 border-indigo-500/30",
    glow: "border-indigo-500/20 shadow-indigo-500/10",
  },
  PATCH: {
    badge: "bg-amber-500/20  text-amber-300  border-amber-500/30",
    glow: "border-amber-500/20  shadow-amber-500/10",
  },
  DELETE: {
    badge: "bg-rose-500/20   text-rose-300   border-rose-500/30",
    glow: "border-rose-500/20   shadow-rose-500/10",
  },
};

const STATUS: Record<HttpMethod, { code: number; text: string }> = {
  POST: { code: 201, text: "Created" },
  PATCH: { code: 200, text: "OK" },
  DELETE: { code: 204, text: "No Content" },
};

export default function ApiToast({
  phase,
  method,
  endpoint,
  body,
}: ApiToastProps) {
  const { badge, glow } = METHOD_STYLES[method];
  const status = STATUS[method];
  const isLoading = phase === "loading";

  // Trim body for display — max 4 keys
  const displayBody = body
    ? Object.fromEntries(Object.entries(body).slice(0, 4))
    : undefined;
  const bodyJson = displayBody ? JSON.stringify(displayBody, null, 2) : null;

  return (
    /* ── Backdrop ─────────────────────────────────────────────────────── */
    <div className="fixed inset-0 z-100 flex items-center justify-center p-6 bg-black/55 backdrop-blur-sm animate-in fade-in duration-200">
      {/* ── Card ─────────────────────────────────────────────────────── */}
      <div
        className={`w-full max-w-md rounded-2xl border bg-[#12141e] shadow-2xl ${glow} animate-in slide-in-from-bottom-4 zoom-in-95 duration-300`}
      >
        {/* Header bar */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-white/5">
          {/* Status dot */}
          {isLoading ? (
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-slate-400 opacity-50" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-slate-500" />
            </span>
          ) : (
            <span className="flex h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50" />
          )}

          {/* Method badge */}
          <span
            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border font-mono ${badge}`}
          >
            {method}
          </span>

          {/* Endpoint */}
          <code className="flex-1 text-xs text-slate-300 font-mono truncate">
            {endpoint}
          </code>

          {/* Phase label */}
          <span
            className={`text-[10px] font-semibold uppercase tracking-wider shrink-0 ${
              isLoading ? "text-slate-500" : "text-emerald-400"
            }`}
          >
            {isLoading ? "Simulating…" : `${status.code} ${status.text}`}
          </span>
        </div>

        {/* Body */}
        <div className="px-4 py-4 space-y-3">
          {isLoading ? (
            <>
              {/* Explanation */}
              <p className="text-xs text-slate-400 leading-relaxed">
                In production, this operation sends a{" "}
                <span
                  className={`font-bold font-mono text-[11px] px-1 py-0.5 rounded border ${badge}`}
                >
                  {method}
                </span>{" "}
                request to{" "}
                <code className="text-slate-300 bg-white/5 px-1.5 rounded font-mono">
                  {endpoint}
                </code>
                {method !== "DELETE" ? " with the payload below." : "."} The
                table updates once the server confirms.
              </p>

              {/* Request body */}
              {bodyJson && (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-slate-600 mb-1.5">
                    Request Body
                  </p>
                  <pre className="text-[11px] font-mono text-slate-400 bg-black/30 rounded-lg px-3 py-2.5 leading-relaxed overflow-x-auto border border-white/5">
                    {bodyJson}
                    {Object.keys(body ?? {}).length > 4 ? "\n  …" : ""}
                  </pre>
                </div>
              )}

              {/* Shimmer progress bar */}
              <div className="w-full h-0.5 rounded-full bg-white/5 overflow-hidden">
                <div
                  className="h-full bg-linear-to-r from-transparent via-slate-400 to-transparent"
                  style={{
                    width: "40%",
                    animation: "shimmer 1.2s ease-in-out infinite",
                  }}
                />
              </div>
            </>
          ) : (
            /* Success */
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center shrink-0 mt-0.5">
                <svg
                  className="w-4 h-4 text-emerald-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2.5}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              <div>
                <p className="text-sm font-semibold text-white leading-snug">
                  Response received — Table updated
                </p>
                <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                  Server returned{" "}
                  <code className="text-emerald-400 font-mono">
                    {status.code} {status.text}
                  </code>
                  . The UI re-rendered from the confirmed server response.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
      {/* end card */}
    </div> /* end backdrop */
  );
}
