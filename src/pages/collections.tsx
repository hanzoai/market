// Curated Collections, Popular Categories, and Discovery Shelves matching the full workspace catalog.

import { Box, Text, XStack, YStack } from '@hanzo/ui'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'

import {
  ALL_CATEGORIES,
  asItems,
  CURATED_COLLECTIONS,
  CURATED_SECTIONS,
  findCategoryMeta,
  findCollectionMeta,
  listingsForCategory,
  listingsForCollection,
  POPULAR_CATEGORIES,
  toSlug,
} from '~/lib/collections'
import { matches } from '~/lib/catalog'
import { Card } from '~/pages/browse'
import { Act, Column, Eyebrow, Find, Go, Nothing, Page, Panel, Section } from '~/ui'

function Grid({ items }: { items: ReturnType<typeof asItems> }) {
  return (
    <Box style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
      {items.map((item) => (
        <Card key={item.key} item={item} />
      ))}
    </Box>
  )
}

export function CollectionsPage() {
  const { slug } = useParams()
  const go = useNavigate()
  const [q, setQ] = useState('')

  if (slug) {
    const meta = findCollectionMeta(slug)
    const raw = listingsForCollection(slug)
    const items = asItems(raw).filter((i) => matches(i, q))
    if (!meta && !items.length) {
      return (
        <Page eyebrow="Collection" title="Collection not found" says="No collection matches this address.">
          <Go to="/collections">Back to collections</Go>
        </Page>
      )
    }
    return (
      <Page
        eyebrow="Collection"
        title={meta?.title ?? slug}
        says={meta?.summary}
        beside={
          <XStack gap="$2" flexWrap="wrap">
            <Go to="/collections">All collections</Go>
            <Go to="/partners" loud>
              Become a Partner
            </Go>
          </XStack>
        }
      >
        <Find q={q} label={`Filter ${meta?.title ?? slug}`} hint="Filter apps & connectors in this collection" onSearch={setQ} />
        {items.length ? <Grid items={items} /> : <Nothing says={`Nothing matches “${q}”.`} />}
      </Page>
    )
  }

  return (
    <Column gap="$6" py="$8">
      <YStack gap="$3">
        <Eyebrow>Collections &amp; Categories</Eyebrow>
        <Text render="h1" fontSize="$9" fontWeight="600" color="$ink">
          Every tool, every answer in one workspace
        </Text>
        <Text fontSize="$3" color="$soft" maxW={720}>
          Explore curated workspace suites, AgentExchange AI coworkers, developer Code Apps, Enterprise-Ready connectors, and the Model Context Protocol registry.
        </Text>
        <XStack gap="$2" flexWrap="wrap">
          <Go to="/agents" loud>
            Explore Agents
          </Go>
          <Go to="/collections/agent-exchange">AgentExchange</Go>
          <Go to="/manage">Manage</Go>
          <Go to="/build">Build</Go>
          <Go to="/partners">Become a Partner</Go>
          <Go to="/contact">Contact Us</Go>
        </XStack>
      </YStack>

      <Section title="Collections" says="Pre-built suites for cross-app workflows, Microsoft 365, Google Workspace, and autonomous agents.">
        <XStack gap="$2" flexWrap="wrap">
          {CURATED_COLLECTIONS.map((c) => {
            const count = listingsForCollection(c.slug).length
            return (
              <Act key={c.slug} onPress={() => go(`/collections/${encodeURIComponent(c.slug)}`)}>
                {c.title} · {count}
              </Act>
            )
          })}
        </XStack>
      </Section>

      <Section title="Popular Categories" says="Browse workspace integrations by team function.">
        <XStack gap="$2" flexWrap="wrap">
          {POPULAR_CATEGORIES.map((c) => {
            const count = listingsForCategory(c.slug).length
            return (
              <Act key={c.slug} onPress={() => go(`/categories/${encodeURIComponent(c.slug)}`)}>
                {c.title} · {count}
              </Act>
            )
          })}
          {ALL_CATEGORIES.slice(POPULAR_CATEGORIES.length).map((c) => {
            const count = listingsForCategory(c.slug).length
            return (
              <Act key={c.slug} onPress={() => go(`/categories/${encodeURIComponent(c.slug)}`)}>
                {c.title} · {count}
              </Act>
            )
          })}
        </XStack>
      </Section>

      {CURATED_SECTIONS.map((sec) => {
        const list = listingsForCollection(sec.slug)
        if (!list.length) return null
        return (
          <Section
            key={sec.slug}
            title={sec.title}
            says={
              <XStack items="center" gap="$3" flexWrap="wrap">
                <Text fontSize="$2" color="$soft">
                  {sec.summary}
                </Text>
                <Go to={`/collections/${encodeURIComponent(sec.slug)}`}>See all ({list.length})</Go>
              </XStack>
            }
          >
            <Grid items={asItems(list.slice(0, 6))} />
          </Section>
        )
      })}

      <Panel>
        <XStack justify="space-between" items="center" flexWrap="wrap" gap="$3">
          <YStack gap="$1" flex={1} minW={240}>
            <Text fontSize="$4" fontWeight="600" color="$ink">
              Publish your integration or talk with Hanzo
            </Text>
            <Text fontSize="$2" color="$soft">
              Submit an MCP server, Slack-compatible app, or enterprise connector for listing, or reach our partner engineering team.
            </Text>
          </YStack>
          <XStack gap="$2" flexWrap="wrap">
            <Go to="/partners" loud>
              Become a Partner
            </Go>
            <Go to="/contact">Contact Us</Go>
          </XStack>
        </XStack>
      </Panel>
    </Column>
  )
}

export function CategoryPage() {
  const { slug = '' } = useParams()
  const go = useNavigate()
  const [q, setQ] = useState('')
  const meta = findCategoryMeta(slug)
  const items = asItems(listingsForCategory(slug)).filter((i) => matches(i, q))

  if (!meta && !items.length) {
    return (
      <Page eyebrow="Category" title="Category not found" says="No marketplace category matches this address.">
        <Go to="/collections">Browse categories</Go>
      </Page>
    )
  }

  return (
    <Page
      eyebrow="Category"
      title={meta?.title ?? slug}
      says={meta?.summary}
      beside={<Go to="/collections">All categories</Go>}
    >
      <XStack gap="$2" flexWrap="wrap">
        {ALL_CATEGORIES.map((c) => (
          <Act key={c.slug} on={toSlug(slug) === c.slug} onPress={() => go(`/categories/${encodeURIComponent(c.slug)}`)}>
            {c.title}
          </Act>
        ))}
      </XStack>
      <Find q={q} label={`Filter ${meta?.title ?? slug}`} hint="Filter apps & connectors" onSearch={setQ} />
      {items.length ? <Grid items={items} /> : <Nothing says={`Nothing matches “${q}”.`} />}
    </Page>
  )
}
