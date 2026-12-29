// Node 22+ · node monitor-change.mjs 50 5 [--once]
// Free checks only. No signing, wallet, or spending permission. Ctrl+C stops polling.
// First argument is SOL size. Second is the absolute alert threshold in basis points.
import {pathToFileURL} from 'node:url'
import {setTimeout as sleep} from 'node:timers/promises'
const origin='https://stakelens-billing.onrender.com'
const sizes=[10,50,100],step=1800000
export async function check(size=50,threshold=5,previous='',request=fetch,now=Date.now()){
 const index=sizes.indexOf(size)
 if(index<0||!Number.isFinite(threshold)||threshold<0)throw Error('Choose 10, 50 or 100 SOL and a nonnegative basis-point threshold')
 const get=path=>request(origin+'/research/v1/public/'+path,{redirect:'error',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(15000)})
 const r=await get('liquidity-history')
 if(!r.ok)throw Error('History unavailable')
 const h=await r.json()
 if(h.version!=='stakelens-public-liquidity-history-v1'||h.market!=='SOL/USDC'||!h.observedOnly||
  JSON.stringify(h.sizesSol)!==JSON.stringify(sizes)||h.collectorStatus!=='available'||h.freshness!=='recent')return {state:'no fresh history'}
 const [a,b]=h.points.slice().sort((x,y)=>Date.parse(y.at)-Date.parse(x.at))
 const at=Date.parse(a?.at),prior=Date.parse(b?.at)
 if(!(at<=now&&now-at<=2400000&&Math.floor(at/step)-Math.floor(prior/step)===1))return {state:'gap or stale history'}
 if(previous===a.at)return {state:'unchanged'}
 const deltaBps={}
 for(const v of ['raydium','orca']){
  const x=a.impactBps[v][index],y=b.impactBps[v][index]
  if(![x,y].every(Number.isFinite))throw Error('Invalid observation')
  deltaBps[v]=Number((x-y).toFixed(5))
 }
 const result={sizeSol:size,at:a.at,previousAt:b.at,deltaBps}
 if(!Object.values(deltaBps).some(x=>Math.abs(x)>=threshold))return {...result,state:'below threshold'}
 // Free history compares with 1 SOL. The separate paid report compares full and half sizes over 24h.
 const path='liquidity-change?sizeSol='+size,response=await get(path)
 if(response.headers.get('x-payment-status')!=='not_charged')throw Error('Unexpected payment state')
 const body=await response.json()
 if(response.status===200&&body.available===false)return {...result,state:'waiting',reason:body.reason}
 if(response.status!==402||!body.available||body.sizeSol!==size)throw Error('Unexpected offer')
 const terms=JSON.parse(Buffer.from(response.headers.get('payment-required'),'base64').toString())
 if(terms.resource.url!==origin+'/research/v1/public/'+path||!terms.accepts.length||
   !terms.accepts.every(t=>t.scheme==='exact'&&t.amount==='50000'))throw Error('Unexpected terms')
 return {...result,state:'review available',priceUsdc:'0.05',checkout:origin+'/checkout#product=change&sizeSol='+size}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const args=process.argv.slice(2).filter(x=>x!=='--once')
 let last=''
 do{
  try{
   const row=await check(Number(args[0]??50),Number(args[1]??5),last)
   console.log(JSON.stringify(row))
   if(row.at&&row.state!=='waiting')last=row.at
  }catch(e){console.error(e.message);if(process.argv.includes('--once'))process.exitCode=1}
  if(process.argv.includes('--once'))break
  await sleep(step)
 }while(true)
}
