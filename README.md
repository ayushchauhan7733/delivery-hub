# Delivery Hub

One app that takes a project from idea to final report: product ideas, roadmap, plan, people, budget and risks.

**[Open the app](https://ayushchauhan7733.github.io/delivery-hub/)**. It opens with an invented sample project. There is nothing to install and no account.

![The plan page, with a timeline and a forecast finish date](docs/plan.png)

## Why one app

These questions depend on each other, but they usually live in different tools. Here, changing one number updates the rest. Make a task five days longer, and the finish date, the chance of meeting the deadline, each person's workload, the cost and the status report all change with it.

| Page | Question it answers |
|---|---|
| Overview | What needs my attention today? |
| Ideas | Which ideas are worth doing, and how many fit? |
| Roadmap | What comes now, next and later? |
| Plan | When will it finish, and how sure are we? |
| Board | What is everyone working on? |
| People | Who is overloaded, and who can help? |
| Budget | What will it cost by the end? |
| Risks | What could go wrong, and who is dealing with it? |
| Report | What do I send the sponsor? Prints to one PDF. |

## How the numbers work

- **Ideas:** the RICE score, which is reach × impact × confidence ÷ effort. Ideas are taken from the top until the capacity is used.
- **Finish date:** critical path method, in working days. Unfinished work is moved forward from the status date, so a late task can't look on time.
- **Chance of the deadline:** 2,000 simulated runs, using best, likely and worst durations.
- **Cost:** earned value, measured against the plan you agreed.
- **Overload:** planned days against each person's available days, week by week.

## Your data

Everything stays in your own browser. Use **Save to file** to keep a copy or share it, and **Open a file** to load one.

## Limits

- It is for one project and one person editing at a time. For a team working together, use one of the tools below.
- Weekends are skipped, but public holidays aren't.
- The simulation treats delays as unrelated, so real projects can vary more.

## Run it yourself

```
git clone https://github.com/ayushchauhan7733/delivery-hub
cd delivery-hub
python -m http.server
```

Then open http://localhost:8000. It is plain HTML, CSS and JavaScript with no packages to install. `logic.js` holds every calculation, and `npm test` checks them.

## Credits

Before building this, I looked at how established open-source tools handle the same jobs:

- [Plane](https://github.com/makeplane/plane) (AGPL-3.0) for product work items and cycles
- [OpenProject](https://github.com/opf/openproject) (GPL-3.0) for timelines, budgets and resource planning
- [Taiga](https://taiga.io) (MPL-2.0) for simple agile boards

The ideas are widely used, and the code here is original: none was copied from these projects. The RICE method comes from [Intercom](https://www.intercom.com/blog/rice-simple-prioritization-for-product-managers/).

## About this project

A personal project by [Ayush Chauhan](https://github.com/ayushchauhan7733), an engineering team lead, built with the help of AI tools. It contains nothing from any employer, and the sample data is invented. Free to reuse under the [MIT License](LICENSE).
