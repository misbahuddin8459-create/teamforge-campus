/**
 * Accessible word-by-word heading helper for GSAP scrub ink-fill animations.
 * Keeps screen-reader `aria-label` intact while animating visual `.word-fill-token` spans.
 */
export function WordFillHeading({
  as = 'h2',
  text,
  accentWords = [],
  className = '',
  id,
}) {
  const Tag = as
  const words = text.split(/\s+/).filter(Boolean)
  const accentSet = new Set(accentWords.map((w) => w.toLowerCase()))

  return (
    <Tag id={id} aria-label={text} className={`word-fill-group ${className}`}>
      {words.map((word, idx) => {
        const clean = word.replace(/[^a-z0-9]/gi, '').toLowerCase()
        const isAccent = accentSet.has(clean)
        return (
          <span key={`${word}-${idx}`} aria-hidden="true" className="inline-block mr-[0.24em] last:mr-0">
            <span
              className={`word-fill-token inline-block ${
                isAccent ? 'italic font-medium text-[var(--kit-leaf)]' : ''
              }`}
              data-accent={isAccent ? 'true' : 'false'}
            >
              {word}
            </span>
          </span>
        )
      })}
    </Tag>
  )
}
