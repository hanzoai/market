import { listingDetail } from '~/lib/detail'
import type { ShopListing } from '~/lib/market'
import { explorer, jobTx, metered, receiptTx, ways, WAYS } from '~/lib/pay'

const TX = `0x${'ab'.repeat(32)}`

const listing = (over: Partial<ShopListing>): ShopListing =>
  ({
    id: 'lst_1',
    publisherOrg: 'orbital',
    kind: 'agent',
    tool: 'deep-research',
    title: 'Deep Research',
    description: '',
    category: '',
    price: '250',
    currency: 'USD',
    public: true,
    createdAt: 0,
    updatedAt: 0,
    seller: { org: 'orbital', documented: true },
    reputation: null,
    links: { cli: '', mcp: { tool: 'marketplace', op: 'post_marketplace_jobs' } },
    ...over,
  }) as unknown as ShopListing

describe('ways', () => {
  it('reads a listing’s way from how it is obtained, never from the listing’s name', () => {
    expect(ways(listingDetail(listing({ kind: 'agent' })).get)).toEqual(['escrow'])
    expect(ways(listingDetail(listing({ kind: 'expert', tool: '' })).get)).toEqual(['escrow'])
    expect(ways(listingDetail(listing({ kind: 'tool', price: '0.0025' })).get)).toEqual(['call'])
    expect(ways(listingDetail(listing({ kind: 'capability', price: '0.01' })).get)).toEqual(['call'])
    expect(ways(listingDetail(listing({ kind: 'tool', price: '0' })).get)).toEqual(['free'])
  })

  it('names no way for what is connected or opened elsewhere', () => {
    expect(ways({ how: 'connect', listing: 'srv' })).toEqual([])
    expect(ways({ how: 'open', href: 'https://hanzo.chat' })).toEqual([])
  })

  it('meters tools and capabilities only', () => {
    expect(['tool', 'capability'].every((k) => metered(k as 'tool'))).toBe(true)
    expect(['agent', 'expert', 'persona', 'app', 'skill', 'mcp', 'template'].some((k) => metered(k as 'agent'))).toBe(false)
  })

  it('says people and agents share the escrow job', () => {
    expect(WAYS.escrow.label).toBe('Escrow job')
    expect(WAYS.call.label).toBe('Per call (x402)')
  })
})

describe('explorer', () => {
  it('links a chain hash on the Hanzo L1', () => {
    expect(explorer('eip155:36963', TX)).toBe(`https://explore.hanzo.network/tx/${TX}`)
  })

  it('returns null without a transaction, for a ledger id, or on a network with no known explorer', () => {
    expect(explorer('eip155:36963', undefined)).toBeNull()
    expect(explorer('eip155:36963', '')).toBeNull()
    expect(explorer('eip155:36963', 'x402_settle_1')).toBeNull()
    expect(explorer('eip155:36962', TX)).toBeNull()
    expect(explorer(undefined, TX)).toBeNull()
  })

  it('links a job only when the chain rail paid it', () => {
    expect(jobTx({ escrow: { rail: 'chain', network: 'eip155:36963', contract: '0x1', txHash: TX } })).toBe(`https://explore.hanzo.network/tx/${TX}`)
    expect(jobTx({ escrow: { rail: 'x402', network: 'eip155:36963', contract: '', txHash: TX } })).toBeNull()
    expect(jobTx({ escrow: { rail: 'chain', network: 'eip155:36963', contract: '0x1' } })).toBeNull()
  })

  it('links a settlement only when it settled on chain', () => {
    expect(receiptTx({ settledVia: 'chain', network: 'eip155:36963', txHash: TX })).toBe(`https://explore.hanzo.network/tx/${TX}`)
    expect(receiptTx({ settledVia: 'ledger', network: 'eip155:36963', txHash: TX })).toBeNull()
  })
})
