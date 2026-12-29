export type WorkMode = 'In-Person' | 'Hybrid' | 'Remote'
export type CommitmentLevel = 'Casual' | 'Weekend Grinder' | 'Aiming to Win'
export type TaskStatus = 'To Do' | 'In Progress' | 'Done'
export type WarRoomChannel = '#general' | '#plan-discussion' | '#links'

export interface BuilderProfile {
  id: string
  name: string
  college: string
  department: string
  year: string
  primary_role: string
  roles: string[]
  skills: string[]
  availability_hours: number
  availability_slots: string[]
  goal_type: string
  preferred_tracks: string[]
  state: string
  city: string
  area: string
  work_mode: WorkMode
  commitment: CommitmentLevel
  bio: string
  github_url: string
  portfolio_url: string
  created_at?: string
}

export interface ProjectBrief {
  id: string
  title: string
  tagline: string
  description: string
  track: string
  goal_type: string
  timeline: string
  target_hours: number
  target_slots: string[]
  owner_id: string
  owner_name?: string
  squad_member_ids: string[]
  squad_members?: BuilderProfile[]
  covered_roles: string[]
  needed_roles: string[]
  required_skills: string[]
  state: string
  city: string
  area: string
  work_mode: WorkMode
  max_squad_size: number
  status: 'OPEN' | 'FULL'
}

export interface SquadInvite {
  id: string
  squad_id: string
  profile_id: string
  assigned_role: string
  pitch: string
  status: 'PENDING_INVITE' | 'ACTIVE'
  created_at: string
}

export interface WarRoomMessage {
  id: string
  squad_id: string
  channel: WarRoomChannel
  sender_id: string
  sender_name: string
  sender_role: string
  sender_city: string
  quoted_task?: string
  body: string
  created_at: string
}

export interface SprintTask {
  id: string
  squad_id: string
  day_label: string
  title: string
  role: string
  assignee_id: string
  assignee_name: string
  status: TaskStatus
  position: number
}

export interface PollOption {
  id: string
  label: string
  votes: string[]
}

export interface WarRoomPoll {
  id: string
  squad_id: string
  channel: WarRoomChannel
  question: string
  options: PollOption[]
  created_by: string
  created_at: string
}

