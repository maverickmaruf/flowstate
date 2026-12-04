import { z } from '../zod'
import { defineAction, requiredText } from './action'

/** Builds the request that WOULD be sent. Nothing ever leaves the browser. */
export const webhookSim = defineAction({
  label: 'Webhook (simulated)',
  schema: z.object({
    method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE'], 'Choose a method').default('POST'),
    url: requiredText('URL'),
    body: z.string().default(''),
  }),
  run: ({ method, url, body }) => {
    if (!/^https?:\/\//i.test(url) || !URL.canParse(url)) {
      throw new Error(`"${url}" is not a valid http(s) URL.`)
    }
    return { output: { simulated: true, method, url, body } }
  },
})
