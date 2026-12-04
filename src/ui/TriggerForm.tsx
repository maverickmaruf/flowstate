import { useId, useState } from 'react'
import type { Data } from '../engine/types'

interface Props {
  data: Data
  readOnly: boolean
  onChange: (data: Data) => void
}

/** One labelled box per value. Numbers stay numbers, so conditions can still compare them. */
export function TriggerForm({ data, readOnly, onChange }: Props) {
  const formId = useId()
  return (
    <div className="space-y-2">
      {Object.entries(data).map(([field, value], index) => {
        const props = { id: `${formId}-${index}`, readOnly, className: 'input read-only:text-muted' }
        const change = (next: string | number) => onChange({ ...data, [field]: next })
        return (
          <div key={field} className="grid grid-cols-[7rem_1fr] items-center gap-3">
            <label htmlFor={props.id} title={field} className="truncate text-muted">
              {field}
            </label>
            {typeof value === 'number' ? (
              <NumberInput {...props} value={value} onChange={change} />
            ) : (
              <input {...props} value={`${value}`} onChange={(event) => change(event.target.value)} />
            )}
          </div>
        )
      })}
    </div>
  )
}

interface NumberInputProps {
  id: string
  readOnly: boolean
  className: string
  value: number
  onChange: (value: number) => void
}

function NumberInput({ value, onChange, ...props }: NumberInputProps) {
  // Keeps what was typed, so a box can be cleared or hold "1." on the way to "1.5".
  const [typed, setTyped] = useState(`${value}`)
  return (
    <input
      {...props}
      type="number"
      step="any"
      placeholder="0"
      value={Number(typed) === value ? typed : value}
      onChange={({ target }) => {
        setTyped(target.value)
        onChange(Number(target.value))
      }}
    />
  )
}