export const SEED_PROFILES: BuilderProfile[] = [
  {
    id: 'stu-kabir-patel',
    name: 'Kabir Patel',
    college: 'MIT College of Engineering',
    department: 'Computer Engineering',
    year: '3rd Year',
    primary_role: 'Frontend',
    roles: ['Frontend'],
    skills: ['React', 'Tailwind', 'TypeScript', 'Vite', 'JavaScript'],
    availability_hours: 22,
    availability_slots: ['Evenings', 'Weekends'],
    goal_type: 'Hackathon Sprint',
    preferred_tracks: ['Campus Sustainability', 'EdTech'],
    state: 'Maharashtra',
    city: 'Pune',
    area: 'Kothrud Campus',
    work_mode: 'Hybrid',
    commitment: 'Aiming to Win',
    bio: 'Builds fast React + Tailwind interfaces with clean keyboard-accessible state management.',
    github_url: 'https://github.com/kabir-patel-dev',
    portfolio_url: 'https://kabirpatel.dev',
  },
  {
    id: 'stu-rohan-kulkarni',
    name: 'Rohan Kulkarni',
    college: 'PCCOE Pune',
    department: 'Information Technology',
    year: '3rd Year',
    primary_role: 'Frontend',
    roles: ['Frontend'],
    skills: ['React', 'Tailwind', 'JavaScript', 'CSS', 'Vite'],
    availability_hours: 20,
    availability_slots: ['Evenings', 'Weekends'],
    goal_type: 'Hackathon Sprint',
    preferred_tracks: ['Campus Sustainability', 'FinTech'],
    state: 'Maharashtra',
    city: 'Pune',
    area: 'Nigdi Pradhikaran',
    work_mode: 'In-Person',
    commitment: 'Weekend Grinder',
    bio: 'React & Tailwind builder focused on component libraries and responsive landing pages.',
    github_url: 'https://github.com/rohan-kulkarni-ui',
    portfolio_url: 'https://rohankulkarni.design',
  },
  {
    id: 'stu-ananya-verma',
    name: 'Ananya Verma',
    college: 'Delhi Technological University',
    department: 'Software Engineering',
    year: '2nd Year',
    primary_role: 'Frontend',
    roles: ['Frontend', 'UI/UX'],
    skills: ['React', 'Next.js', 'TypeScript', 'Tailwind', 'Chart.js'],
    availability_hours: 18,
    availability_slots: ['Weekends', 'Flexible'],
    goal_type: 'College Project',
    preferred_tracks: ['EdTech', 'HealthTech'],
    state: 'Delhi',
    city: 'New Delhi',
    area: 'Rohini Campus',
    work_mode: 'Remote',
    commitment: 'Weekend Grinder',
    bio: 'Data visualization and Next.js enthusiast who loves turning APIs into clear dashboards.',
    github_url: 'https://github.com/ananya-verma-web',
    portfolio_url: 'https://ananyaverma.me',
  },
  {
    id: 'stu-aarav-sharma',
    name: 'Aarav Sharma',
    college: 'Tulsiramji Gaikwad-Patil College of Engineering',
    department: 'Computer Science & Engineering',
    year: '3rd Year',
    primary_role: 'Backend',
    roles: ['Backend'],
    skills: ['FastAPI', 'Python', 'PostgreSQL', 'Supabase', 'REST APIs'],
    availability_hours: 24,
    availability_slots: ['Evenings', 'Weekends'],
    goal_type: 'Hackathon Sprint',
    preferred_tracks: ['Campus Sustainability', 'Developer Tools'],
    state: 'Maharashtra',
    city: 'Nagpur',
    area: 'Hingna Road / Wanadongri',
    work_mode: 'In-Person',
    commitment: 'Aiming to Win',
    bio: 'Designs typed FastAPI services, Postgres schemas, and resilient LLM fallback pipelines.',
    github_url: 'https://github.com/aarav-sharma-api',
    portfolio_url: 'https://aaravsharma.in',
  },
  {
    id: 'stu-afaan-kazi',
    name: 'Afaan Kazi',
    college: 'MIT College of Engineering',
    department: 'Computer Engineering',
    year: '3rd Year',
    primary_role: 'Backend',
    roles: ['Backend'],
    skills: ['Python', 'FastAPI', 'Node.js', 'PostgreSQL', 'Redis'],
    availability_hours: 20,
    availability_slots: ['Evenings', 'Weekends'],
    goal_type: 'Startup MVP',
    preferred_tracks: ['Developer Tools', 'FinTech'],
    state: 'Maharashtra',
    city: 'Pune',
    area: 'Kothrud Campus',
    work_mode: 'Hybrid',
    commitment: 'Aiming to Win',
    bio: 'Backend systems engineer focused on low-latency REST endpoints and clean auth flows.',
    github_url: 'https://github.com/afaan-kazi',
    portfolio_url: 'https://afaankazi.dev',
  },
  {
    id: 'stu-siddharth-iyer',
    name: 'Siddharth Iyer',
    college: 'COEP Technological University',
    department: 'Computer Engineering',
    year: '4th Year',
    primary_role: 'Backend',
    roles: ['Backend', 'DevOps'],
    skills: ['Node.js', 'Express', 'PostgreSQL', 'Python', 'GraphQL'],
    availability_hours: 16,
    availability_slots: ['Weekends', 'Flexible'],
    goal_type: 'Open Source',
    preferred_tracks: ['EdTech', 'FinTech', 'Developer Tools'],
    state: 'Maharashtra',
    city: 'Pune',
    area: 'Shivajinagar',
    work_mode: 'Remote',
    commitment: 'Casual',
    bio: 'Full-lifecycle SQL & Node.js builder experienced with campus payment & open-source CLI tools.',
    github_url: 'https://github.com/sid-iyer-backend',
    portfolio_url: 'https://siddharthiyer.io',
  },
  {
    id: 'stu-priya-nair',
    name: 'Priya Nair',
    college: 'Ideal Institute of Engineering',
    department: 'Information Technology',
    year: '3rd Year',
    primary_role: 'UI/UX',
    roles: ['UI/UX', 'Frontend'],
    skills: ['Figma', 'UI/UX', 'Tailwind', 'Design Systems', 'User Research'],
    availability_hours: 22,
    availability_slots: ['Evenings', 'Weekends'],
    goal_type: 'Hackathon Sprint',
    preferred_tracks: ['Campus Sustainability', 'HealthTech'],
    state: 'Maharashtra',
    city: 'Nagpur',
    area: 'Dharampeth / Civil Lines',
    work_mode: 'Hybrid',
    commitment: 'Aiming to Win',
    bio: 'Product designer turning messy hackathon briefs into crisp Figma prototypes and CSS tokens.',
    github_url: 'https://github.com/priya-nair-ux',
    portfolio_url: 'https://priyanair.studio',
  },
  {
    id: 'stu-zoya-khan',
    name: 'Zoya Khan',
    college: 'VJTI Mumbai',
    department: 'Electronics & Telecommunication',
    year: '3rd Year',
    primary_role: 'UI/UX',
    roles: ['UI/UX'],
    skills: ['Figma', 'UI/UX', 'Prototyping', 'Accessibility', 'Framer'],
    availability_hours: 18,
    availability_slots: ['Evenings', 'Weekends'],
    goal_type: 'Hackathon Sprint',
    preferred_tracks: ['HealthTech', 'EdTech'],
    state: 'Maharashtra',
    city: 'Mumbai',
    area: 'Matunga Central',
    work_mode: 'Hybrid',
    commitment: 'Weekend Grinder',
    bio: 'Accessibility-first UX designer specializing in triage flows and mobile-first wireframes.',
    github_url: 'https://github.com/zoya-khan-design',
    portfolio_url: 'https://zoyakhan.framer.website',
  },
  {
    id: 'stu-tanvi-joshi',
    name: 'Tanvi Joshi',
    college: 'Manipal Institute of Technology',
    department: 'Computer & Communication',
    year: '2nd Year',
    primary_role: 'UI/UX',
    roles: ['UI/UX'],
    skills: ['Figma', 'UI/UX', 'Illustration', 'CSS', 'Wireframing'],
    availability_hours: 16,
    availability_slots: ['Weekends', 'Flexible'],
    goal_type: 'College Project',
    preferred_tracks: ['FinTech', 'EdTech'],
    state: 'Karnataka',
    city: 'Bengaluru',
    area: 'Indiranagar',
    work_mode: 'Remote',
    commitment: 'Casual',
    bio: 'Crafts editorial visual systems, micro-copy, and pitch-ready demo walkthroughs.',
    github_url: 'https://github.com/tanvi-joshi-design',
    portfolio_url: 'https://tanvijoshi.design',
  },
  {
    id: 'stu-meera-deshmukh',
    name: 'Meera Deshmukh',
    college: 'VNIT Nagpur',
    department: 'Computer Science & Engineering',
    year: '3rd Year',
    primary_role: 'AI/ML',
    roles: ['AI/ML', 'Backend'],
    skills: ['PyTorch', 'ML', 'Computer Vision', 'Python', 'FastAPI'],
    availability_hours: 22,
    availability_slots: ['Evenings', 'Weekends'],
    goal_type: 'Hackathon Sprint',
    preferred_tracks: ['Campus Sustainability', 'AI & Applied ML'],
    state: 'Maharashtra',
    city: 'Nagpur',
    area: 'South Ambazari / VNIT',
    work_mode: 'In-Person',
    commitment: 'Aiming to Win',
    bio: 'Applied ML engineer shipping lightweight vision classifiers and Gemini structured pipelines.',
    github_url: 'https://github.com/meera-deshmukh-ml',
    portfolio_url: 'https://meeradeshmukh.ai',
  },
  {
    id: 'stu-devansh-gupta',
    name: 'Devansh Gupta',
    college: 'IIIT Hyderabad',
    department: 'Computer Science',
    year: '4th Year',
    primary_role: 'AI/ML',
    roles: ['AI/ML'],
    skills: ['Python', 'PyTorch', 'NLP', 'LangChain', 'ML'],
    availability_hours: 20,
    availability_slots: ['Weekends', 'Flexible'],
    goal_type: 'Open Source',
    preferred_tracks: ['AI & Applied ML', 'EdTech'],
    state: 'Telangana',
    city: 'Hyderabad',
    area: 'Gachibowli',
    work_mode: 'Remote',
    commitment: 'Weekend Grinder',
    bio: 'NLP and retrieval specialist building open-source citation-grounded student assistants.',
    github_url: 'https://github.com/devansh-gupta-nlp',
    portfolio_url: 'https://devanshgupta.ml',
  },
  {
    id: 'stu-ishaan-bose',
    name: 'Ishaan Bose',
    college: 'RV College of Engineering',
    department: 'AI & Data Science',
    year: '3rd Year',
    primary_role: 'AI/ML',
    roles: ['AI/ML'],
    skills: ['Python', 'Scikit-learn', 'ML', 'Pandas', 'Gemini API'],
    availability_hours: 18,
    availability_slots: ['Evenings', 'Weekends'],
    goal_type: 'Hackathon Sprint',
    preferred_tracks: ['HealthTech', 'AI & Applied ML'],
    state: 'Karnataka',
    city: 'Bengaluru',
    area: 'Mysore Road',
    work_mode: 'Hybrid',
    commitment: 'Weekend Grinder',
    bio: 'Focused on explainable scoring heuristics, tabular ML, and clean JSON LLM evaluation.',
    github_url: 'https://github.com/ishaan-bose-ai',
    portfolio_url: 'https://ishaanbose.dev',
  },
  {
    id: 'stu-pratik-panpatte',
    name: 'Pratik Panpatte',
    college: 'Ideal Institute of Engineering',
    department: 'Computer Engineering',
    year: '3rd Year',
    primary_role: 'Mobile',
    roles: ['Mobile', 'Frontend'],
    skills: ['React Native', 'Expo', 'TypeScript', 'Firebase', 'REST APIs'],
    availability_hours: 22,
    availability_slots: ['Evenings', 'Weekends'],
    goal_type: 'Hackathon Sprint',
    preferred_tracks: ['HealthTech', 'FinTech'],
    state: 'Maharashtra',
    city: 'Nagpur',
    area: 'Hingna Road / Wanadongri',
    work_mode: 'In-Person',
    commitment: 'Aiming to Win',
    bio: 'Ships cross-platform Expo apps with offline queue sync and crisp mobile gestures.',
    github_url: 'https://github.com/pratik-panpatte',
    portfolio_url: 'https://pratikpanpatte.app',
  },
  {
    id: 'stu-sneha-reddy',
    name: 'Sneha Reddy',
    college: 'VIT Vellore',
    department: 'Computer Science & Engineering',
    year: '3rd Year',
    primary_role: 'Mobile',
    roles: ['Mobile', 'UI/UX'],
    skills: ['Flutter', 'Dart', 'Firebase', 'UI/UX', 'SQLite'],
    availability_hours: 18,
    availability_slots: ['Weekends', 'Flexible'],
    goal_type: 'College Project',
    preferred_tracks: ['FinTech', 'Campus Sustainability'],
    state: 'Tamil Nadu',
    city: 'Vellore',
    area: 'Katpadi Campus',
    work_mode: 'Remote',
    commitment: 'Weekend Grinder',
    bio: 'Flutter developer passionate about campus utility apps and local-first storage.',
    github_url: 'https://github.com/sneha-reddy-flutter',
    portfolio_url: 'https://snehareddy.dev',
  },
  {
    id: 'stu-vikram-menon',
    name: 'Vikram Menon',
    college: 'NIT Surathkal',
    department: 'Information Technology',
    year: '2nd Year',
    primary_role: 'Mobile',
    roles: ['Mobile'],
    skills: ['Kotlin', 'Android', 'Jetpack Compose', 'REST APIs', 'SQLite'],
    availability_hours: 15,
    availability_slots: ['Evenings', 'Flexible'],
    goal_type: 'Startup MVP',
    preferred_tracks: ['HealthTech', 'EdTech'],
    state: 'Karnataka',
    city: 'Mangaluru',
    area: 'Surathkal',
    work_mode: 'Remote',
    commitment: 'Casual',
    bio: 'Native Android builder with Jetpack Compose experience for clinic and queue tools.',
    github_url: 'https://github.com/vikram-menon-android',
    portfolio_url: 'https://vikrammenon.dev',
  },
  {
    id: 'stu-misbah-ansari',
    name: 'Mohammad Misbahuddin',
    college: 'Tulsiramji Gaikwad-Patil College of Engineering',
    department: 'Computer Science & Engineering',
    year: '3rd Year',
    primary_role: 'DevOps',
    roles: ['DevOps', 'Backend'],
    skills: ['Docker', 'GitHub Actions', 'Linux', 'FastAPI', 'PostgreSQL'],
    availability_hours: 24,
    availability_slots: ['Evenings', 'Weekends'],
    goal_type: 'Startup MVP',
    preferred_tracks: ['Developer Tools', 'AI & Applied ML'],
    state: 'Maharashtra',
    city: 'Nagpur',
    area: 'Hingna Road / Wanadongri',
    work_mode: 'In-Person',
    commitment: 'Aiming to Win',
    bio: 'Automates CI/CD, Vercel + Render deployments, and zero-downtime Postgres migrations.',
    github_url: 'https://github.com/misbah-cloud',
    portfolio_url: 'https://misbah.build',
  },
  {
    id: 'stu-arjun-malhotra',
    name: 'Arjun Malhotra',
    college: 'PEC Chandigarh',
    department: 'Computer Science',
    year: '4th Year',
    primary_role: 'DevOps',
    roles: ['DevOps', 'AI/ML'],
    skills: ['Docker', 'Kubernetes', 'Terraform', 'AWS', 'Python'],
    availability_hours: 18,
    availability_slots: ['Weekends', 'Flexible'],
    goal_type: 'Open Source',
    preferred_tracks: ['AI & Applied ML', 'Developer Tools'],
    state: 'Chandigarh',
    city: 'Chandigarh',
    area: 'Sector 12',
    work_mode: 'Remote',
    commitment: 'Weekend Grinder',
    bio: 'Containerizes ML inference workloads and maintains reproducible open-source GPU runners.',
    github_url: 'https://github.com/arjun-malhotra-ops',
    portfolio_url: 'https://arjunops.io',
  },
  {
    id: 'stu-neha-chatterjee',
    name: 'Neha Chatterjee',
    college: 'Jadavpur University',
    department: 'Information Technology',
    year: '3rd Year',
    primary_role: 'DevOps',
    roles: ['DevOps'],
    skills: ['Docker', 'Nginx', 'GitHub Actions', 'Supabase', 'Monitoring'],
    availability_hours: 16,
    availability_slots: ['Evenings', 'Weekends'],
    goal_type: 'Hackathon Sprint',
    preferred_tracks: ['Developer Tools', 'Campus Sustainability'],
    state: 'West Bengal',
    city: 'Kolkata',
    area: 'Jadavpur',
    work_mode: 'Remote',
    commitment: 'Weekend Grinder',
    bio: 'Keeps hackathon demos live under judge load with clean reverse proxies and health checks.',
    github_url: 'https://github.com/neha-chatterjee-sre',
    portfolio_url: 'https://nehachatterjee.cloud',
  },
]

