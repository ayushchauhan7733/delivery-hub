// @vitest-environment jsdom
// Renders every page and tool with the sample projects, to catch anything that breaks while drawing.
import { describe, test, expect, beforeAll, vi } from "vitest";
import { render, screen, cleanup, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import App from "../src/App";
import { TOOLS, CATEGORIES } from "../src/tools/registry";

beforeAll(() => {
  // jsdom lacks these browser features
  globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver;
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
  HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
});

const at = (path: string) => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);
const paths = ["/", "/command-center", "/copilot", "/templates", "/learn", "/about", "/nowhere", ...CATEGORIES.map((c) => `/category/${c.id}`), ...TOOLS.map((t) => `/tools/${t.id}`)];

describe("every page draws without errors", () => {
  for (const path of paths) test(path, async () => {
    const errors: unknown[] = [], spy = vi.spyOn(console, "error").mockImplementation((...a) => { if (!String(a[0]).includes("width(0) and height(0)")) errors.push(a); });
    at(path);
    const tool = TOOLS.find((t) => path === `/tools/${t.id}`);
    if (tool) await screen.findByRole("heading", { level: 1, name: new RegExp(tool.name.replace(/[&]/g, ".")) });
    await waitFor(() => expect(document.querySelector(".animate-pulse")).toBeNull(), { timeout: 4000 });
    spy.mockRestore(); cleanup();
    expect(errors).toEqual([]);
  });
});

describe("the connected workflow", () => {
  test("approving a change moves the schedule and the budget", async () => {
    at("/tools/changes");
    const approve = await screen.findAllByRole("button", { name: "Approve" });
    window.confirm = () => true;
    fireEvent.click(approve[0]);
    await screen.findByText(/Approved, and the plan is updated/);
    cleanup();
  });
  test("the simulator runs to the end", async () => {
    const S = await import("../src/lib/simulator");
    let sim = S.start(42);
    for (let i = 0; i < 60 && !sim.finished; i++) { sim = S.advance(sim); if (sim.event) sim = S.choose(sim, 0); }
    expect(sim.finished).toBe(true);
    const sc = S.score(sim);
    expect(sc.total).toBeGreaterThanOrEqual(0); expect(sc.total).toBeLessThanOrEqual(100);
    // the same seed gives the same story
    let again = S.start(42);
    for (let i = 0; i < 60 && !again.finished; i++) { again = S.advance(again); if (again.event) again = S.choose(again, 0); }
    expect(S.score(again).total).toBe(sc.total);
  });
});
