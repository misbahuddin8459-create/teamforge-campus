import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { AlertCircle, MessageSquare, RefreshCw, Sparkles, Wind, X } from 'lucide-react'
import {
  dataService,
  getAuthState,
  setGuestDemoOverride,
  signInWithOAuth,
  signOutUser,
  subscribeAuthChanges,
} from './services/dataService'
import { KitProvider } from './components/kit/KitProvider'
import { NatureWorldCanvas } from './components/NatureWorldCanvas'
import { ScrollSequenceScrubber } from './components/ScrollSequenceScrubber'
import { TopMasthead } from './components/TopMasthead'
import { HeroScene } from './components/HeroScene'
import { BiomeBlindsTransition } from './components/BiomeBlindsTransition'
import { BiomeBreatherScene } from './components/BiomeBreatherScene'
import { StoryMorphSection } from './components/StoryMorphSection'
import { ProfileStage } from './components/ProfileStage'
import { ProjectBoardStage } from './components/ProjectBoardStage'
import { FeatureViewportShowcase } from './components/FeatureViewportShowcase'
import { MatcherStage } from './components/MatcherStage'
import { RoadmapStage } from './components/RoadmapStage'
import { WarRoomStage } from './components/WarRoomStage'
import { InviteModal } from './components/InviteModal'
import { SquadShareModal } from './components/SquadShareModal'
import { AuthModal } from './components/AuthModal'
import { getActiveBiome } from './constants/motionConfig'
import { normalizeMatch, normalizeProfile, normalizeProject } from './utils/normalize'

gsap.registerPlugin(ScrollTrigger)

function FloatingChatButton({ count, onJump }) {
  const [section, setSection] = useState('hero')
  useEffect(() => {
    const onSec = (ev) => {
      if (ev?.detail) setSection(ev.detail)
    }
    window.addEventListener('tf:section', onSec)
    return () => window.removeEventListener('tf:section', onSec)
  }, [])

  if (!count || section === 'warroom') return null
  return (
    <button
      type="button"
      onClick={onJump}
      aria-label={`Open Squad Chat (${count} active squads)`}
      className="pointer-events-auto kit-spring-btn min-h-[40px] px-3 sm:px-4 py-2 rounded-full text-xs font-semibold shadow-2xl whitespace-nowrap"
    >
      <MessageSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span className="sm:hidden">Chat ({count})</span>
      <span className="hidden sm:inline">Open Squad Chat ({count})</span>
    </button>
  )
}