export const SEED_PROJECTS: ProjectBrief[] = [
  {
    id: 'proj-ecotrack',
    title: 'Campus EcoTrack — Smart Waste & Canteen Tracker',
    tagline: 'Vision-assisted waste sorting + hostel mess surplus tracker',
    description:
      'Classify campus bin waste using phone photos and forecast hostel canteen surplus portions so student clubs can cut daily food waste.',
    track: 'Campus Sustainability',
    goal_type: 'Hackathon Sprint',
    timeline: '48 Hours',
    target_hours: 20,
    target_slots: ['Evenings', 'Weekends'],
    owner_id: 'stu-aarav-sharma',
    squad_member_ids: ['stu-aarav-sharma', 'stu-kabir-patel'],
    covered_roles: ['Backend', 'Frontend'],
    needed_roles: ['UI/UX', 'AI/ML'],
    required_skills: ['Figma', 'UI/UX', 'PyTorch', 'ML', 'Computer Vision'],
    state: 'Maharashtra',
    city: 'Nagpur',
    area: 'Hingna Road / Wanadongri',
    work_mode: 'Hybrid',
    max_squad_size: 4,
    status: 'OPEN',
  },
  {
    id: 'proj-notesmesh',
    title: 'NotesMesh — Peer Lecture Graph & Quizzer',
    tagline: 'Turn messy semester PDFs into linked concept flashcards',
    description:
      'Upload department lecture notes to build a shared topic dependency graph and generate 5-minute viva practice quizzes before mid-sems.',
    track: 'EdTech',
    goal_type: 'College Project',
    timeline: '6 Weeks',
    target_hours: 16,
    target_slots: ['Weekends', 'Flexible'],
    owner_id: 'stu-ananya-verma',
    squad_member_ids: ['stu-ananya-verma'],
    covered_roles: ['Frontend'],
    needed_roles: ['Backend', 'AI/ML', 'UI/UX'],
    required_skills: ['Python', 'FastAPI', 'NLP', 'PostgreSQL', 'Figma'],
    state: 'Delhi',
    city: 'New Delhi',
    area: 'Rohini Campus',
    work_mode: 'Remote',
    max_squad_size: 4,
    status: 'OPEN',
  },
  {
    id: 'proj-medqueue',
    title: 'MedQueue Campus — Hostel Clinic & OPD Triage',
    tagline: 'Live token queue & symptom pre-screening for campus clinics',
    description:
      'Eliminate 90-minute waiting lines at the university health center with mobile slot bookings, urgency triage tags, and doctor load dashboards.',
    track: 'HealthTech',
    goal_type: 'Hackathon Sprint',
    timeline: '48 Hours',
    target_hours: 20,
    target_slots: ['Evenings', 'Weekends'],
    owner_id: 'stu-zoya-khan',
    squad_member_ids: ['stu-zoya-khan', 'stu-afaan-kazi'],
    covered_roles: ['UI/UX', 'Backend'],
    needed_roles: ['Mobile', 'AI/ML'],
    required_skills: ['React Native', 'Expo', 'Python', 'ML', 'Scikit-learn'],
    state: 'Maharashtra',
    city: 'Mumbai',
    area: 'Matunga Central',
    work_mode: 'Hybrid',
    max_squad_size: 4,
    status: 'OPEN',
  },
  {
    id: 'proj-labgrid',
    title: 'LabGrid — GPU & Hardware Bench Scheduler',
    tagline: 'Fair reservation queue for college robotics & AI lab rigs',
    description:
      'Lets final-year project teams reserve shared lab GPUs and FPGA benches with automated idle timeout alerts and Docker job templates.',
    track: 'Developer Tools',
    goal_type: 'Startup MVP',
    timeline: '4 Weeks',
    target_hours: 20,
    target_slots: ['Evenings', 'Weekends'],
    owner_id: 'stu-misbah-ansari',
    squad_member_ids: ['stu-misbah-ansari', 'stu-afaan-kazi'],
    covered_roles: ['DevOps', 'Backend'],
    needed_roles: ['Frontend', 'UI/UX'],
    required_skills: ['React', 'TypeScript', 'Tailwind', 'Figma', 'UI/UX'],
    state: 'Maharashtra',
    city: 'Nagpur',
    area: 'Hingna Road / Wanadongri',
    work_mode: 'Hybrid',
    max_squad_size: 4,
    status: 'OPEN',
  },
  {
    id: 'proj-messsplit',
    title: 'MessSplit — Hostel Expense & Trip Ledger',
    tagline: 'Zero-friction bill splitting for hostel wings & hackathon travel',
    description:
      'Scan canteen receipts, split shared mess or hackathon train fares in one tap, and settle balances cleanly at month-end without spreadsheet drama.',
    track: 'FinTech',
    goal_type: 'College Project',
    timeline: '5 Weeks',
    target_hours: 16,
    target_slots: ['Weekends', 'Flexible'],
    owner_id: 'stu-sneha-reddy',
    squad_member_ids: ['stu-sneha-reddy'],
    covered_roles: ['Mobile'],
    needed_roles: ['Backend', 'UI/UX', 'Frontend'],
    required_skills: ['Node.js', 'PostgreSQL', 'Figma', 'React', 'Python'],
    state: 'Tamil Nadu',
    city: 'Vellore',
    area: 'Katpadi Campus',
    work_mode: 'Remote',
    max_squad_size: 4,
    status: 'OPEN',
  },
  {
    id: 'proj-vivaprep',
    title: 'VivaPrep — AI Oral Exam & Code Review Coach',
    tagline: 'Simulate external examiner viva questions from your GitHub repo',
    description:
      'Parses student mini-project repositories to ask realistic viva questions on trade-offs, database indexes, and complexity before practical exams.',
    track: 'AI & Applied ML',
    goal_type: 'Open Source',
    timeline: '3 Weeks',
    target_hours: 18,
    target_slots: ['Weekends', 'Flexible'],
    owner_id: 'stu-devansh-gupta',
    squad_member_ids: ['stu-devansh-gupta'],
    covered_roles: ['AI/ML'],
    needed_roles: ['Backend', 'Frontend', 'DevOps'],
    required_skills: ['FastAPI', 'Python', 'React', 'Docker', 'Kubernetes'],
    state: 'Telangana',
    city: 'Hyderabad',
    area: 'Gachibowli',
    work_mode: 'Remote',
    max_squad_size: 4,
    status: 'OPEN',
  },
]

