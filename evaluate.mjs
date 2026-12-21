import assert from 'node:assert/strict'
import {challenge,redeem} from './stakelens.mjs'
import {origin,resource} from './public.mjs'
const request=(url,opts)=>fetch(url,{...opts,headers:{...opts.headers,'X-StakeLens-Check':'evaluation'}})
const args=process.argv.slice(2)
const at=new Date().toISOString()
try{
 if(!args.length){
  const res=await request(origin+'/.well-known/x402.json',{redirect:'error',signal:AbortSignal.timeout(60000)})
  assert.ok(res.ok && (await res.json()).resources.includes(resource))
  const offer=await challenge(request)
  assert.ok(!offer.isError)
  console.log(JSON.stringify({at,discovery:true,status:402,price:'0.05 USDC',...offer.structuredContent}))
 }else{
  assert.ok(args.length===2&&args[0]==='--redeem'&&/^[A-Za-z0-9_-]{22}$/.test(args[1]))
  let original
  const pinned=(url,opts)=>{
   original??=opts.headers['PAYMENT-SIGNATURE']
   assert.equal(opts.headers['PAYMENT-SIGNATURE'],original)
   return request(url,opts)
  }
  const pay=()=>redeem({memo:args[1]},pinned)
  const first=await pay()
  assert.ok(!first.isError)
  assert.deepEqual(await pay(),first)
  console.log(JSON.stringify({at,paid:true,issuerVerified:true,replay:true,transaction:first.structuredContent.paymentReceipt.payload.transaction}))
 }
}catch{
 console.error(JSON.stringify({at,error:args.length?'Check authorization and reconcile original payment before retrying':'Catalog or offer unavailable or invalid. No payment sent.'}))
 process.exitCode=1
}
