import canonicalize from 'canonicalize';
export const origin='https://stakelens-billing.onrender.com';
export const mint='So11111111111111111111111111111111111111112';
export const paths=Object.fromEntries(['exit','sizing'].map(p=>[p,'/research/v1/public/'+p+'?mint='+mint]));
export const networks={
  Solana:{network:'solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp',asset:'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',payTo:'FxoHpMZWQcimAMqvepa8JXfEig3xaGcWcuWPuFWm77vt'},
  Base:{network:'eip155:8453',asset:'0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',payTo:'0x9b2c344bD53CA299955Eb5D70845d76492D0E709'}
};
export function check(ok,message='Verification failed'){if(!ok)throw Error(message)}
export function validate(offer,chain,product,path=paths[product]){
  const pin=networks[chain];
  const t=offer.accepts.find(a=>a.network===pin.network);
  check(offer.x402Version===2 && offer.resource.url===origin+path &&
    t?.scheme==='exact' && t.asset===pin.asset && t.payTo===pin.payTo &&
    t.amount===(product==='exit'?'20000':'50000') && t.maxTimeoutSeconds===60 &&
    /^[\w-]{22}$/.test(t.extra.memo) && (chain==='Base'?
      t.extra.name==='USD Coin'&&t.extra.version==='2':
      t.extra.feePayer==='BENrLoUbndxoNMUS5JXApGMtNykLjFXXixMtpDwDR9SP'),'Unexpected terms. Signing blocked.');
  return {...pin,amount:t.amount,scheme:'exact',maxTimeoutSeconds:60,extra:chain==='Base'?
    {memo:t.extra.memo,name:'USD Coin',version:'2'}:{memo:t.extra.memo,feePayer:t.extra.feePayer}};
}
const utf=s=>new TextEncoder().encode(s);
const decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
// Existing StakeLens pilot pin. Fail closed if the public issuer differs.
const issuer='MCowBQYDK2VwAyEAdju6LgZtbcfyuQXXaRKoK1NQff32CgsZTd/EUQkMqqc=';
export async function verify(bundle,{terms:t,buyer,product,expectedMint=mint,positionUsd=1000},key=issuer){
  const {report,paymentReceipt:{payload:p,signature}}=bundle;
  const pub=await crypto.subtle.importKey('spki',decode(key),'Ed25519',false,['verify']);
  const hash=await crypto.subtle.digest('SHA-256',utf(canonicalize(report)));
  const digest=Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('');
  check(await crypto.subtle.verify('Ed25519',pub,decode(signature),utf(canonicalize(p))) &&
    p.reportDigest===digest && p.network===t.network && p.asset===t.asset && p.amount===t.amount &&
    p.payer===buyer && p.payTo===t.payTo && p.memo===t.extra.memo && p.transaction &&
    p.version==='stakelens-mainnet-'+product+'-v1' && report.mint===expectedMint &&
    (product==='exit'?report.product==='anymint-exit-basic-v1' && p.mint===expectedMint &&
      p.positionUsd===positionUsd && report.exit.positionUsd===positionUsd:report.product==='cg-reference-sizing-v1'),
    'Receipt or issuer mismatch');
}
