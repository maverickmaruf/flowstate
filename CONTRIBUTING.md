# Contributing

Set up the project with the [quick start](README.md#quick-start). Before opening a pull request, run the same checks as CI:

```bash
npm run lint
npm test
npm run build
```

Add a test for every bug you fix. Tests sit next to the code they cover, such as `src/engine/runner.test.ts`.

## Add an action

1. Add its name to `ACTION_TYPES` in `src/engine/types.ts`.
2. Create a file in `src/engine/actions/` with a settings schema and a `run` function. `run` must not change anything or make network requests. It returns the step's output.
3. Register it in `src/engine/actions/index.ts`.
4. Describe its form in `src/ui/actionForms.ts`.

TypeScript reports an error until steps 3 and 4 are done.
