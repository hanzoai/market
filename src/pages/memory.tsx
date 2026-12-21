// Live On-Chain Programmable Memory Banks (.hmem) on Hanzo L1 (chainID 36963, $AI).
// Reads directly from unified Market.sol via https://api.hanzo.ai/v1/chain/hanzo/rpc
// and hydrates domain/provenance metadata from /v1/memory/banks. Zero fake banks,
// zero fake $AI volumes, zero USD/fiat rails.

import { Box, Text, XStack, YStack } from '@hanzo/ui'
import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react'
import { useSearchParams } from 'react-router'

import { GATEWAY } from '~/lib/api'
import {
  buildBuyAssetTx,
  buildDepositCreditTx,
  buildPurchaseLicenseTx,
  buildRegisterAssetTx,
  buildWithdrawTx,
  buildWithdrawUnusedCreditTx,
  configuredMarketAddress,
  connectWallet,
  ensureHanzoChain,
  explorerAddressUrl,
  explorerTxUrl,
  formatAi,
  getInjectedProvider,
  HANZO_CHAIN_ID,
  HANZO_RPC_URL,
  HMEM_DOMAINS,
  isHexAddress,
  MARKET_ASSET_KINDS,
  mergeMemoryBanks,
  normalizeAddress,
  parseAiToWei,
  readAllOnChainHmemAssets,
  readClaimable,
  readCreditBalance,
  readHasAccess,
  readHasLicense,
  readIndexedMemoryBanks,
  sendTransaction,
  sha256Hex,
  shortHex,
  validateHmemHeader,
  ZERO_BYTES32,
  type HexAddress,
  type HexString,
  type HmemHeaderInfo,
  type MemoryBankView,
  type QualificationStatus,
} from '~/lib/hanzoChain'
import { why } from '~/lib/http'
import { useRead, useRun } from '~/lib/read'
import { Act, Code, Count, Failed, Field, Fields, Find, Go, Mark, Nothing, Page, Panel, Refusal, Section } from '~/ui'

interface WalletBankState {
  hasAccess: boolean
  hasLicense: boolean
  meteringBalanceWei: bigint
}

interface ShelfState {
  banks: MemoryBankView[]
  notes: string[]
}

function qualificationTone(status: QualificationStatus): 'up' | 'moving' | 'quiet' {
  if (status === 'qualified_verified') return 'up'
  if (status === 'candidate_consistent') return 'moving'
  return 'quiet'
}

function Badge({ label, value }: { label: string; value: string }) {
  return (
    <XStack gap="$1" items="center" px="$2" py="$1" rounded="$10" borderWidth={1} borderColor="$borderColor">
      <Text fontSize="$1" color="$quiet">
        {label}
      </Text>
      <Text fontFamily="$mono" fontSize="$1" color="$ink">
        {value}
      </Text>
    </XStack>
  )
}

function chatSnippet(bankId: string): string {
  const payload = JSON.stringify({
    model: 'zen7',
    memory_banks: [bankId],
    messages: [{ role: 'user', content: 'Query mounted memory bank' }],
  })
  return `curl -X POST ${GATEWAY}/v1/chat/completions -H "Content-Type: application/json" -d '${payload}'`
}

