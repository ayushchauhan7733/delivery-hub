// The shape of one project. Every tool reads and writes this one object, so nothing is typed twice.

export type Level = "Red" | "Amber" | "Green";
export type Stage = "Idea" | "Now" | "Next" | "Later" | "Rejected";

export interface Idea { id: string; name: string; reach: number; impact: number; confidence: number; effort: number; stage: Stage }
export interface Person { id: string; name: string; role: string; available: number; rate: number }
export interface Task {
  id: string; name: string; phase: string; owner: string; share: number;
  best: number; days: number; worst: number; after: string[]; progress: number; other: number; spent: number;
}
export interface Risk { id: string; name: string; probability: number; impact: number; action: string; owner: string; due: string; status: "Open" | "Closed" }
export interface Charter {
  purpose: string; success: string; inScope: string; outScope: string; sponsor: string; manager: string;
  objectives: string; constraints: string; benefit: number; running: number; years: number; discount: number;
}
export interface Stakeholder { id: string; name: string; role: string; power: "High" | "Low"; interest: "High" | "Low"; view: "Neutral" | "Supports it" | "Against it"; plan: string }
export interface Sprint { id: string; name: string; goal: string; start: string; end: string }
export interface Story { id: string; name: string; points: number; sprint: string; task: string; status: "To do" | "Doing" | "Done"; doneOn: string; criteria: string }
interface Todo { action: string; owner: string; due: string }
export interface Issue extends Todo { id: string; name: string; severity: "High" | "Medium" | "Low"; status: "Open" | "Closed" }
export interface Assumption extends Todo { id: string; name: string; status: "Not checked" | "True" | "False" }
export interface Dependency extends Todo { id: string; name: string; from: string; status: "Waiting" | "Received" }
export interface Change { id: string; name: string; reason: string; task: string; days: number; cost: number; status: "Waiting" | "Approved" | "Rejected"; decided: string }
export interface Decision { id: string; name: string; why: string; options: string; by: string; date: string; status: "Proposed" | "Agreed" | "Reversed" }
export interface Lesson { id: string; name: string; kind: "Keep doing" | "Do differently"; action: string }
export interface Baseline { length: number; tasks: Record<string, { start: number; finish: number; cost: number }> }

export interface Project {
  id: string; name: string; start: string; statusDate: string; deadline: string; currency: string; limit: number; capacity: number;
  ideas: Idea[]; people: Person[]; tasks: Task[]; risks: Risk[]; charter: Charter; stakeholders: Stakeholder[];
  raci: Record<string, Record<string, string>>; sprints: Sprint[]; stories: Story[]; issues: Issue[]; assumptions: Assumption[];
  dependencies: Dependency[]; changes: Change[]; decisions: Decision[]; lessons: Lesson[]; closing: Record<string, boolean>; baseline: Baseline | null;
}

export interface PlanRow { start: number; finish: number; slack: number; critical: boolean }
export type Plan = Record<string, PlanRow>;
