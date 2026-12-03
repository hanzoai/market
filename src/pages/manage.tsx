// Organization Manage view (/manage): connected workspace providers, installed MCP servers, and org listings.

import { Text, XStack, YStack } from '@hanzo/ui'

import { Gate } from '~/gate'
import { notServed } from '~/lib/http'
import { mcpServers, ownListings, providers } from '~/lib/market'
import { useRead } from '~/lib/read'
import { useSession } from '~/session'
import { Failed, Go, Nothing, Page, Panel, Row, Section } from '~/ui'

export function ManagePage() {
  return (
    <Gate why="Sign in to view and manage connected apps, OAuth workspace providers, and MCP servers for your organization.">
      <Inner />
    </Gate>
  )
}

function Inner() {
  const session = useSession()
  const mcps = useRead(() => mcpServers(), [session.org])
  const provs = useRead(() => providers(), [session.org])
  const own = useRead(() => ownListings(), [session.org])

  const connectedProviders = provs.it?.providers.filter((p) => p.connected) ?? []
  const availableProviders = provs.it?.providers.filter((p) => !p.connected) ?? []

  return (
    <Page
      eyebrow="Manage"
      title={`Workspace integrations${session.org ? ` · ${session.org}` : ''}`}
      says="Inspect connected OAuth workspace apps, active MCP servers, and your published marketplace listings."
      beside={
        <XStack gap="$2" flexWrap="wrap">
          <Go to="/collections" loud>
            Browse Collections
          </Go>
          <Go to="/sell">Seller Desk</Go>
          <Go to="https://team.hanzo.ai/apps">Open in Hanzo Team</Go>
        </XStack>
      }
    >
      <Section title="Installed MCP Servers" says="Active Model Context Protocol endpoints for this organization.">
        {mcps.failed && !notServed(mcps.status) ? <Failed what="load installed MCP servers" why={mcps.failed} /> : null}
        {!mcps.it && !mcps.failed ? <Nothing says="Loading MCP servers…" /> : null}
        {mcps.it && !mcps.it.servers.length ? (
          <Panel gap="$2">
            <Text fontSize="$2" color="$soft">
              No MCP servers connected for {session.org ?? 'this organization'} yet.
            </Text>
            <XStack gap="$2" flexWrap="wrap">
              <Go to="/mcp">Browse MCP servers</Go>
              <Go to="/collections/mcp-registry">Explore MCP Registry</Go>
            </XStack>
          </Panel>
        ) : null}
        {mcps.it?.servers.length ? (
          <Panel gap="$2">
            {mcps.it.servers.map((s) => (
              <Row key={s.id}>
                <YStack flex={1} minW={200}>
                  <Text fontSize="$3" fontWeight="600" color="$ink">
                    {s.name}
                  </Text>
                  <Text fontSize="$2" color="$quiet">
                    {s.url}
                  </Text>
                </YStack>
                <Text fontSize="$2" color="$soft">
                  {s.source}
                </Text>
                {s.listing ? <Go to={`/mcp/${encodeURIComponent(s.listing)}`}>View</Go> : null}
              </Row>
            ))}
          </Panel>
        ) : null}
      </Section>

      <Section title="Connected Workspace Providers" says="OAuth and API-key connections custodied in Hanzo KMS.">
        {provs.failed && !notServed(provs.status) ? <Failed what="load workspace providers" why={provs.failed} /> : null}
        {!provs.it && !provs.failed ? <Nothing says="Loading workspace providers…" /> : null}
        {provs.it && !connectedProviders.length ? (
          <Panel gap="$2">
            <Text fontSize="$2" color="$soft">
              {availableProviders.length
                ? `${availableProviders.length} workspace providers available to connect in Hanzo Team or Hanzo App.`
                : 'No workspace providers connected yet.'}
            </Text>
            <Go to="https://team.hanzo.ai/apps">Manage in Hanzo Team</Go>
          </Panel>
        ) : null}
        {connectedProviders.length ? (
          <Panel gap="$2">
            {connectedProviders.map((p) => (
              <Row key={p.id}>
                <YStack flex={1} minW={200}>
                  <Text fontSize="$3" fontWeight="600" color="$ink">
                    {p.name}
                  </Text>
                  <Text fontSize="$2" color="$quiet">
                    {p.description}
                  </Text>
                </YStack>
                <Text fontSize="$2" color="$soft">
                  {p.category}
                </Text>
              </Row>
            ))}
          </Panel>
        ) : null}
      </Section>

      <Section title="Your Published Listings" says="Listings your organization publishes on Hanzo Market.">
        {own.failed && !notServed(own.status) ? <Failed what="load organization listings" why={own.failed} /> : null}
        {own.it && !own.it.listings.length ? (
          <Panel gap="$2">
            <Text fontSize="$2" color="$soft">
              Your organization has not published any marketplace listings yet.
            </Text>
            <Go to="/sell/listings/new">Publish your first listing</Go>
          </Panel>
        ) : null}
        {own.it?.listings.length ? (
          <Panel gap="$2">
            {own.it.listings.map((l) => (
              <Row key={l.id}>
                <YStack flex={1} minW={200}>
                  <Text fontSize="$3" fontWeight="600" color="$ink">
                    {l.title}
                  </Text>
                  <Text fontSize="$2" color="$quiet">
                    {l.kind} · {l.tool}
                  </Text>
                </YStack>
                <Go to={`/l/${encodeURIComponent(l.id)}`}>Open</Go>
              </Row>
            ))}
          </Panel>
        ) : null}
      </Section>
    </Page>
  )
}
