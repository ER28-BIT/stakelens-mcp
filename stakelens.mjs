import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js'
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js'
import {z} from 'zod'
import {simulate,cases} from './combined.mjs'
import {preview,reportSchema,scenarios,unavailable} from './decision.mjs'
import {createHash,randomUUID} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import canonicalize from 'canonicalize'
import catalog from './directory.json' with {type:'json'}

const identity={name:'stakelens',version:'1.0.2'}
const token=z.enum(['SOL','JitoSOL','JUP','BONK'])
class AgentServer extends McpServer {
 createToolError(message){
  return /Invalid arguments for tool/.test(message)
   ?failure('INVALID_ARGUMENT','Check the tool input schema.')
   :failure('TOOL_ERROR','Tool unavailable. Check the tool name and local installation.')
 }
}
const server=new AgentServer(identity)
const result=data=>({content:[{type:'text',text:JSON.stringify(data)}],structuredContent:data})
const failure=(...args)=>({isError:true,...result({requestId:randomUUID(),...unavailable(...args)})})
const readOnly={readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false}
const {examples,...directory}=catalog
import {product,terms,resource,issuer,mint as solMint} from './public.mjs'
import {createPublicKey,verify} from 'node:crypto'
import {readFile} from 'node:fs/promises'

function validateOffer(p){
 assert.equal(p.x402Version,2)
 assert.equal(p.resource.url,resource)
 const a=p.accepted
 for(const [key,value] of Object.entries(terms))assert.equal(a[key],value)
 assert.match(a.extra.memo,/^[A-Za-z0-9_-]{22}$/)
 assert.match(a.extra.feePayer,/^[1-9A-HJ-NP-Za-km-z]{32,44}$/)
 assert.deepEqual(Object.keys(a.extra).sort(),['feePayer','memo'])
}
const options=()=>({redirect:'error',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(60000)})
export async function challenge(request=fetch){
 try{
  const response=await request(resource,options())
  if(response.status!==402)return failure('OFFER_UNAVAILABLE','Expected HTTP 402, received '+response.status+'.',response.status>=429)
  const challenge=JSON.parse(Buffer.from(response.headers.get('payment-required'),'base64').toString())
  assert.equal(challenge.accepts.length,1)
  validateOffer({...challenge,accepted:challenge.accepts[0]})
  return result({paid:false,requiresWallet:true,challenge})
 }catch{return failure('INVALID_OFFER','No validated mainnet challenge. Nothing signed or sent.')}
}
server.registerTool('get_sol_sizing_offer',{
 description:'Fetch a fresh, unpaid 0.05 USDC mainnet challenge for USD 1,000 indicative SOL sizing. No purchase.',
 inputSchema:z.strictObject({}),annotations:{...readOnly,openWorldHint:true}
},async()=>challenge())
export async function redeem({memo},request=fetch){
 let sent=false
 try{
  // The operator supplies one pre-signed payment outside the model context.
  const file=process.env.STAKELENS_SIGNED_OFFER_FILE
  if(!file)return failure('SIGNATURE_REQUIRED','Configure a local wallet-signed x402 header file. Never paste it into chat.')
  const header=(await readFile(file,'utf8')).trim()
  assert.ok(header.length<=12000&&/^[a-zA-Z0-9+/]+=*$/.test(header))
  const payment=JSON.parse(Buffer.from(header,'base64').toString())
  validateOffer(payment)
  assert.equal(payment.accepted.extra.memo,memo)
  assert.ok(payment.payload.transaction)
  sent=true
  const response=await request(resource,{...options(),headers:{'PAYMENT-SIGNATURE':header}})
  if(response.status!==200)throw Error()
  const settlement=JSON.parse(Buffer.from(response.headers.get('payment-response'),'base64').toString())
  const {report,paymentReceipt}=await response.json()
  const {payload,signature}=paymentReceipt
  const key=createPublicKey({key:Buffer.from(issuer,'base64'),type:'spki',format:'der'})
  assert.ok(verify(null,Buffer.from(canonicalize(payload)),key,Buffer.from(signature,'base64')))
  for(const k of ['amount','payTo','network','asset'])assert.equal(payload[k],terms[k])
  assert.equal(payload.version,'stakelens-mainnet-sizing-v1')
  assert.equal(payload.memo,memo)
  assert.equal(settlement.success,true)
  assert.equal(settlement.network,terms.network)
  assert.equal(payload.transaction,settlement.transaction)
  assert.equal(payload.payer,settlement.payer)
  assert.equal(report.product,'cg-reference-sizing-v1')
  assert.equal(report.mint,solMint)
  assert.equal(report.referenceUsd,1000)
  assert.equal(payload.reportDigest,createHash('sha256').update(canonicalize(report)).digest('hex'))
  return result({paid:true,issuerVerified:true,report,paymentReceipt})
 }catch{
  if(!sent)return failure('INVALID_AUTHORIZATION','Check the local payment file and memo. No request sent.')
  return {isError:true,...result({code:'RECONCILE',paid:null,retryable:false,detail:'Payment status uncertain. Keep the original signed file and memo. Retry only that authorization.'})}
 }
}
server.registerTool('redeem_sol_sizing',{
 description:'Submit an operator-approved signed 0.05 USDC payment from the configured local file. May spend real funds. Retry only with the same memo and file.',
 inputSchema:z.strictObject({memo:z.string().regex(/^[A-Za-z0-9_-]{22}$/)}),
 annotations:{readOnlyHint:false,destructiveHint:true,idempotentHint:true,openWorldHint:true}
},args=>redeem(args))
const changeUrl='https://stakelens-billing.onrender.com/research/v1/public/liquidity-change'
server.registerTool('get_liquidity_change_offer',{
 description:'Check SOL/USDC liquidity change over 24h on Raydium and Orca. Free availability or unpaid 0.05 USDC offer. No wallet or payment.',
 inputSchema:{sizeSol:z.union([z.literal(10),z.literal(50),z.literal(100)])},
 annotations:{...readOnly,openWorldHint:true}
},async({sizeSol})=>{
 const url=changeUrl+'?sizeSol='+sizeSol
 try{
  const response=await fetch(url,{credentials:'omit',redirect:'error',signal:AbortSignal.timeout(15000)})
  assert.equal(response.headers.get('x-payment-status'),'not_charged')
  const body=await response.json()
  if(response.status===200&&body.available===false)return result({paid:false,available:false,url,reason:body.reason})
  assert.equal(response.status,402)
  assert.equal(body.sizeSol,sizeSol)
  assert.equal(body.available,true)
  const offer=JSON.parse(Buffer.from(response.headers.get('payment-required'),'base64').toString())
  assert.equal(offer.x402Version,2)
  assert.equal(offer.resource.url,url)
  assert.ok(offer.accepts.length&&offer.accepts.every(a=>a.scheme==='exact'&&a.amount==='50000'))
  return result({paid:false,available:true,sizeSol,url,method:'GET',priceUsdc:'0.05',terms:offer,coverage:body.coverage,asOf:body.asOf})
 }catch{return {isError:true,...result({paid:false,available:false,reason:'offer_unavailable'})}}
})
server.registerTool('list_research',{
 description:'List the live mainnet SOL sizing service and separate devnet preview products offline. No purchases.',
 inputSchema:z.strictObject({}),annotations:readOnly
},async()=>result({mainnet:true,publicPaidResources:[product,{resource:changeUrl+'?sizeSol=50',sizesSol:[10,50,100],priceUsdc:'0.05',method:'GET'}],devnet:directory}))
server.registerTool('preview_request',{
 description:'Inspect a fixed unsigned devnet example. Does not contact a wallet, issue a mint or authorize a purchase.',
 inputSchema:z.strictObject({symbol:token,product:z.enum(['research','depth','cnft','gap','history'])}),
 annotations:readOnly
},async({symbol,product})=>{
 const item=examples.find(e=>e.symbol===symbol&&e.product===product)
 return item?result(item):failure('UNSUPPORTED_PRODUCT','The cNFT preview supports SOL and JitoSOL only.')
})
server.registerTool('preview_decision',{
 description:'Offline synthetic SOL $10,000 decision. Expired, unsigned, no charge or execution.',
 inputSchema:z.strictObject({scenario:z.enum(scenarios).default('stable')}),
 outputSchema:reportSchema,annotations:readOnly
},async({scenario})=>result(preview(scenario)))
server.registerTool('simulate_combined',{
 description:'Offline SOL/USDC constant-product model. Compare equal splits in both orders. Synthetic only. Outputs in micro-USDC.',
 inputSchema:z.strictObject({scenario:z.enum(cases),positionSol:z.int().min(1).max(1000).default(100),
  slippageBps:z.int().min(0).max(500).default(50)}),annotations:readOnly
},async({scenario,positionSol,slippageBps})=>result(simulate(scenario,positionSol,slippageBps)))
server.registerTool('compare_exit',{
 description:'Request one free public Raydium and Jupiter exit estimate. Respect the shared quota. No payment or trade.',
 inputSchema:z.strictObject({symbol:token,positionUsd:z.number().int().min(1).max(1000000)}),
 annotations:{...readOnly,openWorldHint:true}
},async args=>compare(args))
export async function compare({symbol,positionUsd},fetcher=fetch){

 const mint=directory.mints[symbol]
 const url=new URL('https://stakelens.onrender.com/assessment')
 url.search=new URLSearchParams({mint,positionUsd:String(positionUsd),compare:'jupiter'})
 try{
  const response=await fetcher(url,{signal:AbortSignal.timeout(45000),redirect:'error',credentials:'omit',cache:'no-store'})
  if(response.status===402)return failure('PAYMENT_REQUIRED','Payment requested. Stopped without signing or retrying.')
  if(response.status===429){
   const retry=response.headers.get('retry-after')
   return failure('RATE_LIMITED','Shared limit reached.',true,/^\d{1,8}$/.test(retry)?Number(retry):null)
  }
  if(response.status===503){
   const problem=await response.json().catch(()=>null)
   if(problem?.code==='reference_price_rejected')
    return failure('REFERENCE_REJECTED','Reference validation failed. Wait for fresh observations.',true)
  }
  if(!response.ok)return failure('HTTP_ERROR','No validated estimate. HTTP '+response.status,response.status>=500)
  const {report:r,receipt}=await response.json()
  const now=Date.now(),j=r.comparison,q=r.quote.inputs
  if(![j.timestamp,r.quoteTimestamp].every(t=>typeof t==='string'&&now-Date.parse(t)<60000&&Date.parse(t)<=now+5000))
   return failure('STALE_QUOTES','Timestamp outside freshness window.',true)
  if(receipt.canonicalization!=='RFC 8785'||receipt.algorithm!=='SHA-256'||
    createHash('sha256').update(canonicalize(r)).digest('hex')!==receipt.digest)
   return failure('DIGEST_MISMATCH','Receipt verification failed.')
  const usdc='EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
  if(r.tokenMint!==mint||r.positionUsd!==positionUsd||r.market.asset.symbol!==symbol||!r.market.reference||
    !r.quote.source.startsWith('Raydium')||!j.source.startsWith('Jupiter')||
    q.inputMint!==mint||j.inputMint!==mint||j.outputMint!==usdc||q.outputMint!==usdc||
    !/^[1-9]\d*$/.test(q.inputAmountAtomic)||j.inputAmountAtomic!==q.inputAmountAtomic||
    ![r.estimatedProceedsUsd,j.proceedsUsdc].every(n=>Number.isFinite(n)&&n>0)||
    !r.disclosures?.usage||!r.disclosures.attribution?.length)
   return failure('INVALID_QUOTES','Incomplete or inconsistent comparison.')
  return result({paid:false,signed:false,digestMatched:true,report:r,receipt})
 }catch(error){
  if(error.name==='TimeoutError')return failure('TIMEOUT','Comparison timed out.',true)
  if(error.cause||error.message==='fetch failed')return failure('NETWORK_ERROR','Could not reach service.',true)
  return failure('INVALID_RESPONSE','Response did not match the comparison contract.')
 }
}