function BankCard({
  bank,
  marketAddress,
  account,
  walletState,
  onMutated,
}: {
  bank: MemoryBankView
  marketAddress: HexAddress | null
  account: HexAddress | null
  walletState?: WalletBankState
  onMutated: () => void
}) {
  const [depositAi, setDepositAi] = useState('0.1')
  const [withdrawAi, setWithdrawAi] = useState('')
  const [txHash, setTxHash] = useState<HexString | null>(null)
  const action = useRun()

  const canTransact = Boolean(marketAddress && bank.bankId !== null && account)

  const runWalletTx = async (build: (market: HexAddress, from: HexAddress, bankId: bigint) => ReturnType<typeof buildPurchaseLicenseTx>) => {
    setTxHash(null)
    const provider = getInjectedProvider()
    if (!provider) throw new Error('No EIP-1193 wallet detected. Connect a Web3 wallet for Hanzo L1 (chainID 36963).')
    if (!marketAddress || !account || bank.bankId === null) {
      throw new Error('Connect a wallet and ensure Market contract address is set.')
    }
    const tx = build(marketAddress, account, bank.bankId)
    const hash = await sendTransaction(provider, tx)
    setTxHash(hash)
    onMutated()
  }

  const buyAsset = () =>
    action.run(() =>
      runWalletTx((market, from, bankId) => {
        if (bank.salePriceWei === null || bank.salePriceWei <= 0n) {
          throw new Error('This bank is not listed for 1-of-1 buyout.')
        }
        return buildBuyAssetTx(market, from, bankId, bank.salePriceWei)
      }),
    )

  const buyLicense = () =>
    action.run(() =>
      runWalletTx((market, from, bankId) => {
        if (bank.licensePriceWei === null || bank.licensePriceWei <= 0n) {
          throw new Error('This bank does not offer a fixed $AI license.')
        }
        return buildPurchaseLicenseTx(market, from, bankId, bank.licensePriceWei)
      }),
    )

  const depositCredit = () =>
    action.run(() =>
      runWalletTx((market, from, bankId) => {
        const wei = parseAiToWei(depositAi)
        return buildDepositCreditTx(market, from, bankId, wei)
      }),
    )

  const refundCredit = () =>
    action.run(() =>
      runWalletTx((market, from, bankId) => {
        const amount = withdrawAi.trim() ? parseAiToWei(withdrawAi) : (walletState?.meteringBalanceWei ?? 0n)
        return buildWithdrawUnusedCreditTx(market, from, bankId, amount)
      }),
    )

  const hasDecontam = Boolean(bank.decontamProofSha256 && bank.decontamProofSha256 !== ZERO_BYTES32)

  return (
    <Panel gap="$3">
      <XStack justify="space-between" items="flex-start" flexWrap="wrap" gap="$2">
        <YStack gap="$1" flex={1} minW={220}>
          <XStack gap="$2" items="center" flexWrap="wrap">
            <Mark tone={qualificationTone(bank.qualificationStatus)} says={bank.qualificationStatus} />
            {bank.domain ? <Badge label="domain" value={bank.domain} /> : null}
            {bank.licensePartition ? <Badge label="partition" value={bank.licensePartition} /> : null}
          </XStack>
          <Text render="h3" fontSize="$5" fontWeight="600" color="$ink">
            {bank.title}
          </Text>
          <Text fontSize="$2" color="$soft">
            {bank.summary}
          </Text>
        </YStack>
        <YStack gap="$1" items="flex-end">
          <Text fontSize="$3" fontWeight="600" color="$ink">
            {bank.licensePriceWei !== null && bank.licensePriceWei > 0n
              ? `License: ${formatAi(bank.licensePriceWei)}`
              : 'License: Metering / Open'}
          </Text>
          <Text fontSize="$2" color="$soft">
            {bank.pricePerCallWei !== null ? `Per call: ${formatAi(bank.pricePerCallWei)}` : 'Per call: Unpriced'}
          </Text>
          {bank.totalSettledCalls !== null ? (
            <Text fontSize="$1" color="$quiet">
              {`${bank.totalSettledCalls.toString()} settled PoAI calls`}
            </Text>
          ) : null}
        </YStack>
      </XStack>

      <XStack gap="$2" flexWrap="wrap">
        <Badge label="namespace" value={bank.namespace} />
        {bank.baseModelSha256 ? <Badge label="base_model_sha256" value={shortHex(bank.baseModelSha256, 8, 6)} /> : null}
        <Badge
          label="decontam_proof_sha256"
          value={hasDecontam && bank.decontamProofSha256 ? shortHex(bank.decontamProofSha256, 8, 6) : 'none'}
        />
        {bank.contentSha256 ? <Badge label="content_sha256" value={shortHex(bank.contentSha256, 8, 6)} /> : null}
        {bank.nodeShareBps !== null && bank.protocolFeeBps !== null ? (
          <Badge
            label="split"
            value={`node ${(bank.nodeShareBps / 100).toFixed(1)}% · protocol ${(bank.protocolFeeBps / 100).toFixed(1)}%`}
          />
        ) : null}
      </XStack>

      <XStack gap="$3" items="center" flexWrap="wrap">
        {bank.creator ? (
          <Go to={explorerAddressUrl(bank.creator)}>{`Creator ${shortHex(bank.creator, 6, 4)}`}</Go>
        ) : null}
        {walletState ? (
          <XStack gap="$2" items="center" flexWrap="wrap">
            <Mark tone={walletState.hasAccess ? 'up' : 'quiet'} says={walletState.hasAccess ? 'Access granted' : 'No access yet'} />
            {walletState.hasLicense ? <Badge label="license" value="owned" /> : null}
            <Badge label="metering" value={formatAi(walletState.meteringBalanceWei)} />
          </XStack>
        ) : null}
      </XStack>

      {bank.bankId !== null ? (
        <YStack gap="$2" pt="$2" borderTopWidth={1} borderColor="$borderColor">
          <XStack gap="$2" items="flex-end" flexWrap="wrap">
            {bank.salePriceWei !== null && bank.salePriceWei > 0n ? (
              <Act loud disabled={!canTransact || action.busy} onPress={() => void buyAsset()}>
                {`Buy 1-of-1 (${formatAi(bank.salePriceWei)})`}
              </Act>
            ) : null}
            {bank.licensePriceWei !== null && bank.licensePriceWei > 0n ? (
              <Act loud disabled={!canTransact || action.busy} onPress={() => void buyLicense()}>
                {`Buy License (${formatAi(bank.licensePriceWei)})`}
              </Act>
            ) : null}
            <Box maxW={180} flex={1}>
              <Field label="Metering deposit ($AI)" value={depositAi} set={setDepositAi} hint="0.1" />
            </Box>
            <Act disabled={!canTransact || action.busy} onPress={() => void depositCredit()}>
              Deposit Metering Credit
            </Act>
            {walletState && walletState.meteringBalanceWei > 0n ? (
              <>
                <Box maxW={180} flex={1}>
                  <Field
                    label="Withdraw unused ($AI)"
                    value={withdrawAi}
                    set={setWithdrawAi}
                    hint={formatAi(walletState.meteringBalanceWei)}
                  />
                </Box>
                <Act disabled={!canTransact || action.busy} onPress={() => void refundCredit()}>
                  Withdraw Unused Credit
                </Act>
              </>
            ) : null}
          </XStack>
          {!account ? (
            <Text fontSize="$1" color="$quiet">
              Connect a Hanzo L1 wallet (chainID {HANZO_CHAIN_ID}) to purchase licenses or deposit $AI metering credit.
            </Text>
          ) : null}
          <Refusal says={action.failed} />
          {txHash ? (
            <XStack gap="$2" items="center" flexWrap="wrap">
              <Mark tone="up" says="Transaction submitted" />
              <Go to={explorerTxUrl(txHash)}>{`View tx ${shortHex(txHash, 8, 6)}`}</Go>
            </XStack>
          ) : null}
        </YStack>
      ) : null}

      <YStack gap="$2" pt="$2" borderTopWidth={1} borderColor="$borderColor">
        <Code label="CLI mount" line={`hanzo memory mount ${bank.id}`} />
        <Code label="Chat Completions API" line={chatSnippet(bank.id)} />
      </YStack>
    </Panel>
  )
}

