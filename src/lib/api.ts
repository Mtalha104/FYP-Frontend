import { useAuth } from '../store/auth-store'

export const API_BASE = (import.meta.env.VITE_API_BASE_URL as string) || 'http://localhost:8000'

export class ApiError extends Error {
  constructor(public status: number, message: string, public detail?: unknown) { super(message) }
}

type Opts = { method?: string; body?: unknown; form?: FormData; auth?: boolean }

/** Single fetch wrapper: JWT Bearer, JSON or multipart, FastAPI {detail} errors, auto-logout on 401. */
export async function api<T = unknown>(path: string, { method = 'GET', body, form, auth = true }: Opts = {}): Promise<T> {
  const headers: Record<string, string> = {}
  const token = useAuth.getState().token
  if (auth && token) headers.Authorization = `Bearer ${token}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  let res: Response
  try {
    res = await fetch(`${API_BASE}${path}`, { method, headers, body: form ?? (body !== undefined ? JSON.stringify(body) : undefined) })
  } catch {
    throw new ApiError(0, `Cannot reach backend at ${API_BASE}. Is it running, and is ${location.origin} in CORS_ORIGINS?`)
  }
  if (res.status === 401 && auth) useAuth.getState().logout()
  const data = res.headers.get('content-type')?.includes('json') ? await res.json() : await res.text()
  if (!res.ok) {
    const d = (data as any)?.detail
    throw new ApiError(res.status, typeof d === 'string' ? d : `Request failed (${res.status})`, d)
  }
  return data as T
}
