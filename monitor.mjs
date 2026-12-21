import {createHash,createPublicKey,verify} from 'node:crypto'
import {readFileSync,readdirSync,writeFileSync,renameSync,unlinkSync,openSync,closeSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import canonicalize from 'canonicalize'
import {terms,issuer,mint} from './public.mjs'
const productionKey=createPublicKey({key:Buffer.from(issuer,'base64'),type:'spki',format:'der'})
export function point({report,paymentReceipt:{payload:p,signature}},key=productionKey){
 const digest=createHash('sha256').update(canonicalize(report)).digest('hex')
 if(!verify(null,Buffer.from(canonicalize(p)),key,Buffer.from(signature,'base64'))||
  p.reportDigest!==digest||p.version!=='stakelens-mainnet-sizing-v1'||
  ['network','asset','amount','payTo'].some(k=>p[k]!==terms[k])||
  !p.transaction||report.product!=='cg-reference-sizing-v1'||report.mint!==mint||
  report.referenceUsd!==1000||!Number.isFinite(report.estimatedUnits)||report.estimatedUnits<=0||
  !Number.isFinite(Date.parse(report.observedAt)))throw Error('Invalid receipt or report')
 return {time:Date.parse(report.observedAt),units:report.estimatedUnits,tx:p.transaction}
}
export function compare(points){
 const ordered=[...new Map(points.map(x=>[x.time,x])).values()].sort((a,b)=>a.time-b.time)
 const latest=ordered.at(-1),prior=ordered.at(-2)
 return {observations:ordered.length,observedAt:new Date(latest.time).toISOString(),units:latest.units,
 changeUnits:prior?latest.units-prior.units:null,changePct:prior?100*(latest.units/prior.units-1):null}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const [archive,...files]=process.argv.slice(2)
 if(!archive)throw Error('Supply a private JSONL archive path and optional signed report files')
 if(files[0]==='--inbox'){
  const dir=files[1]
  if(!dir||files.length!==2)throw Error('Use --inbox DIR')
  files.splice(0,2,...readdirSync(dir,{withFileTypes:true}).filter(e=>e.isFile()&&e.name.endsWith('.json')).map(e=>dir+'/'+e.name).sort())
 }
 const lock=archive+'.lock',fd=openSync(lock,'wx',0o600)
 try{
 const seen=new Map(),fresh=[]
 function add(bundle,save){
  const x=point(bundle)
  if(seen.has(x.tx))return
  seen.set(x.tx,x)
  if(save)fresh.push(JSON.stringify({report:bundle.report,paymentReceipt:bundle.paymentReceipt}))
 }
 if(existsSync(archive))for(const line of readFileSync(archive,'utf8').split('\n').filter(Boolean))add(JSON.parse(line),false)
 for(const f of files)add(JSON.parse(readFileSync(f,'utf8')),true)
 if(fresh.length){
  const tmp=archive+'.tmp.'+process.pid
  const previous=existsSync(archive)?readFileSync(archive,'utf8').trimEnd():''
  writeFileSync(tmp,[previous,...fresh].filter(Boolean).join('\n')+'\n',{flag:'wx',mode:0o600})
  renameSync(tmp,archive)
 }
 console.log(JSON.stringify({...(seen.size?compare([...seen.values()]):{observations:0}),added:fresh.length,paid:false}))
 }finally{closeSync(fd);unlinkSync(lock)}
}
