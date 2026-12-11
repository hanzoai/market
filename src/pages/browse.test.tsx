import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router'

import { Browse } from '~/pages/browse'
import { loadApp } from '~/pages/item'
import type { Session } from '~/session'

const mockSession = vi.fn<() => Session>()

vi.mock('~/session', () => ({
  useSession: () => mockSession(),
}))

vi.mock('@hanzo/ui', () => ({
  Box: ({ children, render: Tag = 'div', onClick, ...rest }: { children?: ReactNode; render?: string; onClick?: () => void; [k: string]: unknown }) => {
    const El = Tag as 'div'
    return (
      <El onClick={onClick} aria-label={rest['aria-label'] as string | undefined} aria-pressed={rest['aria-pressed'] as boolean | undefined} aria-disabled={rest['aria-disabled'] as boolean | undefined}>
        {children}
      </El>
    )
  },
  Text: ({ children, render: Tag = 'span' }: { children?: ReactNode; render?: string }) => {
    const El = Tag as 'span'
    return <El>{children}</El>
  },
  XStack: ({ children, role, ...rest }: { children?: ReactNode; role?: string; [k: string]: unknown }) => (
    <div role={role} data-note={rest['data-note'] as string | undefined} data-continuity={rest['data-continuity'] as string | undefined}>
      {children}
    </div>
  ),
  YStack: ({ children, ...rest }: { children?: ReactNode; [k: string]: unknown }) => (
    <div data-continuity={rest['data-continuity'] as string | undefined}>{children}</div>
  ),
}))

const baseSession = (over: Partial<Session> = {}): Session => ({
  loading: false,
  signedIn: false,
  name: '',
  email: null,
  org: null,
  orgs: [],
  choose: vi.fn(),
  signIn: vi.fn(),
  signOut: vi.fn(),
  ...over,
})

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

const REP = { rating: null, reviews: 0, installs: 0, jobs: { completed: 0, disputed: 0 } }
const SHOP_OK = {
  listings: [
    {
      id: 'lst_13d4779e64963660',
      publisherOrg: 'hanzo',
      kind: 'mcp',
      tool: 'cloud-mcp',
      title: 'Hanzo Cloud MCP',
      description: 'Connect any MCP client to Hanzo Cloud.',
      category: 'Developer tools',
      price: '0',
      currency: 'USD',
      public: true,
      createdAt: 1_790_737_083,
      updatedAt: 1_790_737_083,
      seller: { org: 'hanzo', documented: true, reputation: REP },
      reputation: REP,
      links: { cli: 'hanzo marketplace install --tool cloud-mcp', mcp: { tool: 'marketplace', op: 'post_marketplace_install' } },
    },
  ],
  total: 1,
  facets: { kind: { mcp: 1 }, category: {}, price: {}, rating: {} },
}

const APPS_OK = {
  data: [
    { id: 'hanzo/dev', org: 'hanzo', name: 'dev', title: 'Hanzo Dev', kind: 'site', origin: 'community', forkable: true, scope: 'public' },
    { id: 'hanzo/unrevealed-codename-01', org: 'hanzo', name: 'unrevealed-codename-01', title: 'Unrevealed Codename', kind: 'site', origin: 'community', forkable: false, scope: 'public' },
    { id: 'acme/public-tool', org: 'acme', name: 'public-tool', title: 'Acme Public Tool', kind: 'site', origin: 'community', forkable: true, scope: 'public' },
  ],
  total: 3,
}

const SKILLS_OK = {
  base_url: 'https://api.hanzo.ai',
  skill_count: 1,
  skills: [
    {
      name: 'account_appearance',
      service: 'account',
      description: 'Read account appearance.',
      url: '/.well-known/agent-skills/account_appearance/SKILL.md',
      digest: 'sha256:abc',
    },
  ],
}

