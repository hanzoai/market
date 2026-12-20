import { describe, expect, it, vi } from 'vitest'

import {
  buildBuyAssetTx,
  buildDepositCreditTx,
  buildPurchaseLicenseTx,
  buildRegisterAssetTx,
  buildTransferOwnershipTx,
  buildWithdrawTx,
  buildWithdrawUnusedCreditTx,
  classifyCollectionCategory,
  configuredMarketAddress,
  connectWallet,
  decodeAddress,
  decodeAssetTuple,
  decodeBool,
  decodeBytes32,
  decodeStringAt,
  decodeUint256,
  encodeAddress,
  encodeAssetCountCall,
  encodeAssetIdAtCall,
  encodeBuyAssetCall,
  encodeBytes32,
  encodeClaimableCall,
  encodeCreditBalanceCall,
  encodeDepositCreditCall,
  encodeGetAssetCall,
  encodeHasAccessCall,
  encodeHasLicenseCall,
  encodePurchaseLicenseCall,
  encodeRegisterAssetCall,
  encodeString,
  encodeTransferOwnershipCall,
  encodeUint256,
  encodeWithdrawCall,
  encodeWithdrawUnusedCreditCall,
  ensureHanzoChain,
  ethCall,
  explorerAddressUrl,
  explorerTxUrl,
  formatAi,
  getInjectedProvider,
  HANZO_CHAIN_ID,
  HANZO_CHAIN_ID_HEX,
  HANZO_CHAIN_PARAMS,
  HANZO_EXPLORER_URL,
  HANZO_INDEXER_URL,
  HANZO_MEMORY_API_URL,
  HANZO_RPC_URL,
  HMEM_MAGIC,
  isHexAddress,
  MARKET_ASSET_KINDS,
  MARKET_SELECTORS,
  mergeMemoryBanks,
  normalizeAddress,
  normalizeBytes32,
  normalizeQualificationStatus,
  parseAiToWei,
  readAllOnChainAssets,
  readAllOnChainHmemAssets,
  readAsset,
  readAssetCount,
  readAssetIdAt,
  readChainCollections,
  readClaimable,
  readCreditBalance,
  readHasAccess,
  readHasLicense,
  readIndexedMemoryBanks,
  sendTransaction,
  sha256Hex,
  shortHex,
  validateHmemHeader,
  ZERO_ADDRESS,
  ZERO_BYTES32,
  type Eip1193Provider,
  type HexAddress,
  type HexBytes32,
  type HexString,
} from '~/lib/hanzoChain'

const MARKET: HexAddress = '0x1111111111111111111111111111111111111111'
const ALICE: HexAddress = '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
const BOB: HexAddress = '0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb'
const CONTENT_SHA: HexBytes32 = '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef'
const MODEL_SHA: HexBytes32 = '0xfedcba0987654321fedcba0987654321fedcba0987654321fedcba0987654321'
const DECONTAM_SHA: HexBytes32 = '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'

function encodeMockAssetTuple(args: {
  creator: string
  owner?: string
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
  totalSettledUnits: bigint
}): HexString {
  const nsEncoded = encodeString(args.namespace)
  const uriEncoded = encodeString(args.metadataUri)
  const nsRelOffset = 14 * 32
  const uriRelOffset = nsRelOffset + nsEncoded.length / 2
  return (
    '0x' +
    encodeUint256(32) +
    encodeAddress(args.creator) +
    encodeAddress(args.owner ?? args.creator) +
    encodeBytes32(args.assetKind ?? MARKET_ASSET_KINDS.hmem) +
    encodeBytes32(args.contentSha256) +
    encodeBytes32(args.parentSha256) +
    encodeUint256(nsRelOffset) +
    encodeUint256(uriRelOffset) +
    encodeUint256(args.pricePerCallWei) +
    encodeUint256(args.licensePriceWei) +
    encodeUint256(args.salePriceWei ?? 0n) +
    encodeUint256(args.nodeShareBps) +
    encodeUint256(args.protocolFeeBps) +
    encodeUint256(args.royaltyBps ?? 0) +
    encodeUint256(args.totalSettledUnits) +
    nsEncoded +
    uriEncoded
  ) as HexString
}

