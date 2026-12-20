// Hanzo L1 (chainID 36963, $AI) on-chain client for unified Market.sol (HIP-1489/HIP-1480)
// and live Hanzo L1 indexer collections. All RPC reads/writes target
// https://api.hanzo.ai/v1/chain/hanzo/rpc and indexer reads target
// https://api.hanzo.ai/v1/indexer/hanzo (plus /v1/memory/banks hydration).

import { GATEWAY, api } from '~/lib/api'

export type HexString = `0x${string}`
export type HexAddress = `0x${string}`
export type HexBytes32 = `0x${string}`

export const HANZO_CHAIN_ID = 36963
export const HANZO_CHAIN_ID_HEX: HexString = '0x9063'
export const HANZO_COIN_SYMBOL = 'AI'
export const HANZO_COIN_DECIMALS = 18

export const HANZO_RPC_URL = `${GATEWAY}/v1/chain/hanzo/rpc`
export const HANZO_INDEXER_URL = `${GATEWAY}/v1/indexer/hanzo`
export const HANZO_MEMORY_API_URL = `${GATEWAY}/v1/memory/banks`
export const HANZO_EXPLORER_URL = 'https://explore.hanzo.ai'

export const ZERO_ADDRESS: HexAddress = '0x0000000000000000000000000000000000000000'
export const ZERO_BYTES32: HexBytes32 = '0x0000000000000000000000000000000000000000000000000000000000000000'

export const BPS_DENOMINATOR = 10_000
export const MAX_UINT256 = (1n << 256n) - 1n

/** EIP-3085 network parameters for Hanzo L1 (chainID 36963, native $AI). */
export const HANZO_CHAIN_PARAMS = {
  chainId: HANZO_CHAIN_ID_HEX,
  chainName: 'Hanzo Network',
  nativeCurrency: {
    name: 'Hanzo AI',
    symbol: HANZO_COIN_SYMBOL,
    decimals: HANZO_COIN_DECIMALS,
  },
  rpcUrls: [HANZO_RPC_URL],
  blockExplorerUrls: [HANZO_EXPLORER_URL],
} as const

/** Canonical keccak256 asset-kind identifiers from unified Market.sol (b0840e70 on hanzoai/contracts). */
export const MARKET_ASSET_KINDS = {
  hmem: '0xe60b9f47005bf2b904d261e04466310c6499da0dd9129f4798e8263a8246729c',
  agent: '0x314c1dfbbccab41a44cf9fefc21e632eb8e01bc0346d4414114d4c3dd0e9fdf1',
  expert: '0xb8ec7d421b0785ce77d70cd99edbd16649cbb914448ae455c965fdc044177d7b',
  dataset: '0x64cb15b01d3638acae07043a5d3c77157b4b4c00b7a2de479ec7160340129cd0',
  skill: '0x80474b6a593fd3a2cb62c9d382c4901f538d2c61ca78ad0359ad670bbf60728f',
  nft: '0x7dd481eb4b63b94bb55e6b98aabb06c3b8484f82a4d656d6bca0b0cf9b446be0',
  compute: '0x251dcf5ceb5f707f8e6c67123f7ddb2068a5ae025c235b618229d8883ebb80aa',
} as const satisfies Record<string, HexBytes32>

/** Exact verified 4-byte selectors from unified Market.sol (b0840e70 on hanzoai/contracts). */
export const MARKET_SELECTORS = {
  assetCount: '0xeafe7a74',
  assetIdAt: '0x976057c1',
  getAsset: '0xeac8f5b8',
  hasAccess: '0xced14198',
  hasLicense: '0x4b997fa2',
  creditBalance: '0x18b127fd',
  claimable: '0x402914f5',
  registerAsset: '0x7f342310',
  buyAsset: '0x110d35b8',
  purchaseLicense: '0xc8a028a8',
  depositCredit: '0x61f5151d',
  withdrawUnusedCredit: '0x0804da9c',
  transferOwnership: '0x29507f73',
  withdraw: '0x3ccfd60b',
} as const

export const HMEM_DOMAINS = [
  'science.physics',
  'science.chemistry',
  'science.biology',
  'math.formal',
  'coding.swe',
  'medicine',
  'law',
  'economics',
] as const

export const HMEM_MAGIC = 'HMEM'
export const HMEM_VERSION = 1
export const MAX_HMEM_PAYLOAD_BYTES = 536_870_912

export type QualificationStatus = 'unverified' | 'candidate_consistent' | 'qualified_verified'

export interface OnChainAsset {
  assetId: bigint
  assetIdHex: HexBytes32
  creator: HexAddress
  owner: HexAddress
  assetKind: HexBytes32
  contentSha256: HexBytes32
  parentSha256: HexBytes32
  namespace: string
  metadataUri: string
  pricePerCallWei: bigint
  licensePriceWei: bigint
  salePriceWei: bigint
  nodeShareBps: number
  protocolFeeBps: number
  royaltyBps: number
  totalSettledUnits: bigint
}

export interface IndexedMemoryBank {
  id: string
  bankId?: string | null
  title?: string | null
  summary?: string | null
  namespace?: string | null
  domain?: string | null
  creator?: string | null
  contentSha256?: string | null
  baseModelSha256?: string | null
  decontamProofSha256?: string | null
  datasetSha256?: string | null
  qualificationStatus?: QualificationStatus
  licensePartition?: string | null
  metadataUri?: string | null
  pricePerCallWei?: string | null
  licensePriceWei?: string | null
  salePriceWei?: string | null
  nodeShareBps?: number | null
  protocolFeeBps?: number | null
  royaltyBps?: number | null
  totalSettledCalls?: number | null
}

