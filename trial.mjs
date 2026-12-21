// Run a local MCP buyer session. Only the free offer tool may contact billing.
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {terms,resource} from './public.mjs'

const client=new Client({name:'stakelens-free-evaluation',version:'1.0.0'})
const start=performance.now()
const result={paid:false,stage:'connect'}
try{
 const env={}
 for(const key of ['PATH','HTTPS_PROXY','HTTP_PROXY','NO_PROXY','NODE_USE_ENV_PROXY','NODE_EXTRA_CA_CERTS','SSL_CERT_FILE','https_proxy','http_proxy']){
  if(process.env[key])env[key]=process.env[key]
 }
 await client.connect(new StdioClientTransport({command:process.execPath,
  args:[fileURLToPath(new URL('./cli.mjs',import.meta.url))],env}))
 result.stage='tools'
 const {tools}=await client.listTools()
 assert(tools.some(t=>t.name==='get_sol_sizing_offer'))
 result.readyMs=Math.round(performance.now()-start)
 result.stage='offer'
 const response=await client.callTool({name:'get_sol_sizing_offer',arguments:{}},undefined,{timeout:70000})
 assert(!response.isError)
 const {paid,requiresWallet,challenge}=response.structuredContent
 assert.equal(paid,false)
 assert.equal(requiresWallet,true)
 assert.equal(challenge.resource.url,resource)
 assert.equal(challenge.accepts.length,1)
 for(const [key,value] of Object.entries(terms))assert.equal(challenge.accepts[0][key],value)
 result.stage='validated'
 result.price='0.05 USDC'
 result.network='Solana'
}catch{
 process.exitCode=1
}finally{
 result.totalMs=Math.round(performance.now()-start)
 await client.close()
 console.log(JSON.stringify(result))
}
