import { WordFillHeading } from './WordFillHeading'

/**
 * Full-bleed scrollytelling breather window: minimal floating editorial typography only,
 * leaving the procedural 3D meadow, misty forest, wildlife, and Gerstner ocean waves unobstructed.
 */
export function BiomeBreatherScene({
  id,
  eyebrow,
  headline,
  accentWords = [],
  subtitle,
}) {
  return (
    <section
      id={id}
      aria-label={headline}
      className="relative min-h-[78vh] sm:min-h-[84vh] flex items-center justify-center py-24 sm:pb-28 px-4 sm:px-6 bg-transparent text-[var(--kit-fg)] overflow-x-clip border-b border-[var(--kit-border)]"
    >
      {/* Feather-soft center luminance veil for AAA headline contrast without any blocking box */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: 'var(--breather-halo, var(--hero-halo))' }}
      />

      <div
        className="relative z-10 max-w-[920px] mx-auto text-center space-y-4 px-6 py-8"
        style={{ textShadow: 'var(--hero-text-shadow)' }}
      >
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[var(--kit-card)] backdrop-blur-md border border-[var(--kit-border)] font-mono-code text-[10px] uppercase tracking-[0.22em] text-[var(--kit-accent)] font-semibold">
          <span>{eyebrow}</span>
        </div>

        <WordFillHeading
          as="h2"
          text={headline}
          accentWords={accentWords}
          className="font-display text-4xl sm:text-6xl lg:text-7xl leading-[1.03] text-[var(--kit-fg)]"
        />

        {subtitle && (
          <p className="text-sm sm:text-base text-[var(--kit-fg)]/90 max-w-[50ch] mx-auto font-medium leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
    </section>
  )
}
