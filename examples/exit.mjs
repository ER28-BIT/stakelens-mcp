import {origin,mint,validate,check,verify,networks} from './policy.mjs';
import {readFileSync} from 'node:fs';
const [size='1000',token=mint,chain='Solana',file,buyer,memo]=process.argv.slice(2);
check(/^[1-9]\d{0,7}$/.test(size)&&/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(token)&&Object.hasOwn(networks,chain),'Invalid position, mint or chain');
const path='/research/v1/public/exit?mint='+token+'&positionUsd='+size;
if(file){
  check(buyer&&memo,'Provide the expected wallet and order memo');
  const bundle=JSON.parse(readFileSync(file,'utf8'));
  const terms={...networks[chain],amount:'20000',extra:{memo}};
  await verify(bundle,{terms,buyer,product:'exit',expectedMint:token,positionUsd:Number(size)});
  console.log('Verified receipt and report',bundle.paymentReceipt.payload.transaction);
}else{
  const r=await fetch(origin+path,{redirect:'error',signal:AbortSignal.timeout(30000),
    headers:process.env.STAKELENS_EVALUATION==='1'?{'X-StakeLens-Check':'evaluation'}:{}});
  check(r.status===402&&r.headers.get('x-payment-status')==='not_charged','No unpaid offer, HTTP '+r.status);
  const terms=validate(JSON.parse(atob(r.headers.get('payment-required'))),chain,'exit',path);
  const {preview}=await r.json();
  check(preview.mint===token&&preview.positionUsd===Number(size));
  console.log(JSON.stringify({preview,url:origin+path,terms,spent:0},null,2));
}
