// Which component draws each tool. Each group loads only when one of its tools is opened.
import { lazy, type ComponentType, type LazyExoticComponent } from "react";

type Loader = () => Promise<object>;
const from = (load: Loader, name: string) => lazy(() => load().then((m) => ({ default: (m as Record<string, ComponentType>)[name] })));
const initiation = () => import("./initiation"), planning = () => import("./planning"), risk = () => import("./risk"), agile = () => import("./agile");
const execution = () => import("./execution"), product = () => import("./product"), career = () => import("./career");

export const BODIES: Record<string, LazyExoticComponent<ComponentType>> = {
  charter: from(initiation, "Charter"), stakeholders: from(initiation, "Stakeholders"), raci: from(initiation, "Raci"),
  wbs: from(planning, "Wbs"), schedule: from(planning, "Schedule"), milestones: from(planning, "Milestones"), budget: from(planning, "Budget"), people: from(planning, "People"),
  risks: from(risk, "Risks"), raid: from(risk, "Raid"),
  backlog: from(agile, "Backlog"), sprints: from(agile, "Sprints"), board: from(agile, "Board"), poker: from(agile, "Poker"),
  changes: from(execution, "Changes"), decisions: from(execution, "Decisions"), report: from(execution, "Report"), gates: from(execution, "Gates"), close: from(execution, "Close"),
  ideas: from(product, "Ideas"), roadmap: from(product, "Roadmap"), portfolio: from(product, "Portfolio"),
  simulator: lazy(() => import("./simulator")),
  star: from(career, "Star"), quiz: from(career, "Quiz"), glossary: from(career, "Glossary"),
};
