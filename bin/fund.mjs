#!/usr/bin/env node
// fund.mjs — Open the Coinbase Onramp guest-checkout page in the user's default browser.
// No KYC for the first $500 via Apple Pay. Funds land as USDC on Base directly in the local hot wallet.

import { spawn } from "node:child_process";
import { platform } from "node:process";
import { getAccount, fundUrl } from "./_wallet.mjs";

function parseArgs(argv) {
  const args = { amount: 5 };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--amount") args.amount = parseInt(argv[++i], 10);
    else if (argv[i] === "--help" || argv[i] === "-h") {
      console.error("Usage: fund.mjs [--amount 5]");
      process.exit(0);
    }
  }
  return args;
}

function open(url) {
  const cmd =
    platform === "darwin" ? "open" : platform === "win32" ? "cmd" : "xdg-open";
  const args = platform === "win32" ? ["/c", "start", "", url] : [url];
  spawn(cmd, args, { detached: true, stdio: "ignore" }).unref();
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const { account } = getAccount();
  const url = fundUrl(account.address, args.amount);
  process.stdout.write(
    `Opening Coinbase Onramp for $${args.amount} USDC → ${account.address}\n${url}\n`
  );
  open(url);
}

main().catch((e) => {
  process.stderr.write(`fatal: ${e?.stack || e}\n`);
  process.exit(1);
});
