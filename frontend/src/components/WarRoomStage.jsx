import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Lock,
  MapPin,
  MessageSquare,
  Plus,
  Quote,
  Radio,
  Send,
  Share2,
  Sparkles,
  Users,
  X,
} from 'lucide-react'
import { KitButton, KitSegmentedTabs } from './kit/KitPrimitives'

const CHANNELS = ['#general', '#plan-discussion', '#links']
const STATUS_CYCLE = {
  'To Do': 'In Progress',
  'In Progress': 'Done',
  Done: 'To Do',
}

function shortStateCode(state) {
  if (!state) return 'IN'
  const map = {
    Maharashtra: 'MH',
    Karnataka: 'KA',
    Delhi: 'DL',
    Telangana: 'TS',
    'Tamil Nadu': 'TN',
    Chandigarh: 'CH',
    'West Bengal': 'WB',
  }
  return map[state] || state.slice(0, 2).toUpperCase()
}

export function WarRoomStage({
  joinedProjects,
  activeProject,
  activeStudent,
  messages,
  sprintTasks,
  polls,
  authState,
  typingTeammate,
  onSelectProject,
  onGoToProjects,
  onOpenShareModal,
  onSendMessage,
  onUpdateTask,
  onCreatePoll,
  onVotePoll,
}) {
  const [channel, setChannel] = useState('#general')
  const [draft, setDraft] = useState('')
  const [quotedTask, setQuotedTask] = useState('')
  const [showPollForm, setShowPollForm] = useState(false)
  const [pollQuestion, setPollQuestion] = useState('')
  const [pollOpt1, setPollOpt1] = useState('')
  const [pollOpt2, setPollOpt2] = useState('')
  const [pollOpt3, setPollOpt3] = useState('')
  const chatFeedRef = useRef(null)
  const prevMsgCountRef = useRef(0)
  const inputRef = useRef(null)

  const channelMessages = useMemo(
    () => (messages || []).filter((m) => m.channel === channel),
    [messages, channel]
  )

  // Live activeStudent roster sync: replace matching member id with live activeStudent edits
  const squadAssignees = useMemo(() => {
    const base = activeProject?.squad_members || []
    if (!activeStudent) return base
    const updated = base.map((m) => (m.id === activeStudent.id ? { ...m, ...activeStudent } : m))
    if (!updated.some((m) => m.id === activeStudent.id)) {
      updated.push(activeStudent)
    }
    return updated
  }, [activeProject, activeStudent])

  useEffect(() => {
    if (prevMsgCountRef.current > 0 && channelMessages.length > prevMsgCountRef.current) {
      if (chatFeedRef.current) {
        chatFeedRef.current.scrollTop = chatFeedRef.current.scrollHeight
      }
    }
    prevMsgCountRef.current = channelMessages.length
  }, [channelMessages.length, channel])

  const handleSubmitMessage = async (e) => {
    e.preventDefault()
    if (!draft.trim() || !activeProject) return
    const text = draft.trim()
    const quote = quotedTask
    setDraft('')
    setQuotedTask('')
    await onSendMessage({
      squad_id: activeProject.id,
      channel,
      body: text,
      quoted_task: quote,
    })
  }

  const handleDiscussTask = (task) => {
    setChannel('#plan-discussion')
    setQuotedTask(`[${task.day_label}] ${task.title} (${task.assignee_name})`)
    setDraft((prev) => prev || `Update on "${task.title}": `)
    inputRef.current?.focus()
  }

  const handlePollSubmit = async (e) => {
    e.preventDefault()
    const options = [pollOpt1, pollOpt2, pollOpt3].filter((o) => o.trim())
    if (!pollQuestion.trim() || options.length < 2) return
    await onCreatePoll('#plan-discussion', pollQuestion.trim(), options)
    setPollQuestion('')
    setPollOpt1('')
    setPollOpt2('')
    setPollOpt3('')
    setShowPollForm(false)
  }

  const hasJoinedRooms = Boolean(joinedProjects && joinedProjects.length > 0 && activeProject)

  return (
    <section
      id="warroom"
      aria-labelledby="warroom-heading"
      className="scroll-mt-20 py-24 bg-transparent text-[var(--kit-fg)] border-b border-[var(--kit-border)]"
    >
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
        <div
          className="reveal-header flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[var(--kit-border)]"
          style={{ textShadow: '0 2px 14px rgba(4, 10, 14, 0.86)' }}
        >
          <div>
            <div className="font-mono-code text-xs uppercase tracking-[0.18em] text-[var(--kit-accent)] font-semibold mb-2">
              05 // Private Joined Squad Collaboration
            </div>
            <h2
              id="warroom-heading"
              className="font-display text-4xl sm:text-6xl text-[var(--kit-fg)] leading-none tracking-tight"
            >
              <span className="line-mask">
                <span className="reveal-line block">Squad War Room</span>
              </span>
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-[var(--kit-muted)] max-w-[68ch]">
              Only squads you have joined or created appear here—keeping each project&apos;s chat channels, quick polls, and 3-day sprint tasks private to its members.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[rgba(12,26,20,0.88)] border border-[var(--kit-border)] font-mono-code text-xs text-[var(--kit-fg)]">
              <Radio
                className={`w-3.5 h-3.5 ${
                  authState?.mode === 'supabase'
                    ? 'text-[var(--kit-leaf,#4ADE80)] animate-pulse'
                    : 'text-[var(--kit-accent)]'
                }`}
              />
              <span>
                {authState?.mode === 'supabase' ? 'SUPABASE REALTIME' : 'DEMO REALTIME + LOCALSTORAGE'}
              </span>
            </span>

            {hasJoinedRooms && (
              <>
                <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[var(--kit-leaf-soft,rgba(74,222,128,0.15))] border border-[var(--kit-leaf,#4ADE80)]/45 font-mono-code text-xs text-[var(--kit-fg)]">
                  <Users className="w-3.5 h-3.5 text-[var(--kit-leaf,#4ADE80)]" />
                  <span>
                    {squadAssignees.length} Active in {activeProject.title.split('—')[0].trim()}
                  </span>
                </span>

                <KitButton
                  size="sm"
                  onClick={() => {
                    setChannel('#plan-discussion')
                    setShowPollForm(true)
                  }}
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>Quick Poll</span>
                </KitButton>

                <KitButton variant="ghost" size="sm" onClick={onOpenShareModal}>
                  <Share2 className="w-3.5 h-3.5 text-[var(--kit-accent)]" />
                  <span>Share Squad Card</span>
                </KitButton>
              </>
            )}
          </div>
        </div>

        {/* Private Access Gate when User Has Joined 0 Projects */}
        {!hasJoinedRooms ? (
          <div className="reveal-stagger-grid mt-8">
            <div className="reveal-card kit-card p-10 sm:p-14 text-center space-y-5 border border-[var(--kit-accent)]/40">
              <div className="w-12 h-12 mx-auto rounded-full bg-[var(--kit-accent-soft)] border border-[var(--kit-accent)]/50 flex items-center justify-center">
                <Lock className="w-5 h-5 text-[var(--kit-accent)]" />
              </div>
              <div className="space-y-2 max-w-[54ch] mx-auto">
                <div className="font-mono-code text-xs uppercase tracking-[0.18em] text-[var(--kit-coastal,#2DD4BF)]">
                  Private Member Access Only
                </div>
                <h3 className="font-display text-3xl sm:text-4xl text-[var(--kit-fg)]">
                  NO JOINED SQUAD WAR ROOMS YET
                </h3>
                <p className="text-sm text-[var(--kit-muted)] leading-relaxed">
                  You only see War Rooms for squads you join or publish. Join a brief in{' '}
                  <strong className="text-[var(--kit-fg)]">02 Projects</strong> or create your own squad to unlock its private channels, polls, and sprint board.
                </p>
              </div>
              <KitButton size="lg" onClick={onGoToProjects}>
                <span>Browse 02 Open Squads</span>
                <ArrowRight className="w-4 h-4" />
              </KitButton>
            </div>
          </div>
        ) : (
          <>
            {/* Joined-Only Squad Rooms Switcher + Live Roster */}
            <div className="mt-6 kit-card p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-mono-code text-[11px] uppercase tracking-wider text-[var(--kit-accent)] font-bold">
                  Your Joined Squad War Rooms ({joinedProjects.length})
                </div>
                <span className="font-mono-code text-[10px] text-[var(--kit-muted)]">
                  Showing only squads where {activeStudent?.name || 'you'} are a member
                </span>
              </div>
              <div
                role="tablist"
                aria-label="Joined Squad War Rooms"
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5"
              >
                {joinedProjects.map((proj) => {
                  const isSelected = proj.id === activeProject?.id
                  const shortName = proj.title.split('—')[0].trim()
                  return (
                    <button
                      key={proj.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => onSelectProject?.(proj.id)}
                      className={`text-left px-3.5 py-2.5 rounded-[var(--kit-radius-sm)] border transition-all cursor-pointer flex items-center justify-between gap-3 active:scale-[0.98] ${
                        isSelected
                          ? 'bg-[var(--kit-accent-soft)] border-[var(--kit-accent)] text-[var(--kit-fg)] shadow-sm'
                          : 'bg-[var(--kit-card-elev)] border-[var(--kit-border)] text-[var(--kit-muted)] hover:border-[var(--kit-border-strong)] hover:text-[var(--kit-fg)]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 font-mono-code text-xs font-bold truncate">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{
                              backgroundColor: isSelected
                                ? 'var(--kit-leaf, #4ADE80)'
                                : 'var(--kit-accent, #E5A93C)',
                            }}
                          />
                          <span className="truncate">{shortName}</span>
                        </div>
                        <div className="font-mono-code text-[10px] text-[var(--kit-muted)] truncate mt-0.5">
                          {proj.city}, {shortStateCode(proj.state)} · {proj.track}
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full font-mono-code text-[10px] shrink-0 ${
                          isSelected
                            ? 'bg-[var(--kit-accent)] text-[var(--kit-accent-fg)] font-bold'
                            : 'bg-[var(--kit-bg-subtle)] text-[var(--kit-muted)]'
                        }`}
                      >
                        {proj.squad_members?.length || proj.squad_member_ids?.length || 1}/
                        {proj.max_squad_size}
                      </span>
                    </button>
                  )
                })}
              </div>

              {/* Live Active Roster Strip (reflects immediate activeStudent dossier edits) */}
              <div className="pt-3 border-t border-[var(--kit-border)] flex flex-wrap items-center gap-2">
                <span className="font-mono-code text-[10px] uppercase tracking-wider text-[var(--kit-muted)] mr-1">
                  Live Roster:
                </span>
                {squadAssignees.map((member) => {
                  const isSelf = activeStudent?.id && member.id === activeStudent.id
                  const memberRoles = member.roles?.length
                    ? member.roles.join('+')
                    : member.primary_role
                  return (
                    <span
                      key={member.id}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-mono-code text-[11px] border ${
                        isSelf
                          ? 'bg-[var(--kit-leaf-soft,rgba(74,222,128,0.15))] border-[var(--kit-leaf,#4ADE80)]/50 text-[var(--kit-fg)]'
                          : 'bg-[var(--kit-card-elev)] border-[var(--kit-border)] text-[var(--kit-muted)]'
                      }`}
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{
                          backgroundColor: isSelf
                            ? 'var(--kit-leaf, #4ADE80)'
                            : 'var(--kit-coastal, #2DD4BF)',
                        }}
                      />
                      <span className="font-semibold text-[var(--kit-fg)]">{member.name}</span>
                      <span>
                        ({memberRoles} · {member.city || 'Nagpur'}, {shortStateCode(member.state)} ·{' '}
                        {member.work_mode || 'Hybrid'})
                      </span>
                    </span>
                  )
                })}
              </div>
            </div>

            {/* Split-Screen War Room */}
            <div className="reveal-stagger-grid mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* LEFT PANEL: Live Squad Chat & Polls */}
              <div className="reveal-card lg:col-span-7 kit-card overflow-hidden flex flex-col min-h-[600px]">
                <div className="px-4 sm:px-5 py-3 bg-[var(--kit-card-elev)] border-b border-[var(--kit-border)] flex flex-wrap items-center justify-between gap-2">
                  <KitSegmentedTabs
                    ariaLabel="War Room Channels"
                    activeValue={channel}
                    onChange={setChannel}
                    items={CHANNELS}
                  />

                  {channel === '#plan-discussion' && (
                    <KitButton size="sm" onClick={() => setShowPollForm((v) => !v)}>
                      <BarChart3 className="w-3.5 h-3.5" />
                      <span>{showPollForm ? 'Close Poll' : 'Create Poll'}</span>
                    </KitButton>
                  )}
                </div>

                {channel === '#plan-discussion' && showPollForm && (
                  <form
                    onSubmit={handlePollSubmit}
                    className="p-4 bg-[var(--kit-card-elev)] border-b border-[var(--kit-accent)]/40 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono-code text-xs uppercase text-[var(--kit-accent)] font-bold">
                        Launch Decision Poll (#plan-discussion)
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowPollForm(false)}
                        className="text-[var(--kit-muted)] hover:text-[var(--kit-fg)] cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={pollQuestion}
                      onChange={(e) => setPollQuestion(e.target.value)}
                      placeholder="Poll question (e.g., Which backend DB for Day 01?)"
                      className="w-full px-3 py-2 rounded-[var(--kit-radius-sm)] bg-[var(--kit-bg-subtle)] border border-[var(--kit-border)] text-xs text-[var(--kit-fg)] focus:outline-none focus:border-[var(--kit-accent)]"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={pollOpt1}
                        onChange={(e) => setPollOpt1(e.target.value)}
                        placeholder="Option 1"
                        className="px-3 py-1.5 rounded-[var(--kit-radius-sm)] bg-[var(--kit-bg-subtle)] border border-[var(--kit-border)] text-xs text-[var(--kit-fg)]"
                      />
                      <input
                        type="text"
                        value={pollOpt2}
                        onChange={(e) => setPollOpt2(e.target.value)}
                        placeholder="Option 2"
                        className="px-3 py-1.5 rounded-[var(--kit-radius-sm)] bg-[var(--kit-bg-subtle)] border border-[var(--kit-border)] text-xs text-[var(--kit-fg)]"
                      />
                      <input
                        type="text"
                        value={pollOpt3}
                        onChange={(e) => setPollOpt3(e.target.value)}
                        placeholder="Option 3 (optional)"
                        className="px-3 py-1.5 rounded-[var(--kit-radius-sm)] bg-[var(--kit-bg-subtle)] border border-[var(--kit-border)] text-xs text-[var(--kit-fg)]"
                      />
                    </div>
                    <KitButton type="submit" size="sm">
                      <Plus className="w-3.5 h-3.5" />
                      <span>Post Voting Card</span>
                    </KitButton>
                  </form>
                )}

                <div ref={chatFeedRef} className="flex-1 p-4 sm:p-5 space-y-4 overflow-y-auto max-h-[430px]">
                  {channel === '#plan-discussion' && polls?.length > 0 && (
                    <div className="space-y-3">
                      {polls.map((poll) => {
                        const totalVotes = poll.options.reduce((acc, o) => acc + (o.votes?.length || 0), 0)
                        const voterId = activeStudent?.id || 'guest-builder'
                        return (
                          <div
                            key={poll.id}
                            className="p-4 rounded-[var(--kit-radius-sm)] bg-[var(--kit-bg-subtle)] border border-[var(--kit-accent)]/35 space-y-2.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono-code text-[10px] uppercase tracking-wider text-[var(--kit-accent)] font-bold">
                                SQUAD POLL · {totalVotes} VOTE{totalVotes === 1 ? '' : 'S'}
                              </span>
                              <span className="font-mono-code text-[10px] text-[var(--kit-muted)]">
                                by {poll.created_by}
                              </span>
                            </div>
                            <div className="text-sm font-semibold text-[var(--kit-fg)]">{poll.question}</div>
                            <div className="space-y-1.5">
                              {poll.options.map((opt) => {
                                const votesCount = opt.votes?.length || 0
                                const pct = totalVotes > 0 ? Math.round((votesCount / totalVotes) * 100) : 0
                                const votedByMe = (opt.votes || []).includes(voterId)
                                return (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => onVotePoll(poll.id, opt.id)}
                                    className={`w-full text-left relative overflow-hidden rounded-[var(--kit-radius-sm)] border px-3 py-2 transition-all cursor-pointer active:scale-[0.99] ${
                                      votedByMe
                                        ? 'border-[var(--kit-leaf,#4ADE80)] bg-[var(--kit-leaf-soft,rgba(74,222,128,0.15))]'
                                        : 'border-[var(--kit-border)] bg-[var(--kit-card-elev)] hover:border-[var(--kit-accent)]/60'
                                    }`}
                                  >
                                    <div
                                      className="absolute inset-y-0 left-0 bg-[var(--kit-leaf,#4ADE80)]/20 transition-all duration-300"
                                      style={{ width: `${pct}%` }}
                                    />
                                    <div className="relative z-10 flex items-center justify-between gap-2 text-xs">
                                      <span className="font-medium text-[var(--kit-fg)]">{opt.label}</span>
                                      <span className="font-mono-code text-[11px] text-[var(--kit-accent)] font-bold">
                                        {pct}% ({votesCount})
                                      </span>
                                    </div>
                                  </button>
                                )
                              })}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {channelMessages.length === 0 ? (
                    <div className="py-10 text-center text-sm text-[var(--kit-muted)]">
                      No messages in <strong className="text-[var(--kit-fg)]">{channel}</strong> yet. Post a kickoff note below!
                    </div>
                  ) : (
                    channelMessages.map((msg) => {
                      const isMe = msg.sender_id && msg.sender_id === activeStudent?.id
                      const displayName = isMe && activeStudent?.name ? activeStudent.name : msg.sender_name
                      const displayRole =
                        isMe && (activeStudent?.roles?.length || activeStudent?.primary_role)
                          ? activeStudent.roles?.[0] || activeStudent.primary_role
                          : msg.sender_role
                      const displayCity =
                        isMe && activeStudent?.city
                          ? `${activeStudent.city}, ${shortStateCode(activeStudent.state)}`
                          : msg.sender_city

                      return (
                        <div
                          key={msg.id}
                          className={`p-3.5 rounded-[var(--kit-radius-sm)] border ${
                            isMe
                              ? 'bg-[var(--kit-leaf-soft,rgba(74,222,128,0.12))] border-[var(--kit-leaf,#4ADE80)]/45'
                              : 'bg-[var(--kit-bg-subtle)] border-[var(--kit-border)]'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-bold text-[var(--kit-fg)]">
                                {displayName}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-[var(--kit-card-elev)] border border-[var(--kit-border)] font-mono-code text-[10px] text-[var(--kit-accent)]">
                                {displayRole}
                              </span>
                              {displayCity && (
                                <span className="inline-flex items-center gap-1 font-mono-code text-[10px] text-[var(--kit-muted)]">
                                  <MapPin className="w-2.5 h-2.5 text-[var(--kit-coastal,#2DD4BF)]" />
                                  <span>{displayCity}</span>
                                </span>
                              )}
                            </div>
                            <span className="font-mono-code text-[10px] text-[var(--kit-muted)]">
                              {msg.created_at}
                            </span>
                          </div>

                          {msg.quoted_task && (
                            <div className="mb-2 px-2.5 py-1.5 rounded bg-[var(--kit-card-elev)] border-l-2 border-[var(--kit-accent)] font-mono-code text-[11px] text-[var(--kit-fg)]/85">
                              <Quote className="w-3 h-3 inline mr-1.5 text-[var(--kit-accent)]" />
                              {msg.quoted_task}
                            </div>
                          )}

                          <p className="text-sm text-[var(--kit-fg)]/90 leading-relaxed">{msg.body}</p>
                        </div>
                      )
                    })
                  )}

                  {typingTeammate && (
                    <div
                      role="status"
                      aria-live="polite"
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--kit-leaf-soft,rgba(74,222,128,0.15))] border border-[var(--kit-leaf,#4ADE80)]/45 font-mono-code text-[11px] text-[var(--kit-leaf,#4ADE80)]"
                    >
                      <span className="w-2 h-2 rounded-full bg-[var(--kit-leaf,#4ADE80)] animate-pulse" />
                      <span>{typingTeammate}</span>
                    </div>
                  )}
                </div>

                <form
                  onSubmit={handleSubmitMessage}
                  className="p-4 bg-[var(--kit-bg-subtle)] border-t border-[var(--kit-border)] space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono-code text-[11px] text-[var(--kit-muted)]">
                    <span>
                      Posting as:{' '}
                      <strong className="text-[var(--kit-fg)]">{activeStudent?.name || 'Builder'}</strong>
                      {' · '}
                      <span className="text-[var(--kit-accent)]">
                        {activeStudent?.roles?.length
                          ? activeStudent.roles.join(' + ')
                          : activeStudent?.primary_role || 'Frontend'}
                      </span>
                      {' · '}
                      <span className="text-[var(--kit-coastal,#2DD4BF)]">
                        {activeStudent?.area ? `${activeStudent.area}, ` : ''}
                        {activeStudent?.city || 'Pune'}, {shortStateCode(activeStudent?.state || 'Maharashtra')} ·{' '}
                        {activeStudent?.work_mode || 'Hybrid'}
                      </span>
                    </span>
                  </div>

                  {quotedTask && (
                    <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-[var(--kit-radius-sm)] bg-[var(--kit-card-elev)] border border-[var(--kit-accent)]/50 font-mono-code text-[11px] text-[var(--kit-accent)]">
                      <span className="truncate">Discussing: {quotedTask}</span>
                      <button
                        type="button"
                        onClick={() => setQuotedTask('')}
                        className="text-[var(--kit-muted)] hover:text-[var(--kit-fg)] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  <div className="flex gap-2">
                    <input
                      ref={inputRef}
                      id="warroom-chat-input"
                      type="text"
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder={`Message ${channel} in ${activeProject.title.split('—')[0].trim()}...`}
                      className="flex-1 px-4 py-2.5 rounded-full bg-[var(--kit-card-elev)] border border-[var(--kit-border)] text-sm text-[var(--kit-fg)] placeholder:text-[var(--kit-muted)] focus:outline-none focus:border-[var(--kit-accent)]"
                    />
                    <KitButton type="submit" size="md">
                      <Send className="w-3.5 h-3.5" />
                      <span>Send</span>
                    </KitButton>
                  </div>
                </form>
              </div>

              {/* RIGHT PANEL: Interactive 3-Day Sprint Plan */}
              <div className="reveal-card lg:col-span-5 kit-card overflow-hidden flex flex-col">
                <div className="px-5 py-3.5 bg-[var(--kit-card-elev)] border-b border-[var(--kit-border)] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[var(--kit-accent)]" />
                    <span className="font-mono-code text-xs uppercase tracking-wider text-[var(--kit-fg)] font-bold">
                      Interactive Sprint Plan
                    </span>
                  </div>
                  <span className="font-mono-code text-[11px] text-[var(--kit-leaf,#4ADE80)] font-semibold">
                    {(sprintTasks || []).filter((t) => t.status === 'Done').length}/
                    {sprintTasks?.length || 0} Done
                  </span>
                </div>

                <div className="p-4 sm:p-5 space-y-3 max-h-[545px] overflow-y-auto">
                  {(sprintTasks || []).map((task) => {
                    const statusBadgeStyle =
                      task.status === 'Done'
                        ? 'bg-[var(--kit-leaf,#4ADE80)] text-[#0B1410] border-[var(--kit-leaf,#4ADE80)]'
                        : task.status === 'In Progress'
                          ? 'bg-[var(--kit-accent)] text-[var(--kit-accent-fg)] border-[var(--kit-accent)]'
                          : 'bg-[var(--kit-card-elev)] text-[var(--kit-fg)] border-[var(--kit-border-strong)]'

                    return (
                      <div key={task.id} className="p-4 kit-surface-elev space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2 font-mono-code text-[10px] uppercase tracking-wider">
                              <span className="text-[var(--kit-accent)] font-bold">
                                {task.day_label}
                              </span>
                              <span className="text-[var(--kit-muted)]">· {task.role}</span>
                            </div>
                            <h3 className="text-sm font-semibold text-[var(--kit-fg)] mt-1 leading-snug">
                              {task.title}
                            </h3>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              onUpdateTask(task.id, {
                                status: STATUS_CYCLE[task.status] || 'In Progress',
                              })
                            }
                            title="Click to cycle task status"
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border font-mono-code text-[10px] font-bold shrink-0 cursor-pointer active:scale-95 transition-transform ${statusBadgeStyle}`}
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>{task.status}</span>
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--kit-border)]">
                          <select
                            aria-label={`Assign ${task.title}`}
                            value={task.assignee_name}
                            onChange={(e) => {
                              const chosen = squadAssignees.find((m) => m.name === e.target.value)
                              onUpdateTask(task.id, {
                                assignee_name: e.target.value,
                                assignee_id: chosen?.id || '',
                              })
                            }}
                            className="px-2.5 py-1 rounded-full bg-[var(--kit-bg-subtle)] border border-[var(--kit-border)] font-mono-code text-[11px] text-[var(--kit-fg)]"
                          >
                            {!squadAssignees.some((m) => m.name === task.assignee_name) && (
                              <option value={task.assignee_name}>{task.assignee_name}</option>
                            )}
                            {squadAssignees.map((member) => (
                              <option key={member.id} value={member.name}>
                                {member.name} ({member.roles?.[0] || member.primary_role})
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            onClick={() => handleDiscussTask(task)}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[var(--kit-bg-subtle)] border border-[var(--kit-border)] hover:border-[var(--kit-accent)] font-mono-code text-[11px] text-[var(--kit-fg)] cursor-pointer active:scale-95 transition-transform"
                          >
                            <MessageSquare className="w-3 h-3 text-[var(--kit-coastal,#2DD4BF)]" />
                            <span>Discuss</span>
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  )
}
