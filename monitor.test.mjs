import {generateKeyPairSync,createHash,sign} from 'node:crypto'
import canonicalize from 'canonicalize'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {point,compare} from './monitor.mjs'
import {terms,mint} from './public.mjs'
test('verify the issuer, reject edits and compare distinct observation times',()=>{
 const {privateKey,publicKey}=generateKeyPairSync('ed25519')
 const report={product:'cg-reference-sizing-v1',mint,referenceUsd:1000,estimatedUnits:10,observedAt:new Date().toISOString()}
 const payload={...terms,transaction:'test',version:'stakelens-mainnet-sizing-v1',reportDigest:createHash('sha256').update(canonicalize(report)).digest('hex')}
 const bundle={report,paymentReceipt:{payload,signature:sign(null,Buffer.from(canonicalize(payload)),privateKey).toString('base64')}}
 const x=point(bundle,publicKey)
 assert.throws(()=>point(bundle))
 assert.equal(compare([x,x]).changeUnits,null)
 assert.equal(compare([{...x,time:x.time+1,units:11},x,x]).changeUnits,1)
 report.estimatedUnits=1
 assert.throws(()=>point(bundle,publicKey))
})
import {spawnSync} from 'node:child_process'
import {mkdtempSync,existsSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
test('scheduled inbox is free and fails closed on corrupt input or lock',()=>{
 const dir=mkdtempSync(tmpdir()+'/monitor-'),archive=dir+'/history.jsonl'
 const run=()=>spawnSync(process.execPath,[fileURLToPath(new URL('./monitor.mjs',import.meta.url)),archive,'--inbox',dir])
 try{
  assert.deepEqual(JSON.parse(run().stdout),{observations:0,added:0,paid:false})
  writeFileSync(dir+'/bad.json','{}')
  assert.notEqual(run().status,0)
  assert.ok(!existsSync(archive)&&!existsSync(archive+'.lock'))
  writeFileSync(archive+'.lock','')
  assert.notEqual(run().status,0)
  assert.ok(existsSync(archive+'.lock'))
 }finally{rmSync(dir,{recursive:true})}
})
