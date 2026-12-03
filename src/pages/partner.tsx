// Partner onboarding intake (/partners) and direct marketplace Contact Us (/contact).

import { useState } from 'react'
import { Text, XStack } from '@hanzo/ui'

import { ALL_CATEGORIES } from '~/lib/collections'
import { submitPublicForm } from '~/lib/market'
import { useRun } from '~/lib/read'
import { Act, Choice, Field, Fields, Go, Mark, Page, Panel, Refusal, Section, Words } from '~/ui'

const INTEGRATION_TYPES = [
  { value: 'mcp', label: 'MCP Server (HTTP / stdio)' },
  { value: 'oauth-app', label: 'Workspace OAuth App & Bot' },
  { value: 'agent', label: 'Autonomous Agent / Persona' },
  { value: 'workflow', label: 'Workflow Automation Connector' },
] as const

const CONTACT_TOPICS = [
  { value: 'partner', label: 'App & Integration Partnerships' },
  { value: 'enterprise', label: 'Enterprise Deployment & Security' },
  { value: 'app-review', label: 'Marketplace Submission & App Review' },
  { value: 'support', label: 'Developer & Billing Support' },
  { value: 'general', label: 'Press & General Inquiries' },
] as const

export function BecomePartnerPage() {
  const [org, setOrg] = useState('')
  const [email, setEmail] = useState('')
  const [appName, setAppName] = useState('')
  const [category, setCategory] = useState('developer-tools')
  const [kind, setKind] = useState<(typeof INTEGRATION_TYPES)[number]['value']>('mcp')
  const [endpoint, setEndpoint] = useState('')
  const [notes, setNotes] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const { busy, failed, run } = useRun()

  const canSend = org.trim() && email.trim() && appName.trim()

  const submit = () =>
    void run(async () => {
      await submitPublicForm(
        'hanzo.partner-apply',
        [
          { field: 'organization', text: org.trim() },
          { field: 'email', text: email.trim() },
          { field: 'app_name', text: appName.trim() },
          { field: 'category', text: category },
          { field: 'integration_type', text: kind },
          ...(endpoint.trim() ? [{ field: 'endpoint_url', text: endpoint.trim() }] : []),
          ...(notes.trim() ? [{ field: 'notes', text: notes.trim() }] : []),
        ],
        { program: 'marketplace-partner', source: 'hanzo.market/partners' },
      )
      setSubmitted(true)
    })

  return (
    <Page
      eyebrow="Partners"
      title="Become a Partner"
      says="List your app, workspace connector, AI agent, or hosted MCP server across Hanzo Market and Hanzo Team. Earn x402 revenue share with instant settlement and zero platform lock-in."
      beside={
        <XStack gap="$2" flexWrap="wrap">
          <Go to="/sell" loud>
            Self-serve Publisher Setup
          </Go>
          <Go to="/build">Build Docs</Go>
        </XStack>
      }
    >
      <Panel gap="$4">
        <Text fontSize="$5" fontWeight="600" color="$ink">
          Partner Integration Application
        </Text>
        <Fields>
          <Field label="Company or Organization" value={org} set={setOrg} hint="Acme Labs" />
          <Field label="Work Email" type="email" value={email} set={setEmail} hint="founders@acme.dev" />
        </Fields>
        <Fields>
          <Field label="App or Integration Name" value={appName} set={setAppName} hint="Acme Connector & MCP" />
          <Choice
            label="Category"
            value={category}
            set={setCategory}
            of={ALL_CATEGORIES.map((c) => ({ value: c.slug, label: c.title }))}
          />
          <Choice label="Integration Type" value={kind} set={setKind} of={INTEGRATION_TYPES} />
        </Fields>
        <Field label="Repository, Docs, or Streamable-HTTP MCP URL" value={endpoint} set={setEndpoint} hint="https://mcp.acme.dev/v1/mcp" />
        <Words
          label="What should teams automate with your integration?"
          value={notes}
          set={setNotes}
          hint="Describe OAuth scopes, MCP tools, enterprise readiness, and free/paid tiers."
        />
        <Refusal says={failed} />
        {submitted ? (
          <Mark tone="up" says="Application received — our partner engineering team will review and reach out shortly." />
        ) : (
          <XStack gap="$3" items="center" flexWrap="wrap">
            <Act loud disabled={busy || !canSend} onPress={submit}>
              {busy ? 'Submitting…' : 'Submit Partner Application'}
            </Act>
            <Go to="/sell">Go straight to /sell</Go>
          </XStack>
        )}
      </Panel>

      <Section title="Direct Partner Channels">
        <Panel gap="$2">
          <Text fontSize="$2" color="$soft">
            Need help with OAuth manifests, Slack App parity, or enterprise verification? Contact{' '}
            <a href="mailto:partners@hanzo.ai" style={{ color: 'inherit' }}>
              partners@hanzo.ai
            </a>{' '}
            or use our dedicated sales intake.
          </Text>
          <XStack gap="$2" flexWrap="wrap">
            <Go to="https://hanzo.ai/contact-sales">Talk to Partnerships</Go>
            <Go to="https://docs.hanzo.ai/docs/marketplace">Marketplace Docs</Go>
            <Go to="/contact">Contact Us</Go>
          </XStack>
        </Panel>
      </Section>
    </Page>
  )
}

