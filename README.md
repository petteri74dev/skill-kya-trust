# @asterpay/skill-kya-trust

Anthropic Skill that gives Claude the ability to **score any AI agent wallet's trustworthiness** before authorizing a payment, hire, or routing decision. Uses [AsterPay's KYA (Know Your Agent) framework](https://x402.asterpay.io/v1/agent/framework).

- **Free tier (unlimited)** — trust score (0-100), tier classification, sanctions screening, ERC-8004 identity lookup. No wallet needed.
- **Paid tier ($0.01/call)** — deep behavioral analysis with transaction velocity, counterparty graph, and attestation history. Paid via x402 micropayments in USDC on Base.

No signup, no API key, no credit card. Same install pattern as [`agent-marketplace-skill`](https://github.com/yayashuxue/agent-marketplace-skill).

## Install (Claude Code)

```bash
curl -sSL https://raw.githubusercontent.com/petteri74dev/skill-kya-trust/main/install.sh | bash
```

Done. Try it:

> Check the AsterPay trust score for wallet 0x1234567890abcdef1234567890abcdef12345678

Claude Code picks up the skill automatically from `~/.claude/skills/asterpay-kya-trust/`.

## How it works

```
Claude Code  -->  ~/.claude/skills/asterpay-kya-trust/bin/trust-check.mjs
                    |
                    +-- default: GET /v1/agent/trust-score/<addr>  (free, unlimited)
                    |
                    +-- --deep:  GET /v1/agent/deep-analysis/<addr> via x402-fetch
                                   |
                                   +-- HTTP 402 + payment requirements
                                   +-- sign EIP-3009 USDC transferWithAuthorization (off-chain, no gas)
                                   +-- Coinbase facilitator submits on-chain
                                   |
                    <--  Trust JSON ($0.01 spent)
```

The trust score blends seven on-chain and off-chain signals: identity verification, sanctions list (Chainalysis OFAC/EU/UN), transaction history, attestations (EAS), ERC-8004 registration, settlement track record, and dispute history. Add `--endpoint <url>` to include an 8th component from SmartFlow Observatory's endpoint quality scan.

Wallet lives at `~/.asterpay-kya/wallet.json` (chmod 600). Auto-generated on first paid call.

## Commands

| Command | What it does |
|---|---|
| `node bin/trust-check.mjs --address 0x...` | Free trust score |
| `node bin/trust-check.mjs --address 0x... --deep` | Paid deep analysis ($0.01) |
| `node bin/wallet-info.mjs` | Print wallet address, USDC balance, fund URL |
| `node bin/fund.mjs [--amount 5]` | Open the Coinbase Onramp page in your browser |

The skill instructs Claude to call these for you — you don't normally invoke them by hand.

## Funding (only needed for `--deep`)

Two paths:

1. **Apple Pay (recommended)** — `node bin/fund.mjs` opens Coinbase Onramp guest checkout. No KYC for the first $500.
2. **Direct USDC transfer** — `node bin/wallet-info.mjs` prints the address; send USDC on Base from any exchange.

$1 covers ~100 deep checks. Keep balance small — this is a hot wallet.

## Configuration (all optional)

| Env var | Default | What it does |
|---|---|---|
| `ASTERPAY_API_URL` | `https://x402.asterpay.io` | Override the AsterPay API host |
| `X402_NETWORK` | `base` | Use `base-sepolia` for free testnet USDC during dev |
| `ASTERPAY_KYA_WALLET_DIR` | `~/.asterpay-kya` | Where the wallet file lives |

## Why a skill (vs MCP)?

Skills run in-process (no separate daemon, no JSON-RPC, no `claude_desktop_config.json` to edit). One-line install, easier to debug, works the same way across Claude Code, Anthropic API, and Claude Desktop.

If you need MCP-style interop (Cursor, ChatGPT Desktop, Goose, etc.), use [`asterpay-mcp-server`](https://www.npmjs.com/package/asterpay-mcp-server) instead — same backend, broader transport support.

## Cost & legal

- **Free tier** — unlimited, no signup, no wallet required. Rate-limited per IP.
- **Paid tier** — $0.01 USDC per call, paid from your local hot wallet on Base.
- Apple Pay funding goes through Coinbase Onramp guest checkout (no KYC under $500).
- Backend: AsterPay (AELIRA LTD, Cyprus). EU-native settlement layer for AI agent commerce.
- We never see your wallet keys (they live on your machine).

## Related

- [AsterPay Website](https://asterpay.io)
- [AsterPay Skills (prompt-only Skills for Vercel CLI / Claude Code marketplace)](https://github.com/AsterPay/asterpay-skills)
- [AsterPay MCP Server](https://www.npmjs.com/package/asterpay-mcp-server)
- [KYA Framework documentation](https://x402.asterpay.io/v1/agent/framework)
- [x402 Protocol](https://www.x402.org)
- [ERC-8004 Agent Identity](https://eips.ethereum.org/EIPS/eip-8004)

## License

MIT.
