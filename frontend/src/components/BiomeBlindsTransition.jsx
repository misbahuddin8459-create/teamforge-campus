const BLIND_THEMES = {
  'meadow-forest': [
    'linear-gradient(160deg, #F6DDA2 0%, #3E8458 46%, #0D261A 100%)',
    'linear-gradient(160deg, #9BD0DF 0%, #2B6D49 48%, #091D14 100%)',
    'linear-gradient(160deg, #E5A93C 0%, #1F5B3C 50%, #0B1913 100%)',
    'linear-gradient(160deg, #65A30D 0%, #1A4E37 52%, #081510 100%)',
    'linear-gradient(160deg, #4ADE80 0%, #134E4A 54%, #0B1410 100%)',
    'linear-gradient(160deg, #0D2B20 0%, #123E30 50%, #08120E 100%)',
  ],
  'forest-ocean': [
    'linear-gradient(160deg, #0D281E 0%, #134E4A 52%, #0A2025 100%)',
    'linear-gradient(160deg, #164438 0%, #2DD4BF 48%, #0C2122 100%)',
    'linear-gradient(160deg, #1E4D3E 0%, #E5A93C 52%, #0F2B30 100%)',
    'linear-gradient(160deg, #133E37 0%, #1D6E6B 50%, #0A1D22 100%)',
    'linear-gradient(160deg, #0E2F2A 0%, #19595D 50%, #09191E 100%)',
    'linear-gradient(160deg, #081814 0%, #134248 54%, #081519 100%)',
  ],
}

/**
 * Scroll-controlled sliding strip-mask blinds transition between biome handoffs.
 * Incoming biome strips scale smoothly from 1.25 -> 1.0 inside strip masks linked to scroll progress.
 */
export function BiomeBlindsTransition({
  id,
  variant = 'meadow-forest',
  label = 'BIOME HANDOFF',
}) {
  const strips = BLIND_THEMES[variant] || BLIND_THEMES['meadow-forest']

  return (
    <div
      id={id}
      aria-hidden="true"
      className="biome-blinds-section relative h-20 sm:h-24 w-full overflow-hidden bg-transparent border-y border-[var(--kit-border)]"
    >
      <div className="h-full w-full grid grid-cols-6 gap-0">
        {strips.map((gradient, idx) => (
          <div
            key={idx}
            className="relative h-full overflow-hidden border-r last:border-r-0 border-[var(--kit-border)]/70"
          >
            <div
              className="blind-strip-inner w-full h-full origin-center"
              style={{
                background: gradient,
                transform: 'scale(1.25)',
              }}
            />
          </div>
        ))}
      </div>

      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <span className="px-3.5 py-1 rounded-full bg-[var(--kit-card)] border border-[var(--kit-border)] font-mono-code text-[10px] uppercase tracking-[0.2em] text-[var(--kit-fg)] backdrop-blur-md shadow-lg">
          {label}
        </span>
      </div>
    </div>
  )
}
