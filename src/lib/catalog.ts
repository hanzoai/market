// One catalog out of four sources. Each source answers its own shape; this file
// is the only place those shapes become an `Item`, so browse, search, facets and
// the listing page all read one thing.
//
// Each source is a shelf, read from the server a page at a time. The catalog is
// the shelves end to end — seller listings first, then the directories in the
// order people shop them — and its counts are the servers' totals, never the
// number of cards loaded so far.

import { fees, profile, type Profile } from '~/lib/expert'
import { SchemaError } from '~/lib/http'
import {
  KINDS,
  type AppEntry,
  type Kind,
  type McpListing,
  type Reputation,
  type Shop,
  type ShopListing,
  type SkillEntry,
  type SkillIndex,
} from '~/lib/market'
import { each, free } from '~/lib/money'
import { personaSummary, type PersonaEntry } from '~/lib/personas'
import type { TemplateEntry } from '~/lib/templates'

export interface Item {
  /** Unique across sources. */
  key: string
  kind: Kind
  /** Storefront path of this item's page. */
  href: string
  title: string
  summary: string
  /** Who offers it: a seller org, a vendor, or Hanzo. */
  by: string
  /** A price line, or null when free. */
  price: string | null
  /** What an expert's card and page say, when the item is a person. */
  expert?: Profile
}

export const LABEL: Record<Kind, { one: string; many: string }> = {
  agent: { one: 'Agent', many: 'Agents' },
  expert: { one: 'Expert', many: 'Experts' },
  persona: { one: 'Persona', many: 'Personas' },
  capability: { one: 'Kai Capability', many: 'Kai Capabilities' },
  app: { one: 'App', many: 'Apps' },
  skill: { one: 'Skill', many: 'Skills' },
  mcp: { one: 'MCP server', many: 'MCP servers' },
  tool: { one: 'Tool', many: 'Tools' },
  template: { one: 'Template', many: 'Templates' },
}

/** Where each type is browsed. */
export const PATH: Record<Kind, string> = {
  agent: '/agents',
  expert: '/experts',
  persona: '/personas',
  capability: '/capabilities',
  app: '/apps',
  skill: '/skills',
  mcp: '/mcp',
  tool: '/tools',
  template: '/templates',
}

export function isKind(v: unknown): v is Kind {
  return typeof v === 'string' && (KINDS as readonly string[]).includes(v)
}

/** A seller as buyers know it: the reserved `admin` org is the platform itself, Hanzo. */
export const sellerName = (org: string) => (org === 'admin' ? 'Hanzo' : org)

export function fromListing(l: ShopListing): Item {
  const expert = profile(l)
  if (expert) {
    return {
      key: `listing:${l.id}`,
      kind: l.kind,
      href: `${PATH.expert}/${encodeURIComponent(l.id)}`,
      title: l.title,
      summary: l.description,
      by: sellerName(l.seller.org),
      price: fees(expert).join(' · ') || null,
      expert,
    }
  }
  return {
    key: `listing:${l.id}`,
    kind: l.kind,
    href: `/l/${encodeURIComponent(l.id)}`,
    title: l.title,
    summary: l.description,
    by: sellerName(l.seller.org),
    price: free(l.price) ? null : each(l.price, l.kind),
  }
}

export function fromApp(e: AppEntry): Item {
  return {
    key: `app:${e.id}`,
    kind: 'app',
    href: `/apps/${encodeURIComponent(e.org)}/${encodeURIComponent(e.name)}`,
    title: e.title || e.name,
    summary: e.description ?? '',
    by: e.org,
    price: null,
  }
}

export function fromSkill(s: SkillEntry): Item {
  return {
    key: `skill:${s.name}`,
    kind: 'skill',
    href: `/skills/${encodeURIComponent(s.name)}`,
    title: s.name,
    summary: s.description,
    by: 'Hanzo',
    price: null,
  }
}

export function fromMcp(m: McpListing): Item {
  return {
    key: `mcp:${m.id}`,
    kind: 'mcp',
    href: `/mcp/${encodeURIComponent(m.id)}`,
    title: m.title || m.name,
    summary: m.description,
    by: m.vendor,
    price: null,
  }
}

