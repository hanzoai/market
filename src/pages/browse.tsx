// The one catalog: published listings, apps, skills and MCP servers, searched
// together and faceted by type. Each source is paged from its server, and every
// count is the server's total, so everything a source holds is reachable.

import { useState } from 'react'
import { Box, Text, XStack, YStack } from '@hanzo/ui'
import { Link, useNavigate, useSearchParams } from 'react-router'

import { ALL_CATEGORIES, CURATED_COLLECTIONS, listingsForCategory, listingsForCollection, POPULAR_CATEGORIES } from '~/lib/collections'
import { cards, fromApp, fromListing, fromMcp, fromPersona, fromSkill, fromTemplate, held, LABEL, matches, PATH, shown, tally, wanted, type Item, type Shelf, type Source } from '~/lib/catalog'
import { unbuilt, unsigned, why } from '~/lib/http'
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

interface Found {
  shelves: Shelf[]
  /** The shop's own counts by kind, or null when the shop did not answer. */
  listed: Partial<Record<Kind, number>> | null
  /** One sentence per source that could not answer, keyed by source. */
  notes: { source: string; says: string; signIn?: boolean }[]
}

/** One page of a server-paged source. */
function page(source: Source, q: string, type: Kind | '', offset: number, limit: number): Promise<{ items: Item[]; total: number; listed?: Shop['facets']['kind'] }> {
  if (source === 'listings')
    return shop({ q, kind: type, limit, offset }).then((r) => {
      const m = offset === 0 ? mergeShop(r, q, type) : r
      return { items: m.listings.map(fromListing), total: m.total, listed: m.facets.kind }
    })
  if (source === 'personas') {
    const res = personas({ q, limit, offset })
    return Promise.resolve({ items: res.personas.map(fromPersona), total: res.total })
  }
  if (source === 'apps') return apps({ q, limit, offset }).then((r) => ({ items: r.data.map(fromApp), total: r.total }))
  if (source === 'templates') {
    const res = templates({ q, limit, offset })
    return Promise.resolve({ items: res.templates.map(fromTemplate), total: res.total })
  }
  return mcpCatalog({ q, limit, offset })
    .then((r) => {
      const m = mergeMcpCatalog(r.catalog, q)
      return { items: m.catalog.slice(offset, offset + limit).map(fromMcp), total: m.total }
    })
    .catch(() => {
      const m = mergeMcpCatalog([], q)
      return { items: m.catalog.slice(offset, offset + limit).map(fromMcp), total: m.total }
    })
}

/** The first page of every source: what this view shows, and every type's count. */
async function find(q: string, type: Kind | '', signedIn: boolean): Promise<Found> {
  const notes: Found['notes'] = []
  const [listed, personified, built, skilled, served, templated] = await Promise.allSettled([
    page('listings', q, type, 0, PAGE),
    page('personas', q, type, 0, PAGE),
    page('apps', q, type, 0, PAGE),
    skills(),
    page('mcp', q, type, 0, PAGE),
    page('templates', q, type, 0, PAGE),
  ])
  const shelves: Shelf[] = []
  if (listed.status === 'fulfilled') shelves.push({ source: 'listings', kind: null, items: listed.value.items, total: listed.value.total })
  else {
    const fallback = mergeShop(null, q, type)
    shelves.push({ source: 'listings', kind: null, items: fallback.listings.map(fromListing), total: fallback.total })
    if (unbuilt(listed.reason))
      notes.push({ source: 'listings', says: 'Listings published by sellers appear here once the public shop is live.' })
    else notes.push({ source: 'listings', says: `Seller listings: ${why(listed.reason)}` })
  }

  if (personified.status === 'fulfilled') shelves.push({ source: 'personas', kind: 'persona', items: personified.value.items, total: personified.value.total })

  if (built.status === 'fulfilled') shelves.push({ source: 'apps', kind: 'app', items: built.value.items, total: built.value.total })
  else notes.push({ source: 'apps', says: `Apps: ${why(built.reason)}` })

  if (skilled.status === 'fulfilled') {
    // The skills directory is one document: read whole, searched here.
    const hit = skilled.value.skills.map(fromSkill).filter((i) => matches(i, q))
    shelves.push({ source: 'skills', kind: 'skill', items: hit, total: hit.length })
  } else notes.push({ source: 'skills', says: `Skills: ${why(skilled.reason)}` })

  if (served.status === 'fulfilled') shelves.push({ source: 'mcp', kind: 'mcp', items: served.value.items, total: served.value.total })
  else if (!signedIn || unsigned(served.reason))
    notes.push({ source: 'mcp', says: 'Sign in to include MCP servers from the registry.', signIn: true })
  else notes.push({ source: 'mcp', says: `MCP servers: ${why(served.reason)}` })

  if (templated.status === 'fulfilled') shelves.push({ source: 'templates', kind: 'template', items: templated.value.items, total: templated.value.total })

  const listedFacets =
    listed.status === 'fulfilled'
      ? (listed.value.listed ?? null)
      : mergeShop(null, q, type).facets.kind

  return { shelves, listed: listedFacets, notes }
}