function makeHmemBytes(payload: Uint8Array, opts: { magic?: string; version?: number; declaredLen?: bigint } = {}): Uint8Array {
  const magic = opts.magic ?? HMEM_MAGIC
  const version = opts.version ?? 1
  const declaredLen = opts.declaredLen ?? BigInt(payload.byteLength)
  const buf = new Uint8Array(16 + payload.byteLength)
  for (let i = 0; i < 4; i++) buf[i] = magic.charCodeAt(i)
  const view = new DataView(buf.buffer)
  view.setUint32(4, version, true)
  view.setUint32(8, Number(declaredLen & 0xffffffffn), true)
  view.setUint32(12, Number((declaredLen >> 32n) & 0xffffffffn), true)
  buf.set(payload, 16)
  return buf
}

describe('Hanzo L1 endpoints and unified Market.sol selectors', () => {
  it('uses canonical Hanzo L1 chain 36963 URLs with zero /ext/ paths or Lux branding', () => {
    expect(HANZO_CHAIN_ID).toBe(36963)
    expect(HANZO_CHAIN_ID_HEX).toBe('0x9063')
    expect(HANZO_RPC_URL).toBe('https://api.hanzo.ai/v1/chain/hanzo/rpc')
    expect(HANZO_INDEXER_URL).toBe('https://api.hanzo.ai/v1/indexer/hanzo')
    expect(HANZO_MEMORY_API_URL).toBe('https://api.hanzo.ai/v1/memory/banks')
    expect(HANZO_EXPLORER_URL).toBe('https://explore.hanzo.ai')

    const allUrls = [
      HANZO_RPC_URL,
      HANZO_INDEXER_URL,
      HANZO_MEMORY_API_URL,
      HANZO_EXPLORER_URL,
      ...HANZO_CHAIN_PARAMS.rpcUrls,
      ...HANZO_CHAIN_PARAMS.blockExplorerUrls,
    ]
    for (const u of allUrls) {
      expect(u).not.toContain('/ext/')
      expect(u.toLowerCase()).not.toContain('lux')
    }
    expect(explorerAddressUrl(ALICE)).toBe(`https://explore.hanzo.ai/address/${ALICE}`)
    expect(explorerTxUrl(CONTENT_SHA)).toBe(`https://explore.hanzo.ai/tx/${CONTENT_SHA}`)
    expect(shortHex(ALICE)).toBe('0xaaaaaa…aaaa')
    expect(shortHex('0x1234')).toBe('0x1234')
    expect(configuredMarketAddress()).toBeNull()
  })

  it('matches exact verified unified Market.sol (b0840e70) selectors', () => {
    expect(MARKET_SELECTORS).toEqual({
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
    })
  })
})