const ROLE_SYNONYMS: Record<string, Set<string>> = {
  'ai/ml': new Set(['ai/ml', 'ai', 'ml', 'machine learning', 'deep learning', 'nlp', 'computer vision']),
  'ui/ux': new Set(['ui/ux', 'ui', 'ux', 'ui design', 'ux design', 'product design', 'figma']),
  frontend: new Set(['frontend', 'front-end', 'web frontend']),
  backend: new Set(['backend', 'back-end', 'api', 'server']),
  mobile: new Set(['mobile', 'android', 'ios', 'react native', 'flutter']),
  devops: new Set(['devops', 'sre', 'cloud', 'infra', 'infrastructure']),
}

const COMPATIBLE_GOALS: Record<string, Set<string>> = {
  'hackathon sprint': new Set(['48h hackathon', 'startup mvp', 'open source']),
  '48h hackathon': new Set(['hackathon sprint', 'startup mvp']),
  'startup mvp': new Set(['hackathon sprint', '48h hackathon', 'college project']),
  'college project': new Set(['semester mini-project', 'startup mvp', 'open source']),
  'open source': new Set(['hackathon sprint', 'college project']),
}

const norm = (v: string) => v.trim().toLowerCase()

function candidateCoversRole(candidate: BuilderProfile, neededRole: string): boolean {
  const tokens = ROLE_SYNONYMS[norm(neededRole)] || new Set([norm(neededRole)])
  const roles = candidate.roles?.length ? candidate.roles : [candidate.primary_role]
  if (roles.some((r) => tokens.has(norm(r)) || norm(r) === norm(neededRole))) return true
  return candidate.skills.some((s) => norm(s) === norm(neededRole))
}

