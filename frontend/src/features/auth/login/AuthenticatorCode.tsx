import { useId, useRef } from 'react'

type Props = {
  digits: string[]
  onChange: (digits: string[]) => void
  readOnly: boolean
}

export default function AuthenticatorCode({ digits, onChange, readOnly }: Props) {
  const hintId = useId()
  const fields = useRef<(HTMLInputElement | null)[]>([])

  function focus(index: number) {
    const input = fields.current[index]
    input?.focus()
    input?.select()
  }

  function enter(index: number, text: string) {
    if (readOnly || !/^[0-9]{0,6}$/.test(text)) return
    const next = [...digits]
    if (!text) {
      next[index] = ''
      onChange(next)
      return
    }
    // A complete pasted or autofilled code replaces all six digits from any box.
    const start = text.length === 6 ? 0 : index
    if (start + text.length > 6) return
    next.splice(start, text.length, ...text)
    onChange(next)
    focus(Math.min(start + text.length, 5))
  }

  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-medium text-fg">
        Six-digit authenticator code <span aria-hidden="true" className="text-danger">*</span>
      </legend>
      <div className="grid grid-cols-6 gap-2 sm:gap-3" dir="ltr">
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(field) => { fields.current[index] = field }}
            aria-label={`Digit ${index + 1} of 6`}
            aria-describedby={index === 0 ? hintId : undefined}
            autoFocus={index === 0}
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            inputMode="numeric"
            pattern="[0-9]"
            required
            readOnly={readOnly}
            value={digit}
            className="h-14 w-full min-w-0 rounded-lg border border-line bg-card text-center text-2xl font-semibold tabular-nums text-fg focus:border-brand-red focus:ring-2 focus:ring-brand-red/25 sm:h-16"
            onFocus={(event) => event.currentTarget.select()}
            onClick={(event) => event.currentTarget.select()}
            onPaste={(event) => {
              event.preventDefault()
              enter(index, event.clipboardData.getData('text'))
            }}
            onChange={(event) => {
              const raw = event.target.value
              enter(index, raw.length === 2 && digit && /^[0-9]{2}$/.test(raw)
                ? raw.charAt((event.target.selectionStart ?? 2) - 1) : raw)
            }}
            onKeyDown={(event) => {
              if (readOnly || event.ctrlKey || event.metaKey || event.altKey) return
              if (event.key === 'Backspace') {
                event.preventDefault()
                const target = digit ? index : Math.max(0, index - 1)
                enter(target, '')
                focus(target)
              } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                event.preventDefault()
                focus(index + (event.key === 'ArrowLeft' ? -1 : 1))
              } else if (event.key.length === 1) {
                event.preventDefault()
                enter(index, event.key)
              }
            }}
          />
        ))}
      </div>
      <p id={hintId} className="mt-2 text-xs text-fg-muted">
        Type one digit per box or paste the full code. If it expires, use the next one shown in your app.
      </p>
    </fieldset>
  )
}