function TeamForgeWorkspace() {
  const rootRef = useRef(null)
  const lenisRef = useRef(null)
  const scrollProgressRef = useRef(0)
  const scrollVelocityRef = useRef(0)
  const activeBiomeRef = useRef('meadow')
  const replyTimersRef = useRef(new Set())
  const pendingRepliesByRoomRef = useRef(new Map())
  const typingLabelByRoomRef = useRef(new Map())
  const activeWarRoomProjectIdRef = useRef('')
  const activeStudentRef = useRef(null)
  const profilesRef = useRef([])

  const [natureFx, setNatureFx] = useState(() => {
    try {
      const saved = window.localStorage.getItem('tf_fx_quality_v2')
      return saved === 'lite' ? 'lite' : 'high'
    } catch {
      return 'high'
    }
  })
  const [motionMode, setMotionMode] = useState(() => {
    try {
      const saved = window.localStorage.getItem('tf_motion_mode_v2')
      return saved === 'calm' ? 'calm' : 'full'
    } catch {
      return 'full'
    }
  })
  const [canvasMeta, setCanvasMeta] = useState({
    osReducedMotion: false,
    isSoftwareRenderer: false,
    webglFailed: false,
    engine: 'WebGL2',
  })
  const [scrubberMeta, setScrubberMeta] = useState({
    active: false,
    loadedFrames: 0,
    totalFrames: 0,
    setupHint: '',
  })
  const [fxTooltipOpen, setFxTooltipOpen] = useState(false)
  const [health, setHealth] = useState(null)
  const [authState, setAuthState] = useState({
    mode: 'demo',
    hasSupabaseConfig: false,
    isAuthenticated: false,
    isGuestDemo: true,
    userEmail: null,
    userId: null,
  })
  const [rawProfiles, setRawProfiles] = useState([])
  const [rawProjects, setRawProjects] = useState([])
  const [activeStudent, setActiveStudent] = useState(null)
  const [authToken, setAuthToken] = useState(null)
  const [activeProjectId, setActiveProjectId] = useState('')
  const [activeWarRoomProjectId, setActiveWarRoomProjectId] = useState('')
  const [matches, setMatches] = useState([])
  const [pendingInvites, setPendingInvites] = useState([])
  const [roadmap, setRoadmap] = useState(null)

  const [warRoomMessages, setWarRoomMessages] = useState([])
  const [sprintTasks, setSprintTasks] = useState([])
  const [warRoomPolls, setWarRoomPolls] = useState([])
  const [typingTeammate, setTypingTeammate] = useState('')

  const [inviteTargetMatch, setInviteTargetMatch] = useState(null)
  const [sendingInvite, setSendingInvite] = useState(false)
  const [shareProject, setShareProject] = useState(null)
  const [authModalOpen, setAuthModalOpen] = useState(false)

  const [booting, setBooting] = useState(true)
  const [savingProfile, setSavingProfile] = useState(false)
  const [creatingProject, setCreatingProject] = useState(false)
  const [joiningProjectId, setJoiningProjectId] = useState(null)
  const [loadingMatches, setLoadingMatches] = useState(false)
  const [addingStudentId, setAddingStudentId] = useState(null)
  const [generatingRoadmap, setGeneratingRoadmap] = useState(false)
  const [errorBanner, setErrorBanner] = useState('')
  const [toastMessage, setToastMessage] = useState('')

  const profiles = useMemo(() => rawProfiles.map(normalizeProfile), [rawProfiles])

  const profileMap = useMemo(() => {
    const map = new Map()
    for (const p of profiles) {
      if (p?.id) map.set(p.id, p)
    }
    return map
  }, [profiles])

  const projects = useMemo(
    () => rawProjects.map((p) => normalizeProject(p, profileMap)),
    [rawProjects, profileMap]
  )

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) || projects[0] || null,
    [projects, activeProjectId]
  )

  const joinedProjects = useMemo(() => {
    if (!activeStudent?.id) return []
    return projects.filter(
      (p) =>
        p.squad_member_ids.includes(activeStudent.id) ||
        p.owner_id === activeStudent.id
    )
  }, [projects, activeStudent?.id])

  const activeWarRoomProject = useMemo(
    () =>
      joinedProjects.find((p) => p.id === activeWarRoomProjectId) ||
      joinedProjects[0] ||
      null,
    [joinedProjects, activeWarRoomProjectId]
  )

  useEffect(() => {
    activeWarRoomProjectIdRef.current = activeWarRoomProject?.id || ''
    const roomId = activeWarRoomProject?.id
    if (roomId && (pendingRepliesByRoomRef.current.get(roomId) || 0) > 0) {
      setTypingTeammate(typingLabelByRoomRef.current.get(roomId) || 'Teammate is typing...')
    } else {
      setTypingTeammate('')
    }
  }, [activeWarRoomProject?.id])

  useEffect(() => {
    activeStudentRef.current = activeStudent
  }, [activeStudent])

  useEffect(() => {
    profilesRef.current = profiles
  }, [profiles])

  useEffect(() => {
    const timers = replyTimersRef.current
    const pendingMap = pendingRepliesByRoomRef.current
    const labelsMap = typingLabelByRoomRef.current
    return () => {
      timers.forEach((timerId) => clearTimeout(timerId))
      timers.clear()
      pendingMap.clear()
      labelsMap.clear()
    }
  }, [])

  const showToast = useCallback((msg) => {
    setToastMessage(msg)
  }, [])

  useEffect(() => {
    if (!toastMessage) return
    const t = setTimeout(() => setToastMessage(''), 3400)
    return () => clearTimeout(t)
  }, [toastMessage])

  const scrollTo = useCallback((selector) => {
    const target = document.querySelector(selector)
    if (!target) return
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, { offset: -70, duration: 0.72 })
    } else {
      target.scrollIntoView({ behavior: 'smooth' })
    }
  }, [])

  // Initialize Single-Loop Lenis + GSAP ScrollTrigger Choreography
  useEffect(() => {
    const lenis = new Lenis({
      lerp: 0.14,
      smoothWheel: true,
      wheelMultiplier: 1.0,
      syncTouch: false,
    })
    lenisRef.current = lenis

    const syncBiome = (progress) => {
      const next = getActiveBiome(progress)
      if (activeBiomeRef.current !== next) {
        activeBiomeRef.current = next
        rootRef.current?.setAttribute('data-biome', next)
      }
    }

    let targetVelLag = 0
    let currentVelLag = 0
    let lastSpySection = 'hero'
    let spyTick = 0
    const sectionIds = ['hero', 'story', 'profile', 'projects', 'matcher', 'roadmap', 'warroom']

    const updateActiveSectionFromViewport = () => {
      const probeY = window.innerHeight * 0.42
      let matched = lastSpySection
      for (let i = 0; i < sectionIds.length; i += 1) {
        const el = document.getElementById(sectionIds[i])
        if (!el) continue
        const rect = el.getBoundingClientRect()
        if (rect.top <= probeY && rect.bottom >= probeY * 0.5) {
          matched = sectionIds[i]
        }
      }
      if (matched !== lastSpySection) {
        lastSpySection = matched
        window.dispatchEvent(new CustomEvent('tf:section', { detail: matched }))
      }
    }

    const onLenisScroll = (ev) => {
      ScrollTrigger.update()
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
      const prog =
        typeof lenis.progress === 'number'
          ? Math.max(0, Math.min(1, lenis.progress))
          : Math.max(0, Math.min(1, window.scrollY / maxScroll))
      scrollProgressRef.current = prog
      syncBiome(prog)

      const rawVel = typeof ev?.velocity === 'number' ? ev.velocity : 0
      spyTick += 1
      if (spyTick % 4 === 0 || Math.abs(rawVel) < 0.25) {
        updateActiveSectionFromViewport()
      }

      scrollVelocityRef.current = Math.max(-1, Math.min(1, rawVel / 18))
      targetVelLag = Math.max(-10, Math.min(10, -rawVel * 0.42))
    }
    lenis.on('scroll', onLenisScroll)

    const onTick = (time) => {
      // Single unified RAF loop syncing Lenis & ScrollTrigger with zero tween churn
      lenis.raf(time * 1000)
      scrollVelocityRef.current *= 0.92
      targetVelLag *= 0.88
      currentVelLag += (targetVelLag - currentVelLag) * 0.16
      if (rootRef.current) {
        const rounded = Math.abs(currentVelLag) < 0.04 ? 0 : Number(currentVelLag.toFixed(2))
        rootRef.current.style.setProperty('--scroll-vel-y', `${rounded}px`)
      }
    }
    gsap.ticker.add(onTick)
    gsap.ticker.lagSmoothing(0)

    let fontsDisposed = false
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!fontsDisposed) ScrollTrigger.refresh()
      })
    }

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: rootRef.current,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => {
          scrollProgressRef.current = self.progress
          syncBiome(self.progress)
        },
      })

      // Hero masked line-by-line headline + staggered entrance
      gsap.from('.hero-line', {
        yPercent: 108,
        duration: 1.0,
        stagger: 0.14,
        ease: 'power4.out',
      })
      gsap.from('.hero-fade', {
        opacity: 0,
        y: 18,
        duration: 0.72,
        stagger: 0.08,
        delay: 0.16,
        ease: 'power3.out',
      })

      // Section 00 ("The Mycelium Connection") 3-phase timeline helper
      const buildStoryTimeline = (scrollTriggerConfig) => {
        const tl = gsap.timeline({ scrollTrigger: scrollTriggerConfig })
        gsap.set('.story-step-1', {
          opacity: 1,
          borderColor: 'rgba(229, 169, 60, 0.7)',
        })
        gsap.set(['.story-step-2', '.story-step-3'], {
          opacity: 0.52,
        })
        gsap.set('.mycelium-isolated-node', {
          opacity: 0.9,
          scale: 0.97,
          transformOrigin: 'center center',
        })
        gsap.set('.mycelium-engine-core', {
          opacity: 0.42,
          scale: 0.9,
          transformOrigin: 'center center',
        })
        gsap.set('.mycelium-bloom-node', {
          opacity: 0.22,
          scale: 0.82,
          transformOrigin: 'center center',
        })
        gsap.set('.mycelium-bloom-ring', {
          opacity: 0,
          scale: 0.55,
          transformOrigin: 'center center',
        })

        // Phase 1 (0 - 33%): Isolated Nodes active
        tl.to(
          '.mycelium-isolated-node',
          { opacity: 1, scale: 1, duration: 0.18, stagger: 0.04, ease: 'power2.out' },
          0
        )
        tl.to(
          '.story-step-1',
          {
            opacity: 1,
            borderColor: 'rgba(229, 169, 60, 0.75)',
            boxShadow: '0 0 22px rgba(229, 169, 60, 0.18)',
            duration: 0.2,
          },
          0
        )

        // Phase 2 (34 - 66%): Draw Mycelium Tendrils & illuminate Nexus Core
        tl.to(
          '.story-step-1',
          { opacity: 0.58, borderColor: 'rgba(163, 196, 174, 0.18)', boxShadow: 'none', duration: 0.15 },
          0.32
        )
        tl.to(
          '.story-step-2',
          {
            opacity: 1,
            borderColor: 'rgba(45, 212, 191, 0.75)',
            boxShadow: '0 0 22px rgba(45, 212, 191, 0.18)',
            duration: 0.18,
          },
          0.33
        )
        tl.to(
          '.mycelium-tendril-path',
          { strokeDashoffset: 0, duration: 0.44, stagger: 0.025, ease: 'none' },
          0.24
        )
        tl.to(
          '.mycelium-engine-core',
          { opacity: 1, scale: 1, duration: 0.24, ease: 'power2.out' },
          0.34
        )

        // Phase 3 (67 - 100%): Full Squad Ecosystem Bloom & counter 0 -> 96
        tl.to(
          '.story-step-2',
          { opacity: 0.65, borderColor: 'rgba(163, 196, 174, 0.18)', boxShadow: 'none', duration: 0.15 },
          0.66
        )
        tl.to(
          '.story-step-3',
          {
            opacity: 1,
            borderColor: 'rgba(74, 222, 128, 0.75)',
            boxShadow: '0 0 24px rgba(74, 222, 128, 0.2)',
            duration: 0.2,
          },
          0.67
        )
        tl.to(
          '.mycelium-bloom-ring',
          { opacity: 1, scale: 1, duration: 0.24, stagger: 0.035, ease: 'back.out(1.6)' },
          0.66
        )
        tl.to(
          '.mycelium-bloom-node',
          { opacity: 1, scale: 1, duration: 0.24, stagger: 0.035, ease: 'power2.out' },
          0.68
        )

        const counterObj = { val: 0 }
        tl.to(
          counterObj,
          {
            val: 96,
            duration: 0.95,
            ease: 'none',
            onUpdate: () => {
              const el = document.querySelector('.story-counter')
              if (el) el.textContent = String(Math.round(counterObj.val))
            },
          },
          0
        )

        tl.fromTo(
          '.story-arc-card',
          { opacity: 0.65, y: 18, rotateY: -8 },
          { opacity: 1, y: 0, rotateY: 0, stagger: 0.12, duration: 0.45, ease: 'power2.out' },
          0.2
        )

        // Ensure normalized timeline spans 0 -> 1 cleanly
        tl.to({}, { duration: 0.02 }, 0.98)
        return tl
      }

      // Desktop-only heavy motion gate (>= 769px): pin timelines & reveals handled below via motionMode + matchMedia
      const mm = gsap.matchMedia()
      mm.add('(max-width: 768px)', () => {
        gsap.set('.blind-strip-inner', { scale: 1 })
        gsap.set('.word-fill-token', { opacity: 1 })
        gsap.set('.stack-card-item', { scale: 1, opacity: 1, rotateX: 0 })
        buildStoryTimeline({
          trigger: '.story-pin-section',
          start: 'top 78%',
          end: 'bottom 28%',
          pin: false,
          scrub: 1,
        })
      })

      // Staggered section headers & cards (safe from visible state, never stuck at opacity 0)
      gsap.utils.toArray('.reveal-header').forEach((header) => {
        gsap.fromTo(
          header,
          { y: 18, opacity: 0.78 },
          {
            y: 0,
            opacity: 1,
            duration: 0.55,
            ease: 'power2.out',
            immediateRender: false,
            scrollTrigger: {
              trigger: header,
              start: 'top 90%',
              once: true,
            },
          }
        )
      })

      ScrollTrigger.batch('.reveal-card', {
        start: 'top 92%',
        once: true,
        onEnter: (batch) => {
          gsap.fromTo(
            batch,
            { y: 16, opacity: 0.85 },
            {
              y: 0,
              opacity: 1,
              duration: 0.48,
              stagger: 0.06,
              ease: 'power2.out',
              immediateRender: false,
              overwrite: 'auto',
            }
          )
        },
      })

      // Initial section sync (live updates handled in onLenisScroll via getBoundingClientRect)
      updateActiveSectionFromViewport()
    }, rootRef)

    return () => {
      fontsDisposed = true
      ctx.revert()
      gsap.ticker.remove(onTick)
      lenis.off('scroll', onLenisScroll)
      lenis.destroy()
      lenisRef.current = null
    }
  }, [])

  const refreshCoreData = useCallback(async () => {
    const core = await dataService.loadCore()
    setHealth(core.health)
    const profList = core.profiles || []
    const projList = core.projects || []
    setRawProfiles(profList)
    setRawProjects(projList)

    setActiveProjectId((prev) => {
      if (prev && projList.some((p) => (p.id || p.project_id) === prev)) return prev
      return projList[0]?.id || projList[0]?.project_id || ''
    })
  }, [])

  const bootstrap = useCallback(async () => {
    setBooting(true)
    setErrorBanner('')
    try {
      const auth = await getAuthState()
      setAuthState(auth)
      await refreshCoreData()
      const demo = await dataService.demoLogin()
      if (demo?.student) {
        setActiveStudent(normalizeProfile(demo.student))
        setAuthToken(demo.token || null)
      }
    } catch (err) {
      setErrorBanner(err.message || 'Failed to initialize TeamForge workspace.')
    } finally {
      setBooting(false)
    }
  }, [refreshCoreData])

  useEffect(() => {
    bootstrap()
    const unsub = subscribeAuthChanges((nextAuth) => {
      setAuthState(nextAuth)
      void refreshCoreData()
    })
    return unsub
  }, [bootstrap, refreshCoreData])

  useEffect(() => {
    if (!booting) {
      const id = requestAnimationFrame(() => ScrollTrigger.refresh())
      return () => cancelAnimationFrame(id)
    }
  }, [booting, projects.length, matches.length, roadmap, joinedProjects.length])

  // Reactive Desktop Pinned Choreography + Horizontal Snap + 3D Card Stack
  // Controlled cleanly by `motionMode` ('full' vs 'calm') & async `projects.length`
  useEffect(() => {
    if (booting || !rootRef.current) return undefined

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia()

      mm.add('(min-width: 769px)', () => {
        if (motionMode === 'calm') {
          gsap.set('.blind-strip-inner', { scale: 1 })
          gsap.set('.word-fill-token', { opacity: 1 })
          gsap.set('.stack-card-item', { scale: 1, opacity: 1, rotateX: 0, z: 0 })
          gsap.set('.horizontal-track', { x: 0 })
          gsap.set('.hero-parallax-card', { y: 0 })
          return
        }

        gsap.to('.hero-parallax-card', {
          y: -36,
          ease: 'none',
          scrollTrigger: {
            trigger: '#hero',
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        })

        // Sliding strip-mask blinds transitions scaling 1.25 -> 1.0
        gsap.utils.toArray('.biome-blinds-section').forEach((blindsEl) => {
          const strips = blindsEl.querySelectorAll('.blind-strip-inner')
          if (!strips.length) return
          gsap.fromTo(
            strips,
            { scale: 1.25 },
            {
              scale: 1.0,
              stagger: 0.05,
              ease: 'none',
              scrollTrigger: {
                trigger: blindsEl,
                start: 'top 95%',
                end: 'bottom 20%',
                scrub: 1,
              },
            }
          )
        })

        // Scrubbed Word-by-Word Ink Fill
        gsap.utils.toArray('.word-fill-group').forEach((group) => {
          const tokens = group.querySelectorAll('.word-fill-token')
          if (!tokens.length) return
          gsap.fromTo(
            tokens,
            { opacity: 0.36 },
            {
              opacity: 1,
              stagger: 0.06,
              ease: 'none',
              scrollTrigger: {
                trigger: group,
                start: 'top 88%',
                end: 'top 46%',
                scrub: 1,
              },
            }
          )
        })

        // Masked line-by-line heading reveals
        gsap.utils.toArray('.reveal-line').forEach((line) => {
          gsap.fromTo(
            line,
            { yPercent: 105 },
            {
              yPercent: 0,
              duration: 0.85,
              ease: 'power4.out',
              immediateRender: false,
              scrollTrigger: {
                trigger: line,
                start: 'top 92%',
                once: true,
              },
            }
          )
        })

        // Pinned scrubbed Section 00 Story transformation (single clean signature pin)
        const storyPinTl = gsap.timeline({
          scrollTrigger: {
            trigger: '.story-pin-section',
            start: 'top top',
            end: '+=640',
            pin: true,
            scrub: 0.75,
            anticipatePin: 1,
          },
        })
        gsap.set('.story-step-1', { opacity: 1, borderColor: 'rgba(229, 169, 60, 0.7)' })
        gsap.set(['.story-step-2', '.story-step-3'], { opacity: 0.52 })
        gsap.set('.mycelium-isolated-node', { opacity: 0.9, scale: 0.97, transformOrigin: 'center center' })
        gsap.set('.mycelium-engine-core', { opacity: 0.35, scale: 0.92, transformOrigin: 'center center' })
        gsap.set(['.mycelium-bloom-node', '.mycelium-bloom-ring'], {
          opacity: 0.2,
          scale: 0.86,
          transformOrigin: 'center center',
        })
        gsap.set('.mycelium-tendril-path', { strokeDashoffset: 1, opacity: 0.22 })

        storyPinTl
          .to('.story-step-1', { opacity: 0.65, borderColor: 'rgba(163, 196, 174, 0.18)', duration: 0.15 }, 0.32)
          .to('.story-step-2', { opacity: 1, borderColor: 'rgba(45, 212, 191, 0.75)', duration: 0.2 }, 0.33)
          .to('.mycelium-engine-core', { opacity: 1, scale: 1.05, duration: 0.22, ease: 'power2.out' }, 0.33)
          .to('.mycelium-tendril-path', { strokeDashoffset: 0, opacity: 1, stagger: 0.04, duration: 0.45, ease: 'none' }, 0.25)
          .to('.story-step-2', { opacity: 0.65, borderColor: 'rgba(163, 196, 174, 0.18)', duration: 0.15 }, 0.66)
          .to('.story-step-3', { opacity: 1, borderColor: 'rgba(74, 222, 128, 0.75)', duration: 0.2 }, 0.67)
          .to('.mycelium-bloom-ring', { opacity: 1, scale: 1, duration: 0.24, stagger: 0.035, ease: 'back.out(1.6)' }, 0.66)
          .to('.mycelium-bloom-node', { opacity: 1, scale: 1, duration: 0.24, stagger: 0.035, ease: 'power2.out' }, 0.68)

        const counterObj = { val: 0 }
        storyPinTl.to(
          counterObj,
          {
            val: 96,
            duration: 0.95,
            ease: 'none',
            onUpdate: () => {
              const el = document.querySelector('.story-counter')
              if (el) el.textContent = String(Math.round(counterObj.val))
            },
          },
          0
        )
        storyPinTl.to({}, { duration: 0.02 }, 0.98)

        // Lightweight perspective depth fade on stack cards without blocking vertical scroll pins
        const stackCards = gsap.utils.toArray('.stack-card-item')
        stackCards.forEach((card) => {
          gsap.fromTo(
            card,
            { y: 18, opacity: 0.85, rotateX: 3, transformPerspective: 1200 },
            {
              y: 0,
              opacity: 1,
              rotateX: 0,
              duration: 0.45,
              ease: 'power2.out',
              immediateRender: false,
              scrollTrigger: {
                trigger: card,
                start: 'top 86%',
                once: true,
              },
            }
          )
        })

        // Fluid horizontal scroll showcase without aggressive wheel-fighting snap
        const showcasePin = document.querySelector('.horizontal-showcase-pin')
        const showcaseTrack = showcasePin?.querySelector('.horizontal-track')
        if (showcasePin && showcaseTrack && projects.length > 0) {
          const slides = showcaseTrack.querySelectorAll('.horizontal-slide')
          if (slides.length > 1) {
            gsap.to(showcaseTrack, {
              x: () => {
                const parentW = showcaseTrack.parentElement?.clientWidth || showcasePin.clientWidth
                return -Math.max(0, showcaseTrack.scrollWidth - parentW)
              },
              ease: 'none',
              scrollTrigger: {
                trigger: showcasePin,
                start: 'top 14%',
                end: () => {
                  const parentW = showcaseTrack.parentElement?.clientWidth || showcasePin.clientWidth
                  return `+=${Math.max(360, (showcaseTrack.scrollWidth - parentW) * 0.72)}`
                },
                pin: true,
                scrub: 0.85,
                anticipatePin: 1,
                invalidateOnRefresh: true,
              },
            })
          }
        }
      })
    }, rootRef)

    const refreshId = requestAnimationFrame(() => ScrollTrigger.refresh())
    return () => {
      cancelAnimationFrame(refreshId)
      ctx.revert()
    }
  }, [booting, motionMode, projects.length])

  const handleToggleMotionMode = useCallback(() => {
    setMotionMode((prev) => {
      const next = prev === 'full' ? 'calm' : 'full'
      try {
        window.localStorage.setItem('tf_motion_mode_v2', next)
      } catch {
        // ignore storage errors
      }
      requestAnimationFrame(() => {
        gsap.matchMediaRefresh()
        ScrollTrigger.refresh()
      })
      return next
    })
  }, [])

  const handleToggleNatureFx = useCallback(() => {
    setNatureFx((prev) => {
      const next = prev === 'high' ? 'lite' : 'high'
      try {
        window.localStorage.setItem('tf_fx_quality_v2', next)
      } catch {
        // ignore storage errors
      }
      return next
    })
  }, [])

  const handleGridToggle = useCallback(() => {
    requestAnimationFrame(() => ScrollTrigger.refresh())
  }, [])

  const fetchMatchesForProject = useCallback(
    async (project) => {
      const target =
        typeof project === 'string'
          ? projects.find((p) => p.id === project)
          : project
      if (!target?.id) return
      setLoadingMatches(true)
      try {
        const list = await dataService.getMatches(target, profiles)
        setMatches(list.map((m) => normalizeMatch(m, profileMap)))
        const invites = await dataService.getInvites(target.id)
        setPendingInvites(invites)
      } catch (err) {
        setErrorBanner(err.message || 'Failed to load smart skill matches.')
      } finally {
        setLoadingMatches(false)
      }
    },
    [projects, profiles, profileMap]
  )

  const syncWarRoomData = useCallback(
    async (project, nextRoadmap = roadmap) => {
      if (!project?.id) {
        setWarRoomMessages([])
        setSprintTasks([])
        setWarRoomPolls([])
        return
      }
      const targetId = project.id
      const [msgs, tasks, polls] = await Promise.all([
        dataService.getMessages(project, profiles),
        dataService.getSprintTasks(project, profiles, nextRoadmap),
        dataService.getPolls(project),
      ])
      if (activeWarRoomProjectIdRef.current !== targetId) return
      setWarRoomMessages(msgs)
      setSprintTasks(tasks)
      setWarRoomPolls(polls)
    },
    [profiles, roadmap]
  )

  useEffect(() => {
    if (activeProject?.id) {
      void fetchMatchesForProject(activeProject)
    }
  }, [activeProject?.id, profiles.length])

  useEffect(() => {
    void syncWarRoomData(activeWarRoomProject, roadmap)
  }, [activeWarRoomProject?.id, profiles.length])

  useEffect(() => {
    if (!activeWarRoomProject?.id) return
    const subscribedProject = activeWarRoomProject
    const subscribedId = subscribedProject.id
    const unsub = dataService.subscribeWarRoom(subscribedId, {
      onMessage: async () => {
        const msgs = await dataService.getMessages(subscribedProject, profiles)
        if (activeWarRoomProjectIdRef.current === subscribedId) {
          setWarRoomMessages(msgs)
        }
      },
      onTask: async () => {
        const tasks = await dataService.getSprintTasks(subscribedProject, profiles, roadmap)
        if (activeWarRoomProjectIdRef.current === subscribedId) {
          setSprintTasks(tasks)
        }
      },
      onPoll: async () => {
        const polls = await dataService.getPolls(subscribedProject)
        if (activeWarRoomProjectIdRef.current === subscribedId) {
          setWarRoomPolls(polls)
        }
      },
    })
    return unsub
  }, [activeWarRoomProject, profiles, roadmap])

  const handleProfileDraftChange = useCallback((patch) => {
    const current = activeStudentRef.current
    if (!current) return
    const nextStudent = normalizeProfile({ ...current, ...patch })
    activeStudentRef.current = nextStudent
    setActiveStudent(nextStudent)
    setRawProfiles((prevList) => {
      const idx = prevList.findIndex((p) => (p.id || p.student_id) === nextStudent.id)
      if (idx === -1) return prevList
      const copy = [...prevList]
      copy[idx] = { ...copy[idx], ...patch, id: nextStudent.id }
      return copy
    })
  }, [])

  const handleSaveProfile = async (payload) => {
    setSavingProfile(true)
    setErrorBanner('')
    try {
      const payloadWithId =
        activeStudentRef.current?.id && !payload.id
          ? { ...payload, id: activeStudentRef.current.id }
          : payload
      const saved = await dataService.saveProfile(payloadWithId, authToken)
      const normalized = normalizeProfile(saved)
      activeStudentRef.current = normalized
      setActiveStudent(normalized)
      setRawProfiles((prevList) => {
        const idx = prevList.findIndex((p) => (p.id || p.student_id) === normalized.id)
        if (idx === -1) return [normalized, ...prevList]
        const copy = [...prevList]
        copy[idx] = normalized
        return copy
      })
      const login = await dataService.demoLogin(normalized.id)
      if (login?.token) setAuthToken(login.token)
      await refreshCoreData()
      showToast(`Builder dossier saved for ${normalized.name} (${normalized.roles.join(' + ')})`)
      return normalized
    } catch (err) {
      setErrorBanner(err.message || 'Failed to save builder profile.')
      return null
    } finally {
      setSavingProfile(false)
    }
  }

  const handleCreateProject = async (payload) => {
    setCreatingProject(true)
    setErrorBanner('')
    try {
      const created = await dataService.createProject(payload, authToken)
      const normalized = normalizeProject(created, profileMap)
      await refreshCoreData()
      setActiveProjectId(normalized.id)
      setActiveWarRoomProjectId(normalized.id)
      setRoadmap(null)
      showToast(`Published project brief: ${normalized.title}`)
      return normalized
    } catch (err) {
      setErrorBanner(err.message || 'Failed to create project brief.')
      return null
    } finally {
      setCreatingProject(false)
    }
  }

  const handleJoinProject = async (projectId) => {
    if (!activeStudent?.id) {
      setErrorBanner('Save your builder dossier first so you can join a squad.')
      scrollTo('#profile')
      return
    }
    setJoiningProjectId(projectId)
    setErrorBanner('')
    try {
      await dataService.joinProject(projectId, activeStudent.id, authToken)
      await refreshCoreData()
      setActiveProjectId(projectId)
      setActiveWarRoomProjectId(projectId)
      showToast(`${activeStudent.name} joined the squad`)
    } catch (err) {
      setErrorBanner(err.message || 'Could not join project squad.')
    } finally {
      setJoiningProjectId(null)
    }
  }

  const handleSendInvite = async (candidateId, roleSlot, pitch) => {
    if (!activeProject?.id) return
    setSendingInvite(true)
    try {
      await dataService.sendInvite(
        activeProject.id,
        candidateId,
        roleSlot,
        pitch,
        activeStudent?.id
      )
      const invites = await dataService.getInvites(activeProject.id)
      setPendingInvites(invites)
      const candidate = profileMap.get(candidateId)
      setInviteTargetMatch(null)
      showToast(`Pending 2-way invite sent to ${candidate?.name || 'builder'} for ${roleSlot}`)
    } catch (err) {
      setErrorBanner(err.message || 'Failed to send invite.')
    } finally {
      setSendingInvite(false)
    }
  }

  const handleInstantAddToSquad = async (studentId, roleSlot) => {
    if (!activeProject?.id) return
    setAddingStudentId(studentId)
    try {
      await dataService.joinProject(activeProject.id, studentId, authToken, roleSlot)
      await refreshCoreData()
      setInviteTargetMatch(null)
      const added = profileMap.get(studentId)
      showToast(`Added ${added?.name || 'builder'} to ${activeProject.title}`)
    } catch (err) {
      setErrorBanner(err.message || 'Failed to add teammate to squad.')
    } finally {
      setAddingStudentId(null)
    }
  }

  const handleGenerateRoadmap = async (project) => {
    const targetProject = project || activeProject
    if (!targetProject?.id) return
    setGeneratingRoadmap(true)
    setErrorBanner('')
    try {
      const res = await dataService.generateRoadmap(targetProject, profiles, authToken)
      setRoadmap(res)
      const syncedTasks = await dataService.getSprintTasks(targetProject, profiles, res)
      if (
        activeWarRoomProjectIdRef.current === targetProject.id ||
        (!activeWarRoomProjectIdRef.current && activeWarRoomProject?.id === targetProject.id)
      ) {
        setSprintTasks(syncedTasks)
      }
      showToast('3-day sprint roadmap generated & synced to 05 War Room')
    } catch (err) {
      setErrorBanner(err.message || 'Failed to generate AI roadmap.')
    } finally {
      setGeneratingRoadmap(false)
    }
  }

  const handleSendWarRoomMessage = async ({ squad_id, channel, body, quoted_task }) => {
    const targetProject =
      joinedProjects.find((p) => p.id === squad_id) || activeWarRoomProject
    if (!targetProject) return

    const originSquadId = targetProject.id || squad_id
    const sender = activeStudentRef.current || profilesRef.current[0]
    const stateAbbr =
      sender?.state === 'Maharashtra' ? 'MH' : sender?.state?.slice(0, 2).toUpperCase() || 'IN'
    await dataService.postMessage({
      squad_id: originSquadId,
      channel,
      sender_id: sender?.id || 'guest',
      sender_name: sender?.name || 'Builder',
      sender_role: sender?.roles?.[0] || sender?.primary_role || 'Builder',
      sender_city: `${sender?.city || 'Pune'}, ${stateAbbr}`,
      quoted_task,
      body,
    })

    if (activeWarRoomProjectIdRef.current === originSquadId) {
      const refreshed = await dataService.getMessages(targetProject, profilesRef.current)
      if (activeWarRoomProjectIdRef.current === originSquadId) {
        setWarRoomMessages(refreshed)
      }
    }

    if (authState?.mode !== 'supabase') {
      const mate =
        targetProject.squad_members.find(
          (m) => m.id !== sender?.id && m.name.toLowerCase() !== sender?.name?.toLowerCase()
        ) ||
        profilesRef.current.find(
          (p) => p.id !== sender?.id && p.name.toLowerCase() !== sender?.name?.toLowerCase()
        )
      if (mate) {
        const mateAbbr =
          mate.state === 'Maharashtra' ? 'MH' : mate.state?.slice(0, 2).toUpperCase() || 'IN'
        const mateRole = mate.roles?.[0] || mate.primary_role || 'Teammate'
        let replyText = `Sounds solid, ${sender?.name?.split(' ')[0] || 'team'}! I'm synced from ${mate.city || 'Pune'} on my ${mateRole} slice — keeping the ${targetProject.title.split('—')[0].trim()} board updated.`
        if (channel === '#links') {
          replyText = `Pinned & verified on my end! Pulling latest repo/Figma links now so our ${mateRole} build stays aligned.`
        } else if (channel === '#plan-discussion' || /plan|roadmap|task|api|poll|stack|deploy/i.test(body)) {
          replyText = `On it — picking up that ${mateRole} task from the 3-day sprint plan now and voting in #plan-discussion.`
        } else if (quoted_task) {
          replyText = `Got the update on "${quoted_task}" — moving my subtask to In Progress next.`
        }

        const nextPending = (pendingRepliesByRoomRef.current.get(originSquadId) || 0) + 1
        pendingRepliesByRoomRef.current.set(originSquadId, nextPending)
        const typingLabel = `${mate.name} is typing...`
        typingLabelByRoomRef.current.set(originSquadId, typingLabel)
        if (activeWarRoomProjectIdRef.current === originSquadId) {
          setTypingTeammate(typingLabel)
        }

        const timerId = window.setTimeout(async () => {
          replyTimersRef.current.delete(timerId)
          await dataService.postMessage({
            squad_id: originSquadId,
            channel,
            sender_id: mate.id,
            sender_name: mate.name,
            sender_role: mateRole,
            sender_city: `${mate.city || 'Nagpur'}, ${mateAbbr}`,
            body: replyText,
          })

          const remaining = Math.max(
            0,
            (pendingRepliesByRoomRef.current.get(originSquadId) || 1) - 1
          )
          if (remaining === 0) {
            pendingRepliesByRoomRef.current.delete(originSquadId)
            typingLabelByRoomRef.current.delete(originSquadId)
          } else {
            pendingRepliesByRoomRef.current.set(originSquadId, remaining)
          }

          if (activeWarRoomProjectIdRef.current === originSquadId) {
            if (remaining === 0) {
              setTypingTeammate('')
            }
            const nextMsgs = await dataService.getMessages(targetProject, profilesRef.current)
            if (activeWarRoomProjectIdRef.current === originSquadId) {
              setWarRoomMessages(nextMsgs)
            }
          }
        }, 1500)

        replyTimersRef.current.add(timerId)
      }
    }
  }

  const handleUpdateSprintTask = async (taskId, patch) => {
    const targetId = activeWarRoomProject?.id
    if (!targetId) return
    const updated = await dataService.updateSprintTask(targetId, taskId, patch)
    if (activeWarRoomProjectIdRef.current === targetId) {
      setSprintTasks(updated)
    }
  }

  const handleCreatePoll = async (channel, question, options) => {
    const targetProject = activeWarRoomProject
    if (!targetProject?.id) return
    await dataService.createPoll(
      targetProject.id,
      channel,
      question,
      options,
      activeStudent?.name || 'Squad Lead'
    )
    const next = await dataService.getPolls(targetProject)
    if (activeWarRoomProjectIdRef.current === targetProject.id) {
      setWarRoomPolls(next)
    }
    showToast('Quick Poll posted in #plan-discussion')
  }

  const handleVotePoll = async (pollId, optionId) => {
    const targetProject = activeWarRoomProject
    if (!targetProject?.id) return
    const voterId = activeStudent?.id || 'guest-builder'
    const next = await dataService.votePoll(targetProject.id, pollId, optionId, voterId)
    if (activeWarRoomProjectIdRef.current === targetProject.id) {
      setWarRoomPolls(next)
    }
  }

  return (
    <div
      ref={rootRef}
      data-biome="meadow"
      data-motion={motionMode}
      className="organic-atmosphere min-h-screen flex flex-col bg-transparent text-[var(--kit-fg)] overflow-x-clip"
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-4 focus:z-[60] px-4 py-2 rounded-full bg-[var(--kit-accent)] text-[var(--kit-accent-fg)] font-mono-code text-xs font-semibold shadow-xl"
      >
        Skip to workspace
      </a>

      {!scrubberMeta.active && (
        <NatureWorldCanvas
          scrollProgressRef={scrollProgressRef}
          scrollVelocityRef={scrollVelocityRef}
          quality={natureFx}
          motionMode={motionMode}
          onStatusMeta={setCanvasMeta}
        />
      )}

      <ScrollSequenceScrubber
        scrollProgressRef={scrollProgressRef}
        scrollVelocityRef={scrollVelocityRef}
        motionMode={motionMode}
        onStatusMeta={setScrubberMeta}
      />

      <TopMasthead
        health={health}
        authState={authState}
        activeStudent={activeStudent}
        onOpenAuth={() => setAuthModalOpen(true)}
        onScrollTo={scrollTo}
      />

      {errorBanner && (
        <div className="fixed top-20 inset-x-0 z-40 px-4">
          <div
            role="alert"
            className="max-w-[1360px] mx-auto px-4 py-3 rounded-[var(--kit-radius-sm)] bg-rose-950/95 border border-rose-500 text-white flex flex-wrap items-center justify-between gap-3 shadow-2xl"
          >
            <div className="flex items-center gap-2 text-sm">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{errorBanner}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={bootstrap}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-rose-600 text-white text-xs font-mono-code cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Retry</span>
              </button>
              <button
                type="button"
                onClick={() => setErrorBanner('')}
                aria-label="Dismiss error"
                className="p-1 text-rose-200 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      <main id="main-content" className="flex-1 relative z-10">
        <HeroScene
          activeStudent={activeStudent}
          projectsCount={projects.length}
          profilesCount={profiles.length}
          authState={authState}
          onOpenAuth={() => setAuthModalOpen(true)}
          onScrollTo={scrollTo}
        />

        <BiomeBlindsTransition
          id="blinds-meadow-forest"
          variant="meadow-forest"
          label="BIOME 01 → 02 // SUNLIT CANOPY TO MISTY FOREST"
        />

        <StoryMorphSection />

        <BiomeBreatherScene
          id="breather-meadow"
          eyebrow="BIOME 01 // SUNLIT MEADOW"
          headline="Step Into the Canopy"
          accentWords={['Canopy']}
          subtitle="Complementary craft converges across the lawn—leaving noisy group chats behind."
        />

        <ProfileStage
          activeStudent={activeStudent}
          profilesCount={profiles.length}
          onDraftChange={handleProfileDraftChange}
          onSaveProfile={handleSaveProfile}
          onGoToBoard={() => scrollTo('#projects')}
          saving={savingProfile}
        />

        <ProjectBoardStage
          projects={projects}
          activeStudent={activeStudent}
          activeProjectId={activeProject?.id || ''}
          joiningProjectId={joiningProjectId}
          creatingProject={creatingProject}
          onSelectProject={(id) => {
            setActiveProjectId(id)
            setRoadmap(null)
          }}
          onJoinProject={handleJoinProject}
          onCreateProject={handleCreateProject}
          onGridToggle={handleGridToggle}
        />

        <BiomeBreatherScene
          id="breather-forest"
          eyebrow="BIOME 02 // MISTY LIVING FOREST"
          headline="Through the Misty Grove"
          accentWords={['Misty', 'Grove']}
          subtitle="Proximity signals and live skill coverage converge beneath the forest canopy."
        />

        <BiomeBlindsTransition
          id="blinds-forest-ocean"
          variant="forest-ocean"
          label="BIOME 02 → 03 // DEEP FOREST TO COASTAL OCEAN"
        />

        <FeatureViewportShowcase onJumpToMatcher={() => scrollTo('#matcher')} />

        <MatcherStage
          projects={projects}
          activeProject={activeProject}
          activeStudent={activeStudent}
          matches={matches}
          pendingInvites={pendingInvites}
          loadingMatches={loadingMatches || booting}
          addingStudentId={addingStudentId}
          onSelectProject={(id) => {
            setActiveProjectId(id)
            setRoadmap(null)
          }}
          onRefreshMatches={(pid) => fetchMatchesForProject(pid)}
          onOpenInviteModal={(match) => setInviteTargetMatch(match)}
          onOpenShareModal={() => setShareProject(activeProject)}
          onGoToRoadmap={() => scrollTo('#roadmap')}
        />

        <RoadmapStage
          projects={projects}
          activeProject={activeProject}
          roadmap={roadmap}
          generatingRoadmap={generatingRoadmap}
          onSelectProject={(id) => {
            setActiveProjectId(id)
            setRoadmap(null)
          }}
          onGenerateRoadmap={handleGenerateRoadmap}
        />

        <BiomeBreatherScene
          id="breather-ocean"
          eyebrow="BIOME 03 // LIVING OCEAN"
          headline="Ride the Coastal Swell"
          accentWords={['Coastal', 'Swell']}
          subtitle="Rolling waves and private War Rooms carry aligned student squads smoothly to launch."
        />

        <WarRoomStage
          joinedProjects={joinedProjects}
          activeProject={activeWarRoomProject}
          activeStudent={activeStudent}
          messages={warRoomMessages}
          sprintTasks={sprintTasks}
          polls={warRoomPolls}
          authState={authState}
          typingTeammate={typingTeammate}
          onSelectProject={(id) => {
            setActiveWarRoomProjectId(id)
          }}
          onGoToProjects={() => scrollTo('#projects')}
          onOpenShareModal={() => setShareProject(activeWarRoomProject)}
          onSendMessage={handleSendWarRoomMessage}
          onUpdateTask={handleUpdateSprintTask}
          onCreatePoll={handleCreatePoll}
          onVotePoll={handleVotePoll}
        />
      </main>

      {inviteTargetMatch && (
        <InviteModal
          candidateMatch={inviteTargetMatch}
          project={activeProject}
          sending={sendingInvite}
          onClose={() => setInviteTargetMatch(null)}
          onSendInvite={handleSendInvite}
          onInstantJoin={handleInstantAddToSquad}
        />
      )}

      {shareProject && (
        <SquadShareModal project={shareProject} onClose={() => setShareProject(null)} />
      )}

      {authModalOpen && (
        <AuthModal
          authState={authState}
          onClose={() => setAuthModalOpen(false)}
          onSignInProvider={signInWithOAuth}
          onContinueGuestDemo={() => {
            setGuestDemoOverride(true)
            void getAuthState().then(setAuthState)
            showToast('Running in Guest Demo Mode with localStorage sync')
          }}
          onSignOut={async () => {
            await signOutUser()
            const next = await getAuthState()
            setAuthState(next)
            showToast('Signed out — switched to Demo Mode')
          }}
        />
      )}

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 right-4 sm:right-5 z-50 kit-liquid-bar text-[var(--kit-fg)] px-4 py-2.5 rounded-full shadow-2xl flex items-center gap-2.5 text-xs font-mono-code"
        >
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: 'var(--kit-accent)' }}
            aria-hidden="true"
          />
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="pointer-events-none fixed inset-x-3 bottom-3 sm:inset-x-5 sm:bottom-5 z-40 flex items-end justify-between gap-2">
        <div>
          <FloatingChatButton
            count={joinedProjects.length}
            onJump={() => scrollTo('#warroom')}
          />
        </div>

        <div
          onMouseEnter={() => setFxTooltipOpen(true)}
          onMouseLeave={() => setFxTooltipOpen(false)}
          className="pointer-events-auto relative shrink-0"
        >
          {fxTooltipOpen && (
            <div
              role="tooltip"
              className="mb-2 ml-auto w-max max-w-[260px] px-3 py-2 rounded-[12px] kit-liquid-bar text-[10px] font-mono-code text-[var(--kit-muted)] shadow-xl leading-relaxed"
            >
              <div>
                Engine:{' '}
                {scrubberMeta.active
                  ? `WebP Scrubber (${scrubberMeta.loadedFrames}/${scrubberMeta.totalFrames})`
                  : canvasMeta.webglFailed
                    ? 'Canvas2D'
                    : canvasMeta.engine || 'WebGL'}
                {!scrubberMeta.active && canvasMeta.isSoftwareRenderer && !canvasMeta.webglFailed ? ' (Software GPU)' : ''}
              </div>
              {scrubberMeta.setupHint && (
                <div className="text-[var(--kit-fg)]/75 leading-snug">{scrubberMeta.setupHint}</div>
              )}
              {typeof window !== 'undefined' && window.__TF_PERF && (
                <div>
                  Live: ~{window.__TF_PERF.fps} FPS ({window.__TF_PERF.frameMs} ms)
                </div>
              )}
              {canvasMeta.renderer && (
                <div className="truncate text-[var(--kit-fg)]/80" title={canvasMeta.renderer}>
                  GPU: {canvasMeta.renderer}
                </div>
              )}
              <div>
                OS Reduced Motion: {canvasMeta.osReducedMotion ? 'Detected (User Controlled)' : 'Off'}
              </div>
            </div>
          )}

          <div
            title={`Engine: ${canvasMeta.webglFailed ? 'Canvas2D' : canvasMeta.engine || 'WebGL'} · Motion: ${motionMode === 'full' ? 'Full' : 'Calm'}`}
            className="kit-liquid-bar text-[var(--kit-fg)] px-1 sm:px-1.5 py-1 rounded-full shadow-xl inline-flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs font-mono-code"
          >
            <button
              type="button"
              onClick={handleToggleMotionMode}
              aria-label={`Toggle Motion mode (currently ${motionMode === 'full' ? 'Full' : 'Calm'})`}
              className="min-h-[34px] px-2 sm:px-3 py-1 rounded-full hover:bg-[var(--kit-card-elev)] inline-flex items-center gap-1 sm:gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Wind
                className={`w-3.5 h-3.5 ${motionMode === 'full' ? 'text-[var(--kit-coastal)]' : 'text-[var(--kit-muted)]'}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Motion: {motionMode === 'full' ? 'Full' : 'Calm'}</span>
              <span className="sm:hidden">{motionMode === 'full' ? 'Full' : 'Calm'}</span>
            </button>

            <span className="h-3.5 w-px bg-[var(--kit-border)]" aria-hidden="true" />

            <button
              type="button"
              onClick={handleToggleNatureFx}
              aria-label={`Toggle FX quality (currently ${natureFx === 'high' ? 'High' : 'Lite'})`}
              className="min-h-[34px] px-2 sm:px-3 py-1 rounded-full hover:bg-[var(--kit-card-elev)] inline-flex items-center gap-1 sm:gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Sparkles
                className={`w-3.5 h-3.5 ${natureFx === 'high' ? 'text-[var(--kit-leaf)]' : 'text-[var(--kit-accent)]'}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">FX: {natureFx === 'high' ? 'High' : 'Lite'}</span>
              <span className="sm:hidden">FX {natureFx === 'high' ? 'Hi' : 'Lo'}</span>
            </button>
          </div>
        </div>
      </div>

      <footer className="relative z-10 bg-[rgba(8,18,14,0.78)] backdrop-blur-md text-[var(--kit-muted)] border-t border-[var(--kit-border)]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-wrap items-center justify-between gap-4 font-mono-code text-xs">
          <div>
            TeamForge // Campus Teammate Finder · Mohammad Misbahuddin · Afaan Kazi · Pratik Panpatte
          </div>
          {authState?.mode === 'supabase' && (
            <div>SUPABASE AUTH + REALTIME SYNC</div>
          )}
        </div>
      </footer>
    </div>
  )
}

export default function App() {
  return (
    <KitProvider>
      <TeamForgeWorkspace />
    </KitProvider>
  )
}
