import { useAuth } from '../../store/auth-store'
import { InvestorHome } from './investor-home'
import { CheckerHome, MakerHome, ShariahHome, TreasuryHome } from './staff-homes'

/** Each role lands on a dashboard built around its own job. */
export function Overview() {
  const role = useAuth((s) => s.user?.role)
  switch (role) {
    case 'MAKER':
      return <MakerHome />
    case 'CHECKER':
      return <CheckerHome />
    case 'TREASURY':
      return <TreasuryHome />
    case 'SHARIAH':
      return <ShariahHome />
    default:
      return <InvestorHome />
  }
}