export interface MemoryBankView {
  id: string
  bankId: bigint | null
  bankIdHex: HexBytes32 | null
  title: string
  summary: string
  namespace: string
  domain: string | null
  creator: HexAddress | null
  owner: HexAddress | null
  contentSha256: HexBytes32 | null
  baseModelSha256: HexBytes32 | null
  decontamProofSha256: HexBytes32 | null
  qualificationStatus: QualificationStatus
  licensePartition: string | null
  metadataUri: string
  pricePerCallWei: bigint | null
  licensePriceWei: bigint | null
  salePriceWei: bigint | null
  nodeShareBps: number | null
  protocolFeeBps: number | null
  royaltyBps: number | null
  totalSettledCalls: bigint | null
  source: 'onchain' | 'indexed' | 'both'
}

export interface RegisterAssetInput {
  assetKind?: string
  contentSha256: string
  parentSha256: string
  namespace: string
  metadataUri: string
  pricePerCallWei: bigint
  licensePriceWei: bigint
  salePriceWei?: bigint
  nodeShareBps: number
  protocolFeeBps: number
  royaltyBps?: number
}

export interface WalletTxRequest {
  to: HexAddress
  from: HexAddress
  data: HexString
  value: HexString
  chainId: HexString
}

export interface Eip1193Provider {
  request(args: { method: string; params?: readonly unknown[] }): Promise<unknown>
}

export interface HmemHeaderInfo {
  version: number
  declaredLen: number
  totalBytes: number
  manifest: {
    bankId: string | null
    namespace: string | null
    baseModelSha256: HexBytes32 | null
    decontamProofSha256: HexBytes32 | null
    qualificationStatus: QualificationStatus | null
  }
}

export type ChainCollectionCategory = 'memory' | 'agents' | 'experts' | 'datasets' | 'skills' | 'poai' | 'other'

export interface ChainCollection {
  address: HexAddress
  name: string | null
  symbol: string | null
  type: 'ERC-721' | 'ERC-1155'
  supply: string | null
  holdings: string | null
  icon: string | null
  category: ChainCollectionCategory
}

export interface RpcOptions {
  rpcUrl?: string
  fetchFn?: typeof fetch
  timeoutMs?: number
}

export interface IndexerOptions {
  indexerUrl?: string
  fetchFn?: typeof fetch
  timeoutMs?: number
}

const HEX_ADDRESS_RE = /^0[xX][0-9a-fA-F]{40}$/
const HEX_BYTES32_RE = /^0[xX][0-9a-fA-F]{64}$/
const RAW_HEX_64_RE = /^[0-9a-fA-F]{64}$/
const NFT_TYPES = new Set(['ERC-721', 'ERC-1155'])

export function isHexAddress(value: string | undefined | null): value is HexAddress {
  return typeof value === 'string' && HEX_ADDRESS_RE.test(value.trim())
}

export function normalizeAddress(value: string): HexAddress {
  const trimmed = value.trim()
  if (!HEX_ADDRESS_RE.test(trimmed)) {
    throw new Error(`Invalid EVM address: ${value}`)
  }
  return trimmed.toLowerCase() as HexAddress
}

export function normalizeBytes32(value: string): HexBytes32 {
  const trimmed = value.trim()
  if (HEX_BYTES32_RE.test(trimmed)) return trimmed.toLowerCase() as HexBytes32
  if (RAW_HEX_64_RE.test(trimmed)) return `0x${trimmed.toLowerCase()}`
  throw new Error(`Invalid bytes32 digest: ${value}`)
}

export function configuredMarketAddress(): HexAddress | null {
  const env = import.meta.env as Record<string, string | undefined> | undefined
  const raw = env?.VITE_HANZO_MARKET_ADDRESS ?? env?.VITE_MARKET_ADDRESS
  if (!isHexAddress(raw)) return null
  const normalized = normalizeAddress(raw)
  return normalized === ZERO_ADDRESS ? null : normalized
}

export function explorerAddressUrl(address: string): string {
  return `${HANZO_EXPLORER_URL}/address/${address}`
}

export function explorerTxUrl(txHash: string): string {
  return `${HANZO_EXPLORER_URL}/tx/${txHash}`
}

export function shortHex(hex: string, head = 6, tail = 4): string {
  if (hex.length <= head + tail + 3) return hex
  return `${hex.slice(0, head + 2)}…${hex.slice(-tail)}`
}

// ---------------------------------------------------------------------------
// Pure Solidity ABI encoders & decoders (zero external dependencies)
// ---------------------------------------------------------------------------

function strip0x(hex: string): string {
  return hex.startsWith('0x') || hex.startsWith('0X') ? hex.slice(2) : hex
}

function toBigIntUint(value: bigint | number | string): bigint {
  const n = typeof value === 'bigint' ? value : typeof value === 'number' ? BigInt(Math.trunc(value)) : BigInt(value)
  if (n < 0n || n > MAX_UINT256) {
    throw new Error(`uint256 out of range: ${value.toString()}`)
  }
  return n
}

export function encodeUint256(value: bigint | number | string): string {
  return toBigIntUint(value).toString(16).padStart(64, '0')
}

export function encodeAddress(address: string): string {
  const normalized = normalizeAddress(address)
  return strip0x(normalized).padStart(64, '0')
}

export function encodeBytes32(hex: string): string {
  return strip0x(normalizeBytes32(hex))
}

export function encodeString(value: string): string {
  const bytes = new TextEncoder().encode(value)
  const lenHex = encodeUint256(bytes.length)
  if (bytes.length === 0) return lenHex
  let body = ''
  for (const b of bytes) body += b.toString(16).padStart(2, '0')
  const padBytes = (32 - (bytes.length % 32)) % 32
  return `${lenHex}${body}${'00'.repeat(padBytes)}`
}

export function decodeUint256(hex: string, wordIndex = 0): bigint {
  const clean = strip0x(hex)
  const start = wordIndex * 64
  const slice = clean.slice(start, start + 64)
  if (slice.length !== 64) {
    throw new Error(`ABI response too short for uint256 at word ${wordIndex}`)
  }
  return BigInt(`0x${slice}`)
}

