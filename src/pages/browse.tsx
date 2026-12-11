// The one catalog: published listings, apps, skills and MCP servers, searched
// together and faceted by type. Each source is paged from its server, and every
// count is the server's total, so everything a source holds is reachable.

import { useEffect, useRef, useState } from 'react'
import { Box, Text, XStack, YStack } from '@hanzo/ui'
import { Link, useNavigate, useSearchParams } from 'react-router'

import {
  cards,
  fromApp,
  fromListing,
  fromMcp,
  fromPersona,
  fromSkill,
  fromTemplate,
  held,
  LABEL,
  matches,
  parseApps,
  parseMcpCatalog,
  parseShop,
  parseSkills,
  PATH,
  shown,
  tally,
  wanted,
  type Item,
  type Shelf,
  type Source,
} from '~/lib/catalog'
import { SchemaError, unbuilt, unsigned, why } from '~/lib/http'
import { apps, KINDS, mcpCatalog, shop, skills, type Kind, type Shop } from '~/lib/market'
import { personas } from '~/lib/personas'
import { mergeMcpCatalog, mergeShop } from '~/lib/registry'
import { templates } from '~/lib/templates'
import { useRead, useRun } from '~/lib/read'
import { useSession } from '~/session'
import { ExpertCard } from '~/pages/experts'
import { Act, Column, Eyebrow, Failed, Go, Nothing, Panel, Refusal, Find } from '~/ui'

/** Cards drawn per page, and asked of a server at a time. */
export const PAGE = 48

/** Bound remote catalog reads so a degraded API settles promptly onto the static snapshot. */
export const CATALOG_TIMEOUT_MS = 5_000

const SCAN_LIMIT = 200
const MAX_APP_SCANS = 10

interface Note {
  source: string
  says: string
  signIn?: boolean
  retry?: boolean
}

interface Found {
  shelves: Shelf[]
  /** The shop's own counts by kind, or null when the shop did not answer. */
  listed: Partial<Record<Kind, number>> | null
  /** One sentence per source that could not answer, keyed by source. */
  notes: Note[]
  /** Number of static OSS MCP defaults prepended to page 0 for offset math. */
  mcpExtras: number
}

async function readPublicApps(q: string, offset: number, limit: number): Promise<{ items: Item[]; total: number }> {
  const first = parseApps(await apps({ q, limit, offset }, CATALOG_TIMEOUT_MS))
  if (!first.filtered) {
    return { items: first.data.map(fromApp), total: first.total }
  }
  const collected = [...first.data]
  const seen = new Set(collected.map((e) => e.id))
  let cursor = offset + first.rawCount
  for (let step = 0; cursor < first.rawTotal && step < MAX_APP_SCANS; step++) {
    const next = parseApps(await apps({ q, limit: SCAN_LIMIT, offset: cursor }, CATALOG_TIMEOUT_MS))
    if (next.rawCount === 0) break
    for (const entry of next.data) {
      if (!seen.has(entry.id)) {
        seen.add(entry.id)
        collected.push(entry)
      }
    }
    cursor += next.rawCount
  }
  return { items: collected.map(fromApp), total: collected.length }
}

/** Synchronous built-in static catalog snapshot rendered immediately and on API degradation. */
export function staticSnapshot(q: string, type: Kind | ''): Found {
  const fallbackShop = mergeShop(null, q, type)
  const resPersonas = personas({ q, limit: PAGE, offset: 0 })
  const fallbackMcp = mergeMcpCatalog([], q)
  const resTemplates = templates({ q, limit: PAGE, offset: 0 })
  const shelves: Shelf[] = [
    { source: 'listings', kind: null, items: fallbackShop.listings.map(fromListing), total: fallbackShop.total },
    { source: 'personas', kind: 'persona', items: resPersonas.personas.map(fromPersona), total: resPersonas.total },
    { source: 'mcp', kind: 'mcp', items: fallbackMcp.catalog.map(fromMcp), total: fallbackMcp.total },
    { source: 'templates', kind: 'template', items: resTemplates.templates.map(fromTemplate), total: resTemplates.total },
  ]
  return {
    shelves,
    listed: fallbackShop.facets.kind,
    notes: [],
    mcpExtras: fallbackMcp.added,
  }
}

