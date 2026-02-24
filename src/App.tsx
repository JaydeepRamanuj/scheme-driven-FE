import { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { getOverview } from "./api/mockApi";
import type { OverviewItem } from "./types";
import { SchemaProvider } from "./context/SchemaContext";
import Sidebar from "./components/Sidebar";
import MasterPage from "./pages/MasterPage";
import HomePage from "./pages/HomePage";
import SchemaBuilderPage from "./pages/SchemaBuilderPage";
import LearnPage from "./pages/LearnPage";

export default function App() {
  const [overview, setOverview] = useState<OverviewItem[]>([]);
  const [loading, setLoading] = useState(true);

  // ── Step 1: Fetch Overview API on app startup ─────────────────────────────
  useEffect(() => {
    getOverview()
      .then(setOverview)
      .finally(() => setLoading(false));
  }, []);

  return (
    <SchemaProvider>
      <BrowserRouter>
        <div className="min-h-screen flex bg-[#0f1117]">
          {/* Sidebar — built from overview */}
          <Sidebar items={overview} loading={loading} />

          {/* Main content offset by sidebar width */}
          <main className="flex-1 ml-60 min-h-screen overflow-y-auto">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/schema-builder" element={<SchemaBuilderPage />} />
              <Route path="/learn" element={<LearnPage />} />

              {/* Dynamic route — one pattern handles all entities from Overview API */}
              {overview.length > 0 && (
                <Route path="/masters/:entity" element={<MasterPage />} />
              )}

              {/* Fallback redirect */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </SchemaProvider>
  );
}