export function decodeBool(hex: string, wordIndex = 0): boolean {
  return decodeUint256(hex, wordIndex) !== 0n
}

export function decodeAddress(hex: string, wordIndex = 0): HexAddress {
  const clean = strip0x(hex)
  const start = wordIndex * 64
  const slice = clean.slice(start, start + 64)
  if (slice.length !== 64) {
    throw new Error(`ABI response too short for address at word ${wordIndex}`)
  }
  return `0x${slice.slice(24).toLowerCase()}`
}

export function decodeBytes32(hex: string, wordIndex = 0): HexBytes32 {
  const clean = strip0x(hex)
  const start = wordIndex * 64
  const slice = clean.slice(start, start + 64)
  if (slice.length !== 64) {
    throw new Error(`ABI response too short for bytes32 at word ${wordIndex}`)
  }
  return `0x${slice.toLowerCase()}`
}

export function decodeStringAt(hex: string, byteOffset: number): string {
  const clean = strip0x(hex)
  const lenStart = byteOffset * 2
  const lenSlice = clean.slice(lenStart, lenStart + 64)
  if (lenSlice.length !== 64) {
    throw new Error(`ABI response too short for string length at byte ${byteOffset}`)
  }
  const byteLen = Number(BigInt(`0x${lenSlice}`))
  const dataStart = lenStart + 64
  const dataHex = clean.slice(dataStart, dataStart + byteLen * 2)
  if (dataHex.length !== byteLen * 2) {
    throw new Error(`ABI response too short for string payload (${byteLen} bytes)`)
  }
  const bytes = new Uint8Array(byteLen)
  for (let i = 0; i < byteLen; i++) {
    bytes[i] = Number.parseInt(dataHex.slice(i * 2, i * 2 + 2), 16)
  }
  return new TextDecoder().decode(bytes)
}

export function decodeAssetTuple(hex: string, assetId: bigint): OnChainAsset {
  const clean = strip0x(hex)
  if (clean.length < 64 * 15) {
    throw new Error('ABI response too short for Market.Asset tuple')
  }
  const tupleBaseBytes = Number(decodeUint256(hex, 0))
  const baseWord = Math.floor(tupleBaseBytes / 32)
  const creator = decodeAddress(hex, baseWord)
  const owner = decodeAddress(hex, baseWord + 1)
  const assetKind = decodeBytes32(hex, baseWord + 2)
  const contentSha256 = decodeBytes32(hex, baseWord + 3)
  const parentSha256 = decodeBytes32(hex, baseWord + 4)
  const namespaceRelOffset = Number(decodeUint256(hex, baseWord + 5))
  const metadataUriRelOffset = Number(decodeUint256(hex, baseWord + 6))
  const pricePerCallWei = decodeUint256(hex, baseWord + 7)
  const licensePriceWei = decodeUint256(hex, baseWord + 8)
  const salePriceWei = decodeUint256(hex, baseWord + 9)
  const nodeShareBps = Number(decodeUint256(hex, baseWord + 10))
  const protocolFeeBps = Number(decodeUint256(hex, baseWord + 11))
  const royaltyBps = Number(decodeUint256(hex, baseWord + 12))
  const totalSettledUnits = decodeUint256(hex, baseWord + 13)
  const namespace = decodeStringAt(hex, tupleBaseBytes + namespaceRelOffset)
  const metadataUri = decodeStringAt(hex, tupleBaseBytes + metadataUriRelOffset)
  return {
    assetId,
    assetIdHex: `0x${encodeUint256(assetId)}`,
    creator,
    owner,
    assetKind,
    contentSha256,
    parentSha256,
    namespace,
    metadataUri,
    pricePerCallWei,
    licensePriceWei,
    salePriceWei,
    nodeShareBps,
    protocolFeeBps,
    royaltyBps,
    totalSettledUnits,
  }
}

// ---------------------------------------------------------------------------
// Unified Market.sol calldata encoders
// ---------------------------------------------------------------------------

export function encodeAssetCountCall(): HexString {
  return MARKET_SELECTORS.assetCount
}

export function encodeAssetIdAtCall(index: bigint | number): HexString {
  return `${MARKET_SELECTORS.assetIdAt}${encodeUint256(index)}` as HexString
}

export function encodeGetAssetCall(assetId: bigint | string): HexString {
  return `${MARKET_SELECTORS.getAsset}${encodeUint256(assetId)}` as HexString
}

export function encodeHasAccessCall(assetId: bigint | string, user: string): HexString {
  return `${MARKET_SELECTORS.hasAccess}${encodeUint256(assetId)}${encodeAddress(user)}` as HexString
}

export function encodeHasLicenseCall(assetId: bigint | string, user: string): HexString {
  return `${MARKET_SELECTORS.hasLicense}${encodeUint256(assetId)}${encodeAddress(user)}` as HexString
}

export function encodeCreditBalanceCall(assetId: bigint | string, user: string): HexString {
  return `${MARKET_SELECTORS.creditBalance}${encodeUint256(assetId)}${encodeAddress(user)}` as HexString
}

export function encodeClaimableCall(account: string): HexString {
  return `${MARKET_SELECTORS.claimable}${encodeAddress(account)}` as HexString
}

