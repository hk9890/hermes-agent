import { useEffect, useState } from 'react'

import { Button } from '@/components/ui/button'
import { useI18n } from '@/i18n'
import { Loader2 } from '@/lib/icons'
import { simpleWebapp } from '@/lib/simple-webapp'
import { notifyError } from '@/store/notifications'
import { clearAllSidebarSnapshots } from '@/store/sidebar-snapshot'

import { ListRow } from './primitives'
import { SettingsCard } from './settings-card'

/** Sign out of the host that serves this tab. The full Webapp has it on Settings ▸ Machines, a page
 *  the simple Webapp does not show. */
export function WebappSignOut() {
  const { t } = useI18n()
  const g = t.settings.gateway
  const [signedInUrl, setSignedInUrl] = useState<null | string>(null)
  const [signingOut, setSigningOut] = useState(false)

  useEffect(() => {
    if (!simpleWebapp()) {
      return
    }

    let cancelled = false

    void window.hermesDesktop
      .getConnectionConfig(null)
      .then(config => {
        if (!cancelled && config.remoteAuthMode === 'oauth' && config.remoteOauthConnected) {
          setSignedInUrl(config.remoteUrl)
        }
      })
      .catch(err => notifyError(err, g.failedLoad))

    return () => void (cancelled = true)
  }, [g.failedLoad])

  if (signedInUrl === null) {
    return null
  }

  // Success leaves the page for the login screen, so only a failure re-arms.
  const signOut = async () => {
    setSigningOut(true)

    try {
      await window.hermesDesktop.oauthLogoutConnectionConfig(signedInUrl)
      // The signed-out account's chats must not paint on the next launch.
      clearAllSidebarSnapshots()
    } catch (err) {
      notifyError(err, g.signOutFailed)
      setSigningOut(false)
    }
  }

  return (
    <SettingsCard>
      <ListRow
        action={
          <Button disabled={signingOut} onClick={() => void signOut()} variant="outline">
            {signingOut ? <Loader2 className="animate-spin" /> : null}
            {g.signOut}
          </Button>
        }
        description={signedInUrl}
        title={g.signedIn}
      />
    </SettingsCard>
  )
}
