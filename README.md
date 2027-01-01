<div align="center">

# Delivery Hub

**Project management, simplified.** A free project management operating system that runs in your browser.

[![Live app](https://img.shields.io/badge/Try_it_live-ayushchauhan7733.github.io%2Fdelivery--hub-4f46e5?style=for-the-badge)](https://ayushchauhan7733.github.io/delivery-hub/)

[![deploy](https://github.com/ayushchauhan7733/delivery-hub/actions/workflows/deploy.yml/badge.svg)](https://github.com/ayushchauhan7733/delivery-hub/actions/workflows/deploy.yml)
![Version](https://img.shields.io/badge/version-3.0.0-4f46e5)
![Tools](https://img.shields.io/badge/working_tools-26-10b981)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=black)
![No backend](https://img.shields.io/badge/backend-none-555)
[![License: MIT](https://img.shields.io/badge/license-MIT-555)](LICENSE)

</div>

Most project management toolkits are a pile of separate calculators. Delivery Hub is one connected system. Write the charter once, and the work breakdown, schedule, workload, budget, risks, sprints and status report all build on it. Change one thing, and everything that depends on it updates.

It opens with an invented sample programme, **Enterprise Digital Transformation**, so every tool has something to show straight away. There is nothing to install and no account.

## Try this in three minutes

1. Open the **[Command Center](https://ayushchauhan7733.github.io/delivery-hub/command-center/)**. Four health lights, what needs attention, budget, risks, workload and the sprint, on one screen.
2. Open **[Change Control](https://ayushchauhan7733.github.io/delivery-hub/tools/changes/)**. See what one request does to the finish date and cost, then approve it. The schedule, budget and dashboard move with it. Press undo to put it back.
3. Play the **[Project Simulator](https://ayushchauhan7733.github.io/delivery-hub/tools/simulator/)**. Run a project week by week: late suppliers, sick leave, a sponsor who wants more. Your choices go through the same calculations as the real tools.

## One workflow, no retyping

```mermaid
flowchart LR
  A[Charter & business case] --> B[Work breakdown]
  B --> C[Schedule & Gantt]
  C --> D[Capacity & workload]
  C --> E[Budget & earned value]
  C --> F[Risks & RAID]
  G[Backlog & sprints] --> C
  D & E & F & G --> H[Command Center]
  H --> I[Status report]
  H --> J[PM Copilot]
```

The charter reads its dates, cost and top risks from the plan. The RACI reads task owners from the schedule. Finishing a story on the board suggests new progress for its plan task. Approving a change moves the schedule, the budget and the agreed baseline together. The status report is never out of date, because it has no data of its own.

## What's inside

| Area | Tools |
|---|---|
| **Project Initiation** | Charter & business case (NPV, ROI, payback) · Stakeholder map · RACI matrix |
| **Project Planning** | Work breakdown structure · Schedule & Gantt with critical path and Monte Carlo forecast · Milestone tracker · Budget & earned value with S-curve |
| **Resource Management** | Capacity & workload heatmap, conflict detector and who can help |
| **Risk Management** | Risk register with 5×5 heatmap · RAID log (issues, assumptions, dependencies) |
| **Agile & Scrum** | Product backlog with definition of ready and user story builder · Sprints with burndown, burnup, velocity and cumulative flow · Drag-and-drop Scrum board · Planning poker |
| **Project Execution** | Change control with impact before approval · Decision log · Status report (print to PDF, copy as text) |
| **Project Governance** | Stage gate review checked from the project's own data · Closure checklist & lessons learned |
| **Product Management** | RICE prioritisation with value/effort chart · Now, next, later roadmap |
| **PMO & Portfolio** | Portfolio dashboard across every project in the browser |
| **Career Development** | Project simulator · STAR interview answer builder · PM knowledge quiz · Glossary |

Also: a **Command Center** dashboard, the **PM Copilot**, 12 downloadable **templates** (blank or filled in from your project), a **Learning Hub** with a plain-English guide for every tool, global search with <kbd>Ctrl</kbd> <kbd>K</kbd>, dark mode, favourites, several projects side by side, and undo for every change.

## PM Copilot

The Copilot's built-in analyst works on your device with no AI service. It reads the project and writes:

- **Corrective actions**, most serious first: which critical task to crash or fast-track, where spending runs ahead of work done, who can take on an overloaded person's work, which dependency to escalate.
- **Risk explanations** in plain sentences.
- **A status update** ready to paste into an email.
- **User story checks**, a suggested rewrite, a split when a story asks for two things, and draft acceptance criteria.

An AI model is optional. Add your own key for the Anthropic Messages API or any OpenAI-compatible chat API, and ask free questions about the project. A summary of the project goes straight from your browser to the service you choose. The key is kept only until you close the tab.

## How the numbers work

| Number | In plain words |
|---|---|
| Finish date | Critical path: the longest chain of tasks that depend on each other. Unfinished work is moved forward from the status date, so a late task can't look on time |
| Chance of the deadline | The plan is run 2,000 times with task lengths drawn between best and worst (triangular distribution). This is the share of runs that finish in time |
| Cost index (CPI) | Value of finished work ÷ money spent. Below 1 means over cost |
| Schedule index (SPI) | Value of finished work ÷ value of work due by now. Below 1 means behind |
| Forecast cost (EAC) | Agreed budget ÷ CPI |
| Value today (NPV) | Yearly gains, with later years counting for less by the discount rate, minus the cost |
| Velocity | Points finished in each sprint. The backlog forecast uses the last three |
| Risk score | Probability × impact, each from 1 to 5. 15 or more is red, 8 or more is amber |
| RICE | Reach × impact × confidence ÷ effort |

## Your data

Everything stays in your own browser, in localStorage. Use the project menu to export a project to a file, open one, copy it, or start a new one. **Download CSV** and **Import CSV** on the schedule, people, risks, issues and backlog work with Excel; rows with a known Id are updated and other rows are added. Projects saved by version 2 open automatically, and old links such as `#Changes` still work.

## Architecture

```
src/
  lib/          Pure TypeScript: every calculation, with unit tests and no UI code
    logic.ts      schedule (CPM), Monte Carlo, workload, earned value, business case, change impact, file checking
    agile.ts      burndown, velocity, forecast, cumulative flow
    simulator.ts  the practice project engine (seeded, repeatable)
    copilot.ts    the built-in analyst
  store/        One store for every project, with undo, saved to localStorage
  tools/        One component per tool, loaded only when opened, plus the tool registry
  pages/        Home, Command Center, Copilot, templates, learning hub, about
  content/      Guides, glossary, quiz and templates as data
  samples/      The sample projects
tests/          Calculation tests, and a render test of every page and tool
scripts/        Build helpers: activity graph, per-page HTML for GitHub Pages, sitemap
```

Design choices:

- **One data model.** Every tool reads and writes one `Project` object, so nothing is typed twice. Tools are views on shared data, not separate apps.
- **Calculations apart from screens.** `src/lib` has no React in it, so it is easy to test and reuse.
- **Static hosting.** No backend, no paid API. GitHub Actions runs the tests, builds the site and publishes it to GitHub Pages on every push to `main`. Each page gets its own HTML file with its own title and description, so refreshes and deep links work and search engines can read it.
- **Safe by default.** Opened files are checked and cleaned. Text is never run as code. CSV cells that start with `=`, `+`, `-` or `@` are escaped so spreadsheets don't run them as formulas.

## Run it yourself

```bash
git clone https://github.com/ayushchauhan7733/delivery-hub
cd delivery-hub
npm install
npm run dev      # http://localhost:5173/delivery-hub/
npm test         # calculation tests and a render test of every page
npm run build    # production build in dist/
```

## Limits

- One person editing at a time. For a team working together, use a shared tool such as Jira, [Plane](https://github.com/makeplane/plane) or [OpenProject](https://github.com/opf/openproject).
- Weekends are skipped, but public holidays aren't.
- The Monte Carlo forecast treats delays as unrelated, so real projects can vary more.

## Roadmap

- [ ] Public holidays in the working-day calendar
- [ ] Resource levelling that suggests new dates automatically
- [ ] A read-only share link for a project
- [ ] Import from Microsoft Project and Jira

See the [changelog](CHANGELOG.md) for what has shipped.

## Contributing

Ideas and fixes are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) first.

## Credits

Before building this, I looked at how established open-source tools handle the same jobs: [Plane](https://github.com/makeplane/plane) (AGPL-3.0), [OpenProject](https://github.com/opf/openproject) (GPL-3.0) and [Taiga](https://taiga.io) (MPL-2.0). The ideas are widely used, and the code here is original: none was copied from these projects. The RICE method comes from [Intercom](https://www.intercom.com/blog/rice-simple-prioritization-for-product-managers/).

## About this project

A personal project by [Ayush Chauhan](https://github.com/ayushchauhan7733), who leads engineering projects and an 18-member team in offshore wind, built with the help of AI tools. It contains nothing from any employer, and all sample data is invented. Free to reuse under the [MIT License](LICENSE).