describe('Pure ABI encoding and decoding', () => {
  it('encodes and decodes uint256, bool, address, bytes32, and dynamic strings', () => {
    expect(decodeUint256(`0x${encodeUint256(42n)}`)).toBe(42n)
    expect(decodeBool(`0x${encodeUint256(1n)}`)).toBe(true)
    expect(decodeBool(`0x${encodeUint256(0n)}`)).toBe(false)
    expect(decodeAddress(`0x${encodeAddress(ALICE.toUpperCase())}`)).toBe(ALICE)
    expect(decodeBytes32(`0x${encodeBytes32(CONTENT_SHA.slice(2))}`)).toBe(CONTENT_SHA)
    expect(decodeStringAt(`0x${encodeString('science.physics')}`, 0)).toBe('science.physics')
    expect(decodeStringAt(`0x${encodeString('')}`, 0)).toBe('')

    expect(isHexAddress(ALICE)).toBe(true)
    expect(isHexAddress('0x123')).toBe(false)
    expect(() => normalizeAddress('not-an-address')).toThrow()
    expect(() => normalizeBytes32('0xdead')).toThrow()
    expect(() => encodeUint256(-1n)).toThrow()
    expect(() => decodeUint256('0x1234')).toThrow()
    expect(() => decodeAddress('0x1234')).toThrow()
    expect(() => decodeBytes32('0x1234')).toThrow()
    expect(() => decodeStringAt('0x1234', 0)).toThrow()
    expect(() => decodeStringAt(`0x${encodeUint256(64n)}`, 0)).toThrow()
  })

  it('encodes every unified Market.sol read & write call with exact selectors and payloads', () => {
    expect(encodeAssetCountCall()).toBe('0xeafe7a74')
    expect(encodeAssetIdAtCall(2)).toBe(`0x976057c1${encodeUint256(2)}`)
    expect(encodeGetAssetCall(99n)).toBe(`0xeac8f5b8${encodeUint256(99n)}`)
    expect(encodeHasAccessCall(99n, ALICE)).toBe(`0xced14198${encodeUint256(99n)}${encodeAddress(ALICE)}`)
    expect(encodeHasLicenseCall(99n, ALICE)).toBe(`0x4b997fa2${encodeUint256(99n)}${encodeAddress(ALICE)}`)
    expect(encodeCreditBalanceCall(99n, ALICE)).toBe(`0x18b127fd${encodeUint256(99n)}${encodeAddress(ALICE)}`)
    expect(encodeClaimableCall(ALICE)).toBe(`0x402914f5${encodeAddress(ALICE)}`)
    expect(encodeBuyAssetCall(7n)).toBe(`0x110d35b8${encodeUint256(7n)}`)
    expect(encodePurchaseLicenseCall(7n)).toBe(`0xc8a028a8${encodeUint256(7n)}`)
    expect(encodeDepositCreditCall(7n)).toBe(`0x61f5151d${encodeUint256(7n)}`)
    expect(encodeWithdrawUnusedCreditCall(7n, 500n)).toBe(`0x0804da9c${encodeUint256(7n)}${encodeUint256(500n)}`)
    expect(encodeTransferOwnershipCall(7n, BOB)).toBe(`0x29507f73${encodeUint256(7n)}${encodeAddress(BOB)}`)
    expect(encodeWithdrawCall()).toBe('0x3ccfd60b')

    const reg = encodeRegisterAssetCall({
      assetKind: MARKET_ASSET_KINDS.hmem,
      contentSha256: CONTENT_SHA,
      parentSha256: MODEL_SHA,
      namespace: 'science.physics',
      metadataUri: 'ipfs://bafybeihmem',
      pricePerCallWei: 1_000_000_000_000_000n,
      licensePriceWei: 1_000_000_000_000_000_000n,
      salePriceWei: 10_000_000_000_000_000_000n,
      nodeShareBps: 1500,
      protocolFeeBps: 500,
      royaltyBps: 500,
    })
    expect(reg.startsWith('0x7f342310')).toBe(true)
    const argsHex = `0x${reg.slice(10)}`
    expect(decodeBytes32(argsHex, 0)).toBe(MARKET_ASSET_KINDS.hmem)
    expect(decodeBytes32(argsHex, 1)).toBe(CONTENT_SHA)
    expect(decodeBytes32(argsHex, 2)).toBe(MODEL_SHA)
    expect(decodeUint256(argsHex, 3)).toBe(352n)
    const uriOffset = Number(decodeUint256(argsHex, 4))
    expect(decodeUint256(argsHex, 5)).toBe(1_000_000_000_000_000n)
    expect(decodeUint256(argsHex, 6)).toBe(1_000_000_000_000_000_000n)
    expect(decodeUint256(argsHex, 7)).toBe(10_000_000_000_000_000_000n)
    expect(decodeUint256(argsHex, 8)).toBe(1500n)
    expect(decodeUint256(argsHex, 9)).toBe(500n)
    expect(decodeUint256(argsHex, 10)).toBe(500n)
    expect(decodeStringAt(argsHex, 352)).toBe('science.physics')
    expect(decodeStringAt(argsHex, uriOffset)).toBe('ipfs://bafybeihmem')

    expect(() =>
      encodeRegisterAssetCall({
        contentSha256: ZERO_BYTES32,
        parentSha256: MODEL_SHA,
        namespace: 'public',
        metadataUri: '',
        pricePerCallWei: 0n,
        licensePriceWei: 0n,
        nodeShareBps: 1500,
        protocolFeeBps: 500,
      }),
    ).toThrow()
    expect(() =>
      encodeRegisterAssetCall({
        contentSha256: CONTENT_SHA,
        parentSha256: MODEL_SHA,
        namespace: 'public',
        metadataUri: '',
        pricePerCallWei: 0n,
        licensePriceWei: 0n,
        nodeShareBps: 9000,
        protocolFeeBps: 2000,
      }),
    ).toThrow()
    expect(() => encodeWithdrawUnusedCreditCall(1n, 0n)).toThrow()
    expect(() => encodeTransferOwnershipCall(1n, ZERO_ADDRESS)).toThrow()
  })

  it('decodes getAsset(uint256) return tuple faithfully', () => {
    const encoded = encodeMockAssetTuple({
      creator: ALICE,
      owner: BOB,
      assetKind: MARKET_ASSET_KINDS.hmem,
      contentSha256: CONTENT_SHA,
      parentSha256: MODEL_SHA,
      namespace: 'science.physics',
      metadataUri: 'https://api.hanzo.ai/v1/memory/banks/quantum-v1',
      pricePerCallWei: 250_000_000_000_000n,
      licensePriceWei: 5_000_000_000_000_000_000n,
      salePriceWei: 25_000_000_000_000_000_000n,
      nodeShareBps: 1500,
      protocolFeeBps: 500,
      royaltyBps: 500,
      totalSettledUnits: 128n,
    })
    const asset = decodeAssetTuple(encoded, 77n)
    expect(asset.assetId).toBe(77n)
    expect(asset.creator).toBe(ALICE)
    expect(asset.owner).toBe(BOB)
    expect(asset.assetKind).toBe(MARKET_ASSET_KINDS.hmem)
    expect(asset.contentSha256).toBe(CONTENT_SHA)
    expect(asset.parentSha256).toBe(MODEL_SHA)
    expect(asset.namespace).toBe('science.physics')
    expect(asset.metadataUri).toBe('https://api.hanzo.ai/v1/memory/banks/quantum-v1')
    expect(asset.pricePerCallWei).toBe(250_000_000_000_000n)
    expect(asset.licensePriceWei).toBe(5_000_000_000_000_000_000n)
    expect(asset.salePriceWei).toBe(25_000_000_000_000_000_000n)
    expect(asset.nodeShareBps).toBe(1500)
    expect(asset.protocolFeeBps).toBe(500)
    expect(asset.royaltyBps).toBe(500)
    expect(asset.totalSettledUnits).toBe(128n)
    expect(() => decodeAssetTuple('0x1234', 1n)).toThrow()
  })
})