export function computeLocalMatches(project: ProjectBrief, profiles: BuilderProfile[]) {
  const profileMap = new Map(profiles.map((p) => [p.id, p]))
  const squadProfiles = project.squad_member_ids.map((id) => profileMap.get(id)).filter(Boolean) as BuilderProfile[]

  const coveredRolesNorm = new Set<string>(project.covered_roles.map(norm))
  for (const m of squadProfiles) {
    for (const r of m.roles?.length ? m.roles : [m.primary_role]) coveredRolesNorm.add(norm(r))
  }
  const coveredSkillsNorm = new Set<string>()
  for (const m of squadProfiles) {
    for (const s of m.skills) coveredSkillsNorm.add(norm(s))
  }

  const missingRoles = project.needed_roles.filter((r) => !coveredRolesNorm.has(norm(r)))
  const reqSkillsNorm = new Set(project.required_skills.map(norm))
  const missingReqNorm = new Set([...reqSkillsNorm].filter((s) => !coveredSkillsNorm.has(s)))
  const targetSlotsNorm = new Set(project.target_slots.map(norm))
  const projGoal = norm(project.goal_type)
  const projTrack = norm(project.track)
  const squadIds = new Set(project.squad_member_ids)

  const matches = profiles
    .filter((c) => !squadIds.has(c.id))
    .map((candidate) => {
      const candRoles = (candidate.roles?.length ? candidate.roles : [candidate.primary_role]).map(norm)
      const filledRoles = missingRoles.filter((r) => candidateCoversRole(candidate, r))
      const overlappingSkills = candidate.skills.filter((s) => reqSkillsNorm.has(norm(s)))
      const missingHits = candidate.skills.filter((s) => missingReqNorm.has(norm(s)))
      const duplicateSkills = candidate.skills.filter((s) => coveredSkillsNorm.has(norm(s)))
      const uniqueSkills = candidate.skills.filter((s) => !coveredSkillsNorm.has(norm(s)))

      let skillGapScore = 0
      if (missingRoles.length) {
        if (filledRoles.length) {
          const rolePts = 30 + Math.min(8, (filledRoles.length - 1) * 4)
          const reqPts = missingReqNorm.size
            ? Math.round(15 * Math.min(1, missingHits.length / Math.min(2, missingReqNorm.size)))
            : Math.min(15, uniqueSkills.length * 5)
          skillGapScore = Math.min(50, rolePts + reqPts)
        } else if (candRoles.length && candRoles.every((r) => coveredRolesNorm.has(r))) {
          skillGapScore = 0
        } else if (missingHits.length) {
          skillGapScore = Math.min(25, missingHits.length * 10)
        }
      } else {
        skillGapScore =
          candRoles.every((r) => coveredRolesNorm.has(r)) && uniqueSkills.length <= 1
            ? 0
            : Math.min(25, uniqueSkills.length * 6)
      }

      const hoursPts =
        candidate.availability_hours >= project.target_hours
          ? 13
          : Math.round(13 * (candidate.availability_hours / Math.max(1, project.target_hours)))
      const slotHits = candidate.availability_slots.filter((s) => targetSlotsNorm.has(norm(s))).length
      const slotsPts = targetSlotsNorm.size ? Math.round(12 * Math.min(1, slotHits / targetSlotsNorm.size)) : 8
      const availabilityScore = Math.min(25, hoursPts + slotsPts)

      const candGoal = norm(candidate.goal_type)
      const goalPts =
        candGoal === projGoal ? 15 : COMPATIBLE_GOALS[projGoal]?.has(candGoal) ? 9 : 4
      const tracksNorm = candidate.preferred_tracks.map(norm)
      const trackPts = tracksNorm.includes(projTrack)
        ? 10
        : tracksNorm.some((t) => projTrack.split(' ').some((w) => w.length > 2 && t.includes(w)))
          ? 7
          : tracksNorm.length === 0
            ? 5
            : 3
      const goalScore = Math.min(25, goalPts + trackPts)

      const totalPct = Math.min(100, skillGapScore + availabilityScore + goalScore)
      const statusTag = totalPct >= 75 ? 'RECOMMENDED' : totalPct >= 55 ? 'GOOD FIT' : 'DUPLICATE STACK'
      const reason =
        skillGapScore === 0
          ? `Duplicates ${candidate.primary_role} stack (${duplicateSkills.slice(0, 2).join(', ') || candidate.primary_role}) already covered in this squad.`
          : filledRoles.length
            ? `Fills open ${filledRoles.slice(0, 2).join(' & ')} gap with ${(missingHits.length ? missingHits : candidate.skills).slice(0, 2).join(', ')} and brings ${candidate.availability_hours}h/wk.`
            : `Contributes ${missingHits.slice(0, 2).join(', ')} skills with ${candidate.availability_hours}h/wk for ${project.goal_type}.`

      return {
        student_id: candidate.id,
        student: candidate,
        total_pct: totalPct,
        skill_gap_score: skillGapScore,
        availability_score: availabilityScore,
        goal_score: goalScore,
        filled_roles: filledRoles,
        overlapping_skills: overlappingSkills,
        duplicate_skills: duplicateSkills,
        reason,
        status_tag: statusTag,
      }
    })

  matches.sort((a, b) => b.total_pct - a.total_pct || b.skill_gap_score - a.skill_gap_score)
  return matches
}

