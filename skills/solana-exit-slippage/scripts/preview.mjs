// Free HTTP preview only. Native fetch has no wallet or x402 middleware.
const [mint,size]=process.argv.slice(2);
if(!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(mint??'')||
   !/^\d+(\.\d+)?$/.test(size??'')||Number(size)<0.01||Number(size)>1e9)
 throw Error('Expected a Solana mint and USD size between 0.01 and 1000000000');
const url=new URL('https://stakelens-billing.onrender.com/research/v1/public/exit');
url.search=new URLSearchParams({mint,positionUsd:size});
const headers=process.argv.includes('--evaluation')?{'X-StakeLens-Check':'evaluation'}:{};
const r=await fetch(url,{headers,redirect:'error',credentials:'omit',signal:AbortSignal.timeout(30000)});
if(r.status!==402||r.headers.get('x-payment-status')!=='not_charged')throw Error('Free preview unavailable: HTTP '+r.status);
const {preview,purchase}=await r.json();
if(preview?.mint!==mint||preview.positionUsd!==Number(size)||!['deep','adequate','thin','illiquid'].includes(preview.verdict)||
   !Number.isFinite(Date.parse(preview.asOf))||purchase?.priceUsdc!=='0.02'||purchase.url!==url.href)
 throw Error('Unexpected preview or offer. Stop before payment.');
const {verdict,asOf,credit,limitations}=preview;
console.log(JSON.stringify({mint,positionUsd:Number(size),verdict,asOf,credit,limitations,paid:false,
 optionalReport:{priceUsdc:'0.02',url:url.href,includes:'Modeled slippage percentage and signed research receipt'}},null,2));
