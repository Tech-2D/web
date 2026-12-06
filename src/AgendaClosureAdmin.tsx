import type { User } from 'firebase/auth'
import { PortalAvailabilityPanel } from './PortalAvailabilityPanel'
import { WeeklyDigestPauseAdmin } from './WeeklyDigestPauseAdmin'

export function AgendaClosureAdmin({ user }: { user: User }) {
  return <>
    <PortalAvailabilityPanel user={user} section="agenda" />
    <WeeklyDigestPauseAdmin user={user} />
  </>
}