describe('$AI formatting and .hmem header validation', () => {
  it('formats and parses $AI wei amounts accurately', () => {
    expect(formatAi(0n)).toBe('0 $AI')
    expect(formatAi(2_000_000_000_000_000_000n)).toBe('2 $AI')
    expect(formatAi(1_250_000_000_000_000_000n)).toBe('1.25 $AI')
    expect(formatAi(1n, 6)).toBe('<0.000001 $AI')
    expect(() => formatAi(-1n)).toThrow()

    expect(parseAiToWei('1.5')).toBe(1_500_000_000_000_000_000n)
    expect(parseAiToWei('0.001 $AI')).toBe(1_000_000_000_000_000n)
    expect(parseAiToWei('3')).toBe(3_000_000_000_000_000_000n)
    expect(() => parseAiToWei('-5')).toThrow()
    expect(() => parseAiToWei('0.1234567890123456789')).toThrow()
  })

  it('validates HMEM v1 magic, caps self-claimed qualified_verified, and computes SHA-256', async () => {
    const manifestJson = JSON.stringify({
      bank_id: 'phys-qed-v1',
      namespace: 'public',
      provenance: {
        base_model_sha256: MODEL_SHA,
        decontam_proof_sha256: DECONTAM_SHA,
        qualification_status: 'qualified_verified',
      },
    })
    const bytes = makeHmemBytes(new TextEncoder().encode(manifestJson))
    const info = validateHmemHeader(bytes)
    expect(info.version).toBe(1)
    expect(info.manifest.bankId).toBe('phys-qed-v1')
    expect(info.manifest.namespace).toBe('public')
    expect(info.manifest.baseModelSha256).toBe(MODEL_SHA)
    expect(info.manifest.decontamProofSha256).toBe(DECONTAM_SHA)
    // HIP-1489 §2.3 cap on untrusted uploads
    expect(info.manifest.qualificationStatus).toBe('candidate_consistent')

    const hash = await sha256Hex(bytes)
    expect(hash).toMatch(/^0x[0-9a-f]{64}$/)

    // Non-JSON payload is tolerated if framing is valid
    const binBytes = makeHmemBytes(new Uint8Array([0xff, 0x00, 0xab]))
    expect(validateHmemHeader(binBytes).manifest.bankId).toBeNull()

    // Invalid provenance hashes inside JSON are safely nulled
    const badProvBytes = makeHmemBytes(
      new TextEncoder().encode(
        JSON.stringify({
          provenance: {
            base_model_sha256: 'not-a-hash',
            decontam_proof_sha256: 'not-a-hash',
            qualification_status: 'unverified',
          },
        }),
      ),
    )
    const badProvInfo = validateHmemHeader(badProvBytes)
    expect(badProvInfo.manifest.baseModelSha256).toBeNull()
    expect(badProvInfo.manifest.decontamProofSha256).toBeNull()
    expect(badProvInfo.manifest.qualificationStatus).toBe('unverified')

    // Invalid cases
    expect(() => validateHmemHeader(new Uint8Array(8))).toThrow(/too short/i)
    expect(() => validateHmemHeader(makeHmemBytes(new Uint8Array(4), { magic: 'NOPE' }))).toThrow(/magic/i)
    expect(() => validateHmemHeader(makeHmemBytes(new Uint8Array(4), { version: 2 }))).toThrow(/version/i)
    expect(() => validateHmemHeader(makeHmemBytes(new Uint8Array(4), { declaredLen: 600_000_000n }))).toThrow(/512 MiB/)
    expect(() => validateHmemHeader(makeHmemBytes(new Uint8Array(4), { declaredLen: 64n }))).toThrow(/Truncated/)
    expect(normalizeQualificationStatus('qualified_verified')).toBe('qualified_verified')
    expect(normalizeQualificationStatus('bogus')).toBe('unverified')
  })
})

