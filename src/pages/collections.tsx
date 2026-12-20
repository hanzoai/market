// Unified Hanzo L1 (chainID 36963, $AI) On-Chain Collections & Marketplace Shelves.
// Reads live ERC-721 and ERC-1155 tokens directly from https://api.hanzo.ai/v1/indexer/hanzo
// with zero fabricated floor prices, volumes, or synthetic collections.

import { Box, Text, XStack, YStack } from '@hanzo/ui'
import { useMemo, useState } from 'react'
import { useParams } from 'react-router'

import {
  explorerAddressUrl,
  HANZO_CHAIN_ID,
  HANZO_INDEXER_URL,
  HANZO_RPC_URL,
  readChainCollections,
  shortHex,
  type ChainCollection,
  type ChainCollectionCategory,
} from '~/lib/hanzoChain'
import { useRead } from '~/lib/read'
import { Act, Count, Failed, Find, Go, Nothing, Page, Panel, Section } from '~/ui'

const CATEGORIES: readonly { id: '' | ChainCollectionCategory; label: string; summary: string }[] = [
  { id: '', label: 'All on-chain', summary: 'Every ERC-721 and ERC-1155 collection indexed on Hanzo L1.' },
  { id: 'memory', label: '.hmem Memory Banks', summary: 'Tokenized programmable .hmem memory banks and licenses.' },
  { id: 'agents', label: 'AI Agents', summary: 'Autonomous agent identities, personas, and on-chain passes.' },
  { id: 'experts', label: 'Human Experts', summary: 'Verified Sensei and human expert credentials.' },
  { id: 'datasets', label: 'Datasets', summary: 'Provenance-bound training and evaluation corpus collections.' },
  { id: 'skills', label: 'Skills', summary: 'Composable agent skill and MCP capability tokens.' },
  { id: 'poai', label: 'PoAI Passes', summary: 'Proof-of-AI compute passes and serving node credentials.' },
]

const SHELVES = [
  { href: '/experts', title: 'Human Experts', says: 'Hire verified human experts directly through escrow jobs.' },
  { href: '/agents', title: 'AI Agents', says: 'Run or hire autonomous agents settled on Hanzo.' },
  { href: '/memory', title: '.hmem Memory Banks', says: 'Composable .hmem memory banks priced and metered in native $AI.' },
  { href: '/skills', title: 'Skills', says: 'Loadable skills and toolpacks for coding and research agents.' },
  { href: '/mcp', title: 'MCP Servers', says: 'Model Context Protocol servers and workspace connectors.' },
  { href: '/apps', title: 'Apps & Datasets', says: 'Production apps, workflows, and curated open-source datasets.' },
] as const

const CATEGORY_LABEL: Record<ChainCollectionCategory, string> = {
  memory: '.hmem Memory Bank',
  agents: 'AI Agent',
  experts: 'Human Expert',
  datasets: 'Dataset',
  skills: 'Skill',
  poai: 'PoAI Pass',
  other: 'Hanzo L1 Collection',
}

function CollectionCard({ item }: { item: ChainCollection }) {
  return (
    <Panel gap="$2">
      <XStack justify="space-between" items="center" gap="$2">
        <Text fontSize="$1" color="$quiet">
          {CATEGORY_LABEL[item.category]}
        </Text>
        <Text fontFamily="$mono" fontSize="$1" color="$ink">
          {item.type}
        </Text>
      </XStack>
      <Text render="h3" fontSize="$5" fontWeight="600" color="$ink" numberOfLines={1}>
        {item.name ?? shortHex(item.address, 6, 4)}
      </Text>
      <XStack gap="$2" items="center" flexWrap="wrap">
        {item.symbol ? (
          <Text fontFamily="$mono" fontSize="$2" color="$soft">
            {item.symbol}
          </Text>
        ) : null}
        <Text fontFamily="$mono" fontSize="$1" color="$quiet">
          {shortHex(item.address, 8, 6)}
        </Text>
      </XStack>
      <XStack gap="$3" flexWrap="wrap" pt="$1">
        <Text fontSize="$1" color="$soft">
          {item.supply !== null ? `Minted supply: ${item.supply}` : 'Minted supply: unindexed'}
        </Text>
        {item.holdings !== null ? (
          <Text fontSize="$1" color="$quiet">
            {`Indexed holdings: ${item.holdings}`}
          </Text>
        ) : null}
      </XStack>
      <XStack pt="$1">
        <Go to={explorerAddressUrl(item.address)}>Inspect on Explorer</Go>
      </XStack>
    </Panel>
  )
}

