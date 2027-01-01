import { lazy, Suspense, useEffect } from "react";
import { Routes, Route, useParams, useLocation, useNavigate, Navigate } from "react-router-dom";
import { Shell } from "./components/Shell";
import { ToolPage } from "./components/ToolPage";
import { toolById } from "./tools/registry";
import { BODIES } from "./tools/bodies";
import Home from "./pages/Home";

const CommandCenter = lazy(() => import("./pages/CommandCenter"));
const Copilot = lazy(() => import("./pages/Copilot"));
const Category = lazy(() => import("./pages/Category"));
const Templates = lazy(() => import("./pages/Templates"));
const Learn = lazy(() => import("./pages/Learn"));
const About = lazy(() => import("./pages/About"));
const NotFound = lazy(() => import("./pages/NotFound"));

// Links to version 2 looked like #Changes. They still work.
const OLD: Record<string, string> = { Overview: "/command-center", Ideas: "/tools/ideas", Charter: "/tools/charter", Stakeholders: "/tools/stakeholders", Roadmap: "/tools/roadmap",
  Breakdown: "/tools/wbs", Schedule: "/tools/schedule", People: "/tools/people", RACI: "/tools/raci", Budget: "/tools/budget", Backlog: "/tools/backlog", Sprints: "/tools/sprints",
  Board: "/tools/board", Risks: "/tools/risks", Issues: "/tools/raid", Changes: "/tools/changes", Report: "/tools/report", Close: "/tools/close" };

function ToolRoute() {
  const { id = "" } = useParams(), tool = toolById(id), Body = BODIES[id];
  if (!tool || !Body) return <NotFound />;
  return <ToolPage tool={tool} Body={Body} />;
}

export default function App() {
  const { pathname, hash } = useLocation(), nav = useNavigate();
  useEffect(() => { const old = OLD[hash.slice(1)]; if (old) nav(old, { replace: true }); }, [hash, nav]);
  useEffect(() => { scrollTo(0, 0); }, [pathname]);
  return (
    <Shell>
      <Suspense fallback={<div className="mx-auto h-64 max-w-7xl animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-900" />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/command-center" element={<CommandCenter />} />
          <Route path="/copilot" element={<Copilot />} />
          <Route path="/category/:id" element={<Category />} />
          <Route path="/tools/:id" element={<ToolRoute />} />
          <Route path="/templates" element={<Templates />} />
          <Route path="/learn" element={<Learn />} />
          <Route path="/about" element={<About />} />
          <Route path="/tools" element={<Navigate to="/" replace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </Shell>
  );
}
