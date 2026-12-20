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
  { id: 'agents', label: 'Agents', href: '/agents', glyph: 'bot', hint: 'Hire or run an agent' },
  { id: 'experts', label: 'Experts', href: '/experts', glyph: 'users', hint: 'Book a person for a job' },
  { id: 'memory', label: 'Memory', href: '/memory', glyph: 'cpu', hint: 'Programmable .hmem memory banks on Hanzo L1' },
  { id: 'collections', label: 'Collections', href: '/collections', glyph: 'layers', hint: 'Live Hanzo L1 on-chain collections' },
  { id: 'personas', label: 'Personas', href: '/personas', glyph: 'user', hint: '1,042 open-source personas' },
  { id: 'apps', label: 'Apps', href: '/apps', glyph: 'blocks', hint: 'Apps built on Hanzo' },
  { id: 'skills', label: 'Skills', href: '/skills', glyph: 'spark', hint: 'Skills an agent can load' },
  { id: 'mcp', label: 'MCP servers', href: '/mcp', glyph: 'plug', hint: 'MCP servers and connectors' },
  { id: 'tools', label: 'Tools', href: '/tools', glyph: 'terminal', hint: 'Platform tools over x402' },
  { id: 'templates', label: 'Templates', href: '/templates', glyph: 'layers', hint: 'Open-source starter templates' },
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
  preFooter: { heading: 'Sell what you build', actions: [TRY] },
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
