<div align="center">

<img src="public/favicon.svg" alt="FlowState logo" width="60" height="60" />

# FlowState

**A transparent visual workflow builder where you can see what every step received, changed, and returned.**

[![CI](https://github.com/maverickmaruf/flowstate/actions/workflows/ci.yml/badge.svg)](https://github.com/maverickmaruf/flowstate/actions/workflows/ci.yml)
![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A5%2022.12-339933?logo=nodedotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-5-6E9F18?logo=vitest&logoColor=white)

[Walkthrough](#-walkthrough) · [Features](#-features) · [Actions & Triggers](#-triggers--actions) · [Architecture](#-architecture) · [Getting Started](#-getting-started)

</div>

---

Connect a trigger to a sequence of actions, press **Run**, and watch data flow step by step through your pipeline. When a step succeeds, inspect the exact field-level diff of what changed. When a condition branches, follow the highlighted path on the canvas. And when a step fails—such as a misspelled template variable—FlowState pinpoints the exact step, exposes the context it received, and offers a **one-click fix**.

> Built for **Glitch the Forkship 2026 — Problem 3 (FlowState: The Workflow Builder)**.

<div align="center">
  <img src="docs/run.png" alt="FlowState workflow builder running the Note to task workflow with the Run Inspector and Task Board" width="100%" />
</div>

---

## ✨ Features

- **Step-by-Step Run Inspector** — Inspect every step's `Input`, `Output`, `Settings with values filled in`, **What changed** field-level diffs, execution duration (`durationMs`), timestamped logs, and the last **20 runs** per workflow.
- **Visual Conditional Branching** — `Condition` steps can end a run early (marked **Stopped**, not failed) or skip ahead (`skip_to:<stepKey>`). Both `true` and `false` wires are drawn directly on the workflow canvas, highlighting the branch taken while marking bypassed steps as **Skipped**.
- **One-Click Error Recovery** — Unresolved `{{trigger.*}}` or `{{steps.<key>.*}}` references display available keys, suggest the closest match, and render a **Fix it** button (`applySuggestion`) to patch the typo and re-run immediately.
- **Pre-Flight Validation** — Invalid workflows never start. Missing settings, duplicate or malformed step keys, unclosed `{{`, backward/unknown step references, and invalid trigger JSON are caught upfront, and the cursor jumps straight to the first field that needs attention.
- **Plain-Form Trigger Data** — Edit trigger values in labelled fields, load an example with one click, or switch to raw JSON. Numbers stay numbers, so conditions can compare them.
- **Undo & Quick Iteration** — Deleted steps and workflows (including run history) can be restored with **Undo**. Press **Ctrl/Cmd + Enter** to run, and the Run Inspector tells you when a workflow was **edited since this run**.
- **Safe Path-Only Variable Resolution** — Template variables are resolved in a single pass via `Object.hasOwn` lookups. Nothing is ever evaluated as code, and `{{...}}` inside trigger data is never re-expanded.
- **Portable JSON Import / Export** — Export workflows to clean JSON (stripping runtime IDs, order indices, and timestamps) and import files with Zod schema validation that reports errors by step number and field name.
- **Client-Side Persistence & Output Dock** — Workflows, run history, and up to 100 recent outbox items (created tasks, notifications, and simulated webhook requests) persist locally in `localStorage` under the `flowstate` key.

---

## 🧭 Walkthrough

You can explore FlowState's core capabilities immediately using the four built-in templates in the sidebar:

### 1. Run *"Note to task"*
Cleans up a raw note payload (`"  buy oat milk  "` → `"Buy Oat Milk"`), creates a due-dated task on the **Task Board**, and fires a toast + dock notification.

### 2. Run *"Support ticket triage"* (Conditional Branching)
Click the trigger card (`When a new record arrives`) to switch between the high-priority and low-priority sample tickets and run again. For low-priority tickets, the urgent alert step is marked **Skipped** and the green wire highlights the `false` bypass path taken to `create_task`.

<div align="center">
  <img src="docs/branch.png" alt="A workflow run where a condition skipped the urgent notification step and highlighted the false branch" width="100%" />
</div>

### 3. Run *"Urgent notes only"* (Keyword Filter)
Creates a task because the note's title contains "urgent". Open the trigger card, click the **New note** example, and run again: the condition ends the run as **Stopped** and no task is created.

### 4. Run *"Broken on purpose"* (One-Click Auto-Fix)
The `task` step intentionally references `{{steps.format.titel}}`. Running it stops the pipeline before `notify` (marked **Not run**), surfaces the available keys in `steps.format`, and lets you click **Fix it** followed by **Fixed, re-run**.

<div align="center">
  <img src="docs/error.png" alt="A failed step showing the misspelled variable, available keys, and the one-click Fix it button" width="100%" />
</div>

---

## ⚡ Triggers & Actions

### Triggers

| Mode | Label | Behavior |
| --- | --- | --- |
| `manual` | **When I run it** | Accepts any JSON object, edited as a simple form or as raw JSON. |
| `sample_record` | **When a new record arrives** | Lets you switch between built-in sample payloads (`New note`, `New support ticket`, `Low-priority ticket`, `Urgent note`). |

### Actions

| Action | Key | Capabilities |
| --- | --- | --- |
| **Format text** | `format_text` | Transforms resolved text using `upper`, `lower`, `title`, `trim`, or `slug` into a custom `outputField`. |
| **Condition** | `condition` | Compares a path using `equals`, `not_equals`, `contains` (ignores case), `gt`, `lt`, or `is_empty`; on false, either stops (`stop`) or jumps (`skip_to:<stepKey>`). |
| **Create task** | `create_task` | Creates a task with `title`, `priority` (`low`, `medium`, `high`), and optional `dueInDays` (`0–3650`), adding it to the **Task Board**. |
| **Show notification** | `notify` | Emits an in-app toast and records a notification (`info`, `success`, `warning`, `error`) in the **Notifications** tab. |
| **Webhook (simulated)** | `webhook_sim` | Validates an `http(s)` URL and records the simulated `GET`, `POST`, `PUT`, `PATCH`, or `DELETE` request in **Simulated webhooks**. |

---

## 🏗 Architecture

FlowState cleanly separates its headless TypeScript workflow engine from the Zustand store and React UI:

```text
flowstate/
├── .github/                  # CI workflow, PR template, and issue forms
├── docs/                     # Documentation screenshots (run.png, branch.png, error.png)
├── public/                   # Static assets (favicon.svg)
└── src/
    ├── engine/               # Pure TypeScript execution engine (no React dependency)
    │   ├── actions/          # Modular action definitions + Zod schemas
    │   │   ├── action.ts     # defineAction helper & shared validators
    │   │   ├── condition.ts
    │   │   ├── createTask.ts
    │   │   ├── formatText.ts
    │   │   ├── index.ts
    │   │   ├── notify.ts
    │   │   └── webhookSim.ts
    │   ├── closest.ts        # Levenshtein distance matching for variable/step suggestions
    │   ├── diff.ts           # Field-level input-vs-output change detection
    │   ├── fix.ts            # One-click config patching from StepError suggestions
    │   ├── resolver.ts       # Single-pass {{...}} path lookup & UnresolvedVariableError
    │   ├── runner.ts         # Step-by-step async executor with live state callbacks
    │   ├── trigger.ts        # Sample records & safe JSON payload parser
    │   ├── types.ts          # Zod schemas and TypeScript domain types
    │   ├── validation.ts     # Pre-flight workflow, variable, and branch checks
    │   ├── zod.ts           # Zod configured to never generate code at runtime
    │   └── *.test.ts         # Unit tests for resolver, diff, validation, fix, and runner
    ├── ui/                   # React components, SVG branch wires, and Run Inspector
    ├── store.ts              # Zustand state + localStorage persistence
    ├── templates.ts          # Built-in starter workflow templates
    └── transfer.ts           # JSON workflow import/export + error formatting
```

### Execution Lifecycle

```mermaid
flowchart LR
    A["validateWorkflow()"] -->|Issues found| B["Link to step & block run"]
    A -->|Valid| C["parseTriggerInput()"]
    C --> D["runWorkflow()"]
    D --> E["resolveConfig()"]
    E --> F["action.run()"]
    F -->|Success| G["diffOutput() & store step output"]
    G -->|Condition false + skip_to| H["Mark jumped steps Skipped"]
    G -->|Next step| E
    H --> E
    F -->|Error / UnresolvedVariableError| I["Mark remaining Not run & surface Fix it"]
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js `22.12+`** and **npm**

### Local Development

```bash
git clone https://github.com/maverickmaruf/flowstate.git
cd flowstate
npm ci
npm run dev
```

Then open **http://localhost:5173** in your browser.

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server with HMR. |
| `npm run lint` | Run `oxlint` across all TypeScript and React files. |
| `npm test` | Run the Vitest unit test suite (engine, import/export, and undo tests). |
| `npm run build` | Type-check (`tsc -b`) and build the production bundle into `dist/`. |
| `npm run preview` | Preview the built `dist/` bundle locally. |

---

## 🔒 Safety & Simulation Notes

- **No code execution:** Variable interpolation uses plain own-property path traversal (`Object.hasOwn`)—never `eval` or dynamic code execution.
- **Zero backend / zero outbound network requests:** Everything runs in your browser.
- **Strict security headers:** [`vercel.json`](vercel.json) sets a Content Security Policy that blocks `eval`, inline scripts, and third-party requests when deployed on Vercel.
- **Size limits:** Up to 20 steps per workflow, 5,000 characters of trigger data, and 100 KB per imported file.
- **Local data is not encrypted:** Workflows and runs are saved as plain text in your browser, so don't enter passwords or other secrets.
- **Webhooks are simulated:** `webhook_sim` validates the URL and logs the exact request payload in the **Simulated webhooks** tab without sending network traffic.
- **Sample record triggers are local:** The `New record` trigger lets you test against curated sample payloads rather than a live external polling service.
- **Visual pacing delay:** Each step pauses for `0.4s` (`stepDelayMs = 400`) during interactive runs so you can watch execution progress live; reported `durationMs` timings exclude this delay.

---

## 🙌 Acknowledgments

- Built for **Glitch the Forkship 2026 — Problem 3 (FlowState: The Workflow Builder)**.
- Several features, including the trigger form, undo, and size limits, were adapted from a teammate's version of FlowState.
- **AI Assistance:** Originally built with Claude Code during the hackathon, with repository tooling and documentation polished with AI assistance.