async function check(live){
 const client=new Client({name:'stakelens-check',version:'1.0.2'})
 const env={}
 for(const key of ['NODE_USE_ENV_PROXY','HTTPS_PROXY','NO_PROXY','NODE_EXTRA_CA_CERTS']){
  if(live&&process.env[key])env[key]=process.env[key]
 }
 const transport=new StdioClientTransport({env,command:process.execPath,args:[fileURLToPath(import.meta.url)]})
 try{
  await client.connect(transport)
  const names=(await client.listTools()).tools.map(t=>t.name).sort()
  assert.deepEqual(names,['compare_exit','get_liquidity_change_offer','get_sol_sizing_offer','list_research','preview_decision','preview_request','redeem_sol_sizing','simulate_combined'])
  const call=(name,args={})=>client.callTool({name,arguments:args})
  const catalogResult=(await call('list_research')).structuredContent
  assert.equal(catalogResult.publicPaidResources[0].resource,resource)
  const unsigned=await call('redeem_sol_sizing',{memo:'a'.repeat(22)})
  assert.equal(unsigned.structuredContent.code,'SIGNATURE_REQUIRED')
  const list=catalogResult.devnet
  assert.equal(list.mainnet,false)
  assert.equal(list.products.length,5)
  let checked=0
  for(const p of list.products)for(const symbol of p.assets){
   const {structuredContent:d}=await call('preview_request',{symbol,product:p.id})
   assert.equal(d.authorized,false)
   assert.equal(d.mint,list.mints[symbol])
   assert.equal(d.network,'solana:EtWTRABZaYq6iMfeYKouRu166VU2xqa1')
   assert.equal(d.requests.reduce((n,r)=>n+Number(r.amount),0),p.total)
   checked++
  }
  assert.equal(checked,18)
  assert.ok((await call('preview_request',{symbol:'BONK',product:'cnft'})).isError)
  assert.ok((await call('compare_exit',{symbol:'SOL',positionUsd:-1})).isError)
  for(const scenario of scenarios){
   const sample=await call('preview_decision',{scenario})
   assert.deepEqual(sample.structuredContent,preview(scenario))
  }
  for(const scenario of cases){
   const sample=await call('simulate_combined',{scenario})
   assert.deepEqual(sample.structuredContent,simulate(scenario))
  }
  assert.equal((await call('simulate_combined',{scenario:'thin',positionSol:-1})).structuredContent.code,'INVALID_ARGUMENT')
  const bad=await call('compare_exit',{symbol:'UNKNOWN',positionUsd:1000})
  assert.equal(bad.structuredContent.code,'INVALID_ARGUMENT')
  assert.deepEqual(JSON.parse(bad.content[0].text),bad.structuredContent)
  const status={simulations:cases.length,scenarios:scenarios.length,tools:names,checked,paid:false}
  if(live){
   const response=await call('compare_exit',{symbol:token.parse(process.argv[3]||'SOL'),positionUsd:1000})
   if(response.isError)throw Error(response.content[0].text)
   status.digestMatched=response.structuredContent.digestMatched
   status.quoteTime=response.structuredContent.report.quoteTimestamp
  }
  console.log(JSON.stringify(status))
 }finally{await client.close()}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
if(process.argv.length===2)await server.connect(new StdioServerTransport())
else if((process.argv.length===3&&process.argv[2]==='--check')||(process.argv.length<=4&&process.argv[2]==='--live'))await check(process.argv[2]==='--live')
else throw Error('Run without flags for stdio, --check for offline testing or --live for one free comparison.')
}
