const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api'

const USER_TOKEN_KEY = 'albon.userToken'
const TENANT_KEY = 'albon.tenant'

/** localStorage may fail (private window, blocked storage): never crash the app. */
function read(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    /* no storage: the session lasts only while the page is open */
  }
}

/** Token of the signed-in user. */
export const userToken = {
  read: () => read(USER_TOKEN_KEY),
  write: (token: string | null) => write(USER_TOKEN_KEY, token),
}

/**
 * Atelier (tenant) slug typed on the login screen, sent on every request: each atelier has
 * its own database. Kept after signing out, so the next login only asks for e-mail and password.
 */
export const tenantSlug = {
  read: () => read(TENANT_KEY),
  write: (slug: string | null) => write(TENANT_KEY, slug),
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message)
  }
}

/** Fired when the API rejects the token: the app goes back to the sign-in screen. */
export const SESSION_EXPIRED_EVENT = 'albon:session-expired'

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  /** Sent as JSON; a FormData (file upload) is sent as is. */
  body?: unknown
}

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {}
  const isForm = options.body instanceof FormData
  // FormData: the browser sets the multipart Content-Type with its boundary
  if (options.body !== undefined && !isForm) headers['Content-Type'] = 'application/json'

  const token = userToken.read()
  if (token) headers.Authorization = `Bearer ${token}`
  const tenant = tenantSlug.read()
  if (tenant) headers['X-Tenant'] = tenant

  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: isForm
        ? (options.body as FormData)
        : options.body !== undefined
          ? JSON.stringify(options.body)
          : undefined,
    })
  } catch {
    throw new ApiError(0, 'Sem conexão com o servidor. Verifique a internet.')
  }

  const data: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    if (response.status === 401 && token && !path.startsWith('/auth/')) {
      userToken.write(null)
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
    }
    throw new ApiError(response.status, errorMessage(data))
  }
  return data as T
}

/** NestJS returns { message: string | string[] }. */
function errorMessage(data: unknown): string {
  if (data && typeof data === 'object' && 'message' in data) {
    const message = (data as { message: unknown }).message
    if (Array.isArray(message)) return message.join('. ')
    if (typeof message === 'string') return message
  }
  return 'Algo deu errado. Tente de novo.'
}
