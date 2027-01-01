# Delivery Hub

A project from first idea to final lesson, in one browser app.

### **[Try it live](https://ayushchauhan7733.github.io/delivery-hub/)**

It opens with an invented sample project. There is nothing to install and no account.

[![The overview page, with traffic lights and a list of what needs attention](docs/overview.png)](https://ayushchauhan7733.github.io/delivery-hub/)

## Try this in two minutes

1. Open [Changes](https://ayushchauhan7733.github.io/delivery-hub/#Changes). See what one request does to the finish date and cost, then approve it.
2. Open [Board](https://ayushchauhan7733.github.io/delivery-hub/#Board) and move a card to Done. The burndown on [Sprints](https://ayushchauhan7733.github.io/delivery-hub/#Sprints) drops.
3. Open [Report](https://ayushchauhan7733.github.io/delivery-hub/#Report). It is already up to date, and prints to PDF.

To go back to the start, press **Sample**.

## What's inside

| Stage | Page | Question it answers |
|---|---|---|
| | Overview | What needs my attention today? |
| **Start** | Ideas | Which ideas are worth doing, and how many fit? |
| | Charter | Why are we doing this, and is it worth the money? |
| | Stakeholders | Who can help or stop us? |
| **Plan** | Roadmap | What comes now, next and later? |
| | Breakdown | What is all the work, by phase? |
| | Schedule | When will it finish, and how sure are we? |
| | People | Who is overloaded, and who can help? |
| | RACI | Who does each task, and who answers for it? |
| | Budget | What will it cost by the end? |
| **Build** | Backlog | What is left, and when will it be done? |
| | Sprints | Are we on track, and how fast do we really go? |
| | Board | What is everyone working on? |
| **Control** | Risks | What could go wrong? |
| | Issues | What has gone wrong, what are we assuming, and what are we waiting for? |
| | Changes | What happens if we say yes? |
| **Finish** | Report | What do I send the sponsor? |
| | Close | Is it really finished, and what did we learn? |

![The sprints page, with a burndown chart and velocity](docs/sprints.png)

## How the numbers work

| Number | In plain words |
|---|---|
| Idea score (RICE) | People reached × impact × confidence ÷ effort |
| Finish date | Critical path: the longest chain of tasks that depend on each other. Unfinished work is moved forward from the status date, so a late task can't look on time |
| Chance of the deadline | The plan is run 2,000 times with durations between best and worst. This is the share of runs that finish in time |
| Cost index (CPI) | Value of finished work ÷ money spent. Below 1 means over cost |
| Schedule index (SPI) | Value of finished work ÷ value of work due by now. Below 1 means behind |
| Forecast cost (EAC) | Agreed budget ÷ CPI |
| Value today (NPV) | Yearly gains, with later years counting for less, minus the cost |
| Velocity | Points finished in each sprint. The backlog forecast uses the last three |
| Risk score | Probability × impact, each from 1 to 5 |

## Your data

Everything stays in your own browser.

- **Save file** and **Open file** keep or share the whole project.
- **Download CSV** and **Import CSV** work with Excel, for tasks, people, stories, risks and issues. Rows with a known Id are updated and other rows are added. Nothing is deleted. Dates are read day first, so 09/10/2026 is 9 October.

## Limits

- It is for one project and one person editing at a time. For a team working together, use one of the tools under Credits.
- Weekends are skipped, but public holidays aren't.
- The simulation treats delays as unrelated, so real projects can vary more.
- Story points and task progress are separate. The Board page points out when they disagree, and you decide.
- An approved change can't be undone, so save a file first if you are unsure.

## The code

Plain HTML, CSS and JavaScript, with no packages and no build step.

| File | What it does |
|---|---|
| `logic.js` | Every project calculation, and checking opened files |
| `agile.js` | Burndown, velocity and the backlog forecast |
| `csv.js` | Spreadsheet import and export |
| `status.js` | Traffic lights and the "needs attention" list |
| `ui.js` | Saving, and small helpers for drawing tables and buttons |
| `pages/` | One short file for each page |
| `tests/` | Tests for every calculation |

```
git clone https://github.com/ayushchauhan7733/delivery-hub
cd delivery-hub
python -m http.server
```

Then open http://localhost:8000. Run the tests with `npm test`.

## Credits

Before building this, I looked at how established open-source tools handle the same jobs:

- [Plane](https://github.com/makeplane/plane) (AGPL-3.0) for product work items and cycles
- [OpenProject](https://github.com/opf/openproject) (GPL-3.0) for timelines, budgets and resource planning
- [Taiga](https://taiga.io) (MPL-2.0) for simple agile boards

The ideas are widely used, and the code here is original: none was copied from these projects. The RICE method comes from [Intercom](https://www.intercom.com/blog/rice-simple-prioritization-for-product-managers/).

## About this project

A personal project by [Ayush Chauhan](https://github.com/ayushchauhan7733), an engineering team lead, built with the help of AI tools. It contains nothing from any employer, and the sample data is invented. Free to reuse under the [MIT License](LICENSE).