export function Browse({ kind }: { kind?: Kind }) {
  const session = useSession()
  const go = useNavigate()
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const type: Kind | '' = kind ?? ''

  const view = `${q}\n${type}\n${session.signedIn}`
  const found = useRead(session.loading ? null : () => find(q, type, session.signedIn), [view, session.loading])
  // What "Show more" read since, for this view only.
  const [more, setMore] = useState<{ view: string; pages: number; shelves: Shelf[] } | null>(null)
  const mine = more?.view === view ? more : null
  const shelves = mine?.shelves ?? found.it?.shelves ?? []
  const pages = mine?.pages ?? 1
  const visible = shown(shelves, type)
  const drawn = cards(visible, pages * PAGE)
  const left = held(visible) - drawn.length
  const counts = tally(found.it?.listed ?? null, shelves)
  const all = KINDS.reduce((n, k) => n + counts[k], 0)
  const reading = useRun()

  const showMore = () =>
    void reading.run(async () => {
      const next = pages + 1
      const asks = wanted(visible, next * PAGE)
      const got = await Promise.all(asks.map((a) => page(a.source, q, type, a.offset, a.limit).then((r) => [a.source, r.items] as const)))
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
            All {found.it ? all : ''}
          </Act>
          {KINDS.map((k) => (
            <Act key={k} on={type === k} onPress={() => facet(k)}>
              {LABEL[k].many} {found.it ? counts[k] : ''}
            </Act>
          ))}
        </XStack>
        <XStack gap="$2" flexWrap="wrap" justify="center" role="navigation" aria-label="Marketplace shortcuts">
          <Go to="/agents" loud>
            Explore Agents
          </Go>
          <Go to="/collections">Collections</Go>
          <Go to="/collections/agent-exchange">AgentExchange</Go>
          <Go to="/manage">Manage</Go>
          <Go to="/build">Build</Go>
          <Go to="/partners">Become a Partner</Go>
          <Go to="/contact">Contact Us</Go>
        </XStack>
      </YStack>

      <Column gap="$4" py="$0">
        {!q && (!type || type === 'mcp' || type === 'app') ? (
          <Panel gap="$3">
            <XStack justify="space-between" items="center" flexWrap="wrap" gap="$2">
              <Text fontSize="$3" fontWeight="600" color="$ink">
                Collections &amp; Popular Categories
              </Text>
              <Go to="/collections">See all collections &amp; shelves</Go>
            </XStack>
            <XStack gap="$2" flexWrap="wrap">
              {CURATED_COLLECTIONS.map((c) => (
                <Act key={c.slug} onPress={() => go(`/collections/${encodeURIComponent(c.slug)}`)}>
                  {c.title} ({listingsForCollection(c.slug).length})
                </Act>
              ))}
              {POPULAR_CATEGORIES.map((c) => (
                <Act key={c.slug} onPress={() => go(`/categories/${encodeURIComponent(c.slug)}`)}>
                  {c.title} ({listingsForCategory(c.slug).length})
                </Act>
              ))}
              {ALL_CATEGORIES.slice(POPULAR_CATEGORIES.length).map((c) => (
                <Act key={c.slug} onPress={() => go(`/categories/${encodeURIComponent(c.slug)}`)}>
                  {c.title} ({listingsForCategory(c.slug).length})
                </Act>
              ))}
            </XStack>
          </Panel>
        ) : null}
        {found.failed ? <Failed what="search the marketplace" why={found.failed} /> : null}
        {found.it?.notes.map((n) => (
          <XStack key={n.source} items="center" gap="$3" flexWrap="wrap" data-note={n.source}>
            <Text fontSize="$2" color="$quiet">
              {n.says}
            </Text>
            {n.signIn && !session.signedIn ? (
              <Act onPress={session.signIn}>Sign in</Act>
            ) : null}
          </XStack>
        ))}
        {!found.it && !found.failed ? <Nothing says="Loading the catalog…" /> : null}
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
              <Go to="/partners">Become a Partner</Go>
              <Go to="/contact">Contact Us</Go>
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
                  From CLI to L3–L9 Certified Sensei &amp; Escrowed Work
                </Text>
                <Text fontSize="$2" color="$soft">
                  Install the CLI at hanzo.sh, earn free L1–L3 credentials at Hanzo University, and unlock verified human Sensei work on Sensei Group.
                </Text>
              </YStack>
              <XStack gap="$2" flexWrap="wrap">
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