export function buildLocalRoadmap(project: ProjectBrief, profiles: BuilderProfile[]) {
  const map = new Map(profiles.map((p) => [p.id, p]))
  const squad = project.squad_member_ids
    .map((id) => map.get(id))
    .filter(Boolean) as BuilderProfile[]

  const members = squad.length ? squad : profiles.slice(0, 2)
  const roleLead = (idx: number) => members[idx % members.length]

  return {
    id: `rm-${project.id}-${Date.now()}`,
    project_id: project.id,
    project_title: project.title,
    source: 'template_fallback',
    model_used: 'structured-demo-v2',
    architecture_summary: `Modular 3-tier architecture for ${project.title} (${project.track}): React + Tailwind client communicates over typed JSON endpoints with FastAPI/Supabase storage and deterministic 50/25/25 matchmaking.`,
    tech_stack: project.required_skills.slice(0, 5),
    squad_summary: members.map((m) => ({ name: m.name, role: m.roles?.[0] || m.primary_role })),
    days: [
      {
        day: 1,
        label: 'Day 01 // Foundation, Schema & Core Flow',
        milestone: `Stand up ${project.title} data models, auth, and base UI`,
        tasks: [
          {
            task_id: `${project.id}-d1-t1`,
            title: 'Provision DB schema & seed squad endpoints',
            owner_name: roleLead(0).name,
            owner_role: roleLead(0).roles?.[0] || roleLead(0).primary_role,
            deliverable: 'Profiles, squads, and REST health checks live',
            estimated_hours: 4,
          },
          {
            task_id: `${project.id}-d1-t2`,
            title: 'Scaffold organic editorial dashboard layout',
            owner_name: roleLead(1).name,
            owner_role: roleLead(1).roles?.[0] || roleLead(1).primary_role,
            deliverable: 'Responsive navigation + interactive squad shell',
            estimated_hours: 4,
          },
        ],
      },
      {
        day: 2,
        label: 'Day 02 // Core Integration & Matching Logic',
        milestone: 'Wire live scoring, AI inference, and collaborative state',
        tasks: [
          {
            task_id: `${project.id}-d2-t1`,
            title: 'Integrate 50/25/25 scorer & core domain logic',
            owner_name: roleLead(0).name,
            owner_role: roleLead(0).roles?.[0] || roleLead(0).primary_role,
            deliverable: 'End-to-end API scoring and validation verified',
            estimated_hours: 5,
          },
          {
            task_id: `${project.id}-d2-t2`,
            title: 'Polish empty states, filters & War Room sync',
            owner_name: roleLead(1).name,
            owner_role: roleLead(1).roles?.[0] || roleLead(1).primary_role,
            deliverable: 'Real-time task board & squad feedback loop',
            estimated_hours: 4,
          },
        ],
      },
      {
        day: 3,
        label: 'Day 03 // QA Sweep, Deployment & Pitch Demo',
        milestone: 'Zero-defect smoke test and live judge walkthrough',
        tasks: [
          {
            task_id: `${project.id}-d3-t1`,
            title: 'Run end-to-end build & mobile responsiveness check',
            owner_name: roleLead(0).name,
            owner_role: roleLead(0).roles?.[0] || roleLead(0).primary_role,
            deliverable: 'Zero console/type errors across Vercel build',
            estimated_hours: 3,
          },
          {
            task_id: `${project.id}-d3-t2`,
            title: 'Finalize 3-minute live demo flow & submission deck',
            owner_name: roleLead(1).name,
            owner_role: roleLead(1).roles?.[0] || roleLead(1).primary_role,
            deliverable: 'Recorded demo + clean README + live link',
            estimated_hours: 3,
          },
        ],
      },
    ],
    markdown_plan: `# ${project.title}\nGenerated in Structured Demo Fallback mode.`,
    generated_at: new Date().toISOString(),
  }
}

