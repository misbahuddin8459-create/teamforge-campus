import { useState } from 'react'
import { Check, Copy, Download, MapPin, Sprout, Users } from 'lucide-react'
import { KitButton, KitSheet } from './kit/KitPrimitives'

function drawRoundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + width - radius, y)
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius)
  ctx.lineTo(x + width, y + height - radius)
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height)
  ctx.lineTo(x + radius, y + height)
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}

export function SquadShareModal({ project, onClose }) {
  const [copied, setCopied] = useState(false)

  if (!project) return null
  const inviteUrl = `${window.location.origin}/?squad=${encodeURIComponent(project.id)}#matcher`

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(true)
    }
  }

  const handleDownloadPng = () => {
    const canvas = document.createElement('canvas')
    canvas.width = 1080
    canvas.height = 600
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Deep Forest (#0B1410) blended into Ocean/Coastal Teal (#134E4A)
    const bgGrad = ctx.createLinearGradient(0, 0, 1080, 600)
    bgGrad.addColorStop(0, '#0B1410')
    bgGrad.addColorStop(0.58, '#0E241E')
    bgGrad.addColorStop(1, '#134E4A')
    ctx.fillStyle = bgGrad
    ctx.fillRect(0, 0, 1080, 600)

    // Ambient Sunlight Amber radial glow (top-right) & Botanical canopy glow (bottom-left)
    const sunGlow = ctx.createRadialGradient(890, 110, 20, 890, 110, 340)
    sunGlow.addColorStop(0, 'rgba(229, 169, 60, 0.24)')
    sunGlow.addColorStop(1, 'rgba(229, 169, 60, 0)')
    ctx.fillStyle = sunGlow
    ctx.fillRect(0, 0, 1080, 600)

    const coastalGlow = ctx.createRadialGradient(180, 520, 20, 180, 520, 360)
    coastalGlow.addColorStop(0, 'rgba(45, 212, 191, 0.16)')
    coastalGlow.addColorStop(1, 'rgba(45, 212, 191, 0)')
    ctx.fillStyle = coastalGlow
    ctx.fillRect(0, 0, 1080, 600)

    // Left vertical Sunlight Amber + Leaf accent rib
    const ribGrad = ctx.createLinearGradient(0, 0, 0, 600)
    ribGrad.addColorStop(0, '#E5A93C')
    ribGrad.addColorStop(0.5, '#4ADE80')
    ribGrad.addColorStop(1, '#2DD4BF')
    ctx.fillStyle = ribGrad
    ctx.fillRect(0, 0, 16, 600)

    // Delicate gold/sage outer editorial frame
    ctx.strokeStyle = 'rgba(229, 169, 60, 0.35)'
    ctx.lineWidth = 2
    drawRoundedRect(ctx, 40, 32, 1008, 536, 20)
    ctx.stroke()

    // Eyebrow badge
    ctx.fillStyle = '#E5A93C'
    ctx.font = '600 16px "JetBrains Mono", monospace'
    ctx.fillText(
      `TEAMFORGE SQUAD ECOSYSTEM  //  ${(project.goal_type || 'HACKATHON SPRINT').toUpperCase()}`,
      74,
      82
    )

    // Editorial Serif Title
    ctx.fillStyle = '#F2EFE9'
    ctx.font = '400 46px "Instrument Serif", Georgia, serif'
    ctx.fillText(project.title.slice(0, 44), 74, 142)

    // Location & Track metadata
    ctx.fillStyle = '#9BB0A3'
    ctx.font = '500 19px "Plus Jakarta Sans", sans-serif'
    ctx.fillText(
      `${project.city || 'Nagpur'}, ${project.state || 'Maharashtra'}  ·  ${project.work_mode || 'Hybrid'}  ·  ${project.track || 'AI & Applied ML'}  ·  ${project.timeline || '48 Hours'}`,
      74,
      184
    )

    // Frosted Moss inner card
    ctx.fillStyle = 'rgba(19, 34, 27, 0.85)'
    ctx.strokeStyle = 'rgba(163, 196, 174, 0.28)'
    ctx.lineWidth = 1.5
    drawRoundedRect(ctx, 74, 224, 932, 164, 16)
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = '#4ADE80'
    ctx.font = '700 15px "JetBrains Mono", monospace'
    ctx.fillText('OPEN ECOSYSTEM ROLES NEEDED', 104, 266)

    ctx.fillStyle = '#F2EFE9'
    ctx.font = '600 32px "Plus Jakarta Sans", sans-serif'
    ctx.fillText(
      project.missing_roles?.length ? project.missing_roles.join('   ·   ') : 'Squad Balanced & Ready',
      104,
      318
    )

    ctx.fillStyle = '#2DD4BF'
    ctx.font = '500 16px "JetBrains Mono", monospace'
    ctx.fillText(
      `STACK: ${(project.required_skills || []).slice(0, 6).join('  ·  ') || 'React · FastAPI · Python'}`,
      104,
      362
    )

    // Bottom Rubric & Roster Bar
    ctx.fillStyle = '#E5A93C'
    ctx.font = '600 17px "JetBrains Mono", monospace'
    ctx.fillText('50% SKILL COMPLEMENT   ·   25% AVAILABILITY   ·   25% GOAL FIT', 74, 456)

    ctx.fillStyle = '#9BB0A3'
    ctx.font = '500 18px "Plus Jakarta Sans", sans-serif'
    ctx.fillText(
      `Seated Roster: ${project.squad_member_ids.length}/${project.max_squad_size} Builders  ·  Lead: ${project.owner_name || 'Campus Lead'}`,
      74,
      500
    )

    ctx.fillStyle = '#4ADE80'
    ctx.font = '600 15px "JetBrains Mono", monospace'
    ctx.fillText('JOIN THIS SQUAD VIA TEAMFORGE SMART MATCH', 74, 536)

    const link = document.createElement('a')
    link.download = `${project.id}-squad-card.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
  }

  return (
    <KitSheet
      open
      onClose={onClose}
      eyebrow="Shareable Squad Card"
      title={project.title}
      maxWidth="max-w-2xl"
    >
      <div className="p-6 space-y-5">
        <div
          id="share-squad-preview-card"
          className="relative rounded-[var(--kit-radius)] overflow-hidden border border-[var(--kit-accent)]/45 p-6 space-y-4 shadow-2xl"
          style={{
            background:
              'linear-gradient(135deg, #0B1410 0%, rgba(19, 34, 27, 0.92) 55%, rgba(19, 78, 74, 0.88) 100%)',
          }}
        >
          {/* Ambient sunlight & coastal glow inside DOM preview */}
          <div
            className="pointer-events-none absolute -top-16 -right-16 w-56 h-56 rounded-full opacity-30 blur-2xl"
            style={{ background: 'radial-gradient(circle, #E5A93C 0%, transparent 70%)' }}
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-20 -left-12 w-56 h-56 rounded-full opacity-25 blur-2xl"
            style={{ background: 'radial-gradient(circle, #2DD4BF 0%, transparent 70%)' }}
            aria-hidden="true"
          />

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono-code text-[11px] uppercase tracking-wider text-[var(--kit-accent)] font-bold">
              <Sprout className="w-3.5 h-3.5 text-[var(--kit-leaf,#4ADE80)]" />
              <span>
                {project.goal_type} · {project.track}
              </span>
            </span>
            <span className="inline-flex items-center gap-1 font-mono-code text-[11px] text-[var(--kit-muted)]">
              <MapPin className="w-3 h-3 text-[var(--kit-coastal,#2DD4BF)]" />
              <span>
                {project.city}, {project.state} ({project.work_mode})
              </span>
            </span>
          </div>

          <h4 className="relative z-10 font-display text-3xl text-[var(--kit-fg)] leading-tight">
            {project.title}
          </h4>

          <div
            className="relative z-10 p-4 rounded-[var(--kit-radius-sm)] border border-[var(--kit-border-strong)] space-y-2.5 backdrop-blur-md"
            style={{ backgroundColor: 'rgba(19, 34, 27, 0.85)' }}
          >
            <div className="font-mono-code text-[10px] uppercase tracking-wider text-[var(--kit-leaf,#4ADE80)] font-bold">
              OPEN ECOSYSTEM ROLES NEEDED
            </div>
            <div className="flex flex-wrap gap-2">
              {project.missing_roles?.length ? (
                project.missing_roles.map((r) => (
                  <span
                    key={r}
                    className="px-3 py-1 rounded-full bg-[var(--kit-leaf-soft,rgba(74,222,128,0.15))] border border-[var(--kit-leaf,#4ADE80)]/45 text-[var(--kit-leaf,#4ADE80)] font-mono-code text-xs font-bold"
                  >
                    NEEDED: {r}
                  </span>
                ))
              ) : (
                <span className="font-mono-code text-xs text-[var(--kit-leaf,#4ADE80)] font-semibold">
                  All Target Roles Covered · Ecosystem Balanced
                </span>
              )}
            </div>
            {project.required_skills?.length > 0 && (
              <div className="font-mono-code text-[11px] text-[var(--kit-coastal,#2DD4BF)] pt-1">
                Stack: {project.required_skills.slice(0, 5).join(' · ')}
              </div>
            )}
          </div>

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--kit-border)] font-mono-code text-[11px] text-[var(--kit-muted)]">
            <span className="inline-flex items-center gap-1.5 text-[var(--kit-fg)]">
              <Users className="w-3.5 h-3.5 text-[var(--kit-accent)]" />
              <span>
                {project.squad_member_ids.length}/{project.max_squad_size} Seated
              </span>
            </span>
            <span className="text-[var(--kit-accent)]">50% Gap · 25% Sync · 25% Goal</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <KitButton variant="ghost" size="md" onClick={handleCopy}>
            {copied ? (
              <Check className="w-4 h-4 text-[var(--kit-leaf,#4ADE80)]" />
            ) : (
              <Copy className="w-4 h-4 text-[var(--kit-coastal,#2DD4BF)]" />
            )}
            <span>{copied ? 'Invite Link Copied!' : 'Copy Invite Link'}</span>
          </KitButton>

          <KitButton size="md" onClick={handleDownloadPng}>
            <Download className="w-4 h-4" />
            <span>Download Card (PNG)</span>
          </KitButton>
        </div>
      </div>
    </KitSheet>
  )
}