export function encodeRegisterAssetCall(input: RegisterAssetInput): HexString {
  const assetKind = normalizeBytes32(input.assetKind ?? MARKET_ASSET_KINDS.hmem)
  const content = normalizeBytes32(input.contentSha256)
  const parent = normalizeBytes32(input.parentSha256)
  const salePriceWei = input.salePriceWei ?? 0n
  const royaltyBps = input.royaltyBps ?? 0
  if (assetKind === ZERO_BYTES32) {
    throw new Error('assetKind must be non-zero')
  }
  if (content === ZERO_BYTES32) {
    throw new Error('contentSha256 must be non-zero')
  }
  if (assetKind === MARKET_ASSET_KINDS.hmem && parent === ZERO_BYTES32) {
    throw new Error('parentSha256 (baseModelSha256) must be non-zero for .hmem assets')
  }
  if (
    !Number.isInteger(input.nodeShareBps) ||
    !Number.isInteger(input.protocolFeeBps) ||
    !Number.isInteger(royaltyBps) ||
    input.nodeShareBps < 0 ||
    input.protocolFeeBps < 0 ||
    royaltyBps < 0 ||
    input.nodeShareBps + input.protocolFeeBps > BPS_DENOMINATOR ||
    royaltyBps + input.protocolFeeBps > BPS_DENOMINATOR
  ) {
    throw new Error(`BPS totals must be between 0 and ${BPS_DENOMINATOR}`)
  }
  const nsEncoded = encodeString(input.namespace)
  const uriEncoded = encodeString(input.metadataUri)
  const namespaceOffset = 11 * 32
  const metadataUriOffset = namespaceOffset + nsEncoded.length / 2
  return (
    MARKET_SELECTORS.registerAsset +
    encodeBytes32(assetKind) +
    encodeBytes32(content) +
    encodeBytes32(parent) +
    encodeUint256(namespaceOffset) +
    encodeUint256(metadataUriOffset) +
    encodeUint256(input.pricePerCallWei) +
    encodeUint256(input.licensePriceWei) +
    encodeUint256(salePriceWei) +
    encodeUint256(input.nodeShareBps) +
    encodeUint256(input.protocolFeeBps) +
    encodeUint256(royaltyBps) +
    nsEncoded +
    uriEncoded
  ) as HexString
}

export function encodeBuyAssetCall(assetId: bigint | string): HexString {
  return `${MARKET_SELECTORS.buyAsset}${encodeUint256(assetId)}` as HexString
}

export function encodePurchaseLicenseCall(assetId: bigint | string): HexString {
  return `${MARKET_SELECTORS.purchaseLicense}${encodeUint256(assetId)}` as HexString
}

export function encodeDepositCreditCall(assetId: bigint | string): HexString {
  return `${MARKET_SELECTORS.depositCredit}${encodeUint256(assetId)}` as HexString
}

export function encodeWithdrawUnusedCreditCall(assetId: bigint | string, amountWei: bigint): HexString {
  if (amountWei <= 0n) throw new Error('Withdrawal amount must be greater than zero')
  return `${MARKET_SELECTORS.withdrawUnusedCredit}${encodeUint256(assetId)}${encodeUint256(amountWei)}` as HexString
}

export function encodeTransferOwnershipCall(assetId: bigint | string, newOwner: string): HexString {
  const target = normalizeAddress(newOwner)
  if (target === ZERO_ADDRESS) throw new Error('newOwner cannot be the zero address')
  return `${MARKET_SELECTORS.transferOwnership}${encodeUint256(assetId)}${encodeAddress(target)}` as HexString
}

export function encodeWithdrawCall(): HexString {
  return MARKET_SELECTORS.withdraw
}

// ---------------------------------------------------------------------------
// $AI wei formatting & parsing (exact integer arithmetic)
// ---------------------------------------------------------------------------

const WEI_PER_AI = 10n ** 18n

export function formatAi(wei: bigint, maxDecimals = 6): string {
  if (wei < 0n) throw new Error('wei amount cannot be negative')
  if (wei === 0n) return '0 $AI'
  const whole = wei / WEI_PER_AI
  const frac = wei % WEI_PER_AI
  if (frac === 0n) return `${whole.toString()} $AI`
  const padded = frac.toString().padStart(18, '0')
  const clipped = padded.slice(0, Math.max(1, maxDecimals)).replace(/0+$/, '')
  if (!clipped) return `<0.${'0'.repeat(Math.max(0, maxDecimals - 1))}1 $AI`
  return `${whole.toString()}.${clipped} $AI`
}

export function parseAiToWei(amount: string): bigint {
  const cleaned = amount.trim().replace(/\$?AI$/i, '').trim()
  if (!/^\d+(?:\.\d+)?$/.test(cleaned)) {
    throw new Error(`Invalid $AI amount: ${amount}`)
  }
  const [wholePart, fracPart = ''] = cleaned.split('.')
  if (fracPart.length > 18) {
    throw new Error(`Too many decimal places for $AI (max 18): ${amount}`)
  }
  const whole = BigInt(wholePart) * WEI_PER_AI
  const frac = fracPart ? BigInt(fracPart.padEnd(18, '0')) : 0n
  return whole + frac
}

// ---------------------------------------------------------------------------
// .hmem v1 binary header validation & Web Crypto SHA-256 (HIP-1489 §1.1)
// ---------------------------------------------------------------------------

export function normalizeQualificationStatus(value: unknown): QualificationStatus {
  if (value === 'qualified_verified' || value === 'candidate_consistent' || value === 'unverified') {
    return value
  }
  return 'unverified'
}