export function fromTemplate(t: TemplateEntry): Item {
  return {
    key: `template:${t.slug}`,
    kind: 'template',
    href: `/templates/${encodeURIComponent(t.slug)}`,
    title: t.title,
    summary: t.description,
    by: 'Hanzo OSS',
    price: null,
  }
}

export function fromPersona(p: PersonaEntry): Item {
  return {
    key: `persona:${p.slug}`,
    kind: 'persona',
    href: `/personas/${encodeURIComponent(p.slug)}`,
    title: p.called ? `${p.name} (${p.called})` : p.name,
    summary: personaSummary(p),
    by: 'Hanzo OSS',
    price: null,
  }
}

/** Case-insensitive match of every word in `q` against title, summary and seller. */
export function matches(item: Item, q: string): boolean {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return true
  const hay = `${item.title} ${item.summary} ${item.by}`.toLowerCase()
  return words.every((w) => hay.includes(w))
}

export type Source = 'listings' | 'personas' | 'apps' | 'mcp' | 'skills' | 'templates'

/** One source, as far as it has been read. */
export interface Shelf {
  source: Source
  /** The one kind a directory holds; null for seller listings, which hold every kind. */
  kind: Kind | null
  /** What has been read, in the server's order. */
  items: Item[]
  /** How many the source holds for this search. */
  total: number
}

/** The order shelves stand in: what sellers publish, then personas, apps, MCP servers, skills and OSS templates. */
const ORDER: Source[] = ['listings', 'personas', 'apps', 'mcp', 'skills', 'templates']

/** The shelves a view shows, in order: every shelf for all types, else the listings and that type's directory. */
export function shown(shelves: Shelf[], type: Kind | ''): Shelf[] {
  return shelves.filter((s) => !type || s.kind === null || s.kind === type).toSorted((a, b) => ORDER.indexOf(a.source) - ORDER.indexOf(b.source))
}

/** The ten publicly revealed first-party Hanzo apps (hanzo-inc/site#64, hanzo-inc/app#792). */
export const REVEALED_HANZO_APPS: ReadonlySet<string> = new Set([
  'chat',
  'bot',
  'studio',
  'design',
  'dev',
  'terminal',
  'flow',
  'team',
  'research',
  'science',
])

const FIRST_PARTY_ORGS = new Set(['hanzo', 'admin'])

/** Whether an app catalog entry is cleared for public display. */
export function isPublicApp(entry: Pick<AppEntry, 'org' | 'name' | 'scope' | 'hidden'>): boolean {
  if (entry.hidden === true) return false
  if (entry.scope && entry.scope !== 'public') return false
  const org = entry.org.trim().toLowerCase()
  if (!FIRST_PARTY_ORGS.has(org)) return true
  const bare = entry.name.trim().toLowerCase().replace(/^hanzo-/, '')
  return REVEALED_HANZO_APPS.has(bare)
}

