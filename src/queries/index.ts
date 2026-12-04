import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'

export const KPIS = '/api/dashboard/kpis'
export const BLOCKCHAIN_SUMMARY = '/api/blockchain/summary'
export const BLOCKCHAIN_TXS = '/api/blockchain/transactions'

export const useLogin = () =>
  useMutation({
    mutationFn: (b: { email: string; password: string }) =>
      api<any>('/api/iam/login', { method: 'POST', body: b, auth: false }),
  })

export const useGet = <T = any>(path: string, enabled = true, refetchMs?: number) =>
  useQuery({ queryKey: [path], queryFn: () => api<T>(path), enabled, refetchInterval: refetchMs })

export const LIVE_GOLD = '/api/lookups/gold-rate/live'

/** POST JSON or FormData. `path` may depend on the payload; `refresh` lists GET paths to refetch. */
export function usePost(path: string | ((v: any) => string), refresh: string[] = []) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ _id, ...v }: any) => {
      const p = typeof path === 'function' ? path({ _id, ...v }) : path
      return api<any>(p, { method: 'POST', ...(v.form ? { form: v.form } : { body: v }) })
    },
    onSuccess: () => {
      ;[...refresh, KPIS, '/api/logs', BLOCKCHAIN_SUMMARY, '/api/lookups/gold-rate', '/api/portfolio/me'].forEach((k) =>
        qc.invalidateQueries({ queryKey: [k] }),
      )
      qc.invalidateQueries({
        predicate: (q) => typeof q.queryKey[0] === 'string' && q.queryKey[0].startsWith('/api/blockchain'),
      })
    },
  })
}

/** Wrap a FormData so usePost sends it as multipart. */
export const asForm = (form: FormData, _id?: unknown) => ({ form, _id })
