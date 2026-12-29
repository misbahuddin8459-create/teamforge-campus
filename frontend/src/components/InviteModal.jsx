import { useState } from 'react'
import { MapPin, Send, UserPlus } from 'lucide-react'
import { ROLES } from '../constants/options'
import { KitButton, KitSheet } from './kit/KitPrimitives'

export function InviteModal({
  candidateMatch,
  project,
  sending,
  onClose,
  onSendInvite,
  onInstantJoin,
}) {
  const defaultRole =
    candidateMatch?.filled_roles?.[0] ||
    project?.missing_roles?.[0] ||
    candidateMatch?.student?.roles?.[0] ||
    ROLES[0]

  const [selectedRole, setSelectedRole] = useState(defaultRole)
  const [pitch, setPitch] = useState(
    `We need your ${defaultRole} strength for ${project?.title || 'our squad'} (${project?.goal_type || 'Hackathon Sprint'}).`
  )

  if (!candidateMatch || !project) return null
  const { student } = candidateMatch
  const roleChoices = Array.from(
    new Set([
      ...(project.missing_roles || []),
      ...(student.roles || [student.primary_role]),
      ...ROLES,
    ])
  )

  const handleSubmit = async (e) => {
    e.preventDefault()
    await onSendInvite(student.id, selectedRole, pitch.trim())
  }

  return (
    <KitSheet
      open
      onClose={onClose}
      eyebrow="2-Way Squad Invite"
      title={`Invite ${student.name}`}
    >
      <form onSubmit={handleSubmit} className="p-6 space-y-5">
        <div className="flex items-center justify-between p-4 kit-surface-elev">
          <div>
            <div className="text-sm font-semibold text-[var(--kit-fg)]">{student.name}</div>
            <div className="font-mono-code text-[11px] text-[var(--kit-muted)] flex items-center gap-1 mt-0.5">
              <MapPin className="w-3 h-3 text-[var(--kit-coastal,#2DD4BF)]" />
              <span>
                {student.city}, {student.state} · {student.commitment}
              </span>
            </div>
          </div>
          <div className="font-display text-4xl leading-none text-[var(--kit-leaf,#4ADE80)]">
            {candidateMatch.total_pct}%
          </div>
        </div>

        <div>
          <label
            htmlFor="invite-role-slot"
            className="block font-mono-code text-xs uppercase tracking-wider text-[var(--kit-muted)] mb-2"
          >
            Assign Open Role Slot
          </label>
          <div id="invite-role-slot" className="flex flex-wrap gap-2">
            {roleChoices.map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => setSelectedRole(role)}
                className={`kit-chip px-3 py-1.5 rounded-full font-mono-code text-xs ${
                  selectedRole === role ? 'is-active' : ''
                }`}
              >
                {role}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label
            htmlFor="invite-pitch-input"
            className="block font-mono-code text-xs uppercase tracking-wider text-[var(--kit-muted)] mb-1.5"
          >
            1-Line Pitch to Teammate
          </label>
          <textarea
            id="invite-pitch-input"
            rows={2}
            value={pitch}
            onChange={(e) => setPitch(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-[var(--kit-radius-sm)] bg-[var(--kit-bg-subtle)] border border-[var(--kit-border)] text-sm text-[var(--kit-fg)] focus:outline-none focus:border-[var(--kit-accent)]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--kit-border)]">
          <KitButton
            variant="ghost"
            size="sm"
            onClick={() => onInstantJoin(student.id, selectedRole)}
          >
            <UserPlus className="w-3.5 h-3.5 text-[var(--kit-leaf,#4ADE80)]" />
            <span>Instant Add (Demo)</span>
          </KitButton>

          <KitButton type="submit" disabled={sending} size="md">
            <Send className="w-3.5 h-3.5" />
            <span>{sending ? 'Sending...' : 'Send 2-Way Invite'}</span>
          </KitButton>
        </div>
      </form>
    </KitSheet>
  )
}
