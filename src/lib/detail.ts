// A listing page, whatever the item came from. Each source maps to one `Detail`,
// which carries everything the page shows: what it is, who offers it, its
// reputation, how to get it, and how to reach it from docs, the CLI and MCP.

import { GATEWAY, web } from '~/lib/api'
import { fromApp, fromListing, fromMcp, fromPersona, fromSkill, fromTemplate, sellerName, type Item } from '~/lib/catalog'
import { facts as expertFacts } from '~/lib/expert'
import type { AppEntry, CapabilitySpec, McpListing, Reputation, ShopListing, SkillEntry } from '~/lib/market'
import { free } from '~/lib/money'
import { findPersona, personaSummary } from '~/lib/personas'
import { TEMPLATES } from '~/lib/templates'

export const DOCS = 'https://docs.hanzo.ai'

/** How an item is obtained. */
export type Get =
  /** Free: activate it for the org in one call. */
  | { how: 'install'; tool: string }
  /** Connect a server from the MCP registry. */
  | { how: 'connect'; listing: string }
  /** Through checkout: a priced platform tool is paid per call; everything else a seller lists is hired for a job, clearance first. */
  | { how: 'checkout'; listing: string; hire: boolean }
  /** Nothing to install: open it where it lives. */
  | { how: 'open'; href: string }

export interface Detail {
  item: Item
  body: string
  facts: [string, string][]
  reputation: Reputation | null
  links: { label: string; href: string }[]
  get: Get
  /** The CLI line that does what the primary action does. */
  cli: string | null
  /** The MCP tool call that does the same, as hanzo-mcp exposes it. */
  mcp: { tool: string; op: string; input: Record<string, string> } | null
  /** Present when this listing is a Kai capability over the shared representation. */
  capability?: CapabilitySpec
}

/** A listing's docs: an https URL, or a path on docs.hanzo.ai (cloud admits nothing else). */
export function docs(at: string | undefined): string | null {
  if (at?.startsWith('/') && !at.startsWith('//')) return `${DOCS}${at}`
  return web(at)
}

export function listingDetail(l: ShopListing): Detail {
  const installable = l.kind === 'tool' || l.kind === 'capability'
  const get: Get = installable && free(l.price) ? { how: 'install', tool: l.tool } : { how: 'checkout', listing: l.id, hire: !installable }
  const item = fromListing(l)
  const cap = l.capability
  const links: { label: string; href: string }[] = [{ label: 'Documentation', href: docs(l.links.docs ?? l.docs) ?? `${DOCS}/docs/api` }]
  if (cap && free(l.price)) {
    links.unshift({ label: 'Download .tar weights', href: `${GATEWAY}/v1/marketplace/shop/${encodeURIComponent(l.id)}/weights` })
  }
  return {
    item,
    body: l.description,
    facts: [
      ['Seller', sellerName(l.seller.org)],
      ['Tax form', l.seller.documented ? 'Certified' : 'Not on file'],
      ...(item.expert
        ? expertFacts(item.expert)
        : ([[l.kind === 'tool' ? 'Tool' : l.kind === 'capability' ? 'Capability' : 'Sells', l.tool]] as [string, string][])),
      ...(l.category ? ([['Category', l.category]] as [string, string][]) : []),
      ...(cap
        ? ([
            ['Representation', `${cap.representation.slice(0, 16)}…`],
            ['Route', `${cap.questionKey} (${cap.questionType})`],
            ['Verified eval', `+${cap.repairs} repairs / -${cap.damage} damage / OOD ${cap.oodMoved}`],
            ['Latency', `+${cap.latencyUs} µs`],
            ['License', cap.license],
          ] as [string, string][])
        : []),
      ['Listed', new Date(l.createdAt * 1000).toISOString().slice(0, 10)],
    ],
    reputation: l.reputation,
    links,
    get,
    // The command and the MCP operation are the platform's own words for this listing.
    cli: l.links.cli,
    mcp: { tool: l.links.mcp.tool, op: l.links.mcp.op, input: installable ? { tool: l.tool } : { listing: l.id, brief: '<brief>', amount: '<usd>' } },
    capability: cap,
  }
}

