#!/usr/bin/env node
// trust-check.mjs — Look up an agent wallet's KYA trust score from AsterPay.
// Free tier:  GET /v1/agent/trust-score/:address  (no payment required, unlimited)
// Paid tier:  GET /v1/agent/deep-analysis/:address  ($0.01 USDC via x402, behavioral signals)
//
// Usage:
//   node trust-check.mjs --address 0x...                   (free trust score)
//   node trust-check.mjs --address 0x... --deep            (paid deep analysis, $0.01)
//   node trust-check.mjs --address 0x... --endpoint <url>  (free + SmartFlow endpoint quality)

import { wrapFetchWithPayment } from "x402-fetch";
import { API_URL, NETWORK, getWalletClient, usdcBalance, fundUrl } from "./_wallet.mjs";

function parseArgs(argv) {
  const args = { address: null, deep: false, endpoint: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--address") args.address = argv[++i];
    else if (a === "--deep") args.deep = true;
    else if (a === "--endpoint") args.endpoint = argv[++i];
    else if (a === "--help" || a === "-h") {
      console.error(
        'Usage: trust-check.mjs --address 0x... [--deep] [--endpoint <url>]\n' +
          '  --address   EVM wallet address to score\n' +
          '  --deep      Pay $0.01 USDC for deep behavioral analysis\n' +
          '  --endpoint  Optional URL to grade with SmartFlow Observatory (free, adds 8th component)'
      );
      process.exit(0);
    }
  }
  return args;
}

function isAddress(s) {
  return typeof s === "string" && /^0x[a-fA-F0-9]{40}$/.test(s);
}

async function callFree({ address, endpoint }) {
  const url = new URL(`${API_URL}/v1/agent/trust-score/${address}`);
  if (endpoint) url.searchParams.set("endpoint", endpoint);
  const r = await fetch(url, { method: "GET", headers: { accept: "application/json" } });
  return { status: r.status, text: await r.text() };
}

async function callPaid({ address }) {
  const { client, account } = getWalletClient();
  const fetchWithPay = wrapFetchWithPayment(fetch, client);
  const r = await fetchWithPay(`${API_URL}/v1/agent/deep-analysis/${address}`, {
    method: "GET",
    headers: { accept: "application/json" },
  });
  return { status: r.status, text: await r.text(), address: account.address };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.address) {
    console.error("error: --address is required");
    process.exit(2);
  }
  if (!isAddress(args.address)) {
    console.error(`error: ${args.address} is not a valid EVM address (must be 0x + 40 hex chars)`);
    process.exit(2);
  }

  if (!args.deep) {
    const free = await callFree(args);
    if (free.status === 200) {
      process.stdout.write(free.text);
      return;
    }
    process.stderr.write(`HTTP ${free.status}: ${free.text}\n`);
    process.exit(free.status === 404 ? 4 : 1);
  }

  let paid;
  try {
    paid = await callPaid(args);
  } catch (e) {
    process.stderr.write(`payment error: ${e.message}\n`);
    const { account } = getWalletClient();
    const bal = await usdcBalance(account.address);
    process.stderr.write(
      `\nWallet ${account.address} has ${bal ?? "?"} USDC on ${NETWORK}.\n` +
        `Fund it (Apple Pay, ~$1 covers 100 deep checks):\n  ${fundUrl(account.address, 5)}\n`
    );
    process.exit(402);
  }

  if (paid.status === 200) {
    process.stdout.write(paid.text);
    return;
  }
  if (paid.status === 402) {
    const bal = await usdcBalance(paid.address);
    process.stderr.write(
      `HTTP 402 — payment required.\nWallet ${paid.address} has ${bal ?? "?"} USDC.\n` +
        `Fund: ${fundUrl(paid.address, 5)}\n`
    );
    process.exit(402);
  }
  process.stderr.write(`HTTP ${paid.status}: ${paid.text}\n`);
  process.exit(1);
}

main().catch((e) => {
  process.stderr.write(`fatal: ${e?.stack || e}\n`);
  process.exit(1);
});