export function CollectionsPage() {
  const { slug } = useParams()
  const initialCategory = CATEGORIES.find((c) => c.id === slug)?.id ?? ''
  const [category, setCategory] = useState<'' | ChainCollectionCategory>(initialCategory)
  const [q, setQ] = useState('')

  const read = useRead<ChainCollection[]>(() => readChainCollections({ timeoutMs: 8_000 }), [])

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return (read.it ?? []).filter((c) => {
      if (category && c.category !== category) return false
      if (!needle) return true
      return `${c.name ?? ''} ${c.symbol ?? ''} ${c.address} ${c.type} ${c.category}`.toLowerCase().includes(needle)
    })
  }, [read.it, category, q])

  const counts = useMemo(() => {
    const map: Record<string, number> = {}
    for (const c of read.it ?? []) {
      map[c.category] = (map[c.category] ?? 0) + 1
    }
    return map
  }, [read.it])

  return (
    <Page
      eyebrow={`Hanzo L1 · Chain ${HANZO_CHAIN_ID} · Native $AI`}
      title="On-Chain Collections & Marketplace Shelves"
      says={`Live ERC-721 and ERC-1155 collections indexed from ${HANZO_INDEXER_URL}, alongside every Hanzo marketplace shelf. Only live chain data is displayed — never fabricated floor prices or volumes.`}
      beside={
        <XStack gap="$2" flexWrap="wrap">
          <Go to="/memory" loud>
            .hmem Memory Banks
          </Go>
          <Go to="/experts">Experts</Go>
          <Go to="/agents">Agents</Go>
        </XStack>
      }
    >
      <XStack gap="$3" flexWrap="wrap">
        <Count of={read.it ? read.it.length : '—'} says="Indexed ERC-721 / ERC-1155 contracts" />
        <Count of={String(HANZO_CHAIN_ID)} says="Hanzo L1 Chain ID" />
        <Count of="$AI" says="Native settlement currency" />
      </XStack>

      <Section
        title="Unified Hanzo Marketplace Shelves"
        says="Human Experts, AI Agents, .hmem Memory Banks, Skills, Datasets, and MCP Servers in one storefront."
      >
        <Box style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
          {SHELVES.map((shelf) => (
            <Panel key={shelf.href} gap="$2">
              <Text render="h3" fontSize="$4" fontWeight="600" color="$ink">
                {shelf.title}
              </Text>
              <Text fontSize="$2" color="$soft" grow={1}>
                {shelf.says}
              </Text>
              <XStack pt="$1">
                <Go to={shelf.href}>{`Open ${shelf.title}`}</Go>
              </XStack>
            </Panel>
          ))}
        </Box>
      </Section>

      <Section
        title="Live Hanzo L1 On-Chain Collections"
        says={`Indexed from ${HANZO_INDEXER_URL}/tokens?type=ERC-721,ERC-1155 · RPC ${HANZO_RPC_URL}`}
      >
        <XStack gap="$2" flexWrap="wrap">
          {CATEGORIES.map((c) => {
            const count = c.id === '' ? (read.it?.length ?? 0) : (counts[c.id] ?? 0)
            return (
              <Act key={c.id || 'all'} on={category === c.id} onPress={() => setCategory(c.id)}>
                {read.it ? `${c.label} · ${count}` : c.label}
              </Act>
            )
          })}
        </XStack>

        <Find
          q={q}
          label="Filter on-chain collections"
          hint="Filter by collection name, symbol, standard, or contract address"
          onSearch={setQ}
        />

        {read.failed ? (
          <YStack gap="$2">
            <Failed what="load Hanzo L1 on-chain collections" why={read.failed} />
            <XStack>
              <Act onPress={read.again}>Retry</Act>
            </XStack>
          </YStack>
        ) : null}

        {read.loading && !read.it ? <Nothing says="Reading Hanzo L1 indexer collections…" /> : null}

        {read.it && !filtered.length ? (
          <Nothing
            says={
              q || category
                ? 'No indexed Hanzo L1 collections match the active filter.'
                : 'No ERC-721 or ERC-1155 collections are indexed on Hanzo L1 yet.'
            }
          />
        ) : null}

        {filtered.length ? (
          <Box style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
            {filtered.map((item) => (
              <CollectionCard key={item.address} item={item} />
            ))}
          </Box>
        ) : null}
      </Section>
    </Page>
  )
}
