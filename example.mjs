import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js'
import {fileURLToPath} from 'node:url'
const client=new Client({name:'local-research',version:'1.0.0'})
try{
 await client.connect(new StdioClientTransport({command:process.execPath,args:[fileURLToPath(new URL('./cli.mjs',import.meta.url))],env:{}}))
 console.log((await client.listTools()).tools.map(t=>t.name))
}finally{await client.close()}