describe('Mock Hanzo L1 RPC, /v1/memory/banks, and Indexer Collections', () => {
  it('reads readHasAccess, readHasLicense, readCreditBalance, readClaimable, and enumerates assets via mock RPC', async () => {
    const assetTuple = encodeMockAssetTuple({
      creator: ALICE,
      contentSha256: CONTENT_SHA,
      parentSha256: MODEL_SHA,
      namespace: 'coding.swe',
      metadataUri: 'https://api.hanzo.ai/v1/memory/banks/swe-v1',
      pricePerCallWei: 100n,
      licensePriceWei: 10_000n,
      nodeShareBps: 1500,
      protocolFeeBps: 500,
      totalSettledUnits: 5n,
    })

    const calls: { url: string; data: string }[] = []
    const fetchFn = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const reqUrl = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
      const bodyStr = typeof init?.body === 'string' ? init.body : ''
      const parsed = JSON.parse(bodyStr) as { params: [{ data: string }, string] }
      const data = parsed.params[0].data
      calls.push({ url: reqUrl, data })

      let result: string = `0x${encodeUint256(0n)}`
      if (data === MARKET_SELECTORS.assetCount) result = `0x${encodeUint256(1n)}`
      else if (data.startsWith(MARKET_SELECTORS.assetIdAt)) result = `0x${encodeUint256(42n)}`
      else if (data.startsWith(MARKET_SELECTORS.getAsset)) result = assetTuple
      else if (data.startsWith(MARKET_SELECTORS.hasAccess)) result = `0x${encodeUint256(1n)}`
      else if (data.startsWith(MARKET_SELECTORS.hasLicense)) result = `0x${encodeUint256(0n)}`
      else if (data.startsWith(MARKET_SELECTORS.creditBalance)) result = `0x${encodeUint256(500_000n)}`
      else if (data.startsWith(MARKET_SELECTORS.claimable)) result = `0x${encodeUint256(999_000_000_000_000_000n)}`

      return new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, result }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }) as unknown as typeof fetch

    expect(await readAssetCount(MARKET, { fetchFn })).toBe(1n)
    expect(await readAssetIdAt(MARKET, 0, { fetchFn })).toBe(42n)
    expect((await readAsset(MARKET, 42n, { fetchFn })).namespace).toBe('coding.swe')
    expect(await readHasAccess(MARKET, 42n, BOB, { fetchFn })).toBe(true)
    expect(await readHasLicense(MARKET, 42n, BOB, { fetchFn })).toBe(false)
    expect(await readCreditBalance(MARKET, 42n, BOB, { fetchFn })).toBe(500_000n)
    expect(await readClaimable(MARKET, ALICE, { fetchFn })).toBe(999_000_000_000_000_000n)

    const all = await readAllOnChainAssets(MARKET, { fetchFn })
    expect(all).toHaveLength(1)
    expect(all[0].assetId).toBe(42n)

    const hmemOnly = await readAllOnChainHmemAssets(MARKET, { fetchFn })
    expect(hmemOnly).toHaveLength(1)

    const emptyFetch = vi.fn(
      async () => new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, result: `0x${encodeUint256(0n)}` })),
    ) as unknown as typeof fetch
    expect(await readAllOnChainAssets(MARKET, { fetchFn: emptyFetch })).toEqual([])

    for (const c of calls) {
      expect(c.url).toBe('https://api.hanzo.ai/v1/chain/hanzo/rpc')
      expect(c.url).not.toContain('/ext/')
    }

    // Error propagation
    const failHttp = vi.fn(async () => new Response('boom', { status: 503 })) as unknown as typeof fetch
    await expect(ethCall(MARKET, MARKET_SELECTORS.assetCount, { fetchFn: failHttp })).rejects.toThrow(/HTTP 503/)

    const failRpc = vi.fn(
      async () => new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, error: { code: -32000, message: 'reverted' } })),
    ) as unknown as typeof fetch
    await expect(ethCall(MARKET, MARKET_SELECTORS.assetCount, { fetchFn: failRpc })).rejects.toThrow(/reverted/)

    const badShape = vi.fn(async () => new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, result: null }))) as unknown as typeof fetch
    await expect(ethCall(MARKET, MARKET_SELECTORS.assetCount, { fetchFn: badShape })).rejects.toThrow(/Malformed/)
  })

  it('hydrates /v1/memory/banks and merges with on-chain assets cleanly', async () => {
    const fetchFn = vi.fn(async () =>
      new Response(
        JSON.stringify({
          banks: [
            {
              id: 'swe-rust-v1',
              onchain_bank_id: '42',
              title: 'Rust Systems SWE Memory',
              summary: 'Verified Rust memory deltas.',
              domain: 'coding.swe',
              content_sha256: CONTENT_SHA,
              provenance: {
                base_model_sha256: MODEL_SHA,
                decontam_proof_sha256: DECONTAM_SHA,
                qualification_status: 'qualified_verified',
                license_partition: 'commercial-metered',
              },
            },
            {
              id: 'bio-folding-v1',
              title: 'Structural Biology Bank',
              domain: 'science.biology',
              content_sha256: DECONTAM_SHA,
              qualification_status: 'candidate_consistent',
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    ) as unknown as typeof fetch

    const indexed = await readIndexedMemoryBanks({ fetchFn })
    expect(indexed).toHaveLength(2)

    const onChainAsset = decodeAssetTuple(
      encodeMockAssetTuple({
        creator: ALICE,
        contentSha256: CONTENT_SHA,
        parentSha256: MODEL_SHA,
        namespace: 'coding.swe',
        metadataUri: 'ipfs://swe',
        pricePerCallWei: 100n,
        licensePriceWei: 10_000n,
        nodeShareBps: 1500,
        protocolFeeBps: 500,
        totalSettledUnits: 7n,
      }),
      42n,
    )

    const merged = mergeMemoryBanks([onChainAsset], indexed)
    expect(merged).toHaveLength(2)
    expect(merged[0].source).toBe('both')
    expect(merged[0].title).toBe('Rust Systems SWE Memory')
    expect(merged[0].qualificationStatus).toBe('qualified_verified')
    expect(merged[0].decontamProofSha256).toBe(DECONTAM_SHA)
    expect(merged[0].licensePriceWei).toBe(10_000n)
    expect(merged[1].source).toBe('indexed')
    expect(merged[1].domain).toBe('science.biology')

    // On-chain-only asset with no indexed metadata + array envelope with camelCase keys
    const onChainOnly = mergeMemoryBanks([onChainAsset], [])
    expect(onChainOnly[0].source).toBe('onchain')
    expect(onChainOnly[0].qualificationStatus).toBe('unverified')

    const arrayFetch = vi.fn(async () =>
      new Response(
        JSON.stringify([
          {
            bankId: '77',
            name: 'Chemistry Lab Bank',
            description: 'SMILES and reactions',
            namespace: 'science.chemistry',
            domain: 'science.chemistry',
            creator: ALICE,
            contentSha256: CONTENT_SHA,
            baseModelSha256: MODEL_SHA,
            decontamProofSha256: DECONTAM_SHA,
            qualificationStatus: 'candidate_consistent',
            license_partition: 'open-permissive',
            metadataUri: 'ipfs://chem',
            pricePerCallWei: '1000',
            licensePriceWei: '50000',
            nodeShareBps: 1500,
            protocolFeeBps: 500,
            totalSettledCalls: 9,
          },
          {
            slug: 'bad-fields-bank',
            creator: 'not-an-address',
            content_sha256: 'bad-hex',
            price_per_call_wei: '-5',
            license_price_wei: 'not-a-number',
          },
        ]),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    ) as unknown as typeof fetch
    const arrayIndexed = await readIndexedMemoryBanks({ fetchFn: arrayFetch })
    expect(arrayIndexed).toHaveLength(2)
    const arrayMerged = mergeMemoryBanks([], arrayIndexed)
    expect(arrayMerged[0].bankId).toBe(77n)
    expect(arrayMerged[0].creator).toBe(ALICE)
    expect(arrayMerged[0].totalSettledCalls).toBe(9n)
    expect(arrayMerged[1].creator).toBeNull()
    expect(arrayMerged[1].pricePerCallWei).toBeNull()
    expect(arrayMerged[1].licensePriceWei).toBeNull()

    const errFetch = vi.fn(async () => new Response('', { status: 502 })) as unknown as typeof fetch
    await expect(readIndexedMemoryBanks({ fetchFn: errFetch })).rejects.toThrow(/502/)
  })

  it('reads live ERC-721 / ERC-1155 collections from Hanzo L1 indexer and filters out ERC-20', async () => {
    let calledUrl = ''
    const fetchFn = vi.fn(async (input: RequestInfo | URL) => {
      calledUrl = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
      return new Response(
        JSON.stringify({
          items: [
            { address_hash: '0x2222222222222222222222222222222222222222', name: 'Wrapped AI', symbol: 'WAI', type: 'ERC-20', total_supply: '1000' },
            { address_hash: '0x3333333333333333333333333333333333333333', name: 'PoAI Compute Passes', symbol: 'POAI', type: 'ERC-721', total_supply: '12', holders_count: '9' },
            { address: '0x4444444444444444444444444444444444444444', name: 'HMEM Physics Banks', symbol: 'HMEM', type: 'ERC-1155', total_supply: '4', holders_count: '4' },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )
    }) as unknown as typeof fetch

    const collections = await readChainCollections({ fetchFn })
    expect(calledUrl).toBe('https://api.hanzo.ai/v1/indexer/hanzo/tokens?type=ERC-721,ERC-1155')
    expect(calledUrl).not.toContain('/ext/')
    expect(collections).toHaveLength(2)
    expect(collections[0].name).toBe('HMEM Physics Banks')
    expect(collections[0].category).toBe('memory')
    expect(collections[1].name).toBe('PoAI Compute Passes')
    expect(collections[1].category).toBe('poai')

    expect(classifyCollectionCategory({ name: 'Sensei Experts', symbol: 'EXP' })).toBe('experts')
    expect(classifyCollectionCategory({ name: 'Autonomous Agent ID', symbol: 'AGT' })).toBe('agents')
    expect(classifyCollectionCategory({ name: 'Open Corpus Dataset', symbol: 'DATA' })).toBe('datasets')
    expect(classifyCollectionCategory({ name: 'MCP Skill Pack', symbol: 'SKL' })).toBe('skills')
    expect(classifyCollectionCategory({ name: 'Genesis Art', symbol: 'ART' })).toBe('other')

    const errFetch = vi.fn(async () => new Response('', { status: 500 })) as unknown as typeof fetch
    await expect(readChainCollections({ fetchFn: errFetch })).rejects.toThrow(/500/)
  })
})

describe('Wallet transaction builders and EIP-1193 Hanzo L1 (0x9063) switcher', () => {
  it('builds exact tx payloads and switches/adds Hanzo L1 chain 0x9063', async () => {
    const txReg = buildRegisterAssetTx(MARKET, ALICE, {
      assetKind: MARKET_ASSET_KINDS.hmem,
      contentSha256: CONTENT_SHA,
      parentSha256: MODEL_SHA,
      namespace: 'science.physics',
      metadataUri: 'ipfs://bank',
      pricePerCallWei: 10n,
      licensePriceWei: 100n,
      salePriceWei: 500n,
      nodeShareBps: 1500,
      protocolFeeBps: 500,
      royaltyBps: 500,
    })
    expect(txReg.chainId).toBe('0x9063')
    expect(txReg.value).toBe('0x0')
    expect(txReg.data.startsWith(MARKET_SELECTORS.registerAsset)).toBe(true)

    const txBuy = buildBuyAssetTx(MARKET, ALICE, 5n, 500n)
    expect(txBuy.value).toBe('0x1f4')
    expect(txBuy.data).toBe(encodeBuyAssetCall(5n))
    expect(() => buildBuyAssetTx(MARKET, ALICE, 5n, 0n)).toThrow()

    const txLic = buildPurchaseLicenseTx(MARKET, ALICE, 5n, 255n)
    expect(txLic.value).toBe('0xff')
    expect(txLic.data).toBe(encodePurchaseLicenseCall(5n))

    const txDep = buildDepositCreditTx(MARKET, ALICE, 5n, 16n)
    expect(txDep.value).toBe('0x10')
    expect(txDep.data).toBe(encodeDepositCreditCall(5n))
    expect(() => buildDepositCreditTx(MARKET, ALICE, 5n, 0n)).toThrow()

    expect(buildWithdrawUnusedCreditTx(MARKET, ALICE, 5n, 16n).data).toBe(encodeWithdrawUnusedCreditCall(5n, 16n))
    expect(buildTransferOwnershipTx(MARKET, ALICE, 5n, BOB).data).toBe(encodeTransferOwnershipCall(5n, BOB))
    expect(buildWithdrawTx(MARKET, ALICE).data).toBe('0x3ccfd60b')

    const methods: string[] = []
    const provider: Eip1193Provider = {
      request: vi.fn(async ({ method }) => {
        methods.push(method)
        if (method === 'eth_requestAccounts') return [ALICE.toUpperCase()]
        if (method === 'wallet_switchEthereumChain') {
          const err = new Error('unknown chain') as Error & { code: number }
          err.code = 4902
          throw err
        }
        if (method === 'wallet_addEthereumChain') return null
        if (method === 'eth_sendTransaction') return CONTENT_SHA
        return null
      }),
    }

    expect(await connectWallet(provider)).toBe(ALICE)
    const txHash = await sendTransaction(provider, txLic)
    expect(txHash).toBe(CONTENT_SHA)
    expect(methods).toEqual([
      'eth_requestAccounts',
      'wallet_switchEthereumChain',
      'wallet_addEthereumChain',
      'eth_sendTransaction',
    ])

    // Rethrow non-4902 switch errors & handle direct switch + invalid wallet outputs
    const okSwitchProvider: Eip1193Provider = {
      request: vi.fn(async ({ method }) => {
        if (method === 'wallet_switchEthereumChain') return null
        if (method === 'eth_requestAccounts') return []
        if (method === 'eth_sendTransaction') return 'not-hex'
        return null
      }),
    }
    await expect(ensureHanzoChain(okSwitchProvider)).resolves.toBeUndefined()
    await expect(connectWallet(okSwitchProvider)).rejects.toThrow(/No wallet account/)
    await expect(sendTransaction(okSwitchProvider, txLic)).rejects.toThrow(/transaction hash/)
    expect(() => buildPurchaseLicenseTx(MARKET, ALICE, 1n, -1n)).toThrow(/negative/)

    const rejectProvider: Eip1193Provider = {
      request: vi.fn(async () => {
        const err = new Error('user rejected') as Error & { code: number }
        err.code = 4001
        throw err
      }),
    }
    await expect(ensureHanzoChain(rejectProvider)).rejects.toThrow(/user rejected/)
    expect(getInjectedProvider()).toBeNull()
  })
})