export function validateHmemHeader(bytes: Uint8Array): HmemHeaderInfo {
  if (bytes.byteLength < 16) {
    throw new Error('File too short to be a .hmem v1 container (requires at least 16 header bytes)')
  }
  const magic = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3])
  if (magic !== HMEM_MAGIC) {
    throw new Error(`Invalid .hmem magic header: expected "${HMEM_MAGIC}", got "${magic}"`)
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const version = view.getUint32(4, true)
  if (version !== HMEM_VERSION) {
    throw new Error(`Unsupported .hmem version: expected ${HMEM_VERSION}, got ${version}`)
  }
  const lo = BigInt(view.getUint32(8, true))
  const hi = BigInt(view.getUint32(12, true))
  const declaredLenBig = (hi << 32n) | lo
  if (declaredLenBig > BigInt(MAX_HMEM_PAYLOAD_BYTES)) {
    throw new Error(`Declared .hmem payload exceeds 512 MiB limit (${declaredLenBig.toString()} bytes)`)
  }
  const declaredLen = Number(declaredLenBig)
  if (16 + declaredLen > bytes.byteLength) {
    throw new Error(`Truncated .hmem file: declared ${declaredLen} payload bytes, only ${bytes.byteLength - 16} available`)
  }

  let bankId: string | null = null
  let namespace: string | null = null
  let baseModelSha256: HexBytes32 | null = null
  let decontamProofSha256: HexBytes32 | null = null
  let qualificationStatus: QualificationStatus | null = null

  if (declaredLen > 0 && declaredLen <= 8_388_608) {
    try {
      const text = new TextDecoder().decode(bytes.subarray(16, 16 + declaredLen))
      const parsed = JSON.parse(text) as Record<string, unknown>
      if (typeof parsed.bank_id === 'string' && parsed.bank_id.trim()) bankId = parsed.bank_id.trim()
      if (typeof parsed.namespace === 'string' && parsed.namespace.trim()) namespace = parsed.namespace.trim()
      const prov = parsed.provenance as Record<string, unknown> | undefined
      if (prov && typeof prov === 'object') {
        if (typeof prov.base_model_sha256 === 'string') {
          try {
            baseModelSha256 = normalizeBytes32(prov.base_model_sha256)
          } catch {
            baseModelSha256 = null
          }
        }
        if (typeof prov.decontam_proof_sha256 === 'string') {
          try {
            decontamProofSha256 = normalizeBytes32(prov.decontam_proof_sha256)
          } catch {
            decontamProofSha256 = null
          }
        }
        if (typeof prov.qualification_status === 'string') {
          // HIP-1489 §2.3: client-uploaded artifacts cap at candidate_consistent.
          qualificationStatus =
            prov.qualification_status === 'qualified_verified'
              ? 'candidate_consistent'
              : normalizeQualificationStatus(prov.qualification_status)
        }
      }
    } catch {
      // Non-JSON or oversized payload is still allowed as long as framing is valid.
    }
  }

  return {
    version,
    declaredLen,
    totalBytes: bytes.byteLength,
    manifest: { bankId, namespace, baseModelSha256, decontamProofSha256, qualificationStatus },
  }
}

export async function sha256Hex(bytes: Uint8Array): Promise<HexBytes32> {
  const copy = new Uint8Array(bytes.byteLength)
  copy.set(bytes)
  const digest = await crypto.subtle.digest('SHA-256', copy)
  const out = new Uint8Array(digest)
  let hex = '0x'
  for (const b of out) hex += b.toString(16).padStart(2, '0')
  return hex as HexBytes32
}

// ---------------------------------------------------------------------------
// Hanzo L1 JSON-RPC reads (https://api.hanzo.ai/v1/chain/hanzo/rpc)
// ---------------------------------------------------------------------------

export async function ethCall(to: string, data: HexString, opts: RpcOptions = {}): Promise<HexString> {
  const target = normalizeAddress(to)
  const rpcUrl = opts.rpcUrl ?? HANZO_RPC_URL
  const fetchFn = opts.fetchFn ?? fetch
  const res = await fetchFn(rpcUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'eth_call',
      params: [{ to: target, data }, 'latest'],
    }),
    signal: opts.timeoutMs ? AbortSignal.timeout(opts.timeoutMs) : undefined,
  })
  if (!res.ok) {
    throw new Error(`Hanzo L1 RPC HTTP ${res.status}`)
  }
  const body = (await res.json()) as { result?: string; error?: { code?: number; message?: string } }
  if (body.error) {
    throw new Error(body.error.message ?? `Hanzo L1 RPC error ${body.error.code ?? ''}`.trim())
  }
  if (typeof body.result !== 'string' || !body.result.startsWith('0x')) {
    throw new Error('Malformed eth_call response from Hanzo L1 RPC')
  }
  return body.result as HexString
}

export async function readAssetCount(marketAddress: string, opts?: RpcOptions): Promise<bigint> {
  const res = await ethCall(marketAddress, encodeAssetCountCall(), opts)
  return decodeUint256(res, 0)
}

export async function readAssetIdAt(marketAddress: string, index: bigint | number, opts?: RpcOptions): Promise<bigint> {
  const res = await ethCall(marketAddress, encodeAssetIdAtCall(index), opts)
  return decodeUint256(res, 0)
}

export async function readAsset(marketAddress: string, assetId: bigint | string, opts?: RpcOptions): Promise<OnChainAsset> {
  const id = toBigIntUint(assetId)
  const res = await ethCall(marketAddress, encodeGetAssetCall(id), opts)
  return decodeAssetTuple(res, id)
}

export async function readHasAccess(marketAddress: string, assetId: bigint | string, user: string, opts?: RpcOptions): Promise<boolean> {
  const res = await ethCall(marketAddress, encodeHasAccessCall(assetId, user), opts)
  return decodeBool(res, 0)
}

export async function readHasLicense(marketAddress: string, assetId: bigint | string, user: string, opts?: RpcOptions): Promise<boolean> {
  const res = await ethCall(marketAddress, encodeHasLicenseCall(assetId, user), opts)
  return decodeBool(res, 0)
}

export async function readCreditBalance(marketAddress: string, assetId: bigint | string, user: string, opts?: RpcOptions): Promise<bigint> {
  const res = await ethCall(marketAddress, encodeCreditBalanceCall(assetId, user), opts)
  return decodeUint256(res, 0)
}

export async function readClaimable(marketAddress: string, account: string, opts?: RpcOptions): Promise<bigint> {
  const res = await ethCall(marketAddress, encodeClaimableCall(account), opts)
  return decodeUint256(res, 0)
}