const MCP_OK = {
  catalog: [
    {
      id: 'academy.apexai_apex-ai-academy',
      name: 'academy.apexai/apex-ai-academy',
      vendor: 'academy.apexai',
      title: 'Apex AI Academy',
      description: 'Fact-checked AI lessons.',
      version: '1.0.2',
      transports: ['streamable-http'],
      hidden: false,
      featured: false,
      official: true,
    },
  ],
  total: 89_129,
}

function stubCatalog(handlers: Partial<Record<'shop' | 'catalog' | 'skills' | 'mcp', () => Promise<Response> | Response>> = {}) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string | URL) => {
      const u = new URL(String(input))
      if (u.pathname === '/v1/marketplace/shop') return handlers.shop ? handlers.shop() : json(SHOP_OK)
      if (u.pathname === '/v1/catalog') return handlers.catalog ? handlers.catalog() : json(APPS_OK)
      if (u.pathname === '/.well-known/agent-skills/index.json') return handlers.skills ? handlers.skills() : json(SKILLS_OK)
      if (u.pathname === '/v1/tool/catalog') return handlers.mcp ? handlers.mcp() : json(MCP_OK)
      return new Response('not found', { status: 404 })
    }),
  )
}

function mount(initialEntry = '/', kind?: Parameters<typeof Browse>[0]['kind']) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Browse kind={kind} />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  mockSession.mockReturnValue(baseSession())
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe('Browse catalog regression suite', () => {
  it('renders real installable items and settles the loader even while session.loading is stuck true', async () => {
    mockSession.mockReturnValue(baseSession({ loading: true }))
    stubCatalog()
    mount('/')
    await waitFor(() => expect(screen.queryByText('Loading the catalog…')).toBeNull())
    expect(screen.getByText('Hanzo Cloud MCP')).toBeTruthy()
    // Ecosystem convergence links to Hanzo App and Hanzo Network are present.
    expect(screen.getByText('Hanzo App').closest('a')?.getAttribute('href')).toBe('https://hanzo.app')
    expect(screen.getByText('Hanzo Network').closest('a')?.getAttribute('href')).toBe('https://hanzo.network')
  })

  it('renders an honest empty state with no infinite spinner when catalog responses are empty', async () => {
    stubCatalog({
      shop: () => json({ listings: [], total: 0, facets: { kind: {}, category: {}, price: {}, rating: {} } }),
      catalog: () => json({ data: [], total: 0 }),
      skills: () => json({ skill_count: 0, skills: [] }),
      mcp: () => json({ catalog: [], total: 0 }),
    })
    mount('/apps', 'app')
    await waitFor(() => expect(screen.queryByText('Loading the catalog…')).toBeNull())
    expect(screen.getByText('Nothing here yet.')).toBeTruthy()
  })

  it('renders available catalog shelves plus an honest error banner on partial endpoint failure', async () => {
    stubCatalog({
      catalog: () => new Response(JSON.stringify({ detail: 'catalog upstream unavailable' }), { status: 503, headers: { 'Content-Type': 'application/problem+json' } }),
    })
    mount('/')
    await waitFor(() => expect(screen.queryByText('Loading the catalog…')).toBeNull())
    expect(screen.getByText('Hanzo Cloud MCP')).toBeTruthy()
    const note = screen.getByRole('alert')
    expect(note.textContent).toContain('Apps: catalog upstream unavailable')
    expect(screen.getByText('Retry')).toBeTruthy()
  })

  it('handles 401 and 403 authentication failures cleanly with sign-in action and no infinite loader', async () => {
    stubCatalog({
      shop: () => new Response(JSON.stringify({ detail: 'token expired' }), { status: 401, headers: { 'Content-Type': 'application/problem+json' } }),
      mcp: () => new Response(JSON.stringify({ detail: 'a validated principal is required' }), { status: 403, headers: { 'Content-Type': 'application/problem+json' } }),
    })
    mount('/mcp', 'mcp')
    await waitFor(() => expect(screen.queryByText('Loading the catalog…')).toBeNull())
    expect(screen.getByText('Sign in to include MCP servers from the registry.')).toBeTruthy()
    expect(screen.getByText('Sign in to load seller listings.')).toBeTruthy()
    expect(screen.getAllByText('Sign in').length).toBeGreaterThanOrEqual(1)
  })

  it('falls back safely on incompatible HTTP 200 schemas or HTML responses and never hangs', async () => {
    stubCatalog({
      shop: () => new Response('<!doctype html><html><body>SPA fallback</body></html>', { status: 200, headers: { 'Content-Type': 'text/html' } }),
      skills: () => json({ unexpected: true }),
      mcp: () => json({ notCatalog: [] }),
    })
    mount('/apps', 'app')
    await waitFor(() => expect(screen.queryByText('Loading the catalog…')).toBeNull())
    // Healthy /v1/catalog shelf still renders revealed items.
    expect(screen.getByText('Hanzo Dev')).toBeTruthy()
    expect(screen.getByText('Acme Public Tool')).toBeTruthy()
    // Incompatible endpoints report honest error notes.
    expect(document.querySelector('[data-note="listings"]')?.textContent).toContain('Unexpected response format')
    expect(document.querySelector('[data-note="skills"]')?.textContent).toContain('missing skills array')
    expect(document.querySelector('[data-note="mcp"]')?.textContent).toContain('missing catalog array')
  })

  it('enforces the unrevealed product confidentiality guard across browse and direct app loads', async () => {
    stubCatalog()
    mount('/apps', 'app')
    await waitFor(() => expect(screen.queryByText('Loading the catalog…')).toBeNull())
    expect(screen.getByText('Hanzo Dev')).toBeTruthy()
    expect(screen.getByText('Acme Public Tool')).toBeTruthy()
    expect(screen.queryByText('Unrevealed Codename')).toBeNull()
    expect(document.body.textContent).not.toContain('unrevealed-codename-01')
    await expect(loadApp('hanzo', 'unrevealed-codename-01')).rejects.toThrow(/No app named hanzo\/unrevealed-codename-01/)
  })

  it('falls back to built-in static catalog with offline banner and Retry when all API endpoints abort or fail', async () => {
    let healthy = false
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL) => {
        if (!healthy) throw new DOMException('The operation was aborted', 'AbortError')
        const u = new URL(String(input))
        if (u.pathname === '/v1/marketplace/shop') return json(SHOP_OK)
        if (u.pathname === '/v1/catalog') return json(APPS_OK)
        if (u.pathname === '/.well-known/agent-skills/index.json') return json(SKILLS_OK)
        if (u.pathname === '/v1/tool/catalog') return json(MCP_OK)
        return new Response('not found', { status: 404 })
      }),
    )
    mount('/')
    // Never stuck on infinite loader; built-in static catalog items render immediately.
    expect(screen.queryByText('Loading the catalog…')).toBeNull()
    expect(document.querySelectorAll('[data-item]').length).toBeGreaterThan(0)
    // After API aborts settle, shows single degraded/offline banner with Retry button.
    await waitFor(() => {
      const offline = document.querySelector('[data-note="offline"]')
      expect(offline).toBeTruthy()
      expect(offline?.textContent).toContain('Live catalog is temporarily unavailable')
    })
    expect(screen.queryByText('Loading the catalog…')).toBeNull()
    expect(document.querySelectorAll('[data-item]').length).toBeGreaterThan(0)
    // Clicking Retry after API recovers hydrates live items and clears the offline banner.
    healthy = true
    fireEvent.click(screen.getByText('Retry'))
    await waitFor(() => {
      expect(document.querySelector('[data-note="offline"]')).toBeNull()
      expect(screen.getByText('Hanzo Cloud MCP')).toBeTruthy()
    })
  })

  it('renders built-in static catalog immediately while API requests are still pending', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>(() => {})),
    )
    mount('/')
    expect(screen.queryByText('Loading the catalog…')).toBeNull()
    expect(document.querySelectorAll('[data-item]').length).toBeGreaterThan(0)
  })
})
