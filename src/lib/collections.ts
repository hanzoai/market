// Curated marketplace categories, collections, and discovery shelves.
// Everything derives dynamically from DEFAULT_MCP_CATALOG so counts stay truthful.

import { fromMcp, type Item } from '~/lib/catalog'
import type { McpListing } from '~/lib/market'
import { DEFAULT_MCP_CATALOG } from '~/lib/registry'

export interface ShelfMeta {
  slug: string
  title: string
  summary: string
}

export const POPULAR_CATEGORIES: readonly ShelfMeta[] = [
  { slug: 'analytics', title: 'Analytics', summary: 'Tracing, commerce telemetry, engagement metrics, and web search.' },
  { slug: 'communication', title: 'Communication', summary: 'Messaging bridges, video calls, live support, and customer updates.' },
  { slug: 'developer-tools', title: 'Developer Tools', summary: 'Code agents, GitHub PRs, issue triage, secrets, cloud & APM observability.' },
  { slug: 'hr-team-culture', title: 'HR & Team Culture', summary: 'Pulse polls, onboarding pairings, and employee feedback tools.' },
  { slug: 'productivity', title: 'Productivity', summary: 'Calendars, cloud drives, email bridges, docs, and AI assistants.' },
  { slug: 'social-fun', title: 'Social & Fun', summary: 'Team rituals, celebrations, polls, and virtual coffee intros.' },
]

export const ALL_CATEGORIES: readonly ShelfMeta[] = [
  ...POPULAR_CATEGORIES,
  { slug: 'design', title: 'Design', summary: 'Design systems, Figma tokens, Creative Cloud, and collaborative assets.' },
  { slug: 'marketing', title: 'Marketing', summary: 'Brand templates, visual creative, and commerce campaign connectors.' },
  { slug: 'project-management', title: 'Project Management', summary: 'Roadmaps, sprint backlogs, and cross-functional task tracking.' },
  { slug: 'security-compliance', title: 'Security & Compliance', summary: 'Secret vaults, audit trails, identity controls, and KMS sync.' },
]

export const CURATED_COLLECTIONS: readonly ShelfMeta[] = [
  {
    slug: 'workflow-automation',
    title: 'Workflow automation',
    summary: 'Connect triggers across email, issues, agreements, design, and project trackers.',
  },
  {
    slug: 'office-365',
    title: 'Office 365',
    summary: 'Outlook Calendar, OneDrive and SharePoint, Microsoft Teams Calls, and Outlook mail bridges.',
  },
  {
    slug: 'google-workspace',
    title: 'Google Workspace',
    summary: 'Google Calendar, Google Drive, Gmail, and Workspace Docs/Sheets connectors.',
  },
  {
    slug: 'agent-exchange',
    title: 'AgentExchange',
    summary: 'Autonomous agents, AI coworkers, and enterprise Model Context Protocol endpoints.',
  },
]

export const CURATED_SECTIONS: readonly ShelfMeta[] = [
  { slug: 'featured-apps', title: 'Featured apps', summary: 'Curated list of apps from the Hanzo editorial team.' },
  { slug: 'code-apps', title: 'Code Apps', summary: 'Repositories, cloud sandboxes, issue triage, and production telemetry.' },
  { slug: 'mcp-registry', title: 'MCP Registry', summary: 'Model Context Protocol servers and ready-to-connect workspace tools.' },
  { slug: 'ai-apps-assistants', title: 'AI Apps & Assistants', summary: 'General-purpose digital workers, coding agents, and channel copilots.' },
  { slug: 'enterprise-ready-apps', title: 'Enterprise-Ready Apps', summary: 'Identity, secrets management, agreements, and SLA-backed connectors.' },
  { slug: 'working-from-home', title: 'Working from home', summary: 'Async screen recordings, standups, polls, onboarding pairings, and tasks.' },
  { slug: 'daily-tools', title: 'Daily Tools', summary: 'Calendars, file drives, and video meetings built into every workspace.' },
  { slug: 'essential-apps', title: 'Essential Apps', summary: 'Mail bridges, automation routers, and developer assistants for daily ops.' },
  { slug: 'brilliant-bots', title: 'Brilliant Bots', summary: 'Live visitor chat, AI meeting transcription, and smart collaborative docs.' },
]

export const toSlug = (label: string): string =>
  label
    .toLowerCase()
    .replace(/&/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

export function listingsForCollection(slug: string): McpListing[] {
  return DEFAULT_MCP_CATALOG.filter((m) => m.collections?.includes(slug) || m.sections?.includes(slug))
}

export function listingsForCategory(slug: string): McpListing[] {
  const normalized = toSlug(slug)
  return DEFAULT_MCP_CATALOG.filter((m) => {
    const matchesPrimary = m.category ? toSlug(m.category) === normalized : false
    const matchesSection = m.sections?.includes(normalized) ?? false
    return matchesPrimary || matchesSection
  })
}

export function findCollectionMeta(slug: string): ShelfMeta | undefined {
  return [...CURATED_COLLECTIONS, ...CURATED_SECTIONS].find((c) => c.slug === slug)
}

export function findCategoryMeta(slug: string): ShelfMeta | undefined {
  const normalized = toSlug(slug)
  return ALL_CATEGORIES.find((c) => c.slug === normalized)
}

export function asItems(listings: readonly McpListing[]): Item[] {
  return listings.map((m) => ({
    ...fromMcp(m),
    price: m.plan ?? null,
  }))
}