export async function readAllOnChainAssets(
  marketAddress: string,
  opts?: RpcOptions & { limit?: number; assetKind?: HexBytes32 },
): Promise<OnChainAsset[]> {
  const count = await readAssetCount(marketAddress, opts)
  const max = Math.min(Number(count), opts?.limit ?? 100)
  if (max <= 0) return []
  const ids = await Promise.all(Array.from({ length: max }, (_, i) => readAssetIdAt(marketAddress, i, opts)))
  const assets = await Promise.all(ids.map((id) => readAsset(marketAddress, id, opts)))
  return assets.filter((a) => a.creator !== ZERO_ADDRESS && (!opts?.assetKind || a.assetKind === opts.assetKind))
}

export async function readAllOnChainHmemAssets(
  marketAddress: string,
  opts?: RpcOptions & { limit?: number },
): Promise<OnChainAsset[]> {
  return readAllOnChainAssets(marketAddress, { ...opts, assetKind: MARKET_ASSET_KINDS.hmem })
}

// ---------------------------------------------------------------------------
// /v1/memory/banks read-indexer hydration & merge
// ---------------------------------------------------------------------------

function safeBigInt(value: string | number | null | undefined): bigint | null {
  if (value === null || value === undefined || value === '') return null
  try {
    const n = BigInt(value)
    return n >= 0n ? n : null
  } catch {
    return null
  }
}

function safeBytes32(value: string | null | undefined): HexBytes32 | null {
  if (!value) return null
  try {
    return normalizeBytes32(value)
  } catch {
    return null
  }
}

function safeAddress(value: string | null | undefined): HexAddress | null {
  if (!value) return null
  try {
    return normalizeAddress(value)
  } catch {
    return null
  }
}

function scalarString(v: unknown): string | null {
  if (typeof v === 'string') return v
  if (typeof v === 'number' || typeof v === 'bigint') return v.toString()
  return null
}

export async function readIndexedMemoryBanks(
  opts: { baseUrl?: string; fetchFn?: typeof fetch; timeoutMs?: number } = {},
): Promise<IndexedMemoryBank[]> {
  const url = opts.baseUrl ?? `${api()}/v1/memory/banks`
  const fetchFn = opts.fetchFn ?? fetch
  const res = await fetchFn(url, {
    headers: { Accept: 'application/json' },
    signal: opts.timeoutMs ? AbortSignal.timeout(opts.timeoutMs) : undefined,
  })
  if (!res.ok) {
    throw new Error(`/v1/memory/banks → HTTP ${res.status}`)
  }
  const raw = (await res.json()) as
    | IndexedMemoryBank[]
    | { banks?: Record<string, unknown>[]; items?: Record<string, unknown>[]; data?: Record<string, unknown>[] }
  const rows: Record<string, unknown>[] = Array.isArray(raw)
    ? (raw as unknown as Record<string, unknown>[])
    : (raw.banks ?? raw.items ?? raw.data ?? [])

  return rows
    .filter((r) => typeof r === 'object' && r !== null)
    .map((r) => {
      const prov: Record<string, unknown> =
        r.provenance && typeof r.provenance === 'object' ? (r.provenance as Record<string, unknown>) : {}
      const id = (scalarString(r.id) ?? scalarString(r.bank_id) ?? scalarString(r.bankId) ?? scalarString(r.slug) ?? '').trim()
      return {
        id,
        bankId: scalarString(r.onchain_bank_id) ?? scalarString(r.bankId),
        title: typeof r.title === 'string' ? r.title : typeof r.name === 'string' ? r.name : null,
        summary: typeof r.summary === 'string' ? r.summary : typeof r.description === 'string' ? r.description : null,
        namespace: typeof r.namespace === 'string' ? r.namespace : null,
        domain: typeof r.domain === 'string' ? r.domain : null,
        creator: typeof r.creator === 'string' ? r.creator : null,
        contentSha256:
          typeof r.content_sha256 === 'string'
            ? r.content_sha256
            : typeof r.contentSha256 === 'string'
              ? r.contentSha256
              : null,
        baseModelSha256:
          typeof r.base_model_sha256 === 'string'
            ? r.base_model_sha256
            : typeof prov.base_model_sha256 === 'string'
              ? prov.base_model_sha256
              : typeof r.baseModelSha256 === 'string'
                ? r.baseModelSha256
                : null,
        decontamProofSha256:
          typeof r.decontam_proof_sha256 === 'string'
            ? r.decontam_proof_sha256
            : typeof prov.decontam_proof_sha256 === 'string'
              ? prov.decontam_proof_sha256
              : typeof r.decontamProofSha256 === 'string'
                ? r.decontamProofSha256
                : null,
        datasetSha256: typeof prov.dataset_sha256 === 'string' ? prov.dataset_sha256 : null,
        qualificationStatus: normalizeQualificationStatus(r.qualification_status ?? prov.qualification_status ?? r.qualificationStatus),
        licensePartition:
          typeof r.license_partition === 'string'
            ? r.license_partition
            : typeof prov.license_partition === 'string'
              ? prov.license_partition
              : null,
        metadataUri: typeof r.metadata_uri === 'string' ? r.metadata_uri : typeof r.metadataUri === 'string' ? r.metadataUri : null,
        pricePerCallWei: scalarString(r.price_per_call_wei) ?? scalarString(r.pricePerCallWei),
        licensePriceWei: scalarString(r.license_price_wei) ?? scalarString(r.licensePriceWei),
        salePriceWei: scalarString(r.sale_price_wei) ?? scalarString(r.salePriceWei),
        nodeShareBps: typeof r.node_share_bps === 'number' ? r.node_share_bps : typeof r.nodeShareBps === 'number' ? r.nodeShareBps : null,
        protocolFeeBps:
          typeof r.protocol_fee_bps === 'number' ? r.protocol_fee_bps : typeof r.protocolFeeBps === 'number' ? r.protocolFeeBps : null,
        royaltyBps: typeof r.royalty_bps === 'number' ? r.royalty_bps : typeof r.royaltyBps === 'number' ? r.royaltyBps : null,
        totalSettledCalls:
          typeof r.total_settled_calls === 'number'
            ? r.total_settled_calls
            : typeof r.totalSettledCalls === 'number'
              ? r.totalSettledCalls
              : null,
      }
    })
    .filter((b) => b.id.length > 0 || Boolean(b.contentSha256))
}

