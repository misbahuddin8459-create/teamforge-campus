const IS_LOCALHOST =
  typeof window !== 'undefined' &&
  /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname)
const DEFAULT_API_BASE = IS_LOCALHOST ? 'http://127.0.0.1:8000' : ''
const API_BASE = (import.meta.env.VITE_API_URL || DEFAULT_API_BASE).replace(/\/$/, '')

export class ApiError extends Error {
  constructor(message, status = 0, details = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }
}

async function request(path, options = {}) {
  if (!API_BASE) {
    throw new ApiError('Running in hosted Demo Mode without external API URL.', 0)
  }
  const url = `${API_BASE}${path}`
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  }

  let res
  try {
    res = await fetch(url, { ...options, headers })
  } catch (err) {
    throw new ApiError(
      `Cannot reach TeamForge API at ${API_BASE}. Make sure the FastAPI server is running.`,
      0,
      err
    )
  }

  let data = null
  const contentType = res.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    data = await res.json().catch(() => null)
  } else {
    const text = await res.text().catch(() => '')
    data = text ? { detail: text } : null
  }

  if (!res.ok) {
    const detail =
      data?.detail ||
      data?.message ||
      `Request failed with status ${res.status}`
    throw new ApiError(
      typeof detail === 'string' ? detail : JSON.stringify(detail),
      res.status,
      data
    )
  }

  return data
}

export const api = {
  baseUrl: API_BASE,

  health() {
    return request('/health')
  },

  /** @param {string | null} [studentId] */
  demoLogin(studentId = null) {
    return request('/api/auth/demo', {
      method: 'POST',
      body: JSON.stringify(studentId ? { student_id: studentId } : {}),
    })
  },

  getProfiles() {
    return request('/api/profiles')
  },

  /**
   * @param {Record<string, unknown>} payload
   * @param {string | null} [token]
   */
  createProfile(payload, token = null) {
    return request('/api/profiles', {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: JSON.stringify(payload),
    })
  },

  getProjects() {
    return request('/api/projects')
  },

  /**
   * @param {Record<string, unknown>} payload
   * @param {string | null} [token]
   */
  createProject(payload, token = null) {
    return request('/api/projects', {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: JSON.stringify(payload),
    })
  },

  /**
   * @param {string} projectId
   * @param {string | null} [studentId]
   * @param {string | null} [token]
   */
  joinProject(projectId, studentId = null, token = null) {
    return request(`/api/projects/${encodeURIComponent(projectId)}/join`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: JSON.stringify(studentId ? { student_id: studentId } : {}),
    })
  },

  /** @param {string} projectId */
  getMatches(projectId) {
    return request(`/api/projects/${encodeURIComponent(projectId)}/matches`)
  },

  /**
   * @param {string} projectId
   * @param {string[]} [squadMemberIds]
   * @param {string | null} [token]
   */
  generateRoadmap(projectId, squadMemberIds = [], token = null) {
    return request('/api/roadmap/generate', {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: JSON.stringify({
        project_id: projectId,
        squad_member_ids: squadMemberIds,
      }),
    })
  },
}
