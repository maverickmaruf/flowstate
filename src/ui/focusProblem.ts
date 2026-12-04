/** Puts the cursor in the first field with a problem, inside one step card or anywhere in the builder. */
export function focusProblem(stepId?: string) {
  // Waits for React to open the card and mark its fields.
  setTimeout(() => {
    const area = stepId ? document.getElementById(stepId) : document.querySelector('main')
    area?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  })
}
