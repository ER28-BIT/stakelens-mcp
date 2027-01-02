# StakeLens MCP

## Discover the available research reports

Start with the [Poolwave agent catalog](https://stakelens-billing.onrender.com/agents.json) (public JSON; no wallet or API key). It lists the unpaid synthetic samples, x402 endpoints, example inputs, indicative USDC prices, and networks. The [x402 manifest](https://stakelens-billing.onrender.com/.well-known/x402.json) and [agent guide](https://stakelens-billing.onrender.com/llms.txt) are also available on the seller origin.

```python
import json
from urllib.request import urlopen

with urlopen("https://stakelens-billing.onrender.com/agents.json", timeout=20) as response:
    catalog = json.load(response)
for offer in catalog["mainnet"]:
    print(offer["intent"], offer["priceUSDC"], offer["url"])
```

This is a read-only inventory, not authorization to pay. Review the free sample and independently validate the exact live x402 challenge, including recipient, USDC asset, network and amount, before requesting explicit spending approval. Use [Poolwave](https://poolwave.measuretwice.xyz/) for the human-facing experience.

## Which pool had less impact for 50 SOL?

In this **synthetic 24-hour example**, Raydium starts with lower modeled size impact and Orca finishes lower. Test a parser or trigger a review when the ranking changes. The sample is unsigned and requires no wallet.

[Read the report](https://stakelens-billing.onrender.com/reports/liquidity-change/sample) · [Get free JSON](https://stakelens-billing.onrender.com/research/v1/public/liquidity-change/sample)

    curl -fsS 'https://stakelens-billing.onrender.com/research/v1/public/liquidity-change/sample'

For a current 10, 50 or 100 SOL comparison, inspect the [unpaid x402 offer](https://stakelens-billing.onrender.com/research/v1/public/liquidity-change?sizeSol=50). The signed report costs 0.05 USDC on Base or Solana. Require separate spending approval and verify the receipt. Historical simulations do not guarantee execution.

Run the [Node example](https://github.com/ER28-BIT/stakelens-mcp/blob/main/examples/liquidity-sample.mjs) from a checkout with `node examples/liquidity-sample.mjs`. Use the local MCP tool `get_liquidity_change_offer` with `{"sizeSol":50}` to check availability and terms for free.

## Monitor SOL liquidity for free

Use Node 24+ to compare consecutive half-hour SOL/USDC observations on Raydium and Orca. Run once without a wallet or payment.

    npx --yes stakelens-purchase-agent@1.0.1 --once

Omit `--once` for a 30-minute loop. Stop with Ctrl+C. The default 50 SOL watch checks for a 5 basis point change in modeled impact relative to a 1 SOL reference. A signal invites you to review an optional signed 24-hour comparison for 0.05 USDC. The report uses full and half position sizes. All results are historical simulations.

[Choose 10, 50 or 100 SOL](https://github.com/ER28-BIT/stakelens-mcp/blob/main/examples/watch.md) · [Buyer package and optional Base spending controls](https://www.npmjs.com/package/stakelens-purchase-agent)

[Run the buyer examples](examples/README.md) for free position previews, spending limits and signed report verification.

[Before you LP: use your existing payment agent](examples/README.md#before-you-lp-use-your-existing-payment-agent) for a free preview and optional 0.02 USDC exit report using compatible x402 payers, with Ponk and Solaris AI examples.
## Verify an existing paid report

[Inspect the offline receipt skill](skills/stakelens-receipt/SKILL.md) for Claude Code, Codex and Cursor. Install it separately from the free preview skill.

    npx skills add ER28-BIT/stakelens-mcp --skill stakelens-receipt


Compare Solana exit quotes for SOL, JitoSOL, JUP and BONK. Inspect a fixed USD 1,000 SOL sizing offer before deciding whether to pay. A sizing report is indicative and excludes execution costs.

## Install the Solana exit slippage skill

For compatible coding agents, inspect [the instructions and free preview script](skills/solana-exit-slippage/SKILL.md), then install from this repository:

```sh
npx skills add ER28-BIT/stakelens-mcp --skill solana-exit-slippage
```

Try asking “How deep is JitoSOL liquidity for a $40,000 exit? Use the free preview only and show the source and observation time.” The bundled preview uses no wallet. If a modeled percentage would change a decision, inspect the [0.02 USDC sample](https://stakelens-billing.onrender.com/research/v1/public/exit/sample). The sample is synthetic. A live paid request requires separate approval and a compatible x402 client.

[Inspect the x402scan listing](https://www.x402scan.com/server/9b85e2de-d71c-4994-a95a-03a89ad61692) · [Developer quickstart](https://stakelens.onrender.com/developers)

## Hosted MCP · Streamable HTTP

Connect to `https://stakelens-billing.onrender.com/mcp` without a wallet.

| Tool | Free result | Optional x402 research |
| --- | --- | --- |
| `estimate_exit_slippage` | Liquidity verdict, source and time | 0.02 USDC for a modeled slippage percentage, top-pool metrics and signed receipt |
| `get_position_sizing_offer` | Payment terms | 0.05 USDC for a timestamped $1,000 SOL sizing report and signed receipt |
| `get_liquidity_history` | SOL/USDC modeled size impact and coverage | Free |
| `get_liquidity_change_offer` | Check 10, 50 or 100 SOL | 0.05 USDC for a signed 24-hour comparison when eligible |
| `preview_tx_exit` | TX/USTX simulated proceeds and unfilled quantity | Free |

For a $40,000 JitoSOL position, call `estimate_exit_slippage` with:

```json
{"mint":"J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn","positionUsd":40000}
```

A free verdict compares position size to reserves. The paid estimate models one pool and excludes routing and fees. [Inspect a synthetic exit report](https://stakelens-billing.onrender.com/research/v1/public/exit/sample) before deciding. Use a separate x402 client with explicit spending approval and verify the live terms. Keep private keys and payment signatures out of MCP. No trade is placed.

The local server below has a separate tool set.

## SOL liquidity monitoring

Run `npx -y stakelens-mcp@1.0.2` with Node 22.18+ or connect over Streamable HTTP at https://stakelens-billing.onrender.com/mcp.
Call `get_liquidity_change_offer` with `{"sizeSol":50}` (10, 50 or 100). Checking is free. A qualifying 24-hour Raydium and Orca comparison costs 0.05 USDC on Solana or Base. Review fresh terms independently before any purchase. The tool never submits payment. Historical simulations cannot guarantee execution.

Run `node monitor-change.mjs 50 5` from this package for half-hourly checks of consecutive free observations. The second argument is the alert threshold in basis points. Add `--once` for a single check. The example only offers a manual checkout link. TX/USTX depth is available through the hosted preview_tx_exit tool.

## Local setup

Use Node 22.18+ and the [verified download instructions](https://stakelens.onrender.com/developers). Run npm test for the offline check. Configure your MCP client with command node and the absolute path to stakelens.mjs as its only argument. The server communicates over stdio. The published [npm package](https://www.npmjs.com/package/stakelens-mcp/v/1.0.2) runs with `npx -y stakelens-mcp@1.0.2`. Use `npx -y stakelens-mcp@1.0.2 --check` for a local test. [Official MCP Registry](https://registry.modelcontextprotocol.io/v0.1/servers?search=stakelens).

## Tools and costs

- list_research and preview_request describe scope and example requests.
- preview_decision and simulate_combined use synthetic inputs.
- compare_exit queries a public quote service and sends asset and position size.
- get_sol_sizing_offer fetches a free Solana mainnet challenge.
- redeem_sol_sizing can submit a real 0.05 USDC authorization. Disabled without STAKELENS_SIGNED_OFFER_FILE. Only configure this for an approved purchase. Keep wallet secrets and signed headers out of prompts. Retry only the same signed file and memo when reconciling an uncertain result.

The client does not hold a wallet. Keep payment access disabled for untrusted agents. The merchant receives the signed authorization, and a settlement exposes wallet and transaction information on Solana. Verify the receipt and check the transaction independently.

[Free synthetic example](https://stakelens-billing.onrender.com/research/v1/sample.json) · [Buyer evaluation](https://stakelens.onrender.com/developers#buyer) · [API](https://stakelens-billing.onrender.com/openapi.json)

## Quick start

Run the offline verification with Node 22.18 or newer.

```sh
npx -y stakelens-mcp@1.0.2 --check
```

Expect 18 checks and eight tools. For a source installation run `npm ci --ignore-scripts`, then `node cli.mjs --check`.

### Claude Desktop and Cursor

Merge this server entry into your MCP configuration.

```json
{"mcpServers":{"stakelens":{"command":"npx","args":["-y","stakelens-mcp@1.0.2"]}}}
```

### VS Code

Use this entry in .vscode/mcp.json.

```json
{"servers":{"stakelens":{"type":"stdio","command":"npx","args":["-y","stakelens-mcp@1.0.2"]}}}
```

### Try a read-only task

> Use list_research and get_sol_sizing_offer. Explain the price, network, scope and limitations. Stop before signing or redeeming a payment.

Run `node example.mjs` after installation for an SDK example that lists the tools without contacting a wallet. Never commit signed payment files. This repository contains the public client only. No hosted MCP URL or redistribution license is included.

## Independent buyer trial

[Compare outputs](https://stakelens.onrender.com/buyers). Run the free check and compare the result with your own SOL sizing workflow. Record time to first valid challenge, missing fields and whether you would pay for a second observation. A purchase is optional. Share only redacted feedback in Issues.

## Scheduled offline history

From this source checkout run npm ci. Save complete signed SOL sizing bundles (report and paymentReceipt) in a private inbox, renaming completed files to .json. Example hourly crontab with absolute paths to adjust locally

    12 * * * * /usr/bin/node /opt/stakelens-mcp/monitor.mjs /private/history.jsonl --inbox /private/inbox

This only imports existing files. It never requests or pays for reports. Repeated transactions are ignored. Invalid files abort the batch. After an interruption remove a leftover history.jsonl.lock only after checking no importer is running. Keep reports and history outside the repository.

### Run a free buyer session

From a source checkout with Node 22.18+ and npm ci completed, run `node trial.mjs`. The script starts the MCP server over stdio, lists tools and calls only get_sol_sizing_offer on the live service. It reports elapsed milliseconds and the last stage reached. A validated offer confirms terms only. No wallet, purchase or automatic feedback submission is involved.

[Share a redacted evaluation](https://github.com/ER28-BIT/stakelens-mcp/issues/new?template=buyer.yml). Report actual purchases separately from willingness to pay.
