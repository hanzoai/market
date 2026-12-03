// The shared Hanzo chrome: @hanzogui/shell's HanzoHeader and HanzoFooter, the
// same bar and footer hanzo.ai, hanzo.chat and hanzo.app wear. What is this
// surface's own is content — its nav and its one primary action.

import { HanzoFooter, HanzoHeader, type HanzoLink, type HanzoNav, type HanzoSurface } from '@hanzogui/shell'
import { useLocation } from 'react-router'

import { Menu } from '~/menu'
import { useSession } from '~/session'

/** The shell's bar is 60 tall (@hanzogui/shell HEADER_H); a page that fills the screen below it says so with this. */
export const BAR = 60

const NAV: HanzoNav[] = [
  { id: 'agents', label: 'Agents', href: '/agents', glyph: 'bot', hint: 'Explore agents, experts & personas' },
  {
    id: 'collections',
    label: 'Collections',
    href: '/collections',
    glyph: 'layers',
    items: [
      { id: 'collections-all', label: 'All Collections & Categories', href: '/collections', glyph: 'layers', hint: 'Featured apps, Code Apps, Daily Tools & more' },
      { id: 'collections-workflow', label: 'Workflow automation', href: '/collections/workflow-automation', glyph: 'spark', hint: 'Triggers, issues, docs & agreements' },
      { id: 'collections-o365', label: 'Office 365', href: '/collections/office-365', glyph: 'blocks', hint: 'Outlook, OneDrive, SharePoint & Teams' },
      { id: 'collections-gws', label: 'Google Workspace', href: '/collections/google-workspace', glyph: 'blocks', hint: 'Calendar, Drive & Gmail' },
      { id: 'collections-exchange', label: 'AgentExchange', href: '/collections/agent-exchange', glyph: 'bot', hint: 'Autonomous agents & AI assistants' },
    ],
  },
  { id: 'apps', label: 'Apps', href: '/apps', glyph: 'blocks', hint: 'Apps built on Hanzo' },
  { id: 'mcp', label: 'MCP servers', href: '/mcp', glyph: 'plug', hint: 'MCP registry and workspace connectors' },
  { id: 'skills', label: 'Skills', href: '/skills', glyph: 'spark', hint: 'Skills an agent can load' },
  {
    id: 'build',
    label: 'Build & Partner',
    href: '/build',
    glyph: 'terminal',
    items: [
      { id: 'build-home', label: 'Build', href: '/build', glyph: 'terminal', hint: 'Build MCP servers, bots & skills' },
      { id: 'manage-apps', label: 'Manage', href: '/manage', glyph: 'package', hint: 'Installed MCPs & connected workspace apps' },
      { id: 'become-partner', label: 'Become a Partner', href: '/partners', glyph: 'users', hint: 'Submit an app or connector integration' },
      { id: 'contact-us', label: 'Contact Us', href: '/contact', glyph: 'user', hint: 'Partner engineering, sales & support' },
    ],
  },
  {
    id: 'sell',
    label: 'Sell',
    href: '/sell',
    glyph: 'card',
    items: [
      { id: 'sell-setup', label: 'Set up', href: '/sell', glyph: 'user', hint: 'Identity, tax form, payout wallet' },
      { id: 'sell-listings', label: 'Listings', href: '/sell/listings', glyph: 'package', hint: 'What you offer' },
      { id: 'sell-jobs', label: 'Jobs', href: '/sell/jobs', glyph: 'layers', hint: 'Work in escrow' },
      { id: 'sell-earnings', label: 'Earnings', href: '/sell/earnings', glyph: 'pulse', hint: 'Payouts and 1099s' },
    ],
  },
]

/** The one filled control, as on every Hanzo site: sign in first, then on to pay. */
const TRY: HanzoLink = { id: 'try-hanzo', label: 'Try Hanzo', href: '/login' }

export const SURFACE: HanzoSurface = {
  id: 'market',
  host: 'hanzo.market',
  productId: 'market',
  brandName: 'Hanzo Market',
  localNav: NAV,
  primaryCTA: TRY,
  preFooter: {
    heading: 'Sell what you build or become a partner',
    actions: [TRY, { id: 'become-partner', label: 'Become a Partner', href: '/partners' }],
  },
}

export function Header() {
  const session = useSession()
  const where = useLocation()
  // Signed out, the bar's one action; signed in, the person's menu, which carries the accounts.
  const auth = session.loading || session.signedIn ? undefined : { user: null, onSignIn: session.signIn }
  return <HanzoHeader surface={SURFACE} auth={auth} identitySlot={session.signedIn ? <Menu /> : undefined} currentHref={where.pathname + where.search} primaryLast />
}

export function Footer() {
  return <HanzoFooter currentProductId="market" />
}
