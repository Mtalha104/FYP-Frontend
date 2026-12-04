import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { KycQueue, kycChecks } from '../features/kyc/kyc-queue'
import { useAuth } from '../store/auth-store'

const GOOD = {
  id: 7,
  full_name: 'Sana Malik',
  email: 'sana@example.pk',
  cnic: '42101-1234567-1',
  iban: 'PK36MEZN0000001122334455',
  wallet_address: '0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc',
  has_kyc_document: true,
  created_at: '2026-12-01T10:00:00Z',
}
const BAD = { ...GOOD, id: 8, full_name: 'Bilal Khan', email: 'bilal@example.pk', cnic: '12345', has_kyc_document: false }

describe('Checker KYC approval page', () => {
  afterEach(() => vi.restoreAllMocks())

  it('runs automatic format checks', () => {
    expect(kycChecks(GOOD).every((c) => c.ok)).toBe(true)
    const bad = kycChecks(BAD)
    expect(bad.find((c) => c.label.startsWith('CNIC format'))?.ok).toBe(false)
    expect(bad.find((c) => c.label === 'CNIC document uploaded')?.ok).toBe(false)
  })

  it('only allows approval after all checks are ticked, and requires a reason to reject', async () => {
    useAuth.setState({ token: 'test-token' })
    const calls: { url: string; body?: string }[] = []
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input)
      calls.push({ url, body: init?.body as string | undefined })
      if (url.includes('/document')) return new Response(new Blob(['x'], { type: 'image/png' }), { status: 200, headers: { 'content-type': 'image/png' } })
      if (url.includes('/review')) return new Response(JSON.stringify({ ...GOOD, kyc_status: 'APPROVED' }), { status: 200, headers: { 'content-type': 'application/json' } })
      return new Response(JSON.stringify([GOOD, BAD]), { status: 200, headers: { 'content-type': 'application/json' } })
    })
    globalThis.URL.createObjectURL = vi.fn(() => 'blob:cnic')
    globalThis.URL.revokeObjectURL = vi.fn()

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={qc}>
        <KycQueue />
      </QueryClientProvider>,
    )

    await waitFor(() => expect(screen.getByRole('heading', { name: 'Sana Malik' })).toBeInTheDocument())
    expect(screen.getByText('All automatic checks passed')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByAltText('Applicant CNIC')).toBeInTheDocument())

    const approve = screen.getByRole('button', { name: /Approve investor/i })
    expect(approve).toBeDisabled()
    screen.getAllByRole('checkbox').forEach((c) => fireEvent.click(c))
    expect(approve).toBeEnabled()

    // A failing applicant cannot be approved and shows the missing document
    fireEvent.click(screen.getByText('Bilal Khan'))
    await waitFor(() => expect(screen.getByText('Needs attention')).toBeInTheDocument())
    expect(screen.getByText('No CNIC document uploaded')).toBeInTheDocument()
    screen.getAllByRole('checkbox').forEach((c) => fireEvent.click(c))
    expect(screen.getByRole('button', { name: /Approve investor/i })).toBeDisabled()

    fireEvent.click(screen.getByRole('button', { name: /^Reject$/i }))
    fireEvent.click(screen.getByRole('button', { name: /Confirm rejection/i }))
    await waitFor(() => expect(calls.some((c) => c.url.includes('/api/iam/kyc/8/review'))).toBe(true))
    const body = JSON.parse(calls.find((c) => c.url.includes('/kyc/8/review'))!.body!)
    expect(body.approved).toBe(false)
    expect(body.notes).toMatch(/CNIC document/)
  })
})
