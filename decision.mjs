import {z} from 'zod'
import directory from './directory.json' with {type:'json'}

export const scenarios=['stable','shared','repricing','flat','reversal']
const mint=directory.mints.SOL
const price=200000, reserve=1000000, start=Date.parse('2026-12-01T12:00:00Z')
const iso=ms=>new Date(start+ms).toISOString()
const amount=z.int().nonnegative(), time=z.iso.datetime()
const leg=z.strictObject({
 inputAtomic:z.string().regex(/^[1-9]\d*$/),pool:z.string().min(1),slippageBps:z.literal(50),
 observedMs:amount,expiresMs:amount,afterPoolFee:amount,networkFee:amount,priorityFee:amount
})
const pair=z.strictObject({percent:amount,raydium:leg,jupiter:leg})
const reference=z.strictObject({source:z.string(),priceMicroUsdc:amount})
export const reportSchema=z.strictObject({
 version:z.literal('decision-preview/1'),status:z.literal('synthetic'),paid:z.literal(false),chargeMicroUsdc:z.literal(0),
 executable:z.literal(false),proof:z.null(),id:z.string(),requestId:z.string(),issuedAt:time,expiresAt:time,
 symbol:z.literal('SOL'),mint:z.literal(mint),positionUsd:z.literal(10000),primary:reference,crossCheck:reference,
 deviationBps:amount,limitBps:z.literal(25),slippageBps:z.literal(50),priceMicroUsdc:z.literal(price),
 sizes:z.array(pair).length(3),splitCheck:z.strictObject({
  overlap:z.boolean(),independentNet:amount,combinedImpact:amount.nullable(),combinedNet:amount.nullable(),windowMs:amount
 }),decision:z.strictObject({
  baseline:z.enum(['jupiter','raydium']),plan:z.enum(['keep','split50']),candidateNet:amount,baselineNet:amount,
  incrementalBeforePrice:z.int(),incrementalAfterPrice:z.int(),uncertaintyReserve:amount,conservativeSurplus:z.int(),reason:z.string()
 }),disclosure:z.string()
})
export function unavailable(code,detail,retryable=false,retryAfterSeconds=null){
 return {status:'unavailable',code,detail,retryable,retryAfterSeconds,paid:false,chargeMicroUsdc:0}
}
export const net=q=>q.afterPoolFee-q.networkFee-q.priorityFee
export function fixture(scenario){
 if(!scenarios.includes(scenario))throw Error('Unknown fixture')
 const quote=(percent,cents,pool,observedMs)=>({
  inputAtomic:String(percent*1e9),pool,slippageBps:50,observedMs,expiresMs:observedMs+2000,
  afterPoolFee:cents*10000+10000,networkFee:4000,priorityFee:6000
 })
 const rows=[[10,99998,99996],[50,499918,scenario==='flat'?499598:499898],[100,999198,999498]]
 return {sizes:rows.map(([percent,r,j],i)=>({percent,raydium:quote(percent,r,'mock-a',40*i),
  jupiter:quote(percent,j,scenario==='shared'?'mock-a':'mock-b',40*i+20)})),
  primary:100000000,cross:100020000,combinedImpact:scenario==='repricing'?3580000:0,deliveryMs:150}
}
// The decision sees only prior observations. Scenario names and later outcomes are withheld.
export function evaluate({sizes,primary,cross,combinedImpact,deliveryMs},requestId){
 if(![primary,cross].every(n=>Number.isSafeInteger(n)&&n>0)||Math.abs(primary-cross)*10000>25*primary)
  return unavailable('REFERENCE_REJECTED','Reference unavailable or outside 25 bps.',true)
 if(!z.array(pair).length(3).safeParse(sizes).success||sizes.some(({percent,raydium:r,jupiter:j},i)=>
  percent!==[10,50,100][i]||r.inputAtomic!==String(percent*1e9)||r.inputAtomic!==j.inputAtomic||net(r)<=0||net(j)<=0))
  return unavailable('INVALID_QUOTES','Missing or inconsistent matched quotes.')
 const legs=sizes.flatMap(s=>[s.raydium,s.jupiter])
 const latest=Math.max(...legs.map(q=>q.observedMs)), expiry=Math.min(...legs.map(q=>q.expiresMs))
 const windowMs=latest-Math.min(...legs.map(q=>q.observedMs))
 if(!Number.isSafeInteger(deliveryMs)||deliveryMs<latest||windowMs>100||deliveryMs>=expiry)
  return unavailable('STALE_QUOTES','Quote window or delivery deadline failed.',true)
 const [,half,full]=sizes
 const baseline=net(full.jupiter)>=net(full.raydium)?'jupiter':'raydium'
 const baselineNet=net(full[baseline]), independentNet=net(half.jupiter)+net(half.raydium)
 const overlap=half.jupiter.pool===half.raydium.pool
 if(!overlap&&(!Number.isSafeInteger(combinedImpact)||combinedImpact<0||combinedImpact>=independentNet))
  return unavailable('MISSING_COMBINED_CHECK','Combined cost evidence missing.')
 const combinedNet=overlap?null:independentNet-combinedImpact
 const split=combinedNet!==null&&combinedNet>baselineNet+price+reserve
 const candidateNet=split?combinedNet:baselineNet
 const incrementalBeforePrice=candidateNet-baselineNet, incrementalAfterPrice=incrementalBeforePrice-price
 return reportSchema.parse({
  version:'decision-preview/1',status:'synthetic',paid:false,chargeMicroUsdc:0,executable:false,proof:null,
  requestId,id:'fixture-'+requestId,issuedAt:iso(deliveryMs),expiresAt:iso(expiry),symbol:'SOL',mint,positionUsd:10000,
  primary:{source:'Mock CoinGecko',priceMicroUsdc:primary},crossCheck:{source:'Mock Pyth',priceMicroUsdc:cross},
  deviationBps:Math.round(Math.abs(primary-cross)*10000/primary),limitBps:25,slippageBps:50,priceMicroUsdc:price,sizes,
  splitCheck:{overlap,independentNet,combinedImpact:overlap?null:combinedImpact,combinedNet,windowMs},
  decision:{baseline,plan:split?'split50':'keep',baselineNet,candidateNet,incrementalBeforePrice,incrementalAfterPrice,
   uncertaintyReserve:reserve,conservativeSurplus:incrementalAfterPrice-reserve,
   reason:overlap?'Shared pool. Exclude split.':split?'Modeled split clears price and reserve. Recheck both legs together.':'Split fails price and reserve threshold.'},
  disclosure:'Expired offline fixture. All monetary fields except positionUsd are micro-USDC. Times in ms from fixture start. Pool fees embedded. Combined impact is assumed, not simulated on-chain. No order or payment.'
 })
}
export const preview=scenario=>evaluate(fixture(scenario),scenario)
export function benchmark(){
 return scenarios.map(scenario=>{
  const {sizes,decision:d,splitCheck:s}=preview(scenario)
  const half=sizes[1]
  const freeSplit=half.raydium.pool!==half.jupiter.pool&&net(half.raydium)+net(half.jupiter)>d.baselineNet+reserve
  const reversalLoss=scenario==='reversal'?4680000:0
  const realizedSplit=s.combinedNet===null?null:s.combinedNet-reversalLoss
  const single=d.baselineNet,multi=freeSplit?realizedSplit:single
  const premium=(d.plan==='split50'?realizedSplit:single)-price
  return {scenario,single,multi,premium,vsSingle:premium-single,vsMulti:premium-multi,reversalLoss}
 })
}