export function mergeMemoryBanks(onChain: readonly OnChainAsset[], indexed: readonly IndexedMemoryBank[]): MemoryBankView[] {
  const byContent = new Map<string, IndexedMemoryBank>()
  const byBankId = new Map<string, IndexedMemoryBank>()
  const matched = new Set<IndexedMemoryBank>()

  for (const row of indexed) {
    const content = safeBytes32(row.contentSha256)
    if (content) byContent.set(content, row)
    const idBig = safeBigInt(row.bankId)
    if (idBig !== null) byBankId.set(idBig.toString(), row)
  }

  const out: MemoryBankView[] = []

  for (const chain of onChain) {
    const meta = byBankId.get(chain.assetId.toString()) ?? byContent.get(chain.contentSha256)
    if (meta) matched.add(meta)
    out.push({
      id: meta?.id || chain.assetIdHex,
      bankId: chain.assetId,
      bankIdHex: chain.assetIdHex,
      title: meta?.title || chain.namespace || `Memory Bank ${shortHex(chain.assetIdHex, 6, 4)}`,
      summary: meta?.summary || chain.metadataUri || 'On-chain .hmem memory bank settled in $AI on Hanzo L1.',
      namespace: chain.namespace || meta?.namespace || 'public',
      domain: meta?.domain ?? null,
      creator: chain.creator,
      owner: chain.owner,
      contentSha256: chain.contentSha256,
      baseModelSha256: chain.parentSha256,
      decontamProofSha256: safeBytes32(meta?.decontamProofSha256),
      qualificationStatus: meta?.qualificationStatus ?? 'unverified',
      licensePartition: meta?.licensePartition ?? null,
      metadataUri: chain.metadataUri || meta?.metadataUri || '',
      pricePerCallWei: chain.pricePerCallWei,
      licensePriceWei: chain.licensePriceWei,
      salePriceWei: chain.salePriceWei,
      nodeShareBps: chain.nodeShareBps,
      protocolFeeBps: chain.protocolFeeBps,
      royaltyBps: chain.royaltyBps,
      totalSettledCalls: chain.totalSettledUnits,
      source: meta ? 'both' : 'onchain',
    })
  }

  for (const meta of indexed) {
    if (matched.has(meta)) continue
    const parsedId = safeBigInt(meta.bankId)
    const creator = safeAddress(meta.creator)
    out.push({
      id: meta.id || safeBytes32(meta.contentSha256) || 'unknown',
      bankId: parsedId,
      bankIdHex: parsedId !== null ? `0x${encodeUint256(parsedId)}` : null,
      title: meta.title || meta.id,
      summary: meta.summary || 'Indexed .hmem memory bank on Hanzo.',
      namespace: meta.namespace || 'public',
      domain: meta.domain ?? null,
      creator,
      owner: creator,
      contentSha256: safeBytes32(meta.contentSha256),
      baseModelSha256: safeBytes32(meta.baseModelSha256),
      decontamProofSha256: safeBytes32(meta.decontamProofSha256),
      qualificationStatus: meta.qualificationStatus ?? 'unverified',
      licensePartition: meta.licensePartition ?? null,
      metadataUri: meta.metadataUri ?? '',
      pricePerCallWei: safeBigInt(meta.pricePerCallWei),
      licensePriceWei: safeBigInt(meta.licensePriceWei),
      salePriceWei: safeBigInt(meta.salePriceWei),
      nodeShareBps: meta.nodeShareBps ?? null,
      protocolFeeBps: meta.protocolFeeBps ?? null,
      royaltyBps: meta.royaltyBps ?? null,
      totalSettledCalls: meta.totalSettledCalls !== null && meta.totalSettledCalls !== undefined ? BigInt(meta.totalSettledCalls) : null,
      source: 'indexed',
    })
  }

  return out
}

// ---------------------------------------------------------------------------
// Hanzo L1 Indexer Collections (/v1/indexer/hanzo/tokens?type=ERC-721,ERC-1155)
// ---------------------------------------------------------------------------

interface RawIndexerToken {
  address_hash?: string
  address?: string
  name?: string | null
  symbol?: string | null
  type?: string
  total_supply?: string | null
  holders_count?: string | null
  icon_url?: string | null
}

export function classifyCollectionCategory(token: { name: string | null; symbol: string | null }): ChainCollectionCategory {
  const hay = `${token.name ?? ''} ${token.symbol ?? ''}`.toLowerCase()
  if (/\bhmem\b|memory\s*bank|\bmem\b/.test(hay)) return 'memory'
  if (/\bagent|bot\b|persona/.test(hay)) return 'agents'
  if (/\bexpert|sensei|mentor/.test(hay)) return 'experts'
  if (/\bdataset|corpus|data\b/.test(hay)) return 'datasets'
  if (/\bskill|tool\b|\bmcp\b/.test(hay)) return 'skills'
  if (/\bpoai\b|pass\b|compute|node/.test(hay)) return 'poai'
  return 'other'
}

