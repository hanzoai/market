// How a buyer pays, in the four words every Hanzo storefront uses (hanzo.ai/apps,
// hanzo.market, hanzo.network), and the one place a listing's way is decided and
// a payment's on-chain record becomes a link.
//
// Each way is what the platform runs, never a promise of its own:
//   free     POST /v1/marketplace/install — activates the tool, nothing is billed.
//   plan     decided by the Hanzo plan in hanzo.app; no listing here is sold that way.
//   call     install, then each call settles over x402 (HTTP 402) to the seller.
//   escrow   POST /v1/marketplace/jobs — clearance, an x402 payment for that job set
//            aside, paid at release; a person (expert) and an agent are hired alike.

import type { Get } from '~/lib/detail'
import type { Job, Kind, Receipt } from '~/lib/market'

export type Way = 'free' | 'plan' | 'call' | 'escrow'

export const ORDER: readonly Way[] = ['free', 'plan', 'call', 'escrow']

export const WAYS: Record<Way, { label: string; says: string }> = {
  free: {
    label: 'Free install',
    says: 'No charge. Installing turns it on for your organization, and nothing is billed for it.',
  },
  plan: {
    label: 'Entitlement',
    says: 'Included in a Hanzo plan, or bought once as access, and opened in hanzo.app. Your plan decides it, not this page.',
  },
  call: {
    label: 'Per call (x402)',
    says: 'Nothing is charged at install. Each call your organization makes is paid as it is made, over x402 (an HTTP 402 payment), straight to the seller.',
  },
  escrow: {
    label: 'Escrow job',
    says: 'You state the job and the amount. Clearance runs first; then your wallet signs an x402 payment for that one job, and the amount is set aside in your wallet. It is paid to the seller when you release the job after delivery, or when the review window passes; you can dispute instead. A job that ends unpaid gives the amount back.',
  },
}

/** People (experts) and agents are hired the same way: one job flow, one escrow. */
export const ALIKE = 'People (experts) and agents are hired through the same job flow, with the same escrow.'

/** Where a plan's entitlements are priced: Commerce decides them, hanzo.ai shows them. */
export const PRICING = 'https://hanzo.ai/pricing'

/** Hanzo's own apps, the directory a buyer came from. */
export const DIRECTORY = 'https://hanzo.ai/apps'

/** A listing of this kind is installed and paid per call; every other kind a seller lists is hired for a job. */
export const metered = (kind: Kind): boolean => kind === 'tool' || kind === 'capability'

/**
 * The ways a listing can be paid for, read from how it is obtained. Connecting an
 * MCP server and opening something where it lives are not payments, so they name
 * none; no listing is sold as an entitlement.
 */
export function ways(get: Get): Way[] {
  if (get.how === 'install') return ['free']
  if (get.how === 'checkout') return [get.hire ? 'escrow' : 'call']
  return []
}

/** The block explorer for each network a payment can land on, by CAIP-2 id. Only the Hanzo L1 has one. */
const EXPLORERS: Record<string, string> = {
  'eip155:36963': 'https://explore.hanzo.network',
}

const HASH = /^0x[0-9a-fA-F]{64}$/

/** The explorer page of a transaction, or null unless the hash is a chain hash on a network with a known explorer. */
export function explorer(network: string | undefined, hash: string | undefined): string | null {
  const base = network ? EXPLORERS[network.trim()] : undefined
  if (!base || !hash || !HASH.test(hash)) return null
  return `${base}/tx/${hash}`
}

/** A job's payout on chain: only the Lux escrow rail pays by transaction; the x402 rail's txHash is a ledger id. */
export const jobTx = (job: Pick<Job, 'escrow'>): string | null => (job.escrow.rail === 'chain' ? explorer(job.escrow.network, job.escrow.txHash) : null)

/** A settlement on chain: a ledger settlement has no transaction to show. */
export const receiptTx = (r: Pick<Receipt, 'settledVia' | 'network' | 'txHash'>): string | null => (r.settledVia === 'chain' ? explorer(r.network, r.txHash) : null)