export function seedWarRoomMessages(project: ProjectBrief, profiles: BuilderProfile[]): WarRoomMessage[] {
  const map = new Map(profiles.map((p) => [p.id, p]))
  const lead = map.get(project.owner_id) || profiles[0]
  const mate = map.get(project.squad_member_ids[1]) || profiles[1]
  return [
    {
      id: `msg-${project.id}-1`,
      squad_id: project.id,
      channel: '#general',
      sender_id: lead.id,
      sender_name: lead.name,
      sender_role: lead.roles[0] || lead.primary_role,
      sender_city: `${lead.city}, ${lead.state.slice(0, 2).toUpperCase()}`,
      body: `Welcome to ${project.title}! Let us lock Day 01 deliverables and fill open ${project.needed_roles.join(' / ')} seats.`,
      created_at: '10:05 AM',
    },
    {
      id: `msg-${project.id}-2`,
      squad_id: project.id,
      channel: '#plan-discussion',
      sender_id: mate.id,
      sender_name: mate.name,
      sender_role: mate.roles[0] || mate.primary_role,
      sender_city: `${mate.city}, ${mate.state.slice(0, 2).toUpperCase()}`,
      body: 'API contract looks clean—should we deploy Day 01 prototype on Vercel + FastAPI or full Supabase Realtime?',
      created_at: '10:12 AM',
    },
    {
      id: `msg-${project.id}-3`,
      squad_id: project.id,
      channel: '#links',
      sender_id: lead.id,
      sender_name: lead.name,
      sender_role: lead.roles[0] || lead.primary_role,
      sender_city: `${lead.city}, ${lead.state.slice(0, 2).toUpperCase()}`,
      body: `Repo & Spec: ${lead.github_url || 'https://github.com/teamforge-squad'} · Figma wireframes pinned in sprint board.`,
      created_at: '10:18 AM',
    },
  ]
}

export function seedWarRoomPolls(project: ProjectBrief): WarRoomPoll[] {
  return [
    {
      id: `poll-${project.id}-stack`,
      squad_id: project.id,
      channel: '#plan-discussion',
      question: `Priority focus for ${project.title} Day 01 sprint?`,
      options: [
        { id: 'opt-1', label: 'Ship Core UI + Seeded Demo Flow first', votes: ['stu-aarav-sharma'] },
        { id: 'opt-2', label: 'Wire Live Supabase Auth + Realtime DB first', votes: ['stu-kabir-patel'] },
        { id: 'opt-3', label: 'Nail Gemini AI Roadmap prompt accuracy first', votes: [] },
      ],
      created_by: 'Squad Lead',
      created_at: '10:15 AM',
    },
  ]
}
