import { z } from 'zod'

// By default Zod speeds itself up by generating code with `new Function`. Turned off, so the app
// never evaluates code and works under a strict Content-Security-Policy. Must run before any schema.
z.config({ jitless: true })

export { z }
