<div align="center">

<img src="public/favicon.svg" alt="" width="64" height="64" />

# SeeStep

**See every step of every run.**<br />
A workflow builder that shows what each step received, what it changed, and why it failed.

[![CI](https://github.com/maverickmaruf/flowstate/actions/workflows/ci.yml/badge.svg)](https://github.com/maverickmaruf/flowstate/actions/workflows/ci.yml)
![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript 7](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)

[Overview](#overview) · [Quick start](#quick-start) · [Two-minute tour](#two-minute-tour) · [Features](#features) · [Architecture](#architecture) · [Safety and limits](#safety-and-limits)

</div>

<img src="docs/run.png" alt="The Note to task workflow after a successful run, with each step's result in the Run Inspector" width="100%" />

## Overview

**The problem.** Simple automations save time, but when one breaks it is hard to tell which step went wrong or what data it was working with.

**The solution.** SeeStep connects a trigger to a few simple actions and makes every run easy to inspect. You can open any step to see its input, output and settings. If a variable name has a typo, SeeStep finds the closest match and fixes it in one click.

It is made for students, creators and small teams who want to automate small tasks without writing code. Built for **Glitch the Forkship 2026**, Problem 15: FlowState, the workflow builder.

## Quick start

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
git clone https://github.com/maverickmaruf/flowstate.git
cd flowstate
npm ci
npm run dev
```

Open http://localhost:5173. There is no account, API key or server to set up.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the development server |
| `npm test` | Runs the automated tests |
| `npm run lint` | Checks the code with oxlint |
| `npm run build` | Checks types and builds the app into `dist/` |
| `npm run preview` | Serves the built app |

## Two-minute tour

Each stop uses a template from the sidebar.

**1. Run "Note to task".** It tidies up a messy note title, creates a task and shows a notification. Click any step in the Run Inspector to see its data.

**2. Run "Support ticket triage".** The ticket is high priority, so an alert pops up. Click the trigger card, switch to the low-priority ticket and run it again. This time the alert is skipped, and the green line shows the path the run took.

<img src="docs/branch.png" alt="A run where the condition was false, so the alert was skipped" width="100%" />

**3. Run "Broken on purpose".** One step has a typo in a variable name. Click **Fix it**, then **Fixed, re-run**.

<img src="docs/error.png" alt="A failed step with its error message, the data it received and a Fix it button" width="100%" />

**4. Run "Urgent notes only".** The title contains "urgent", so a task is created. Load the **New note** example in the trigger card and run it again. The run ends early as **Stopped**.

## Features

- **Run Inspector.** Shows each step's input, output, settings, duration and changes, plus a full log. The last 20 runs of each workflow are kept.
- **One-click fixes.** A misspelled variable comes with a suggested correction and a **Fix it** button.
- **Checks before running.** A workflow with missing settings or broken references doesn't start, and the cursor moves to the field that needs attention.
- **Conditions.** A condition can stop the run or skip ahead to a later step. Both paths are drawn between the steps.
- **No-code data.** Edit trigger data in a simple form or as JSON, and insert variables by clicking them.
- **Safe retries.** Re-running a failed run replaces what it created, so you don't end up with duplicate tasks.
- **Undo.** Deleted steps and workflows can be restored, including their run history.
- **Import and export.** Share a workflow as a JSON file. Imported files are checked, and any problem is explained by step and field.
- **Keyboard shortcut.** Press <kbd>Ctrl</kbd>/<kbd>Cmd</kbd> + <kbd>Enter</kbd> to run.

### Triggers

| Trigger | What it does |
| --- | --- |
| **I run it manually** | Starts with data you enter |
| **A new record arrives** | Starts with a built-in sample record, such as a note or a support ticket |

### Actions

| Action | What it does |
| --- | --- |
| **Format text** | Changes text to title case, uppercase, lowercase or a slug, or trims it |
| **Condition** | Compares a value, then continues, skips ahead or stops |
| **Create task** | Adds a task with a priority and an optional due date to the Task Board |
| **Show notification** | Shows a message in the app and keeps it in the Notifications tab |
| **Webhook (simulated)** | Records the request it would send. Nothing is sent |

Steps pass data along with variables such as `{{trigger.title}}` and `{{steps.format.text}}`.

## Architecture

The engine is plain TypeScript and knows nothing about React, so it can be tested on its own.

```mermaid
flowchart TD
    A[Check workflow] -->|ready| B[Fill in variables]
    A -->|problems| F[Show what to fix]
    B --> C[Run action]
    C -->|success| D[Save output]
    C -->|error| E[Stop and explain]
    D -->|next step| B
```

```text
src/
├── engine/            Workflow engine
│   ├── actions/       One file per action, each with its own settings schema
│   ├── runner.ts      Runs the steps and records what happened
│   ├── resolver.ts    Fills in {{variables}}
│   ├── validation.ts  Checks a workflow before it runs
│   └── fix.ts         Applies one-click fixes
├── ui/                React components
├── store.ts           App state
├── saved.ts           Checks data saved in the browser
├── templates.ts       Starter workflows
└── transfer.ts        Import and export
```

### Data model

| Type | Fields |
| --- | --- |
| **Workflow** | `id`, `name`, `description`, `triggerType`, `triggerInput`, `enabled`, `steps` |
| **Step** | `id`, `key`, `order`, `actionType`, `config` |
| **Run** | `id`, `workflowId`, `input`, `status`, `stepResults`, `logs` |

A run ends as `success`, `stopped` (by a condition) or `failed`. Each step ends as `success`, `failed`, `skipped` (by a condition) or `not_run` (an earlier step failed). The full types are in [`src/engine/types.ts`](src/engine/types.ts).

**Built with** React, TypeScript, Vite, Tailwind CSS, Zustand, Zod and Vitest.

## Safety and limits

- **No code execution.** Variables are plain lookups. Nothing a user types is ever run as code.
- **No network requests.** There is no backend, and a [Content Security Policy](vercel.json) blocks outside requests when the app is deployed on Vercel.
- **Data stays in the browser.** It is saved unencrypted in `localStorage`, so don't enter passwords or other secrets.
- **Simulated parts.** Webhooks are recorded but never sent, and new records come from built-in samples.
- **Size limits.** A workflow can have 20 steps and 5,000 characters of trigger data. Imported files can be up to 100 KB.
- **Pacing.** Each step waits 0.4 seconds so you can follow the run. Reported durations don't include the wait.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the checks to run and how to add an action. Changes are listed in [CHANGELOG.md](CHANGELOG.md).

## Author

Made by [maverickmaruf](https://github.com/maverickmaruf).
