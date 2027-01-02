# Check liquidity before paying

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

Use Python 3.10+ or Node 22+ from this directory. The clients only request a free offer. Both accept a whole USD position size, Solana mint and USDC payment network. Base is a payment option for Solana research.

    python3 exit.py 40000 J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn Base
    npm install --ignore-scripts --no-save canonicalize@5.1.0
    node exit.mjs 1000 So11111111111111111111111111111111111111112 Solana

Read the observation time and limitations. Stop if the verdict is sufficient. The optional report adds estimated slippage, volume, turnover, buy pressure and a signed receipt. Pool reserves cannot guarantee execution.

## Before you LP: use your existing payment agent

Considering a Solana liquidity allocation? Preview the market first and, if a size-specific modeled exit impact would help your decision, obtain a **0.02 USDC** signed StakeLens research report. No separate StakeLens API key or subscription is required.

[Open the browser checkout for a $2,500 SOL example](https://stakelens-billing.onrender.com/checkout#asset=SOL&positionUsd=2500) · [Inspect an unpaid synthetic example](https://stakelens-billing.onrender.com/research/v1/public/exit/sample) · [Explore liquidity in Poolwave](https://poolwave.measuretwice.xyz/)

### Inspect the live offer without spending

From this examples directory, use the existing read-only client and choose **your** Solana mint and size:

    python3 exit.py 2500 So11111111111111111111111111111111111111112 Solana

For Base USDC payments, use `Base` for the final argument. The underlying research is on Solana on both payment networks. The client prints a free preview and validates the resource, network, USDC asset, recipient and expected price. The initial HTTP 402 is the payment challenge, not a failed purchase. A 402 offer does not guarantee usable data or a settled report.

### Ponk Payments agent

Ponk documents a user-authorized [Payments agent](https://ponk.exchange/docs/developers/agents-api) for paying an external x402 resource. A buyer who already has an enabled, funded Payments agent can propose the following body to its `POST /api/v1/pay` endpoint or use the equivalent [MCP `pay` tool](https://ponk.exchange/docs/developers) in their own authorized session.

```json
{
  "url": "https://stakelens-billing.onrender.com/research/v1/public/exit?mint=So11111111111111111111111111111111111111112&positionUsd=2500",
  "method": "GET",
  "label": "StakeLens exit estimate"
}
```

This is a **paid** operation if approved. Set your own payment mandate to the intended network, expected recipient (see `policy.mjs`), and a per-call ceiling of 0.02 USDC; stop if the payer cannot enforce those limits. Review the amount, recipient and fresh terms before authorizing. A pending approval is not a completed report. Use your own Ponk credentials only within your local authorized client; never share them with StakeLens. This calls the Payments agent, not the LP trading engine.

### Solaris AI Flow

The documented [x402 workflow node](https://flow.solarisai.io/docs/nodes/utility/x402) accepts external Solana mainnet USDC endpoints. Try a manual, research-only workflow using these fields:

| Field | Value |
|---|---|
| Node | x402 |
| HTTP Method | GET |
| Endpoint URL | Exact URL printed by the free client above |
| Max USDC per call | 0.02 |
| Response Name | stakeLensReport |

Use Solaris's URL reachability check first, review the live terms, then run a paid call only with your own funded wallet and explicit authorization. Do not add a swap or LP execution node. The operator can configure their next research request by changing the mint and position size.

### For other x402-enabled agents

```text
Review the free StakeLens preview for my Solana mint and USD position size. If useful, explain the optional signed exit estimate, exact URL and live price. Stop before paying unless I have approved a compatible x402 payment with a 0.02 USDC ceiling. Show the report's reference pool, observation time and limitations. Do not trade, withdraw or approve additional spending.
```

The public endpoint uses x402 v2 exact mainnet USDC; choose an existing compatible payer and verify fresh offer terms against `policy.mjs`. Keep receipt and actual order memo private. On ambiguous settlement, reconcile before retrying.

**Scope:** The report models market exit impact using a top-pool reserve approximation. The reference pool may differ from the selected LP, and the result is not an LP unwind, swap quote, route, fee estimate, or profit guarantee. Examples describe documented buyer capabilities and current StakeLens unpaid offers; no partnership or third-party end-to-end payment test is implied.

## AgentCash

Discover by task before purchasing: `agentcash search "Solana exit slippage by position size"`. Search results may vary by index. Inspect the [OpenAPI document](https://stakelens-billing.onrender.com/openapi.json), [free SOL/USDC history](https://stakelens-billing.onrender.com/research/v1/public/liquidity-history), or [synthetic exit report](https://stakelens-billing.onrender.com/research/v1/public/exit/sample). Search and inspection are not purchases.

With an existing configured wallet, set URL to the exact printed HTTPS url. Inspect without spending.

    agentcash check "$URL" --method GET

Only with explicit spending authorization, verify the new offer against the expected recipient, chain and USDC contract in policy.mjs. Set NETWORK to the intended network supported by your installed CLI. Confirm the flags with agentcash fetch --help. Stop if your client cannot enforce the limit. The following command can spend real funds.

    agentcash fetch "$URL" --method GET --payment-network "$NETWORK" --max-amount 0.02

Allow one call per approved order. The cap covers the research price. Reject additional fees or approvals. A fresh request can create a different memo. Preserve the actual paid request's memo and buyer address. Never issue a new authorization on timeout, a pending response or an unverifiable receipt. Reconcile first.

## Verify a saved report offline

For a browser purchase use [StakeLens checkout](https://stakelens-billing.onrender.com/checkout#asset=SOL&positionUsd=1000). Record the order memo shown before signing. Save the returned JSON containing report and paymentReceipt. Use the original wallet and memo from the purchase, including address capitalization.

    node exit.mjs 1000 So11111111111111111111111111111111111111112 Solana report.json "$BUYER" "$MEMO"

The verifier checks the pinned issuer’s Ed25519 signature, canonical report digest, product, mint, position, payer, recipient, chain, USDC amount and memo. A zero exit status confirms those checks. Verify the printed transaction separately on the corresponding chain. Keep receipts private.
