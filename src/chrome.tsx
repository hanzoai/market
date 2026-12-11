// The shared Hanzo chrome: @hanzogui/shell's HanzoHeader and HanzoFooter, the
// same bar and footer hanzo.ai, hanzo.chat and hanzo.app wear. What is this
// surface's own is content — its nav and its one primary action.

import { HanzoFooter, HanzoHeader, type HanzoLink, type HanzoNav, type HanzoSurface } from '@hanzogui/shell'
import { Text, XStack, YStack } from '@hanzo/ui'
import { useLocation } from 'react-router'

import { Menu } from '~/menu'
import { useSession } from '~/session'

/** The shell's bar is 60 tall (@hanzogui/shell HEADER_H); a page that fills the screen below it says so with this. */
export const BAR = 60

/**
 * The family, in the words hanzo.ai/apps, hanzo.market and hanzo.network all use:
 * Hanzo's own apps, this market, and the network underneath. Market is this site.
 */
export const FAMILY: { id: 'apps' | 'market' | 'network'; label: string; href: string; host: string; says: string }[] = [
  { id: 'apps', label: 'Apps', href: 'https://hanzo.ai/apps', host: 'hanzo.ai/apps', says: 'Hanzo’s own apps. Open one, and see what your plan includes.' },
  { id: 'market', label: 'Market', href: 'https://hanzo.market', host: 'hanzo.market', says: 'Find, install, hire and sell work from people, bots and agents.' },
  { id: 'network', label: 'Network', href: 'https://hanzo.network', host: 'hanzo.network', says: 'The open network underneath: compute, verification and settlement.' },
]

const GLYPH = { apps: 'blocks', market: 'package', network: 'globe' } as const

const NAV: HanzoNav[] = [
  { id: 'agents', label: 'Agents', href: '/agents', glyph: 'bot', hint: 'Hire or run an agent' },
  { id: 'experts', label: 'Experts', href: '/experts', glyph: 'users', hint: 'Book a person for a job' },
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
  {
    id: 'family',
    label: 'Hanzo',
    href: 'https://hanzo.ai/apps',
    glyph: 'globe',
    // Market is this site: its row is home, which the bar marks current there.
    items: FAMILY.map((f) => ({ id: `family-${f.id}`, label: f.label, href: f.id === 'market' ? '/' : f.href, hint: f.says, glyph: GLYPH[f.id], external: f.id !== 'market' })),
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

/** The family, above the shared footer (which has no slot of its own): Market is where the reader is. */
function Family() {
  return (
    <YStack borderTopWidth={1} borderColor="$borderColor" render="nav" aria-label="Hanzo family" data-family="">
      <XStack width="100%" maxW={1216} mx="auto" px={32} py="$5" gap="$5" flexWrap="wrap">
        {FAMILY.map((f) => {
          const here = f.id === 'market'
          const face = (
            <YStack gap="$1">
              <XStack items="baseline" gap="$2">
                <Text fontSize="$3" fontWeight="600" color="$ink">
                  {f.label}
                </Text>
                <Text fontSize="$1" color="$quiet">
                  {here ? `${f.host} · you are here` : f.host}
                </Text>
              </XStack>
              <Text fontSize="$2" color="$soft">
                {f.says}
              </Text>
            </YStack>
          )
          return (
            <YStack key={f.id} flex={1} minW={240} data-member={f.id}>
              {here ? (
                <YStack aria-current="page">{face}</YStack>
              ) : (
                <a href={f.href} style={{ textDecoration: 'none' }}>
                  {face}
                </a>
              )}
            </YStack>
          )
        })}
      </XStack>
    </YStack>
  )
}

export function Footer() {
  return (
    <>
      <Family />
      <HanzoFooter currentProductId="market" />
    </>
  )
}