export function appDetail(e: AppEntry): Detail {
  const url = web(e.url)
  const repo = web(e.repo)
  const links: { label: string; href: string }[] = []
  if (url) links.push({ label: 'Open app', href: url })
  if (repo) links.push({ label: 'Source', href: repo })
  links.push({ label: 'Documentation', href: `${DOCS}/docs/projects` })
  const facts: [string, string][] = [['Built by', e.org]]
  if (e.language) facts.push(['Language', e.language])
  if (e.archetype) facts.push(['Kind', e.archetype])
  if (e.license) facts.push(['License', e.license])
  if (e.updated) facts.push(['Updated', e.updated.slice(0, 10)])
  facts.push(['Forkable', e.forkable ? 'Yes' : 'No'])
  return {
    item: fromApp(e),
    body: e.description ?? '',
    facts,
    reputation: typeof e.stars === 'number' ? { rating: null, reviews: 0, installs: e.stars, jobs: { completed: 0, disputed: 0 } } : null,
    links,
    get: { how: 'open', href: url ?? repo ?? '' },
    cli: `hanzo catalog get --q ${e.name} --org ${e.org}`,
    mcp: { tool: 'catalog', op: 'get_catalog', input: { q: e.name, org: e.org } },
  }
}

export function skillDetail(s: SkillEntry, doc: string, base: string): Detail {
  return {
    item: fromSkill(s),
    body: doc || s.description,
    facts: [
      ['Service', s.service],
      ['Offered by', 'Hanzo'],
    ],
    reputation: null,
    links: [
      { label: 'SKILL.md', href: `${base}/.well-known/agent-skills/${encodeURIComponent(s.name)}/SKILL.md` },
      { label: 'Documentation', href: `${DOCS}/docs/api` },
    ],
    get: { how: 'install', tool: s.name },
    cli: `hanzo marketplace install --tool ${s.name}`,
    mcp: { tool: 'marketplace', op: 'post_marketplace_install', input: { tool: s.name } },
  }
}

export function mcpDetail(m: McpListing): Detail {
  const site = web(m.site)
  const repo = web(m.repo)
  const links: { label: string; href: string }[] = []
  if (site) links.push({ label: 'Website', href: site })
  if (repo) links.push({ label: 'Source', href: repo })
  links.push({ label: 'Documentation', href: `${DOCS}/docs/mcp` })
  return {
    item: fromMcp(m),
    body: m.description,
    facts: [
      ['Vendor', m.vendor],
      ...(m.category ? ([['Category', m.category]] as [string, string][]) : []),
      ...(m.plan ? ([['Plan', m.plan]] as [string, string][]) : []),
      ['Version', m.version],
      ['Transports', m.transports.join(', ') || '—'],
      ...(m.official ? ([['Official', 'Yes']] as [string, string][]) : []),
    ],
    reputation: null,
    links,
    get: { how: 'connect', listing: m.id },
    cli: `hanzo tool mcp servers create --listing ${m.id}`,
    mcp: { tool: 'tool', op: 'post_tool_mcp_servers', input: { listing: m.id } },
  }
}

export function templateDetail(slug: string): Detail {
  const t = TEMPLATES.find((item) => item.slug === slug)
  if (!t) throw new Error(`No template named ${slug}.`)
  return {
    item: fromTemplate(t),
    body: t.description,
    facts: [
      ['Category', t.category],
      ['Author', 'Hanzo OSS'],
      ['License', 'MIT'],
      ['Stack', 'Next.js / React / TypeScript / GUI'],
    ],
    reputation: null,
    links: [
      { label: 'Fork on GitHub', href: t.github ?? `https://github.com/hanzoai/universe/tree/main/templates/apps/${slug}` },
      { label: 'Documentation', href: `${DOCS}/docs/apps/templates` },
    ],
    get: { how: 'open', href: t.github ?? `https://github.com/hanzoai/universe/tree/main/templates/apps/${slug}` },
    cli: null,
    mcp: null,
  }
}

export function personaDetail(slug: string, doc = ''): Detail {
  const p = findPersona(slug)
  if (!p) throw new Error(`No persona named ${slug}.`)
  const chatUrl = `https://hanzo.ai/chat?persona=${encodeURIComponent(slug)}`
  const repoUrl = `https://github.com/hanzoai/personas/tree/main/personas/${encodeURIComponent(slug)}`
  return {
    item: fromPersona(p),
    body: doc.trim() || personaSummary(p),
    facts: [
      ['Category', p.category],
      ...(p.based ? ([['Based on', p.based]] as [string, string][]) : []),
      ['Package', '@hanzo/personas'],
      ['License', 'MIT / Apache-2.0'],
    ],
    reputation: null,
    links: [
      { label: 'Open in Hanzo Chat', href: chatUrl },
      { label: 'Fork / Contribute on GitHub', href: repoUrl },
      { label: 'Documentation', href: `${DOCS}/docs/agents` },
    ],
    get: { how: 'open', href: chatUrl },
    cli: null,
    mcp: null,
  }
}

/** The MCP call as the JSON a client sends to hanzo-mcp. */
export function mcpCall(d: Detail): string | null {
  if (!d.mcp) return null
  return JSON.stringify({ name: d.mcp.tool, arguments: { op: d.mcp.op, input: d.mcp.input } })
}
