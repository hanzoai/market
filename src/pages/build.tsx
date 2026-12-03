// Build on Hanzo Market (/build): ship MCP servers, workspace apps, skills, and x402 listings.

import { Text, XStack } from '@hanzo/ui'

import { Code, Go, Page, Panel, Section } from '~/ui'

export function BuildPage() {
  return (
    <Page
      eyebrow="Build"
      title="Build apps, agents & MCP servers"
      says="Create open-source or paid integrations once and publish across Hanzo Market, Hanzo Team, Hanzo Dev, and Claude-compatible MCP clients."
      beside={
        <XStack gap="$2" flexWrap="wrap">
          <Go to="/sell" loud>
            Publish &amp; get paid (x402)
          </Go>
          <Go to="/partners">Become a Partner</Go>
        </XStack>
      }
    >
      <Section title="1. Connect or Run Hanzo MCP" says="Start the standard 60+ tool server or register a remote Streamable-HTTP MCP server.">
        <Code label="Install & run Hanzo MCP" line="npx -y @hanzo/mcp" />
        <Code label="Install a listing via Hanzo CLI" line="hanzo marketplace install --tool hanzo_search" />
      </Section>

      <Section title="2. Publish to AgentExchange & Marketplace" says="Every listing earns over x402 per call or per milestone job.">
        <Panel gap="$3">
          <Text fontSize="$3" color="$ink">
            Supported listing types:
          </Text>
          <Text fontSize="$2" color="$soft">
            • Agents &amp; Personas (`agent`, `persona`) — bookable autonomous teammates and open-source role prompts.
            {'\n'}• MCP Servers &amp; Workspace Apps (`mcp`, `app`) — streamable-HTTP endpoints, Slack/Team bots, and OAuth connectors.
            {'\n'}• Agent Skills &amp; Kai Capabilities (`skill`, `capability`, `tool`) — modular `SKILL.md` skills and verified decision heads.
          </Text>
          <XStack gap="$2" flexWrap="wrap">
            <Go to="/sell/listings/new" loud>
              New Marketplace Listing
            </Go>
            <Go to="https://docs.hanzo.ai/docs/marketplace">Creator Payout Docs</Go>
            <Go to="https://github.com/hanzoai/mcp">Open Source MCP Repo</Go>
            <Go to="/contact">Contact Developer Relations</Go>
          </XStack>
        </Panel>
      </Section>
    </Page>
  )
}