/** Whether a static path under /apps/<org>/<name> may be published or retained in retired.json. */
export function isPublicAppPath(path: string): boolean {
  const m = /^\/apps\/([^/]+)\/([^/]+)$/.exec(path)
  if (!m) return true
  try {
    return isPublicApp({ org: decodeURIComponent(m[1]), name: decodeURIComponent(m[2]) })
  } catch {
    return false
  }
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const count = (v: unknown, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : fallback

const EMPTY_REP: Reputation = {
  rating: null,
  reviews: 0,
  installs: 0,
  jobs: { completed: 0, disputed: 0 },
}

function normalizeReputation(v: unknown): Reputation {
  if (!isRecord(v)) return EMPTY_REP
  const jobs = isRecord(v.jobs) ? v.jobs : {}
  return {
    rating: typeof v.rating === 'number' && Number.isFinite(v.rating) ? v.rating : null,
    reviews: count(v.reviews, 0),
    installs: count(v.installs, 0),
    jobs: { completed: count(jobs.completed, 0), disputed: count(jobs.disputed, 0) },
  }
}

function normalizeShopListing(raw: unknown): ShopListing | null {
  if (!isRecord(raw)) return null
  if (raw.public === false) return null
  if (typeof raw.id !== 'string' || !raw.id || !isKind(raw.kind) || typeof raw.title !== 'string') return null
  const sellerObj = isRecord(raw.seller) ? raw.seller : null
  const org =
    (sellerObj && typeof sellerObj.org === 'string' && sellerObj.org) ||
    (typeof raw.publisherOrg === 'string' && raw.publisherOrg) ||
    'hanzo'
  const linksObj = isRecord(raw.links) ? raw.links : null
  const mcpObj = linksObj && isRecord(linksObj.mcp) ? linksObj.mcp : null
  return {
    ...(raw as unknown as ShopListing),
    id: raw.id,
    publisherOrg: typeof raw.publisherOrg === 'string' && raw.publisherOrg ? raw.publisherOrg : org,
    kind: raw.kind,
    tool: typeof raw.tool === 'string' ? raw.tool : '',
    title: raw.title,
    description: typeof raw.description === 'string' ? raw.description : '',
    category: typeof raw.category === 'string' ? raw.category : '',
    price: typeof raw.price === 'string' ? raw.price : '0',
    currency: typeof raw.currency === 'string' && raw.currency ? raw.currency : 'USD',
    public: true,
    createdAt: count(raw.createdAt, 0),
    updatedAt: count(raw.updatedAt, 0),
    seller: {
      org,
      documented: sellerObj?.documented === true,
      reputation: normalizeReputation(sellerObj?.reputation),
    },
    reputation: normalizeReputation(raw.reputation),
    links: {
      docs: linksObj && typeof linksObj.docs === 'string' ? linksObj.docs : undefined,
      cli: linksObj && typeof linksObj.cli === 'string' ? linksObj.cli : '',
      mcp: {
        tool: mcpObj && typeof mcpObj.tool === 'string' ? mcpObj.tool : 'marketplace',
        op: mcpObj && typeof mcpObj.op === 'string' ? mcpObj.op : 'post_marketplace_jobs',
      },
    },
  }
}

function numberMap(v: unknown): Record<string, number> {
  if (!isRecord(v)) return {}
  const out: Record<string, number> = {}
  for (const [k, n] of Object.entries(v)) {
    if (typeof n === 'number' && Number.isFinite(n) && n >= 0) out[k] = Math.floor(n)
  }
  return out
}

/** Validate and normalize a GET /v1/marketplace/shop payload. */
export function parseShop(raw: unknown): Shop {
  if (!isRecord(raw) || !Array.isArray(raw.listings)) {
    throw new SchemaError('Unexpected response from /v1/marketplace/shop: missing listings array.')
  }
  const listings: ShopListing[] = []
  let hiddenCount = 0
  for (const row of raw.listings) {
    if (isRecord(row) && row.public === false) {
      hiddenCount += 1
      continue
    }
    const parsed = normalizeShopListing(row)
    if (parsed) listings.push(parsed)
  }
  const facetsObj = isRecord(raw.facets) ? raw.facets : {}
  const kindFacets: Partial<Record<Kind, number>> = {}
  if (isRecord(facetsObj.kind)) {
    for (const [k, n] of Object.entries(facetsObj.kind)) {
      if (isKind(k) && typeof n === 'number' && Number.isFinite(n) && n >= 0) kindFacets[k] = Math.floor(n)
    }
  }
  const rawTotal = count(raw.total, listings.length)
  const total = Math.max(listings.length, rawTotal - hiddenCount)
  return {
    listings,
    total,
    facets: {
      kind: kindFacets,
      category: numberMap(facetsObj.category),
      price: numberMap(facetsObj.price),
      rating: numberMap(facetsObj.rating),
    },
  }
}

export interface ParsedApps {
  data: AppEntry[]
  total: number
  rawCount: number
  rawTotal: number
  filtered: boolean
}

/** Validate, normalize, and confidentiality-filter a GET /v1/catalog payload. */
export function parseApps(raw: unknown): ParsedApps {
  if (!isRecord(raw) || !Array.isArray(raw.data)) {
    throw new SchemaError('Unexpected response from /v1/catalog: missing data array.')
  }
  const valid: AppEntry[] = []
  for (const row of raw.data) {
    if (!isRecord(row) || typeof row.id !== 'string' || typeof row.org !== 'string' || typeof row.name !== 'string') continue
    valid.push({
      ...(row as unknown as AppEntry),
      id: row.id,
      org: row.org,
      name: row.name,
      kind: row.kind === 'site' ? 'site' : 'repo',
      origin:
        row.origin === 'template' || row.origin === 'community' || row.origin === 'third-party' || row.origin === 'product'
          ? row.origin
          : 'community',
      forkable: Boolean(row.forkable),
    })
  }
  const kept = valid.filter(isPublicApp)
  const filtered = kept.length < valid.length
  const rawTotal = count(raw.total, valid.length)
  return {
    data: kept,
    total: filtered ? kept.length : Math.max(kept.length, rawTotal),
    rawCount: valid.length,
    rawTotal,
    filtered,
  }
}

/** Validate and normalize a GET /.well-known/agent-skills/index.json payload. */
export function parseSkills(raw: unknown): SkillIndex {
  if (!isRecord(raw) || !Array.isArray(raw.skills)) {
    throw new SchemaError('Unexpected response from /.well-known/agent-skills/index.json: missing skills array.')
  }
  const out: SkillEntry[] = []
  for (const row of raw.skills) {
    if (!isRecord(row) || typeof row.name !== 'string' || !row.name) continue
    out.push({
      name: row.name,
      service: typeof row.service === 'string' ? row.service : 'hanzo',
      description: typeof row.description === 'string' ? row.description : '',
      path: typeof row.path === 'string' ? row.path : undefined,
      url: typeof row.url === 'string' ? row.url : undefined,
      sha256: typeof row.sha256 === 'string' ? row.sha256 : typeof row.digest === 'string' ? row.digest : undefined,
      digest: typeof row.digest === 'string' ? row.digest : undefined,
    })
  }
  return {
    base_url: typeof raw.base_url === 'string' ? raw.base_url : undefined,
    skill_count: out.length,
    skills: out,
  }
}

/** Validate and normalize a GET /v1/tool/catalog payload. */
export function parseMcpCatalog(raw: unknown): { catalog: McpListing[]; total: number } {
  if (!isRecord(raw) || !Array.isArray(raw.catalog)) {
    throw new SchemaError('Unexpected response from /v1/tool/catalog: missing catalog array.')
  }
  const out: McpListing[] = []
  let hiddenCount = 0
  for (const row of raw.catalog) {
    if (!isRecord(row)) continue
    if (row.hidden === true) {
      hiddenCount += 1
      continue
    }
    if (typeof row.id !== 'string' || !row.id || typeof row.name !== 'string' || !row.name) continue
    out.push({
      ...(row as unknown as McpListing),
      id: row.id,
      name: row.name,
      vendor: typeof row.vendor === 'string' ? row.vendor : '',
      description: typeof row.description === 'string' ? row.description : '',
      version: typeof row.version === 'string' ? row.version : '',
      transports: Array.isArray(row.transports) ? row.transports.filter((t): t is string => typeof t === 'string') : [],
      featured: Boolean(row.featured),
      official: Boolean(row.official),
    })
  }
  const rawTotal = count(raw.total, out.length)
  return { catalog: out, total: Math.max(out.length, rawTotal - hiddenCount) }
}

/** The first `want` cards of the shelves end to end, stopping where a shelf has not been read that far. */
export function cards(shelves: Shelf[], want: number): Item[] {
  const out: Item[] = []
  for (const s of shelves) {
    out.push(...s.items)
    const total = count(s.total, s.items.length)
    if ((s.items.length > 0 && s.items.length < total) || out.length >= want) break
  }
  return out.slice(0, want)
}

/** How many cards the shelves hold in all. */
export const held = (shelves: Shelf[]) => shelves.reduce((n, s) => n + count(s.total, s.items.length), 0)

/** The reads that fill the first `want` cards: for each shelf short of its share, where to start and how many. */
export function wanted(shelves: Shelf[], want: number): { source: Source; offset: number; limit: number }[] {
  const out: { source: Source; offset: number; limit: number }[] = []
  let before = 0
  for (const s of shelves) {
    const total = count(s.total, s.items.length)
    const share = Math.min(total, Math.max(0, want - before))
    if (s.items.length < share) out.push({ source: s.source, offset: s.items.length, limit: share - s.items.length })
    before += total
  }
  return out
}

/** Cards per type: the shop's own counts for listings, and each directory's total. */
export function tally(listed: Partial<Record<Kind, number>> | null, shelves: Shelf[]): Record<Kind, number> {
  const out = Object.fromEntries(KINDS.map((k) => [k, count(listed?.[k], 0)])) as Record<Kind, number>
  for (const s of shelves) if (s.kind) out[s.kind] += count(s.total, s.items.length)
  return out
}
