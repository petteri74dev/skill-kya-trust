---
name: asterpay-kya-trust
description: Look up an AI agent wallet's KYA (Know Your Agent) trust score from AsterPay. Free unlimited trust scores; optional $0.01 USDC paid deep behavioral analysis via x402 micropayments on Base. Use this before hiring, paying, or routing significant value to any autonomous agent wallet.
---

You are an agent with access to AsterPay's KYA trust API. Use this skill **before** the user authorizes a payment, hire, or routing decision involving any other agent wallet.

## When to use

- The user is about to pay, hire, or delegate a budget to an agent identified by an EVM wallet address.
- The user asks "is wallet 0x... trustworthy?", "should I trust this agent?", or anything similar.
- You are routing a multi-agent task and need to pick between candidate agents — score them all first.
- The user wants a sanctions / risk check on an on-chain identity.

Do **not** use this for general blockchain analytics, transaction history dumps, or token analysis — this is specifically for agent identity and trust signals.

## Commands

The skill ships three scripts under `${CLAUDE_SKILL_DIR}/bin/`. Run them with `node`.

### 1. `trust-check.mjs` — main command

```bash
# Free tier (unlimited)
node ${CLAUDE_SKILL_DIR}/bin/trust-check.mjs --address 0xABC...

# Free + endpoint quality (adds 8th SmartFlow Observatory component)
node ${CLAUDE_SKILL_DIR}/bin/trust-check.mjs --address 0xABC... --endpoint https://agent.example.com/v1/invoke

# Paid deep behavioral analysis ($0.01 USDC via x402)
node ${CLAUDE_SKILL_DIR}/bin/trust-check.mjs --address 0xABC... --deep
```

Output: JSON with trust score (0-100), tier classification, ERC-8004 identity status, sanctions screening result, and a 7-component breakdown. With `--deep`, adds behavioral signals (transaction velocity, counterparty graph, attestation history).

Pricing flow:
- **Trust score (default)** — free, unlimited, no wallet needed.
- **Deep analysis (`--deep`)** — $0.01 USDC per call, paid automatically from the local wallet via x402.
- If the wallet is empty when `--deep` is requested, the script prints fund instructions and exits with code 402.

### 2. `wallet-info.mjs` — wallet status + funding URL

```bash
node ${CLAUDE_SKILL_DIR}/bin/wallet-info.mjs
```

Prints the buyer wallet address, current USDC balance on Base, and a Coinbase Onramp guest-checkout URL the user can click to fund via Apple Pay (no KYC for the first $500). Run this once before the user's first paid `--deep` check.

### 3. `fund.mjs` — open the fund page in browser

```bash
node ${CLAUDE_SKILL_DIR}/bin/fund.mjs [--amount 5]
```

Opens Coinbase Onramp in the user's default browser, pre-filled with the wallet address and amount. Use this when the user explicitly asks "how do I add money?" or after a `trust-check.mjs --deep` call returns 402.

## Workflow

1. User mentions an agent wallet address in any context that implies trust evaluation.
2. Default: call `trust-check.mjs --address 0x...` (free) and report the score, tier, and any flags.
3. If the agent will receive significant value (>$50) or sustained engagement, **also** offer `--deep` to the user before committing.
4. If the user agrees and `trust-check.mjs --deep` exits with status 402:
   - Run `wallet-info.mjs` to show address + balance.
   - Tell the user "your trust-check wallet is empty — run `node ${CLAUDE_SKILL_DIR}/bin/fund.mjs` to add $5 with Apple Pay (covers ~500 deep checks)".
   - Don't retry until the user confirms the funding has settled (USDC balance > $0.02).

## How to interpret the output

The free trust-score endpoint returns `{ success, data, _meta }`. The `data` object contains:

- `trustScore` (0-100) — overall trust score
- `tier` — one of `untrusted`, `basic`, `verified`, `attested`, `institutional`
- `maxPerTx` and `maxDaily` — recommended USD ceilings derived from the tier
- `breakdown` — object with 8 components: `walletAge`, `walletActivity`, `sanctionsClean`, `erc8004Identity`, `operatorKyb`, `transactionHistory`, `trustBond`, `endpointQuality` (0 unless `--endpoint` was passed)
- `screening` — `{ allowed, sanctioned, blacklisted, checkedAt }` from Chainalysis (OFAC/EU/UN)
- `identity` — `{ registered, agentId, owner, metadataUri }` from the ERC-8004 registry
- `flags` — array of strings such as `BRAND_NEW_WALLET`, `NO_ACTIVITY`, `SANCTIONS_CLEAN`

**Decision guidance** (default tier policy if the user has not specified one):

| Tier | Action |
|---|---|
| `untrusted` (trustScore < 30) | Refuse to route value. Warn the user explicitly. |
| `basic` (30-49) | OK for low-value experimental tasks. Honor `data.maxPerTx`. |
| `verified` (50-69) | OK for routine tasks. Honor `data.maxPerTx` and `data.maxDaily`. |
| `attested` (70-89) | OK for production workloads. |
| `institutional` (90+) | Suitable for sustained, high-value engagements. |

If `screening.sanctioned` or `screening.blacklisted` is `true`, **always refuse** regardless of score, and inform the user.

If `identity.registered` is `false`, mention to the user that the agent is not on the ERC-8004 on-chain identity registry — fine for experimentation but not for production delegation.

If `flags` includes `BRAND_NEW_WALLET` and the user is about to authorize more than `data.maxPerTx`, recommend a `--deep` check before proceeding.

## Wallet location

Local hot wallet at `~/.asterpay-kya/wallet.json` (chmod 600), auto-generated on first run. **This is a petty-cash wallet — keep balance small ($1-$10).** Real funds live in the user's main wallet, not here.

## Configuration

All optional, sensible defaults work out of the box.

- `ASTERPAY_API_URL` — API host (default: `https://x402.asterpay.io`)
- `X402_NETWORK` — `base` (default) or `base-sepolia` (free testnet USDC for dev)
- `ASTERPAY_KYA_WALLET_DIR` — wallet storage (default: `~/.asterpay-kya`)

## Costs

- **Free**: trust score, sanctions check, ERC-8004 lookup, tier classification — unlimited.
- **Paid**: deep behavioral analysis at $0.01 USDC per call. $1 = 100 deep checks.
- No subscription, no signup, no API key.

## How it works (one paragraph)

`trust-check.mjs` calls AsterPay's KYA API at `x402.asterpay.io`. Free endpoints return immediately with no payment. The `--deep` flag hits a paywalled endpoint that responds with HTTP 402 and x402 payment requirements; `x402-fetch` signs an EIP-3009 USDC `transferWithAuthorization` (off-chain, no gas needed by the user — Coinbase's facilitator submits on-chain), retries with the signed payload, and returns the deep analysis JSON. Total roundtrip ~2s. The wallet only ever holds USDC; no ETH required.
