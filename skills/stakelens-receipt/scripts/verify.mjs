import {readFileSync} from 'node:fs';
import {networks,check,verify} from './policy.mjs';
const [file,expectedMint,size,chain,buyer,memo]=process.argv.slice(2);
check(file && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(expectedMint) &&
  Number.isFinite(Number(size)) && Number(size)>0 && Object.hasOwn(networks,chain)
  && buyer && memo,'Expected file, mint, USD size, Solana or Base, payer and memo');
const bundle=JSON.parse(readFileSync(file,'utf8'));
const terms={...networks[chain],amount:'20000',extra:{memo}};
await verify(bundle,{terms,buyer,product:'exit',expectedMint,positionUsd:Number(size)});
console.log('Verified signed exit report. Check settlement separately.');
