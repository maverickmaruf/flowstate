# FlowState

A workflow builder where you can see what every step did. Connect a trigger to a few actions, press Run, and watch your data move through each step. If a step fails, FlowState names the exact step, shows the data it received and, for a misspelled variable, offers a one-click fix.

Built for Glitch the Forkship 2026, problem 3 (FlowState: The Workflow Builder).

![A workflow run where a condition skipped one step](docs/branch.png)

## Try it

You need Node.js 22.12 or newer.

```
npm install
npm run dev
```

Open http://localhost:5173, then:

1. **Run "Note to task".** A messy note title is cleaned up, becomes a task and triggers a notification.
2. **Load "Support ticket triage" and run it.** Click the trigger card, switch to the low-priority ticket and run again. The alert is skipped, and the green line shows the path taken.
3. **Load "Broken on purpose" and run it.** In the Run Inspector, click **Fix it**, then **Fixed, re-run**.

![A failed step with the suggested fix](docs/error.png)

## What it does

| Brief | FlowState |
| --- | --- |
| Create and save a workflow | Name, describe, duplicate, disable and delete workflows. Saved in your browser. |
| Choose a trigger | Run manually with your own JSON, or use a sample record. |
| Add actions | Format text, condition, create task, show notification, simulated webhook. |
| Run on sample input | Steps run in order, each using data from earlier steps. |
| Step-by-step results and errors | The Run Inspector shows each step's input, output, changes and errors, plus a full log and the last 20 runs. |
| Stretch: conditional branches | Conditions can stop the run or skip ahead. Both paths are drawn on the workflow. |
| Stretch: JSON export and import | Imported files are checked, and errors name the step and field. |

## How it works

```
src/engine/   Runs workflows. Plain TypeScript with no React, covered by tests.
  validation  Finds problems before a run: missing settings, unknown or later steps, bad JSON
  resolver    Fills in {{trigger.field}} and {{steps.key.field}}
  runner      Runs steps in order and records every state change
  actions/    One file per action, each with its own settings schema
src/store.ts  App state, saved to localStorage
src/ui/       React components
```

What happens during a run:

- **A workflow with problems never starts.** Each problem links to the step that needs fixing.
- **If a step fails, the run stops.** Later steps are marked "Not run", and the data so far is kept for inspection.
- **A false condition is not a failure.** The steps it jumps over are marked "Skipped".

**Safety:** variables are looked up by path, so no user input is ever executed as code. The app has no backend and makes no network requests of its own.

**Stack:** React, TypeScript, Vite, Tailwind CSS, Zustand, Zod, Vitest.

```
npm test         # engine and import/export tests
npm run build    # production build in dist/
```

## Simulated or not included

- **Webhooks are simulated.** You see the request that would be sent, but nothing leaves your browser.
- **The "new record" trigger uses sample records.** It is not connected to a real data source.
- **Each step pauses for 0.4 seconds** so you can follow the run. The times shown leave this pause out.
- **Tasks and notifications stay inside the app.** There are no accounts, no sync between devices and no scheduled runs.

## AI assistance

This project was built with Claude Code during the hackathon.
