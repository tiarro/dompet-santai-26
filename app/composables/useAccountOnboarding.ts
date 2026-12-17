import type { Session, UserMetadata } from '@supabase/supabase-js'
import type { Database } from '#shared/types/database'

const initialFinances = () => ({
  payday: '25',
  accounts: ['bank', 'ewallet'],
  balances: { cash: '', bank: '', ewallet: '' } as Record<string, string>,
  invalidBalances: { cash: false, bank: false, ewallet: false } as Record<string, boolean>,
})

export function useAccountOnboarding() {
  const supabase = useSupabaseClient<Database>()
  const session = useSupabaseSession()
  const user = useSupabaseUser()
  const draftOwner = useState('onboarding-draft-owner', () => '')
  const draft = useState('onboarding-step-one', () => ({ nickname: '', goal: '' }))
  const finances = useState('onboarding-step-two', initialFinances)

  function initializeDraft(owner: string, metadata?: UserMetadata, nickname = '', goal = '') {
    if (draftOwner.value === owner) return
    const names = [nickname, metadata?.username, metadata?.full_name]
    const name = names.find((value): value is string => typeof value === 'string' && !!value.trim())
    draftOwner.value = owner
    draft.value = { nickname: name?.trim().slice(0, 50) ?? '', goal }
    finances.value = initialFinances()
  }

  async function destinationAfterSignIn(authSession: Session) {
    // Verify claims before navigation, including on HTTP LAN origins.
    const { data: verified, error: verificationError } = await supabase.auth.getClaims(authSession.access_token)
    if (verificationError || !verified?.claims || verified.claims.sub !== authSession.user.id) {
      throw new Error('Sesi login belum dapat diverifikasi. Periksa koneksi internet lalu coba lagi.')
    }

    const { data: profile, error: profileError } = await supabase.from('profiles')
      .select('username, onboarding_goal, onboarding_completed_at')
      .eq('id', verified.claims.sub)
      .maybeSingle()
    if (profileError) throw new Error('Status akun belum bisa dimuat. Periksa koneksi lalu coba lagi.')

    if (!profile?.onboarding_completed_at) {
      initializeDraft(verified.claims.sub, authSession.user.user_metadata, profile?.username, profile?.onboarding_goal)
    }
    session.value = authSession
    user.value = verified.claims
    return profile?.onboarding_completed_at ? '/' : '/onboarding'
  }

  return { draft, finances, initializeDraft, destinationAfterSignIn }
}
