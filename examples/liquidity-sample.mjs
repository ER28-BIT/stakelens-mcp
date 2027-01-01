// Node 22+. Reads only the free, unsigned example. No wallet or payment client.
const url = 'https://stakelens-billing.onrender.com/research/v1/public/liquidity-change/sample'
const res = await fetch(url, {redirect:'error', signal:AbortSignal.timeout(15000)})
if (res.status !== 200) throw Error('Sample unavailable, HTTP ' + res.status)
const {synthetic, report} = await res.json()
if (synthetic !== true || report?.product !== 'sol-usdc-liquidity-change-v1' ||
    report.sizeSol !== 50 || report.pair !== 'SOL/USDC' ||
    !Array.isArray(report.venues) || report.venues.length !== 2 ||
    !['Raydium','Orca'].every(name => report.venues.some(row => row.venue === name &&
      Number.isFinite(row.baseline?.impactBps) && Number.isFinite(row.current?.impactBps)))) {
  throw Error('Unexpected sample. Do not use as market data.')
}
console.log('Synthetic 50 SOL example only · modeled size impact in basis points')
for (const {venue,baseline,current} of report.venues) {
  console.log(venue, baseline.impactBps, '→', current.impactBps)
}