/** One page of a server-paged source. */
async function page(
  source: Source,
  q: string,
  type: Kind | '',
  offset: number,
  limit: number,
  mcpExtras = 0,
): Promise<{ items: Item[]; total: number; listed?: Shop['facets']['kind']; mcpExtras?: number }> {
  if (source === 'listings') {
    const parsed = parseShop(await shop({ q, kind: type, limit, offset }, CATALOG_TIMEOUT_MS))
    const m = offset === 0 ? mergeShop(parsed, q, type) : parsed
    return { items: m.listings.map(fromListing), total: m.total, listed: m.facets.kind }
  }
  if (source === 'personas') {
    const res = personas({ q, limit, offset })
    return { items: res.personas.map(fromPersona), total: res.total }
  }
  if (source === 'apps') return readPublicApps(q, offset, limit)
  if (source === 'templates') {
    const res = templates({ q, limit, offset })
    return { items: res.templates.map(fromTemplate), total: res.total }
  }
  const serverOffset = offset === 0 ? 0 : Math.max(0, offset - mcpExtras)
  const parsed = parseMcpCatalog(await mcpCatalog({ q, limit, offset: serverOffset }, CATALOG_TIMEOUT_MS))
  if (offset === 0) {
    const m = mergeMcpCatalog(parsed.catalog, q, parsed.total)
    return { items: m.catalog.map(fromMcp), total: m.total, mcpExtras: m.added }
  }
  return { items: parsed.catalog.map(fromMcp), total: parsed.total + mcpExtras, mcpExtras }
}

const isRemoteOutage = (reason: unknown): boolean =>
  !unsigned(reason) && !unbuilt(reason) && !(reason instanceof SchemaError)

function noteFor(source: string, label: string, reason: unknown): Note {
  if (unsigned(reason)) {
    return { source, says: `Sign in to load ${label.toLowerCase()}.`, signIn: true }
  }
  return { source, says: `${label}: ${why(reason)}`, retry: true }
}

/** The first page of every source: what this view shows, and every type's count. */
async function find(q: string, type: Kind | ''): Promise<Found> {
  const notes: Note[] = []
  const [listed, personified, built, skilled, served, templated] = await Promise.allSettled([
    page('listings', q, type, 0, PAGE),
    page('personas', q, type, 0, PAGE),
    page('apps', q, type, 0, PAGE),
    skills(CATALOG_TIMEOUT_MS).then(parseSkills),
    page('mcp', q, type, 0, PAGE),
    page('templates', q, type, 0, PAGE),
  ])
  const shelves: Shelf[] = []
  if (listed.status === 'fulfilled') {
    shelves.push({ source: 'listings', kind: null, items: listed.value.items, total: listed.value.total })
  } else {
    const fallback = mergeShop(null, q, type)
    shelves.push({ source: 'listings', kind: null, items: fallback.listings.map(fromListing), total: fallback.total })
    if (unsigned(listed.reason)) notes.push({ source: 'listings', says: 'Sign in to load seller listings.', signIn: true })
    else if (unbuilt(listed.reason))
      notes.push({ source: 'listings', says: 'Listings published by sellers appear here once the public shop is live.' })
    else notes.push({ source: 'listings', says: `Seller listings: ${why(listed.reason)}`, retry: true })
  }

  if (personified.status === 'fulfilled') {
    shelves.push({ source: 'personas', kind: 'persona', items: personified.value.items, total: personified.value.total })
  }

  if (built.status === 'fulfilled') {
    shelves.push({ source: 'apps', kind: 'app', items: built.value.items, total: built.value.total })
  } else {
    notes.push(noteFor('apps', 'Apps', built.reason))
  }

  if (skilled.status === 'fulfilled') {
    // The skills directory is one document: read whole, searched here.
    const hit = skilled.value.skills.map(fromSkill).filter((i) => matches(i, q))
    shelves.push({ source: 'skills', kind: 'skill', items: hit, total: hit.length })
  } else {
    notes.push(noteFor('skills', 'Skills', skilled.reason))
  }

  let mcpExtras = 0
  if (served.status === 'fulfilled') {
    mcpExtras = served.value.mcpExtras ?? 0
    shelves.push({ source: 'mcp', kind: 'mcp', items: served.value.items, total: served.value.total })
  } else {
    const fallback = mergeMcpCatalog([], q)
    mcpExtras = fallback.added
    shelves.push({ source: 'mcp', kind: 'mcp', items: fallback.catalog.map(fromMcp), total: fallback.total })
    if (unsigned(served.reason))
      notes.push({ source: 'mcp', says: 'Sign in to include MCP servers from the registry.', signIn: true })
    else notes.push({ source: 'mcp', says: `MCP servers: ${why(served.reason)}`, retry: true })
  }

  if (templated.status === 'fulfilled') {
    shelves.push({ source: 'templates', kind: 'template', items: templated.value.items, total: templated.value.total })
  }

  const listedFacets =
    listed.status === 'fulfilled'
      ? (listed.value.listed ?? null)
      : mergeShop(null, q, type).facets.kind

  const allRemoteDown =
    listed.status === 'rejected' &&
    built.status === 'rejected' &&
    skilled.status === 'rejected' &&
    served.status === 'rejected' &&
    isRemoteOutage(listed.reason) &&
    isRemoteOutage(built.reason) &&
    isRemoteOutage(skilled.reason) &&
    isRemoteOutage(served.reason)

  const finalNotes: Note[] = allRemoteDown
    ? [{ source: 'offline', says: 'Live catalog is temporarily unavailable — showing the built-in offline catalog.', retry: true }]
    : notes

  return { shelves, listed: listedFacets, notes: finalNotes, mcpExtras }
}

