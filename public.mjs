// Static product identity shared by the billing service and local MCP client.
// Each live challenge supplies its own memo and facilitator fee payer.
export const mint='So11111111111111111111111111111111111111112'
export const origin='https://stakelens-billing.onrender.com'
export const path='/research/v1/public/sizing'
export const resource=origin+path+'?mint='+mint
export const description='Convert USD 1,000 to an indicative SOL position size using a recent CoinGecko price. Verify the timestamp and signed research receipt. Solana mainnet, 0.05 USDC. Excludes execution and fees.'
export const terms={scheme:'exact',network:'solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp',asset:'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',amount:'50000',payTo:'FxoHpMZWQcimAMqvepa8JXfEig3xaGcWcuWPuFWm77vt',maxTimeoutSeconds:60}
export const issuer='MCowBQYDK2VwAyEAdju6LgZtbcfyuQXXaRKoK1NQff32CgsZTd/EUQkMqqc='
const field={type:'string',enum:[mint],description:'Wrapped SOL mint identifying the SOL reference asset'}
const input={type:'http',method:'GET',queryParams:{mint}}
const output={type:'json',example:{report:{product:'cg-reference-sizing-v1',mint,symbol:'SOL',referenceUsd:1000,estimatedUnits:10,observedAt:'2026-01-01T00:00:00.000Z',credit:'Data provided by CoinGecko https://www.coingecko.com',scope:'Illustrative sizing only'},paymentReceipt:{payload:{version:'stakelens-mainnet-sizing-v1',network:terms.network,asset:terms.asset,amount:terms.amount,payTo:terms.payTo,payer:'example-only',transaction:'example-only',memo:'example-only',reportDigest:'example-only',issuedAt:'2026-01-01T00:00:01.000Z'},signature:'example-only'}}}
export const identity={name:'StakeLens SOL reference sizing',tags:['solana','position-sizing','market-data','research']}
const receiptFields={
 version:'Receipt format',network:'CAIP-2 settlement network',asset:'USDC mint',amount:'Atomic USDC amount',
 payTo:'Merchant wallet',payer:'Buyer wallet',transaction:'Solana transaction signature',memo:'Offer identifier',
 reportDigest:'SHA-256 of canonical report JSON',issuedAt:'Receipt issuance time in UTC'
}
const fields=(labels)=>Object.fromEntries(Object.entries(labels).map(([k,description])=>[k,{type:'string',description}]))
const object=properties=>({type:'object',properties,required:Object.keys(properties)})
const responseSchema=object({
 report:object({...fields({product:'Product identifier',mint:'SOL mint',symbol:'Asset ticker',observedAt:'CoinGecko observation time in UTC',credit:'Source attribution',scope:'Usage limitations'}),
 referenceUsd:{type:'number',const:1000,description:'Fixed USD position size'},
 estimatedUnits:{type:'number',exclusiveMinimum:0,description:'Indicative SOL units for the reference position'}}),
 paymentReceipt:object({payload:object(fields(receiptFields)),signature:{type:'string',description:'Base64 Ed25519 signature over the canonical payload'}})
})
const sample={synthetic:true,paid:false,report:output.example.report,receiptIncluded:false,
 method:'Divide USD 1,000 by an illustrative USD 100 per SOL. Live orders include a signed receipt.',
 buyerGuide:'https://stakelens.onrender.com/developers#buyer'}
export const extensions={bazaar:{info:{input,output},schema:{
 $schema:'https://json-schema.org/draft/2020-12/schema',type:'object',required:['input'],
 properties:{
  input:{type:'object',required:['type','method','queryParams'],properties:{
    type:{const:'http'},method:{const:'GET'},queryParams:{type:'object',properties:{mint:field},required:['mint'],additionalProperties:false}}},
  output:{type:'object',properties:{type:{const:'json'},example:responseSchema},required:['type']}
 }
}}}
export const product={...identity,resource,method:'GET',description,mimeType:'application/json',type:'http',x402Version:2,accepts:[terms],extensions,issuerSpki:issuer}
const spec={openapi:'3.1.0',info:{title:product.name,version:'1.1.0',contact:{url:sample.buyerGuide},description},servers:[{url:origin}],
 paths:{[path]:{get:{operationId:'getSolReferenceSizing',summary:product.name,tags:identity.tags,description,
 parameters:[{name:'mint',in:'query',required:true,schema:field,example:mint}],
 'x-payment-info':{protocols:['x402'],pricingMode:'fixed',price:'0.05',currency:'USDC'},'x-x402':{x402Version:2,accepts:[terms],extensions},
 responses:{200:{description:'Paid report with signed receipt',content:{'application/json':{schema:responseSchema}}},
 402:{description:'Read PAYMENT-REQUIRED for a fresh offer'},409:{description:'Pending reconciliation. Retry identical authorization only.'},503:{description:'Unavailable'}}}}}}
export const documents=new Map([
 ['/research/v1/sample.json',sample],
 ['/openapi.json',spec],['/research/v1/bazaar.json',product],
 ['/.well-known/x402.json',{version:1,resources:[resource],name:'StakeLens',description}],
 ['/.well-known/x402',{version:1,resources:[resource]}],
 ['/.well-known/api-catalog',{linkset:[{anchor:resource,'service-desc':[{href:origin+'/openapi.json',type:'application/json'}],'service-doc':[{href:origin+'/llms.txt',type:'text/plain'}]}]}],
 ['/llms.txt','# StakeLens\n\n'+description+'\n\nGET '+resource+'\n\nUse a fresh x402 v2 challenge. Solana mainnet only. Retry identical signed authorizations after ambiguous responses. Never share keys.\n\n- [Free synthetic sample]('+origin+'/research/v1/sample.json)\n- [OpenAPI]('+origin+'/openapi.json)\n- [Local MCP](https://stakelens.onrender.com/developers)\n'],
 ['/',{name:'StakeLens',discovery:origin+'/.well-known/x402.json',openapi:origin+'/openapi.json',mcp:'https://stakelens.onrender.com/developers',resources:[resource]}]
])
