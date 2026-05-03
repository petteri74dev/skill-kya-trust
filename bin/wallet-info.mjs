#!/usr/bin/env node
// wallet-info.mjs — Print buyer wallet address, USDC balance on Base, and fund URL.

import { API_URL, NETWORK, getAccount, usdcBalance, fundUrl } from "./_wallet.mjs";

async function main() {
  const { account, walletFile, fresh } = getAccount();
  const bal = await usdcBalance(account.address);

  process.stdout.write(
    JSON.stringify(
      {
        api: API_URL,
        network: NETWORK,
        address: account.address,
        usdc_balance: bal,
        wallet_file: walletFile,
        fresh_wallet: fresh,
        fund_url: fundUrl(account.address, 5),
        notes: [
          "Free tier: trust-check.mjs --address 0x... requires no balance.",
          "Paid tier: trust-check.mjs --address 0x... --deep costs $0.01 USDC per call.",
          "Funding via Coinbase Onramp guest checkout (Apple Pay, no KYC under $500).",
          "Wallet is a local hot wallet — keep balance small ($1-$10).",
        ],
      },
      null,
      2
    ) + "\n"
  );
}

main().catch((e) => {
  process.stderr.write(`fatal: ${e?.stack || e}\n`);
  process.exit(1);
});
