import { memo, useEffect, useRef, useState } from 'react'

interface CellProps {
  on: boolean
  disabled: boolean
  hint: boolean
  won: boolean
  delay: number
  label: string
  onTap: () => void
}

function CellBase({ on, disabled, hint, won, delay, label, onTap }: CellProps) {
  // Replay a ripple whenever this cell flips — so the whole cross that a tap
  // toggles visibly reacts (this is what makes the rule legible + satisfying).
  const [pulse, setPulse] = useState(0)
  const mounted = useRef(false)
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true
      return
    }
    setPulse((p) => p + 1)
  }, [on])

  return (
    <button
      type="button"
      className="cell"
      data-on={on ? 'true' : 'false'}
      data-hint={hint ? 'true' : 'false'}
      aria-pressed={on}
      aria-label={label}
      disabled={disabled}
      onClick={onTap}
    >
      {pulse > 0 && <span key={pulse} className="cell-pulse" aria-hidden="true" />}
      {won && (
        <span
          className="cell-spark"
          style={{ animationDelay: `${delay}ms` }}
          aria-hidden="true"
        />
      )}
    </button>
  )
}

export const Cell = memo(CellBase)
