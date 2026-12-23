/**
 * The simple Webapp: what one owner uses in the browser, and nothing else.
 *
 * The lists name what STAYS. An entry that no list names is hidden, so a new upstream function does
 * not show up by itself. This hides functions, it is not a security boundary: the server still
 * answers every request. Native Desktop builds never enter the scope.
 */

import { isBrowserHostedDesktop } from './platform'

type Kept = readonly (RegExp | string)[]

const EVERYTHING: Kept = [/^/]

const KEPT = {
  /** App views (`AppView` in app/routes.ts). */
  views: ['artifacts', 'chat', 'cron', 'profiles', 'settings'],
  /** Destinations of the rail. Settings and the notifications bell stand in its foot. */
  rail: ['artifacts', 'chat', 'cron', 'profiles'],
  /** `?tab=` of the Settings pages. */
  settingsPages: ['config:appearance', 'keybinds', 'notifications', 'sessions'],
  /** `<page>:<subpage>`. */
  settingsSubpages: [
    /^config:appearance:(?!pet$)/,
    'keybinds:shortcuts',
    'notifications:alerts',
    'notifications:sounds',
    'sessions:archived'
  ],
  /** Rows of the Settings home. */
  settingsHome: ['appearance', 'keybinds', 'notifications', 'sessions'],
  /** Deep-link ids of the settings rows (`SETTING_IDS`). */
  settingRows: [
    'appearance.artwork',
    'appearance.backdrop',
    'appearance.chat-font',
    'appearance.chat-text-scale',
    'appearance.composer-autopredict',
    'appearance.composer-popout',
    'appearance.edge-hover-reveal',
    'appearance.embeds',
    'appearance.hide-code-diffs',
    'appearance.hide-thread-timeline',
    'appearance.intro-splash',
    'appearance.language',
    'appearance.reactions',
    'appearance.reading-width',
    'appearance.reasoning-collapsed',
    'appearance.resume-last-session',
    'appearance.session-density',
    'appearance.sidebar-style',
    'appearance.text-direction',
    'appearance.theme',
    'appearance.tool-view',
    'appearance.ui-scale',
    'appearance.user-bubble',
    /^notifications\./,
    /^sessions\./
  ],
  /** Items of the notifications tray. */
  tray: ['new-version', 'routine-result'],
  /** Command palette rows, those that a search adds included. */
  palette: [
    /^nav-(?:artifacts|cron|new|new-window|profiles|settings)$/,
    /^renamed-(?:agents|chats|library|routines)$/,
    /^(?:archived|goto|pinned)-/,
    /^session-(?!import$)/,
    /^appearance-(?:mode|theme)$/,
    /^(?:mode|search-mode|search-theme)-/,
    /^theme-(?!install$)/,
    /^(?:set|sp)-(?:config-appearance|sessions)$/,
    /^sp-setting(?:s-page)?:/,
    'cc-reload-window',
    'core:keybinds.panel'
  ],
  /** Keyboard actions, the fixed ones included. */
  keybinds: [
    'appearance.toggleMode',
    'composer.cancel',
    'composer.focus',
    'composer.help',
    'composer.history',
    'composer.mention',
    'composer.newline',
    'composer.queue',
    'composer.send',
    'composer.sendQueued',
    'composer.slash',
    'composer.steer',
    'keybinds.openPanel',
    'nav.artifacts',
    'nav.back',
    'nav.commandPalette',
    'nav.cron',
    'nav.forward',
    'nav.profiles',
    'nav.settings',
    'profile.default',
    'profile.next',
    'profile.prev',
    'session.archive',
    'session.focusSearch',
    'session.new',
    'session.newTab',
    'session.newWindow',
    'session.next',
    'session.prev',
    'session.togglePin',
    'session.undoArchive',
    'view.closeTab',
    'view.findInPage',
    'view.findNext',
    'view.findPrevious',
    'view.reopenTab',
    'view.selectionToComposer',
    'view.toggleRightSidebar',
    'view.toggleSidebar',
    /^conversation\./,
    /^profile\.switch\./,
    /^session\.slot\./,
    /^view\.tabSlot\./
  ],
  /** Built-in slash commands the composer suggests. Skills and the user's own commands always show. */
  slashSuggestions: [
    '/approve',
    '/bg',
    '/blueprint',
    '/branch',
    '/btw',
    '/compress',
    '/context',
    '/deny',
    '/goal',
    '/help',
    '/history',
    '/learn',
    '/loop',
    '/memory',
    '/new',
    '/palette',
    '/pause',
    '/personality',
    '/plan',
    '/queue',
    '/refine',
    '/resume',
    '/retry',
    '/review',
    '/save',
    '/skin',
    '/status',
    '/steer',
    '/stop',
    '/suggest',
    '/timestamps',
    '/title',
    '/undo'
  ],
  /** Buttons of a failed reply's card. */
  errorActions: ['compress', 'continue', 'edit_message', 'retry', 'retry_at_reset', 'start_new_session'],
  /** Desktop plugins. Bot Mode owns each agent's own chat. */
  plugins: ['hermes-bots']
} as const satisfies Record<string, Kept>

export type SimpleWebappList = keyof typeof KEPT

/** Contributions by registry area. The palette and the keybinds have their own lists above. */
const KEPT_CONTRIBUTIONS: Readonly<Record<string, Kept>> = {
  'chat.empty': EVERYTHING,
  'chat.header.identity': EVERYTHING,
  'chat.overlay': EVERYTHING,
  'composer.atCompletions': EVERYTHING,
  'composer.middleware': EVERYTHING,
  'composer.top': EVERYTHING,
  keybinds: EVERYTHING,
  layouts: EVERYTHING,
  palette: EVERYTHING,
  panes: ['chat-items', 'portal-overview', 'sessions', 'workspace', /^preview-tile:/, /^session-tile:/],
  themes: EVERYTHING,
  'transcript.directives': EVERYTHING,
  'transcript.toolMedia': EVERYTHING,
  'workspace.pageHeader': EVERYTHING
}

const names = (kept: Kept, id: string): boolean =>
  kept.some(entry => (typeof entry === 'string' ? entry === id : entry.test(id)))

/**
 * True in the browser-hosted Webapp only. `VITE_FULL_WEBAPP=1` is for tests alone (vitest.config.ts, and
 * the build that the e2e specs run): the upstream tests keep testing the upstream Webapp, and the tests
 * of this scope clear it.
 */
export function simpleWebapp(): boolean {
  return import.meta.env.VITE_FULL_WEBAPP !== '1' && isBrowserHostedDesktop()
}

/** Whether `id` shows on this surface. Always true outside the simple Webapp. */
export function webappShows(list: SimpleWebappList, id: string): boolean {
  return !simpleWebapp() || names(KEPT[list], id)
}

/** Whether a registry contribution resolves in its area. Always true outside the simple Webapp. */
export function webappShowsContribution(area: string, id: string): boolean {
  return !simpleWebapp() || (Object.hasOwn(KEPT_CONTRIBUTIONS, area) && names(KEPT_CONTRIBUTIONS[area], id))
}

/** Whether a location leads to a page the simple Webapp does not have. */
export function outsideSimpleWebapp(view: string, search: string): boolean {
  if (!webappShows('views', view)) {
    return true
  }

  if (view !== 'settings' || !simpleWebapp()) {
    return false
  }

  const params = new URLSearchParams(search)
  const page = params.get('tab') ?? 'home'

  // `agentProfile` turns the Settings route into the settings of one agent.
  return params.has('agentProfile') || (page !== 'home' && !webappShows('settingsPages', page))
}
