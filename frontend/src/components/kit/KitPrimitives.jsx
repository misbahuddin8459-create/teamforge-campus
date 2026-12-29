import { X } from 'lucide-react'

export function KitButton({
  children,
  variant = 'accent',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}) {
  const sizes = {
    sm: 'px-3.5 py-2 text-xs',
    md: 'px-4 py-2.5 text-xs',
    lg: 'px-6 py-3.5 text-sm',
  }

  if (variant === 'accent') {
    return (
      <button
        type={type}
        className={`kit-spring-btn font-semibold tracking-tight ${sizes[size]} ${className}`}
        {...props}
      >
        {children}
      </button>
    )
  }

  if (variant === 'ghost') {
    return (
      <button
        type={type}
        className={`kit-chip font-semibold tracking-tight rounded-[calc(var(--kit-radius)*0.72)] inline-flex items-center justify-center gap-2 ${sizes[size]} ${className}`}
        {...props}
      >
        {children}
      </button>
    )
  }

  return (
    <button
      type={type}
      className={`kit-chip inline-flex items-center justify-center gap-2 font-semibold rounded-[calc(var(--kit-radius)*0.72)] ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

export function KitBadge({
  children,
  tone = 'sage',
  dot = false,
  className = '',
}) {
  const tones = {
    sage: 'bg-[var(--kit-card-elev)] border-[var(--kit-border)] text-[var(--kit-muted)]',
    amber: 'bg-[var(--kit-accent-soft)] border-[rgba(229,169,60,0.35)] text-[var(--kit-accent)]',
    leaf: 'bg-[var(--kit-leaf-soft)] border-[rgba(74,222,128,0.35)] text-[var(--kit-leaf)]',
    coastal: 'bg-[rgba(45,212,191,0.14)] border-[rgba(45,212,191,0.34)] text-[var(--kit-coastal)]',
    cream: 'bg-[rgba(242,239,233,0.08)] border-[var(--kit-border-strong)] text-[var(--kit-fg)]',
  }

  const dotColors = {
    sage: 'bg-[var(--kit-muted)]',
    amber: 'bg-[var(--kit-accent)]',
    leaf: 'bg-[var(--kit-leaf)]',
    coastal: 'bg-[var(--kit-coastal)]',
    cream: 'bg-[var(--kit-fg)]',
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-mono-code text-[10px] uppercase tracking-wider font-semibold ${tones[tone] || tones.sage} ${className}`}
    >
      {dot && <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColors[tone] || dotColors.leaf}`} />}
      {children}
    </span>
  )
}

export function FloatingInput({
  id,
  label,
  value,
  onChange,
  onBlur,
  onClear,
  type = 'text',
  placeholder = ' ',
  className = '',
  ...props
}) {
  return (
    <div className={`kit-floating-field ${className}`}>
      <input
        id={id}
        type={type}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        placeholder={placeholder === ' ' ? ' ' : ' '}
        className="kit-floating-input"
        {...props}
      />
      <label htmlFor={id} className="kit-floating-label">
        {label}
      </label>
      {onClear && value && (
        <button
          type="button"
          onClick={onClear}
          aria-label={`Clear ${label}`}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-[var(--kit-muted)] hover:text-[var(--kit-fg)] hover:bg-[var(--kit-border)] transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  )
}

export function KitSegmentedTabs({
  items,
  activeValue,
  onChange,
  ariaLabel = 'Segmented tabs',
  className = '',
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-full bg-[var(--kit-card-elev)] border border-[var(--kit-border)] ${className}`}
    >
      {items.map((item) => {
        const val = typeof item === 'string' ? item : item.value
        const label = typeof item === 'string' ? item : item.label
        const count = typeof item === 'object' ? item.count : undefined
        const active = activeValue === val
        return (
          <button
            key={val}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(val)}
            className={`min-h-[34px] px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors duration-200 inline-flex items-center gap-1.5 cursor-pointer active:scale-95 ${
              active
                ? 'bg-[var(--kit-accent)] text-[var(--kit-accent-fg)] shadow-sm font-semibold'
                : 'text-[var(--kit-muted)] hover:text-[var(--kit-fg)]'
            }`}
          >
            <span>{label}</span>
            {count !== undefined && (
              <span
                className={`text-[10px] font-mono-code px-1.5 py-0.2 rounded-full ${
                  active ? 'bg-black/20 text-[var(--kit-accent-fg)]' : 'bg-[var(--kit-border)] text-[var(--kit-muted)]'
                }`}
              >
                {count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

export function KitRadialGauge({ value = 88, size = 96, stroke = 8, label = 'MATCH' }) {
  const radius = (size - stroke) / 2
  const circ = 2 * Math.PI * radius
  const clamped = Math.max(0, Math.min(100, value))
  const offset = circ - (clamped / 100) * circ

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--kit-border)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--kit-leaf)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          style={{
            transition: 'stroke-dashoffset 600ms cubic-bezier(0.22, 1, 0.36, 1)',
            filter: 'drop-shadow(0 0 6px rgba(74, 222, 128, 0.35))',
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <div className="flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--kit-leaf)]" aria-hidden="true" />
          <span className="font-display text-2xl text-[var(--kit-fg)] leading-none">
            {clamped}%
          </span>
        </div>
        <span className="font-mono-code text-[9px] uppercase text-[var(--kit-muted)] mt-0.5 tracking-wider">
          {label}
        </span>
      </div>
    </div>
  )
}

export function KitSparkline({
  points = [42, 58, 64, 79, 88, 94],
  width = 112,
  height = 32,
  stroke = 'var(--kit-leaf)',
  className = '',
}) {
  const safePoints = points.length >= 2 ? points : [0, 100]
  const min = Math.min(...safePoints)
  const max = Math.max(...safePoints)
  const range = max - min || 1
  const pad = 4

  const coords = safePoints.map((val, idx) => {
    const x = pad + (idx / (safePoints.length - 1)) * (width - pad * 2)
    const y = height - pad - ((val - min) / range) * (height - pad * 2)
    return `${x.toFixed(1)},${y.toFixed(1)}`
  })

  const last = coords[coords.length - 1].split(',')

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={`overflow-visible ${className}`}
      aria-hidden="true"
    >
      <polyline
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={coords.join(' ')}
      />
      <circle cx={last[0]} cy={last[1]} r="3" fill="var(--kit-leaf)" />
    </svg>
  )
}

export function KitSheet({ open = true, onClose, title, eyebrow, maxWidth = 'max-w-lg', children }) {
  if (!open) return null
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="kit-sheet-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#060C09]/75 backdrop-blur-md"
    >
      <div
        className={`kit-sheet-animate w-full ${maxWidth} rounded-t-[24px] sm:rounded-[var(--kit-radius)] bg-[var(--kit-card-solid)] border border-[var(--kit-border-strong)] shadow-2xl overflow-hidden text-[var(--kit-fg)]`}
      >
        {/* Mobile sheet drag handle */}
        <div className="sm:hidden flex justify-center pt-2.5">
          <span className="w-10 h-1 rounded-full bg-[var(--kit-border-strong)]" />
        </div>
        <div className="px-6 py-4 border-b border-[var(--kit-border)] flex items-center justify-between gap-4">
          <div>
            {eyebrow && (
              <div className="font-mono-code text-[10px] uppercase tracking-widest text-[var(--kit-accent)] font-semibold">
                {eyebrow}
              </div>
            )}
            <h3 id="kit-sheet-title" className="font-display text-2xl text-[var(--kit-fg)] leading-tight">
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-full bg-[var(--kit-card-elev)] border border-[var(--kit-border)] text-[var(--kit-muted)] hover:text-[var(--kit-fg)] cursor-pointer active:scale-90 transition-transform"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