export function Browse({ kind }: { kind?: Kind }) {
  const session = useSession()
  const go = useNavigate()
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const type: Kind | '' = kind ?? ''

  const view = `${q}\n${type}`
  const found = useRead(() => find(q, type), [view])
  const prevSignedIn = useRef(session.signedIn)
  useEffect(() => {
    if (session.signedIn && !prevSignedIn.current && found.it?.notes.some((n) => n.signIn)) {
      found.again()
    }
    prevSignedIn.current = session.signedIn
  }, [session.signedIn, found])

  // What "Show more" read since, for this view only.
  const [more, setMore] = useState<{ view: string; pages: number; shelves: Shelf[] } | null>(null)
  const mine = more?.view === view ? more : null
  const snapshot = staticSnapshot(q, type)
  const active = found.it ?? snapshot
  const shelves = mine?.shelves ?? active.shelves
  const pages = mine?.pages ?? 1
  const visible = shown(shelves, type)
  const drawn = cards(visible, pages * PAGE)
  const left = Math.max(0, held(visible) - drawn.length)
  const counts = tally(active.listed ?? null, shelves)
  const all = KINDS.reduce((n, k) => n + counts[k], 0)
  const hasCounts = Boolean(found.it) || drawn.length > 0
  const reading = useRun()

  const showMore = () =>
    void reading.run(async () => {
      const next = pages + 1
      const asks = wanted(visible, next * PAGE)
      const mcpExtras = found.it?.mcpExtras ?? 0
      const got = await Promise.all(
        asks.map((a) => page(a.source, q, type, a.offset, a.limit, mcpExtras).then((r) => [a.source, r.items] as const)),
      )
      const add = new Map(got)
      setMore({ view, pages: next, shelves: shelves.map((s) => ({ ...s, items: [...s.items, ...(add.get(s.source) ?? [])] })) })
    })

  const search = (next: string) => {
    const p = new URLSearchParams(params)
    if (next) p.set('q', next)
    else p.delete('q')
    setParams(p)
  }
  const facet = (k: Kind | '') => go({ pathname: k ? PATH[k] : '/', search: q ? `?q=${encodeURIComponent(q)}` : '' })

  return (
    <YStack width="100%" pb="$8">
      <YStack items="center" gap="$4" px={32} pt="$10" pb="$6">
        <Eyebrow>Hanzo Market</Eyebrow>
        <Text render="h1" fontSize="$10" lineHeight="$10" fontWeight="600" color="$ink" text="center" maxW={880}>
          Agents, personas, apps, skills, MCP servers and tools
        </Text>
        <Text fontSize="$4" color="$soft" text="center" maxW={680}>
          Install open-source agents, personas, skills, connectors, and MCP servers, hire an agent for a job, or contribute and get paid over x402 when people use your work.
        </Text>
        <Find q={q} label="Search the marketplace" hint="Search agents, apps, skills, MCP servers" onSearch={search} />
        <XStack gap="$2" flexWrap="wrap" justify="center" role="group" aria-label="Type">
          <Act on={!type} onPress={() => facet('')}>
            All {hasCounts ? all : ''}
          </Act>
          {KINDS.map((k) => (
            <Act key={k} on={type === k} onPress={() => facet(k)}>
              {LABEL[k].many} {hasCounts ? counts[k] : ''}
            </Act>
          ))}
        </XStack>
      </YStack>

      <Column gap="$4" py="$0">
        {found.failed ? <Failed what="search the marketplace" why={found.failed} /> : null}
        {found.it?.notes.map((n) => (
          <XStack key={n.source} items="center" gap="$3" flexWrap="wrap" data-note={n.source} role={n.retry ? 'alert' : 'status'}>
            <Text fontSize="$2" color="$quiet">
              {n.says}
            </Text>
            {n.signIn && !session.signedIn ? (
              <Act onPress={session.signIn}>Sign in</Act>
            ) : null}
            {n.retry ? <Act onPress={found.again}>Retry</Act> : null}
          </XStack>
        ))}
        {found.loading && !found.it && !drawn.length ? <Nothing says="Loading the catalog…" /> : null}
        {found.it && !drawn.length ? (
          <Nothing says={q ? `Nothing matches “${q}”.` : 'Nothing here yet.'} />
        ) : null}
        <Box style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
          {drawn.map((item) => (
            <Card key={item.key} item={item} />
          ))}
        </Box>
        {left > 0 ? (
          <XStack justify="center" pt="$4">
            <Act disabled={reading.busy} onPress={showMore}>
              Show more · {left} left
            </Act>
          </XStack>
        ) : null}
        <Refusal says={reading.failed} />
        <Panel gap="$3">
          <XStack justify="space-between" items="center" flexWrap="wrap" gap="$4">
            <YStack gap="$1" flex={1} minW={260}>
              <Text fontSize="$4" fontWeight="600" color="$ink">
                Open Source & Creator Revenue (x402)
              </Text>
              <Text fontSize="$2" color="$soft">
                Every Hanzo persona, default agent, skill, MCP server, connector, and app template is open-source. Fork and contribute on GitHub, or publish your listing with a payout wallet and get paid automatically over x402 whenever people or agents use your work.
              </Text>
            </YStack>
            <XStack gap="$2" flexWrap="wrap">
              <Go to="/sell" loud>
                Publish & get paid
              </Go>
              <Go to="https://github.com/hanzoai/personas">Personas OSS</Go>
              <Go to="https://github.com/hanzoai/agents">Agents OSS</Go>
              <Go to="https://github.com/hanzoai/mcp">MCP & Connectors OSS</Go>
              <Go to="https://github.com/hanzoai/skills">Skills OSS</Go>
            </XStack>
          </XStack>
        </Panel>
        <YStack pt="$4" data-continuity="ecosystem">
          <Panel>
            <XStack items="center" justify="space-between" flexWrap="wrap" gap="$3">
              <YStack gap="$1" flex={1} minW={240}>
                <Text fontSize="$3" fontWeight="600" color="$ink">
                  One Ecosystem: Hanzo App, Market, Network &amp; Certified Sensei
                </Text>
                <Text fontSize="$2" color="$soft">
                  Open first-party apps in Hanzo App, deploy or provide open compute on Hanzo Network, install the CLI at hanzo.sh, earn free L1–L3 credentials at Hanzo University, and unlock verified human Sensei work on Sensei Group.
                </Text>
              </YStack>
              <XStack gap="$2" flexWrap="wrap">
                <Go to="https://hanzo.app">Hanzo App</Go>
                <Go to="https://hanzo.network">Hanzo Network</Go>
                <Go to="https://hanzo.ai/university">Hanzo University (L1–L9)</Go>
                <Go to="https://sensei.group">Sensei Group (L3+)</Go>
                <Go to="https://hanzo.sh">Install CLI</Go>
                <Go to="https://hanzo.ai/bounty">Open Bounties</Go>
              </XStack>
            </XStack>
          </Panel>
        </YStack>
      </Column>
    </YStack>
  )
}

export function Card({ item }: { item: Item }) {
  if (item.expert) return <ExpertCard item={item} expert={item.expert} />
  return (
    <Link to={item.href} style={{ textDecoration: 'none', display: 'flex' }} data-item={item.key}>
      <YStack
        flex={1}
        gap="$2"
        p="$5"
        rounded="$4"
        borderWidth={1}
        borderColor="$borderColor"
        hoverStyle={{ bg: '$hover' }}
      >
        <XStack items="center" justify="space-between" gap="$2">
          <Text fontSize="$1" color="$quiet">
            {LABEL[item.kind].one}
          </Text>
          <Text fontSize="$1" color={item.price ? '$ink' : '$quiet'}>
            {item.price ?? 'Free'}
          </Text>
        </XStack>
        <Text render="h3" fontSize="$5" fontWeight="600" color="$ink" numberOfLines={1}>
          {item.title}
        </Text>
        <Text fontSize="$2" color="$soft" numberOfLines={3} grow={1}>
          {item.summary || 'No description.'}
        </Text>
        <Text fontSize="$1" color="$quiet" numberOfLines={1}>
          {item.by}
        </Text>
      </YStack>
    </Link>
  )
}
