// Offline, synthetic constant-product pools. No provider calls or transactions.
// All amounts use atomic units: lamports in, micro-USDC out.
const scale=10000n, fee=20_000, price=200_000, reserve=1_000_000
export const cases=['disjoint','overlap','shared','thin']
const label={status:'synthetic',model:'constant-product-v1',executable:false,paid:false,chargeMicroUsdc:0}
const pool=sol=>({x:BigInt(sol)*10n**9n,y:BigInt(sol)*60_000_000n,feeBps:25n})
function swap(p,amount){
 const effective=amount*(scale-p.feeBps)
 const out=p.y*effective/(p.x*scale+effective)
 p.x+=amount
 p.y-=out
 return Number(out)
}
function execute(state,route,input){
 // Each entry is a parallel SOL/USDC allocation within one leg.
 let remaining=input, total=0
 const fills=route.map(([id,bps],i)=>{
  const amount=i===route.length-1?remaining:input*BigInt(bps)/scale
  remaining-=amount
  const output=swap(state[id],amount)
  total+=output
  return {pool:id,inputLamports:String(amount),output}
 })
 return {fills,output:total,net:total-fee}
}
export function simulate(scenario='overlap',positionSol=100,slippageBps=50){
 if(!cases.includes(scenario)||!Number.isInteger(positionSol)||positionSol<1||positionSol>1000||
   !Number.isInteger(slippageBps)||slippageBps<0||slippageBps>500)throw RangeError('Invalid simulation request')
 const liquidity=scenario==='thin'?3000:20000
 const pools={A:pool(liquidity),B:pool(liquidity)}
 const routes={direct:[['A',10000]],aggregate:scenario==='disjoint'?[['B',10000]]:
   scenario==='shared'?[['A',10000]]:[['A',5000],['B',5000]]}
 const input=BigInt(positionSol)*10n**9n
 const quote=(key,amount)=>execute(structuredClone(pools),routes[key],amount)
 const keys=['direct','aggregate']
 const quotes=Object.fromEntries(keys.map(k=>[k,{full:quote(k,input),half:quote(k,input/2n)}]))
 const single=Math.max(...keys.map(k=>quotes[k].full.net))
 const independentNet=quotes.direct.half.net+quotes.aggregate.half.net
 const sharedPools=routes.aggregate.map(([id])=>id).filter(id=>routes.direct.some(([x])=>id===x))
 const orders=[keys,[...keys].reverse()].map(order=>{
  const state=structuredClone(pools)
  const legs=order.map(provider=>{
   const minOutput=Number(BigInt(quotes[provider].half.output)*BigInt(10000-slippageBps)/scale)
   const fill=execute(state,routes[provider],input/2n)
   return {provider,...fill,minOutput,passes:fill.output>=minOutput}
  })
  const complete=legs.every(l=>l.passes)
  const net=complete?legs[0].net+legs[1].net:null
  return {order,legs,complete,net,impact:complete?independentNet-net:null}
 })
 const worstNet=orders.every(o=>o.complete)?Math.min(...orders.map(o=>o.net)):null
 const freePlan=!sharedPools.length&&independentNet>single+reserve?'split':'single'
 const premiumPlan=worstNet!==null&&worstNet>single+reserve+price?'split':'single'
 const delta=worstNet===null&&freePlan==='split'?null:
   (premiumPlan==='split'?worstNet:single)-(freePlan==='split'?worstNet:single)-price
 return {...label,scenario,positionSol,slippageBps,liquiditySolPerPool:liquidity,initialUsdcPerSol:60,
  poolFeeBps:25,txFee:fee,modeledReportPrice:price,reserve,quotes,sharedPools,single,independentNet,orders,worstNet,
  freePlan,premiumPlan,modeledVsFree:delta,
  disclaimer:'Synthetic only. Both orders start from identical reserves. Failed legs invalidate the combined estimate. No partial-fill losses, latency, external trades or Solana program execution modeled.'}
}
