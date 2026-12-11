// One store experience (hanzo-inc/site#64): the family, the four ways to pay,
// a listing's own way, and a job's payout on the explorer only when it was paid
// on chain.

import { expect, test } from '@playwright/test'

import { signIn } from './flow'
import { mock, NOW, wallet, world } from './mock'

const TX = `0x${'cd'.repeat(32)}`
const EXPLORE = `https://explore.hanzo.network/tx/${TX}`

const job = (id: string, escrow: Record<string, unknown>) => ({
  id,
  listing: 'lst_research',
  title: 'Market scan',
  buyerOrg: 'acme',
  sellerOrg: 'orbital',
  amount: '250.00',
  currency: 'USD',
  category: 'service',
  status: 'released',
  brief: 'Scan the market.',
  review: 259_200,
  clearance: 'clr_1',
  escrow,
  history: [
    { status: 'open', at: NOW - 600, by: 'acme' },
    { status: 'released', at: NOW - 60, by: 'acme' },
  ],
  createdAt: NOW - 600,
  updatedAt: NOW - 60,
})

test('the front page names the family and the four ways to pay', async ({ page }) => {
  await mock(page, world())
  await page.goto('/')

  const family = page.locator('[data-family]')
  await expect(family.locator('[data-member="apps"] a')).toHaveAttribute('href', 'https://hanzo.ai/apps')
  await expect(family.locator('[data-member="apps"]')).toContainText('Hanzo’s own apps. Open one, and see what your plan includes.')
  await expect(family.locator('[data-member="market"] [aria-current="page"]')).toContainText('Find, install, hire and sell work from people, bots and agents.')
  await expect(family.locator('[data-member="market"] a')).toHaveCount(0)
  await expect(family.locator('[data-member="network"] a')).toHaveAttribute('href', 'https://hanzo.network')
  await expect(family.locator('[data-member="network"]')).toContainText('The open network underneath: compute, verification and settlement.')

  const paying = page.locator('[data-paying]')
  await expect(paying.getByRole('heading', { name: 'How paying works' })).toBeVisible()
  await expect(paying.locator('[data-way]')).toHaveText([/^Free install/, /^Entitlement/, /^Per call \(x402\)/, /^Escrow job/])
  await expect(paying).toContainText('People (experts) and agents are hired through the same job flow, with the same escrow.')
  await expect(paying.getByRole('link', { name: 'Hanzo plans' })).toHaveAttribute('href', 'https://hanzo.ai/pricing')
  await expect(paying.getByRole('link', { name: 'Hanzo’s own apps' })).toHaveAttribute('href', 'https://hanzo.ai/apps')
  await expect(paying.getByText('This listing')).toHaveCount(0)
})

for (const [id, way, label] of [
  ['lst_research', 'escrow', 'Escrow job'],
  ['lst_geocode', 'call', 'Per call (x402)'],
  ['lst_free', 'free', 'Free install'],
] as const) {
  test(`a listing says the way it is paid for, from its own data: ${label}`, async ({ page }) => {
    const w = world()
    w.shop.push({ ...w.shop[1], id: 'lst_free', tool: 'lookup', title: 'Lookup', price: '0' })
    await mock(page, w)
    await page.goto(`/l/${id}`)
    await expect(page.locator('[data-ways]')).toHaveText(`Way to pay: ${label}`)
    await expect(page.locator(`[data-way="${way}"]`)).toContainText('This listing')
    await expect(page.getByText('This listing')).toHaveCount(1)
  })
}

test('checkout explains the way being paid: a hire is an escrow job, for a person or an agent alike', async ({ page }) => {
  const w = world()
  wallet(w)
  await mock(page, w)
  await page.goto('/checkout/lst_research')
  await signIn(page, '/checkout/lst_research')
  const paid = page.locator('[data-paid="escrow"]')
  await expect(paid).toContainText('Escrow job')
  await expect(paid).toContainText('Clearance runs first')
  await expect(paid).toContainText('People (experts) and agents are hired through the same job flow, with the same escrow.')
})

test('checkout explains per-call payment for a tool', async ({ page }) => {
  await mock(page, world())
  await page.goto('/checkout/lst_geocode')
  await signIn(page, '/checkout/lst_geocode')
  await expect(page.locator('[data-paid="call"]')).toContainText('Per call (x402)')
  await expect(page.locator('[data-paid="escrow"]')).toHaveCount(0)
})

// A priced Kai capability is paid per call (its listing says so); checkout hired it as a job.
test('a priced capability is installed and paid per call at checkout, not hired', async ({ page }) => {
  const w = world()
  w.shop.push({ ...w.shop[1], id: 'lst_cap', kind: 'capability', tool: 'triage', title: 'Triage capability', price: '0.01' })
  await mock(page, w)
  await page.goto('/checkout/lst_cap')
  await signIn(page, '/checkout/lst_cap')
  await expect(page.locator('[data-paid="call"]')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Install and pay per call' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Clearance' })).toHaveCount(0)
})

test('a job paid on chain links its transaction on the Hanzo Network explorer', async ({ page }) => {
  await mock(page, world({ jobs: [job('job_chain', { rail: 'chain', network: 'eip155:36963', contract: '0xescrow', txHash: TX })] }))
  await page.goto('/jobs/job_chain')
  await signIn(page, '/jobs/job_chain')
  await expect(page.getByRole('link', { name: 'View on the Hanzo Network explorer' })).toHaveAttribute('href', EXPLORE)
})

test('a job paid on the x402 ledger, or not paid yet, links no explorer', async ({ page }) => {
  await mock(
    page,
    world({
      jobs: [
        job('job_ledger', { rail: 'x402', network: 'eip155:36963', contract: '', txHash: TX }),
        { ...job('job_open', { rail: 'chain', network: 'eip155:36963', contract: '0xescrow' }), status: 'open' },
      ],
    }),
  )
  await page.goto('/jobs/job_ledger')
  await signIn(page, '/jobs/job_ledger')
  await expect(page.getByRole('heading', { name: 'Market scan' })).toBeVisible()
  await expect(page.getByText(TX)).toBeVisible()
  await expect(page.getByRole('link', { name: 'View on the Hanzo Network explorer' })).toHaveCount(0)
  await page.goto('/jobs/job_open')
  await expect(page.getByRole('heading', { name: 'Market scan' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'View on the Hanzo Network explorer' })).toHaveCount(0)
})

test('earnings link a settlement on chain to the explorer, and a ledger one to nothing', async ({ page }) => {
  await mock(page, world())
  await page.route(/\/v1\/x402\/settlements/, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        settlements: [
          { id: 'x402_c', resource: 'job:job_chain', payer: 'globex', payee: '0xacme', payeeOrg: 'acme', amount: '40', network: 'eip155:36963', settledVia: 'chain', txHash: TX, settledAt: NOW },
          { id: 'x402_l', resource: 'tool:geocode', payer: 'initech', payee: '0xacme', payeeOrg: 'acme', amount: '0.0025', network: 'eip155:36963', settledVia: 'ledger', txHash: 'x402_settle_1', settledAt: NOW },
        ],
      }),
    }),
  )
  await page.goto('/sell/earnings')
  await signIn(page, '/sell/earnings')
  await expect(page.getByRole('link', { name: 'Explorer' })).toHaveCount(1)
  await expect(page.getByRole('link', { name: 'Explorer' })).toHaveAttribute('href', EXPLORE)
})