export async function readChainCollections(opts: IndexerOptions = {}): Promise<ChainCollection[]> {
  const base = opts.indexerUrl ?? HANZO_INDEXER_URL
  const fetchFn = opts.fetchFn ?? fetch
  const res = await fetchFn(`${base}/tokens?type=ERC-721,ERC-1155`, {
    headers: { Accept: 'application/json' },
    signal: opts.timeoutMs ? AbortSignal.timeout(opts.timeoutMs) : undefined,
  })
  if (!res.ok) {
    throw new Error(`Hanzo L1 indexer /tokens → HTTP ${res.status}`)
  }
  const page = (await res.json()) as { items?: RawIndexerToken[] }
  const items = Array.isArray(page.items) ? page.items : []
  return items
    .filter((t) => NFT_TYPES.has(t.type ?? '') && isHexAddress(t.address_hash ?? t.address))
    .map((t) => {
      const address = normalizeAddress((t.address_hash ?? t.address)!)
      const name = t.name ?? null
      const symbol = t.symbol ?? null
      return {
        address,
        name,
        symbol,
        type: t.type as 'ERC-721' | 'ERC-1155',
        supply: t.total_supply ?? null,
        holdings: t.holders_count ?? null,
        icon: t.icon_url ?? null,
        category: classifyCollectionCategory({ name, symbol }),
      }
    })
    .toSorted((a, b) => (a.name ?? a.address).localeCompare(b.name ?? b.address))
}

// ---------------------------------------------------------------------------
// Wallet tx builders & EIP-1193 Hanzo L1 (0x9063) network switcher
// ---------------------------------------------------------------------------

function toHexQuantity(wei: bigint): HexString {
  if (wei < 0n) throw new Error('value cannot be negative')
  return `0x${wei.toString(16)}`
}

export function buildRegisterAssetTx(marketAddress: string, from: string, input: RegisterAssetInput): WalletTxRequest {
  return {
    to: normalizeAddress(marketAddress),
    from: normalizeAddress(from),
    data: encodeRegisterAssetCall(input),
    value: '0x0',
    chainId: HANZO_CHAIN_ID_HEX,
  }
}

export function buildBuyAssetTx(
  marketAddress: string,
  from: string,
  assetId: bigint | string,
  salePriceWei: bigint,
): WalletTxRequest {
  if (salePriceWei <= 0n) throw new Error('Sale price must be greater than zero')
  return {
    to: normalizeAddress(marketAddress),
    from: normalizeAddress(from),
    data: encodeBuyAssetCall(assetId),
    value: toHexQuantity(salePriceWei),
    chainId: HANZO_CHAIN_ID_HEX,
  }
}

export function buildPurchaseLicenseTx(
  marketAddress: string,
  from: string,
  assetId: bigint | string,
  licensePriceWei: bigint,
): WalletTxRequest {
  return {
    to: normalizeAddress(marketAddress),
    from: normalizeAddress(from),
    data: encodePurchaseLicenseCall(assetId),
    value: toHexQuantity(licensePriceWei),
    chainId: HANZO_CHAIN_ID_HEX,
  }
}

export function buildDepositCreditTx(
  marketAddress: string,
  from: string,
  assetId: bigint | string,
  amountWei: bigint,
): WalletTxRequest {
  if (amountWei <= 0n) throw new Error('Deposit amount must be greater than zero')
  return {
    to: normalizeAddress(marketAddress),
    from: normalizeAddress(from),
    data: encodeDepositCreditCall(assetId),
    value: toHexQuantity(amountWei),
    chainId: HANZO_CHAIN_ID_HEX,
  }
}

export function buildWithdrawUnusedCreditTx(
  marketAddress: string,
  from: string,
  assetId: bigint | string,
  amountWei: bigint,
): WalletTxRequest {
  return {
    to: normalizeAddress(marketAddress),
    from: normalizeAddress(from),
    data: encodeWithdrawUnusedCreditCall(assetId, amountWei),
    value: '0x0',
    chainId: HANZO_CHAIN_ID_HEX,
  }
}

export function buildTransferOwnershipTx(
  marketAddress: string,
  from: string,
  assetId: bigint | string,
  newOwner: string,
): WalletTxRequest {
  return {
    to: normalizeAddress(marketAddress),
    from: normalizeAddress(from),
    data: encodeTransferOwnershipCall(assetId, newOwner),
    value: '0x0',
    chainId: HANZO_CHAIN_ID_HEX,
  }
}

export function buildWithdrawTx(marketAddress: string, from: string): WalletTxRequest {
  return {
    to: normalizeAddress(marketAddress),
    from: normalizeAddress(from),
    data: encodeWithdrawCall(),
    value: '0x0',
    chainId: HANZO_CHAIN_ID_HEX,
  }
}

export function getInjectedProvider(): Eip1193Provider | null {
  if (typeof window === 'undefined') return null
  const eth = (window as unknown as { ethereum?: Eip1193Provider }).ethereum
  return eth && typeof eth.request === 'function' ? eth : null
}

export async function connectWallet(provider: Eip1193Provider): Promise<HexAddress> {
  const accounts = await provider.request({ method: 'eth_requestAccounts' })
  if (!Array.isArray(accounts) || !accounts.length || typeof accounts[0] !== 'string') {
    throw new Error('No wallet account returned by provider')
  }
  return normalizeAddress(accounts[0])
}

export async function ensureHanzoChain(provider: Eip1193Provider): Promise<void> {
  try {
    await provider.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: HANZO_CHAIN_ID_HEX }],
    })
  } catch (err: unknown) {
    const code = typeof err === 'object' && err !== null ? (err as { code?: number }).code : undefined
    if (code === 4902) {
      await provider.request({
        method: 'wallet_addEthereumChain',
        params: [HANZO_CHAIN_PARAMS],
      })
      return
    }
    throw err
  }
}

export async function sendTransaction(provider: Eip1193Provider, tx: WalletTxRequest): Promise<HexString> {
  await ensureHanzoChain(provider)
  const hash = await provider.request({
    method: 'eth_sendTransaction',
    params: [{ to: tx.to, from: tx.from, data: tx.data, value: tx.value }],
  })
  if (typeof hash !== 'string' || !hash.startsWith('0x')) {
    throw new Error('Wallet did not return a transaction hash')
  }
  return hash as HexString
}
