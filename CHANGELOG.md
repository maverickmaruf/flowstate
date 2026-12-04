# Changelog

## 1.1.0 (2026-12-04)

- Renamed the app from FlowState to SeeStep. Saved workflows are kept.

## 1.0.1 (2026-12-04)

### Fixed

- Re-running a failed run no longer leaves duplicate tasks, notifications or webhooks.
- Damaged or outdated saved data only loses the damaged items, not every workflow.
- Two open tabs no longer overwrite each other's workflows.
- A step fails with a clear message if its result can't be delivered. Before, the run never finished.
- A hidden comparison value no longer blocks a run.
- Trigger fields that no variable can reach, such as `user.name`, are reported right away.
- Settings with the wrong type are no longer reported as missing.
- The trigger card only shows "Success" for the data the run used.

### Changed

- Log times count from the start of the run.

## 1.0.0 (2026-12-04)

First release.
