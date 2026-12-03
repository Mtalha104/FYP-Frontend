import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'

export const useLogin = () => useMutation({ mutationFn: (b: { email: string; password: string }) => api<any>('/api/iam/login', { method: 'POST', body: b, auth: false }) })
export const useGet = (path: string, enabled = true) => useQuery({ queryKey: [path], queryFn: () => api<any>(path), enabled })
export const KPIS = '/api/dashboard/kpis'
/** POST JSON or FormData. `path` may depend on the payload; `refresh` lists GET paths to refetch. */
export function usePost(path: string | ((v: any) => string), refresh: string[] = []) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ _id, ...v }: any) => { const p = typeof path === 'function' ? path({ _id, ...v }) : path; return api<any>(p, { method: 'POST', ...(v.form ? { form: v.form } : { body: v }) }) },
    onSuccess: () => [...refresh, KPIS, '/api/logs'].forEach((k) => qc.invalidateQueries({ queryKey: [k] })),
  })
}
/** Wrap a FormData so usePost sends it as multipart. */
export const asForm = (form: FormData, _id?: unknown) => ({ form, _id })
