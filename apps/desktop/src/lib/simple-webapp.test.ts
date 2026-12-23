// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { APP_ROUTES } from '@/app/routes'
import { settingSearchTargets } from '@/app/settings/settings-manifest'
import { settingsSubpages } from '@/app/settings/subpages'
import { registry } from '@/contrib/registry'
import { TRANSLATIONS } from '@/i18n'
import { $notifications, notify, RECOVERY_ACTIONS } from '@/store/notifications'
import { resolvePortalPreferred } from '@/store/shell-variant'

import { isDesktopSlashCommand, isDesktopSlashSuggestion } from './desktop-slash-commands'
import { keybindActionAvailable } from './keybinds/actions'
import { outsideSimpleWebapp, simpleWebapp, webappShows, webappShowsContribution } from './simple-webapp'

const host = (name: 'browser' | 'electron') => {
  document.documentElement.dataset.hermesDesktopHost = name
}

beforeEach(() => {
  vi.stubEnv('VITE_FULL_WEBAPP', '')
  host('browser')
})

afterEach(() => {
  // Test files share one worker (isolate: false): a stub left behind reaches the upstream tests.
  vi.unstubAllEnvs()
  delete document.documentElement.dataset.hermesDesktopHost
})

describe('outside the simple Webapp', () => {
  it('native Desktop shows everything', () => {
    host('electron')

    expect(simpleWebapp()).toBe(false)
    expect(webappShows('rail', 'connections')).toBe(true)
    expect(webappShowsContribution('panes', 'terminal')).toBe(true)
    expect(outsideSimpleWebapp('messaging', '')).toBe(false)
    expect(outsideSimpleWebapp('settings', '?tab=gateway')).toBe(false)
    expect(resolvePortalPreferred(false, null, true)).toBe(false)
  })

  it('the upstream tests see the full Webapp', () => {
    vi.stubEnv('VITE_FULL_WEBAPP', '1')

    expect(simpleWebapp()).toBe(false)
    expect(webappShows('rail', 'connections')).toBe(true)
  })
})

describe('the simple Webapp', () => {
  it('hides an entry that no list names', () => {
    for (const list of [
      'errorActions',
      'keybinds',
      'palette',
      'plugins',
      'rail',
      'settingRows',
      'tray',
      'views'
    ] as const) {
      expect(webappShows(list, 'a-new-upstream-entry')).toBe(false)
    }

    expect(webappShowsContribution('a.new.area', 'anything')).toBe(false)
  })

  it('keeps five of the app views', () => {
    const views = new Set(APP_ROUTES.map(route => route.view).filter(view => webappShows('views', view)))

    expect([...views].sort()).toEqual(['artifacts', 'chat', 'cron', 'profiles', 'settings'])
  })

  it.each([
    ['chat', '', false],
    ['cron', '', false],
    ['settings', '', false],
    ['settings', '?tab=home', false],
    ['settings', '?tab=config:appearance&page=theme', false],
    ['settings', '?tab=sessions&session=abc', false],
    ['settings', '?tab=gateway', true],
    ['settings', '?tab=config:advanced', true],
    ['settings', '?agentProfile=default', true],
    ['capabilities', '', true],
    ['extension', '', true]
  ])('%s%s leads out of the scope: %s', (view, search, outside) => {
    expect(outsideSimpleWebapp(view, search)).toBe(outside)
  })

  it('always runs the redesign, whatever this browser stored or the URL asks for', () => {
    expect(resolvePortalPreferred(false, null, true)).toBe(true)
    expect(resolvePortalPreferred(null, false, true)).toBe(true)
  })

  it('suggests no command of a removed function, and still runs one that is typed', () => {
    for (const command of ['/backup', '/billing', '/debug', '/export', '/handoff', '/import', '/model', '/yolo']) {
      expect(isDesktopSlashSuggestion(command)).toBe(false)
    }

    expect(isDesktopSlashSuggestion('/new')).toBe(true)
    expect(isDesktopSlashSuggestion('/my-own-skill')).toBe(true)
    expect(isDesktopSlashCommand('/yolo')).toBe(true)
  })

  it('drops the shortcuts of removed functions', () => {
    for (const id of ['agents.new', 'composer.modelPicker', 'composer.voice', 'nav.messaging', 'view.showTerminal']) {
      expect(keybindActionAvailable(id)).toBe(false)
    }

    expect(keybindActionAvailable('session.new')).toBe(true)
    expect(keybindActionAvailable('profile.switch.2')).toBe(true)
  })

  it('resolves the chat, artifact and preview panes only', () => {
    const dispose = registry.registerMany(
      ['files', 'preview-tile:a', 'review', 'session-tile:a', 'terminal', 'workspace'].map(id => ({
        area: 'panes',
        id
      }))
    )

    expect(registry.getArea('panes').map(pane => pane.id)).toEqual(['preview-tile:a', 'session-tile:a', 'workspace'])
    dispose()
  })

  it.each([
    ['nav-new', true],
    ['session-20261201_101500_abcdef', true],
    ['session-import', false],
    ['theme-nous', true],
    ['theme-install', false],
    ['set-config-appearance', true],
    ['set-gateway', false],
    ['cc-update-hermes', false],
    ['cc-restart-gateway', false],
    ['core:session.yolo', false],
    ['project-open-folder', false]
  ])('palette row %s shows: %s', (id, shown) => {
    expect(webappShows('palette', id)).toBe(shown)
  })

  it('keeps the settings pages of this tab, without the pet and the interface switches', () => {
    expect(settingsSubpages('config:appearance').map(page => page.id)).not.toContain('pet')
    expect(settingsSubpages('config:appearance').length).toBeGreaterThan(0)
    expect(settingsSubpages('config:safety')).toEqual([])

    const rows = settingSearchTargets(TRANSLATIONS.en, true, 'en').map(row => row.id)

    expect(rows).toContain('appearance.theme')
    expect(rows).not.toContain('appearance.interface-mode')
    expect(rows).not.toContain('appearance.simplified-agents')
    expect(rows).not.toContain('appearance.pet')
  })

  it('keeps a toast and drops the button that leads to a removed page', () => {
    $notifications.set([])
    notify({
      action: RECOVERY_ACTIONS.openGateways(),
      kind: 'warning',
      message: 'm',
      secondaryAction: RECOVERY_ACTIONS.reload()
    })

    const [toast] = $notifications.get()

    expect(toast?.message).toBe('m')
    expect(toast?.action).toBeUndefined()
    expect(toast?.secondaryAction).toBeDefined()

    notify({ action: RECOVERY_ACTIONS.openGateways(), kind: 'info', message: 'n' })
    expect($notifications.get()[0]?.placement).toBe('bottom-right')
    $notifications.set([])
  })
})