function RegisterBankForm({
  marketAddress,
  account,
  onRegistered,
}: {
  marketAddress: HexAddress | null
  account: HexAddress | null
  onRegistered: () => void
}) {
  const [contentSha256, setContentSha256] = useState('')
  const [baseModelSha256, setBaseModelSha256] = useState('')
  const [namespace, setNamespace] = useState('public')
  const [metadataUri, setMetadataUri] = useState('')
  const [pricePerCallAi, setPricePerCallAi] = useState('0.001')
  const [licensePriceAi, setLicensePriceAi] = useState('1')
  const [salePriceAi, setSalePriceAi] = useState('0')
  const [nodeShareBps, setNodeShareBps] = useState('1500')
  const [protocolFeeBps, setProtocolFeeBps] = useState('500')
  const [royaltyBps, setRoyaltyBps] = useState('500')
  const [headerInfo, setHeaderInfo] = useState<HmemHeaderInfo | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [txHash, setTxHash] = useState<HexString | null>(null)
  const submit = useRun()

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    setFileError(null)
    setHeaderInfo(null)
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const buf = new Uint8Array(await file.arrayBuffer())
      const info = validateHmemHeader(buf)
      const digest = await sha256Hex(buf)
      setHeaderInfo(info)
      setContentSha256(digest)
      if (info.manifest.namespace) {
        setNamespace(info.manifest.namespace)
      }
      if (info.manifest.baseModelSha256 && !baseModelSha256) {
        setBaseModelSha256(info.manifest.baseModelSha256)
      }
    } catch (err: unknown) {
      setFileError(why(err))
    }
  }

  const register = () =>
    submit.run(async () => {
      setTxHash(null)
      const provider = getInjectedProvider()
      if (!provider) throw new Error('No EIP-1193 wallet detected for Hanzo L1 (chainID 36963).')
      if (!marketAddress) throw new Error('Set a deployed Market.sol contract address on Hanzo L1 first.')
      if (!account) throw new Error('Connect your Hanzo L1 wallet first.')
      const tx = buildRegisterAssetTx(marketAddress, account, {
        assetKind: MARKET_ASSET_KINDS.hmem,
        contentSha256,
        parentSha256: baseModelSha256,
        namespace: namespace.trim() || 'public',
        metadataUri: metadataUri.trim(),
        pricePerCallWei: parseAiToWei(pricePerCallAi),
        licensePriceWei: parseAiToWei(licensePriceAi),
        salePriceWei: parseAiToWei(salePriceAi || '0'),
        nodeShareBps: Number.parseInt(nodeShareBps, 10),
        protocolFeeBps: Number.parseInt(protocolFeeBps, 10),
        royaltyBps: Number.parseInt(royaltyBps || '0', 10),
      })
      const hash = await sendTransaction(provider, tx)
      setTxHash(hash)
      onRegistered()
    })

  return (
    <Panel gap="$4">
      <YStack gap="$1">
        <Text render="h2" fontSize="$5" fontWeight="600" color="$ink">
          Register New .hmem Memory Bank
        </Text>
        <Text fontSize="$2" color="$soft">
          Validates the .hmem v1 HMEM binary header and computes SHA-256 locally with Web Crypto before submitting registerAsset on Hanzo L1 (36963) in native $AI.
        </Text>
      </YStack>

      <YStack gap="$2">
        <Text fontSize="$2" color="$soft">
          Inspect local .hmem file (optional auto-hash)
        </Text>
        <input type="file" accept=".hmem,application/octet-stream" onChange={(e) => void handleFile(e)} />
        {fileError ? <Refusal says={fileError} /> : null}
        {headerInfo ? (
          <XStack gap="$2" flexWrap="wrap">
            <Mark tone="up" says={`Valid HMEM v${headerInfo.version} (${headerInfo.totalBytes.toLocaleString()} bytes)`} />
            {headerInfo.manifest.namespace ? <Badge label="namespace" value={headerInfo.manifest.namespace} /> : null}
            {headerInfo.manifest.qualificationStatus ? (
              <Badge label="capped status" value={headerInfo.manifest.qualificationStatus} />
            ) : null}
          </XStack>
        ) : null}
      </YStack>

      <Fields>
        <Field
          label="contentSha256 (bytes32)"
          value={contentSha256}
          set={setContentSha256}
          hint="0x..."
          help="Auto-computed from .hmem file or paste canonical SHA-256 digest."
        />
        <Field
          label="baseModelSha256 (bytes32)"
          value={baseModelSha256}
          set={setBaseModelSha256}
          hint="0x..."
          help="Checkpoint digest from /v1/learning/identity."
        />
      </Fields>

      <Fields>
        <Field label="Namespace" value={namespace} set={setNamespace} hint="science.physics or public" />
        <Field
          label="metadataUri"
          value={metadataUri}
          set={setMetadataUri}
          hint="ipfs://... or https://api.hanzo.ai/v1/memory/banks/..."
          help="Public URI carrying domain, summary, and decontam_proof_sha256."
        />
      </Fields>

      <Fields>
        <Field label="Price per call ($AI)" value={pricePerCallAi} set={setPricePerCallAi} hint="0.001" />
        <Field label="Full license price ($AI)" value={licensePriceAi} set={setLicensePriceAi} hint="1" />
        <Field label="1-of-1 sale price ($AI)" value={salePriceAi} set={setSalePriceAi} hint="0" help="0 = not for 1-of-1 buyout" />
      </Fields>

      <Fields>
        <Field label="PoAI Node share (bps)" value={nodeShareBps} set={setNodeShareBps} hint="1500" help="1500 = 15.0%" />
        <Field label="Protocol fee (bps)" value={protocolFeeBps} set={setProtocolFeeBps} hint="500" help="500 = 5.0%" />
        <Field label="Creator royalty (bps)" value={royaltyBps} set={setRoyaltyBps} hint="500" help="500 = 5.0%" />
      </Fields>

      <XStack gap="$2" items="center" flexWrap="wrap">
        <Act loud disabled={submit.busy || !account || !marketAddress} onPress={() => void register()}>
          {submit.busy ? 'Submitting registerAsset…' : 'Register Asset on Hanzo L1'}
        </Act>
        {!account ? (
          <Text fontSize="$1" color="$quiet">
            Connect wallet above to sign transaction.
          </Text>
        ) : null}
      </XStack>
      <Refusal says={submit.failed} />
      {txHash ? (
        <XStack gap="$2" items="center" flexWrap="wrap">
          <Mark tone="up" says="Bank registration submitted" />
          <Go to={explorerTxUrl(txHash)}>{`View tx ${shortHex(txHash, 8, 6)}`}</Go>
        </XStack>
      ) : null}
    </Panel>
  )
}

