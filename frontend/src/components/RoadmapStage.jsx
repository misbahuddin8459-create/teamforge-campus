import { useState } from 'react'
import { Check, Clock, Copy, Layers, Sparkles, Users } from 'lucide-react'
import { roadmapToMarkdown } from '../utils/normalize'
import { KitButton } from './kit/KitPrimitives'
import { WordFillHeading } from './WordFillHeading'

export function RoadmapStage({
  projects,
  activeProject,
  roadmap,
  generatingRoadmap,
  onSelectProject,
  onGenerateRoadmap,
}) {
  const [copied, setCopied] = useState(false)

  const handleCopyMarkdown = async () => {
    const md = roadmapToMarkdown(roadmap, activeProject)
    if (!md) return
    try {
      await navigator.clipboard.writeText(md)
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    } catch {
      setCopied(false)
    }
  }

  const days = Array.isArray(roadmap?.days) ? roadmap.days : []

  return (
    <section
      id="roadmap"
      aria-labelledby="roadmap-heading"
      className="scroll-mt-20 py-20 bg-transparent text-[var(--kit-fg)] border-b border-[var(--kit-border)]"
    >
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Sticky Split-Column Narrative Rail */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 self-start space-y-5">
          <div className="reveal-header space-y-3 pb-5 border-b border-[var(--kit-border)]">
            <div className="font-mono-code text-xs uppercase tracking-[0.16em] text-[var(--kit-accent)] font-semibold">
              04 // Sticky Architecture &amp; Sprint Engine
            </div>
            <WordFillHeading
              as="h2"
              id="roadmap-heading"
              text="One-Click AI Roadmap"
              accentWords={['AI', 'Roadmap']}
              className="font-display text-4xl sm:text-5xl xl:text-6xl text-[var(--kit-fg)] leading-none"
            />
            <p className="text-sm text-[var(--kit-muted)] leading-relaxed">
              Convert your active squad into a Day 01–03 architecture &amp; role-assigned sprint plan synced directly with 05 War Room.
            </p>
          </div>

          <div className="kit-card p-5 space-y-4">
            <div className="space-y-2">
              <label
                htmlFor="roadmap-project-select"
                className="block font-mono-code text-[11px] uppercase tracking-wider text-[var(--kit-muted)]"
              >
                Target Squad Brief
              </label>
              <select
                id="roadmap-project-select"
                value={activeProject?.id || ''}
                onChange={(e) => onSelectProject(e.target.value)}
                className="kit-select text-xs font-semibold"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>

            <KitButton
              size="md"
              className="w-full"
              onClick={() => activeProject && onGenerateRoadmap(activeProject)}
              disabled={generatingRoadmap || !activeProject}
            >
              <Sparkles className="w-4 h-4" />
              <span>{generatingRoadmap ? 'Generating Plan...' : 'Generate Roadmap'}</span>
            </KitButton>

            {activeProject && (
              <div className="pt-3 border-t border-[var(--kit-border)] space-y-2">
                <div className="font-mono-code text-[10px] uppercase tracking-wider text-[var(--kit-muted)]">
                  Assigned Squad ({activeProject.squad_members.length} Active)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {activeProject.squad_members.length > 0 ? (
                    activeProject.squad_members.map((member) => (
                      <span
                        key={member.id}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--kit-card-elev)] border border-[var(--kit-border)] font-mono-code text-[11px] text-[var(--kit-fg)]"
                      >
                        <Users className="w-3 h-3 text-[var(--kit-leaf,#4ADE80)]" />
                        <span>{member.name}</span>
                        <span className="text-[var(--kit-muted)]">
                          · {(member.roles?.length ? member.roles : [member.primary_role]).join('+')}
                        </span>
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-[var(--kit-accent)] font-mono-code">
                      No members in squad yet — join or generate a starter plan.
                    </span>
                  )}
                </div>
              </div>
            )}

            {roadmap && (
              <div className="pt-3 border-t border-[var(--kit-border)] flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-mono-code text-[10px] font-semibold border border-[var(--kit-leaf,#4ADE80)]/45 bg-[var(--kit-leaf-soft,rgba(74,222,128,0.15))] text-[var(--kit-leaf,#4ADE80)]">
                  {roadmap.source === 'gemini_ai' ? 'Gemini AI Live' : 'Template Fallback'}
                </span>

                <KitButton variant="ghost" size="sm" onClick={handleCopyMarkdown}>
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-[var(--kit-leaf,#4ADE80)]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-[var(--kit-coastal,#2DD4BF)]" />
                  )}
                  <span>{copied ? 'Copied Markdown' : 'Copy Markdown'}</span>
                </KitButton>
              </div>
            )}
          </div>
        </div>

        {/* Right Scrolling Deliverables Column */}
        <div className="lg:col-span-7 space-y-6">
          {!roadmap && !generatingRoadmap && (
            <div className="reveal-stagger-grid">
              <div className="reveal-card kit-card p-10 sm:p-14 text-center space-y-4">
                <div className="font-mono-code text-xs uppercase tracking-[0.16em] text-[var(--kit-coastal,#2DD4BF)] font-semibold">
                  Ready for Kickoff
                </div>
                <h3 className="font-display text-3xl sm:text-4xl text-[var(--kit-fg)]">
                  Generate Your 3-Day Sprint Blueprint
                </h3>
                <p className="text-sm text-[var(--kit-muted)] max-w-[54ch] mx-auto leading-relaxed">
                  Click <strong className="text-[var(--kit-fg)]">Generate Roadmap</strong> to synthesize a starter architecture summary and Day 01–03 deliverables split across your active squad.
                </p>
                <KitButton
                  size="lg"
                  onClick={() => activeProject && onGenerateRoadmap(activeProject)}
                  disabled={!activeProject}
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Generate Roadmap Now</span>
                </KitButton>
              </div>
            </div>
          )}

          {generatingRoadmap && (
            <div className="kit-card p-10 space-y-4 animate-pulse">
              <div className="h-5 w-48 bg-[var(--kit-border)] rounded" />
              <div className="h-8 w-2/3 bg-[var(--kit-border)] rounded" />
              <div className="grid grid-cols-1 gap-4 pt-4">
                <div className="h-36 bg-[var(--kit-border)] rounded-xl" />
                <div className="h-36 bg-[var(--kit-border)] rounded-xl" />
              </div>
            </div>
          )}

          {roadmap && !generatingRoadmap && (
            <div className="space-y-6">
              <div className="kit-card p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--kit-border)]">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-[var(--kit-coastal,#2DD4BF)]" />
                    <span className="font-mono-code text-xs uppercase tracking-wider text-[var(--kit-coastal,#2DD4BF)] font-semibold">
                      Starter Architecture Summary
                    </span>
                  </div>
                  <span className="font-mono-code text-xs text-[var(--kit-muted)]">
                    {roadmap.project_title || activeProject?.title}
                  </span>
                </div>

                <p className="mt-4 text-sm sm:text-base text-[var(--kit-fg)] leading-relaxed">
                  {roadmap.architecture_summary}
                </p>

                {Array.isArray(roadmap.tech_stack) && roadmap.tech_stack.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {roadmap.tech_stack.map((tech) => (
                      <span
                        key={tech}
                        className="px-3 py-1 rounded-full bg-[var(--kit-card-elev)] border border-[var(--kit-border)] font-mono-code text-xs text-[var(--kit-fg)]"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="reveal-stagger-grid grid grid-cols-1 gap-6">
                {days.map((day, dIdx) => {
                  const dayNum = day.day ?? dIdx + 1
                  const dayCode = `DAY 0${dayNum}`
                  const dayLabel = day.label || day.focus || 'Execution Sprint'
                  const milestone = day.milestone || ''
                  const tasks = Array.isArray(day.tasks) ? day.tasks : []

                  return (
                    <article key={dayCode} className="reveal-card kit-card flex flex-col overflow-hidden">
                      <div className="p-5 bg-[var(--kit-card-elev)] border-b border-[var(--kit-border)]">
                        <div className="font-mono-code text-xs font-bold uppercase tracking-widest text-[var(--kit-accent)]">
                          {dayCode}
                        </div>
                        <h3 className="font-display text-2xl text-[var(--kit-fg)] mt-1 leading-snug">
                          {dayLabel}
                        </h3>
                        {milestone && (
                          <p className="text-xs text-[var(--kit-muted)] mt-1">{milestone}</p>
                        )}
                      </div>

                      <div className="p-5 space-y-3.5 flex-1">
                        {tasks.map((task, tIdx) => {
                          const assignee = task.owner_name || task.assignee_name || 'Squad Member'
                          const role = task.owner_role || task.role || 'Builder'
                          const title = task.title || `Task ${tIdx + 1}`
                          const deliverable = task.deliverable || task.detail || ''
                          const estHours = task.estimated_hours || task.hours || 4

                          return (
                            <div
                              key={task.task_id || tIdx}
                              className="p-3.5 kit-surface-elev space-y-2"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="px-2.5 py-0.5 rounded-full bg-[var(--kit-leaf-soft,rgba(74,222,128,0.15))] border border-[var(--kit-leaf,#4ADE80)]/45 text-[var(--kit-leaf,#4ADE80)] font-mono-code text-[10px] font-bold uppercase">
                                  {role} · {assignee}
                                </span>
                                <span className="inline-flex items-center gap-1 font-mono-code text-[11px] text-[var(--kit-muted)]">
                                  <Clock className="w-3 h-3 text-[var(--kit-accent)]" />
                                  <span>{estHours}h</span>
                                </span>
                              </div>

                              <h4 className="font-semibold text-sm text-[var(--kit-fg)] leading-snug">
                                {title}
                              </h4>
                              {deliverable && (
                                <p className="text-xs text-[var(--kit-muted)] leading-relaxed">
                                  {deliverable}
                                </p>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    </article>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
