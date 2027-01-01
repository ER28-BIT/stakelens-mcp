# Monitor this position

[Try the free 50 SOL sample](https://stakelens-billing.onrender.com/reports/liquidity-change/sample) or [test the JSON parser](liquidity-sample.mjs) first. Compare each venue’s `baseline.impactBps` and `current.impactBps`. A change in which pool has less modeled impact is one reason to review a fresh report. Sample values are fictional.

Select your watch size below. This checks both Raydium and Orca for SOL/USDC. No wallet, key or payment is used. Run in a new folder with Node 24+.

    npm install --ignore-scripts stakelens-purchase-agent@1.0.1
    curl -fsSLo watch.mjs https://raw.githubusercontent.com/ER28-BIT/stakelens-mcp/main/examples/watch.mjs

Inspect [watch.mjs](watch.mjs) before running. The first number is SOL and the second is the trigger in basis points. Choose one command. Stop with Ctrl+C.

## 10 SOL

    node watch.mjs 10 5

## 50 SOL

    node watch.mjs 50 5

## 100 SOL

    node watch.mjs 100 5

## Check once

    node watch.mjs 50 0 --once

Zero requests free terms even in quiet markets. Each loop checks every 30 minutes. Missing, stale or nonconsecutive observations suppress the signal. A fresh change on either venue meeting the trigger returns a checkout link when eligible. Opening checkout lets you inspect terms. Payment requires separate approval.

The free signal measures changes in modeled size impact against a 1 SOL reference between observations. The optional signed 0.05 USDC report compares full and half sizes now and 24 hours ago. No trade occurs. See the [package](https://www.npmjs.com/package/stakelens-purchase-agent) for separate unattended Base buyer instructions. Never paste a wallet key into chat or this example.