export function MemoryPage() {
  const [params, setParams] = useSearchParams()
  const initialContract = params.get('contract')
  const [contractInput, setContractInput] = useState<string>(
    isHexAddress(initialContract) ? normalizeAddress(initialContract) : (configuredMarketAddress() ?? ''),
  )
  const marketAddress: HexAddress | null = isHexAddress(contractInput) ? normalizeAddress(contractInput) : null

  const [domain, setDomain] = useState<string>(params.get('domain') ?? '')
  const [q, setQ] = useState<string>(params.get('q') ?? '')
  const [showRegister, setShowRegister] = useState(false)
  const [account, setAccount] = useState<HexAddress | null>(null)
  const [walletError, setWalletError] = useState<string | null>(null)
  const [claimableWei, setClaimableWei] = useState<bigint | null>(null)
  const [walletStates, setWalletStates] = useState<Record<string, WalletBankState>>({})
  const [withdrawTx, setWithdrawTx] = useState<HexString | null>(null)
  const [refreshTick, setRefreshTick] = useState(0)
  const claim = useRun()

  const shelf = useRead<ShelfState>(async () => {
    const notes: string[] = []
    const [onChainRes, indexedRes] = await Promise.allSettled([
      marketAddress ? readAllOnChainHmemAssets(marketAddress, { timeoutMs: 8_000 }) : Promise.resolve([]),
      readIndexedMemoryBanks({ timeoutMs: 8_000 }),
    ])

    const onChain = onChainRes.status === 'fulfilled' ? onChainRes.value : []
    const indexed = indexedRes.status === 'fulfilled' ? indexedRes.value : []

    if (onChainRes.status === 'rejected') {
      notes.push(`Hanzo L1 RPC (${HANZO_RPC_URL}): ${why(onChainRes.reason)}`)
    }
    if (indexedRes.status === 'rejected') {
      notes.push(`Memory indexer (/v1/memory/banks): ${why(indexedRes.reason)}`)
    }

    if (onChainRes.status === 'rejected' && indexedRes.status === 'rejected') {
      throw new Error(notes.join(' · '))
    }

    return { banks: mergeMemoryBanks(onChain, indexed), notes }
  }, [marketAddress, refreshTick])

  const loadWalletReads = useCallback(async () => {
    if (!marketAddress || !account) {
      setClaimableWei(null)
      setWalletStates({})
      return
    }
    try {
      const claimableAmount = await readClaimable(marketAddress, account, { timeoutMs: 8_000 })
      setClaimableWei(claimableAmount)
    } catch {
      setClaimableWei(null)
    }

    const onChainBanks = (shelf.it?.banks ?? []).filter((b) => b.bankId !== null)
    if (!onChainBanks.length) {
      setWalletStates({})
      return
    }

    const entries = await Promise.all(
      onChainBanks.map(async (b) => {
        const id = b.bankId!
        const [access, license, balance] = await Promise.all([
          readHasAccess(marketAddress, id, account, { timeoutMs: 8_000 }).catch(() => false),
          readHasLicense(marketAddress, id, account, { timeoutMs: 8_000 }).catch(() => false),
          readCreditBalance(marketAddress, id, account, { timeoutMs: 8_000 }).catch(() => 0n),
        ])
        return [b.id, { hasAccess: access, hasLicense: license, meteringBalanceWei: balance }] as const
      }),
    )
    setWalletStates(Object.fromEntries(entries))
  }, [marketAddress, account, shelf.it])

  useEffect(() => {
    void loadWalletReads()
  }, [loadWalletReads])

  const onConnect = async () => {
    setWalletError(null)
    const provider = getInjectedProvider()
    if (!provider) {
      setWalletError('No EIP-1193 wallet found in this browser.')
      return
    }
    try {
      const addr = await connectWallet(provider)
      await ensureHanzoChain(provider)
      setAccount(addr)
    } catch (err: unknown) {
      setWalletError(why(err))
    }
  }

  const onClaimRoyalties = () =>
    claim.run(async () => {
      setWithdrawTx(null)
      const provider = getInjectedProvider()
      if (!provider || !marketAddress || !account) {
        throw new Error('Connect a Hanzo L1 wallet with an active Market contract.')
      }
      const tx = buildWithdrawTx(marketAddress, account)
      const hash = await sendTransaction(provider, tx)
      setWithdrawTx(hash)
      setRefreshTick((t) => t + 1)
    })

  const dynamicDomains = useMemo(() => {
    const known = new Set<string>(HMEM_DOMAINS)
    const extras: string[] = []
    for (const b of shelf.it?.banks ?? []) {
      if (b.domain && !known.has(b.domain)) {
        known.add(b.domain)
        extras.push(b.domain)
      }
    }
    return [...HMEM_DOMAINS, ...extras.toSorted()]
  }, [shelf.it])

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return (shelf.it?.banks ?? []).filter((b) => {
      if (domain && b.domain !== domain) return false
      if (!needle) return true
      const hay = [
        b.id,
        b.title,
        b.summary,
        b.namespace,
        b.domain ?? '',
        b.creator ?? '',
        b.baseModelSha256 ?? '',
        b.decontamProofSha256 ?? '',
      ]
        .join(' ')
        .toLowerCase()
      return hay.includes(needle)
    })
  }, [shelf.it, domain, q])

  const updateDomain = (next: string) => {
    setDomain(next)
    const nextParams = new URLSearchParams(params)
    if (next) nextParams.set('domain', next)
    else nextParams.delete('domain')
    setParams(nextParams, { replace: true })
  }

  const totalSettledCalls = useMemo(() => {
    let sum = 0n
    for (const b of shelf.it?.banks ?? []) {
      if (b.totalSettledCalls !== null) sum += b.totalSettledCalls
    }
    return sum
  }, [shelf.it])

  return (
    <Page
      eyebrow={`Hanzo L1 · Chain ${HANZO_CHAIN_ID} · Native $AI`}
      title="Programmable Memory Banks (.hmem)"
      says="Composable, verifiable Hierarchical Memory (HMEM) .hmem banks settled natively in $AI on Hanzo L1 via unified Market.sol (HIP-1489/HIP-1480). Buy permanent licenses, acquire 1-of-1 ownership, fund per-call PoAI metering credit, claim creator royalties, or register a new asset."
      beside={
        <XStack gap="$2" flexWrap="wrap">
          <Act loud={!account} onPress={() => void onConnect()}>
            {account ? `Wallet ${shortHex(account, 6, 4)}` : 'Connect Hanzo L1 Wallet'}
          </Act>
          <Act on={showRegister} onPress={() => setShowRegister((v) => !v)}>
            {showRegister ? 'Hide Registration' : 'Register .hmem Bank'}
          </Act>
          <Go to="/collections">On-Chain Collections</Go>
        </XStack>
      }
    >
      <Refusal says={walletError} />

      <XStack gap="$3" flexWrap="wrap">
        <Count of={shelf.it ? shelf.it.banks.length : '—'} says="Live indexed / on-chain banks" />
        <Count of={totalSettledCalls.toString()} says="Settled PoAI calls" />
        <Count of={claimableWei !== null ? formatAi(claimableWei) : '—'} says="Claimable $AI royalties" />
      </XStack>

      {account && claimableWei !== null && claimableWei > 0n ? (
        <Panel>
          <XStack justify="space-between" items="center" flexWrap="wrap" gap="$3">
            <YStack gap="$1">
              <Text fontSize="$3" fontWeight="600" color="$ink">
                {`${formatAi(claimableWei)} ready to claim`}
              </Text>
              <Text fontSize="$2" color="$soft">
                Pull-payment creator, contributor, or PoAI serving node balance held in Market.sol.
              </Text>
            </YStack>
            <Act loud disabled={claim.busy} onPress={() => void onClaimRoyalties()}>
              {claim.busy ? 'Claiming…' : 'Claim Creator Royalties (withdraw)'}
            </Act>
          </XStack>
          <Refusal says={claim.failed} />
          {withdrawTx ? <Go to={explorerTxUrl(withdrawTx)}>{`Withdrawal tx ${shortHex(withdrawTx, 8, 6)}`}</Go> : null}
        </Panel>
      ) : null}

      <Panel gap="$2">
        <XStack gap="$3" items="flex-end" flexWrap="wrap">
          <Box flex={1} minW={260}>
            <Field
              label="Market.sol Contract (Hanzo L1 · 36963)"
              value={contractInput}
              set={setContractInput}
              hint="0x... (optional override; defaults to VITE_HANZO_MARKET_ADDRESS)"
              help={`RPC: ${HANZO_RPC_URL}`}
            />
          </Box>
          <Act onPress={() => setRefreshTick((t) => t + 1)}>Refresh Chain State</Act>
        </XStack>
      </Panel>

      {showRegister ? (
        <RegisterBankForm
          marketAddress={marketAddress}
          account={account}
          onRegistered={() => setRefreshTick((t) => t + 1)}
        />
      ) : null}

      <Section
        title="Memory Bank Shelf"
        says="Filter by scientific or engineering domain. Qualification status is displayed verbatim per HIP-1489 §2.3."
      >
        <XStack gap="$2" flexWrap="wrap">
          <Act on={!domain} onPress={() => updateDomain('')}>
            All domains
          </Act>
          {dynamicDomains.map((d) => (
            <Act key={d} on={domain === d} onPress={() => updateDomain(domain === d ? '' : d)}>
              {d}
            </Act>
          ))}
        </XStack>

        <Find
          q={q}
          label="Search memory banks"
          hint="Filter by bank id, domain, namespace, creator, or SHA-256 digest"
          onSearch={setQ}
        />

        {shelf.it?.notes.map((note) => (
          <Text key={note} fontSize="$2" color="$quiet" role="status">
            {note}
          </Text>
        ))}

        {shelf.failed ? (
          <YStack gap="$2">
            <Failed what="load .hmem memory banks" why={shelf.failed} />
            <XStack>
              <Act onPress={shelf.again}>Retry</Act>
            </XStack>
          </YStack>
        ) : null}

        {shelf.loading && !shelf.it ? <Nothing says="Reading Hanzo L1 Market.sol and /v1/memory/banks…" /> : null}

        {shelf.it && !filtered.length ? (
          <Nothing
            says={
              q || domain
                ? 'No live .hmem memory banks match the active filter.'
                : 'No live .hmem memory banks are indexed or registered on this Market contract yet.'
            }
          />
        ) : null}

        <YStack gap="$3">
          {filtered.map((bank) => (
            <BankCard
              key={`${bank.source}:${bank.id}`}
              bank={bank}
              marketAddress={marketAddress}
              account={account}
              walletState={walletStates[bank.id]}
              onMutated={() => setRefreshTick((t) => t + 1)}
            />
          ))}
        </YStack>
      </Section>
    </Page>
  )
}