export function ContactUsPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [topic, setTopic] = useState<(typeof CONTACT_TOPICS)[number]['value']>('partner')
  const [message, setMessage] = useState('')
  const [sent, setSent] = useState(false)
  const { busy, failed, run } = useRun()

  const canSend = name.trim() && email.trim() && message.trim()

  const send = () =>
    void run(async () => {
      await submitPublicForm(
        'hanzo.contact-sales',
        [
          { field: 'name', text: name.trim() },
          { field: 'email', text: email.trim() },
          { field: 'topic', text: topic },
          { field: 'message', text: message.trim() },
        ],
        { program: 'market-contact', source: 'hanzo.market/contact' },
      )
      setSent(true)
    })

  return (
    <Page
      eyebrow="Contact"
      title="Contact Us"
      says="Reach the Hanzo Market team for app reviews, enterprise integrations, billing questions, or custom connector requests."
      beside={
        <XStack gap="$2" flexWrap="wrap">
          <Go to="https://hanzo.ai/contact-sales" loud>
            Talk to sales
          </Go>
          <Go to="/partners">Become a Partner</Go>
        </XStack>
      }
    >
      <Panel gap="$4">
        <Text fontSize="$5" fontWeight="600" color="$ink">
          Send a Message
        </Text>
        <Fields>
          <Field label="Your Name" value={name} set={setName} hint="Alex Rivera" />
          <Field label="Email" type="email" value={email} set={setEmail} hint="alex@company.com" />
          <Choice label="Topic" value={topic} set={setTopic} of={CONTACT_TOPICS} />
        </Fields>
        <Words
          label="How can we help?"
          value={message}
          set={setMessage}
          hint="Share which app, connector, MCP server, or enterprise workflow you want enabled."
        />
        <Refusal says={failed ? `${failed} You can always email hello@hanzo.ai directly.` : null} />
        {sent ? (
          <Mark tone="up" says="Message sent — our team will reply to your email address." />
        ) : (
          <XStack gap="$3" items="center" flexWrap="wrap">
            <Act loud disabled={busy || !canSend} onPress={send}>
              {busy ? 'Sending…' : 'Send Message'}
            </Act>
            <Text fontSize="$2" color="$quiet">
              Or email <a href="mailto:hello@hanzo.ai" style={{ color: 'inherit' }}>hello@hanzo.ai</a>
            </Text>
          </XStack>
        )}
      </Panel>

      <XStack gap="$4" flexWrap="wrap">
        <Panel gap="$2">
          <Text fontSize="$4" fontWeight="600" color="$ink">
            Partner Engineering
          </Text>
          <Text fontSize="$2" color="$soft">
            partners@hanzo.ai · OAuth, MCP Registry &amp; x402 listings
          </Text>
          <Go to="/partners">Open partner form</Go>
        </Panel>
        <Panel gap="$2">
          <Text fontSize="$4" fontWeight="600" color="$ink">
            Enterprise &amp; Sales
          </Text>
          <Text fontSize="$2" color="$soft">
            Private VPC deployments, SLA connectors, SSO/KMS controls
          </Text>
          <Go to="https://hanzo.ai/contact-sales">hanzo.ai/contact-sales</Go>
        </Panel>
        <Panel gap="$2">
          <Text fontSize="$4" fontWeight="600" color="$ink">
            Security &amp; Compliance
          </Text>
          <Text fontSize="$2" color="$soft">
            security@hanzo.ai · Vulnerability reports &amp; app audits
          </Text>
          <Go to="https://hanzo.ai/contact">hanzo.ai/contact</Go>
        </Panel>
      </XStack>
    </Page>
  )
}
