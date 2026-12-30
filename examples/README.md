# Check liquidity before paying

Use Python 3.10+ or Node 22+ from this directory. The clients only request a free offer. Both accept a whole USD position size, Solana mint and USDC payment network. Base is a payment option for Solana research.

    python3 exit.py 40000 J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn Base
    npm install --ignore-scripts --no-save canonicalize@5.1.0
    node exit.mjs 1000 So11111111111111111111111111111111111111112 Solana

Read the observation time and limitations. Stop if the verdict is sufficient. The optional report adds estimated slippage, volume, turnover, buy pressure and a signed receipt. Pool reserves cannot guarantee execution.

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
