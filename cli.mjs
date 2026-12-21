#!/usr/bin/env node
import {fileURLToPath} from 'node:url'
process.argv[1]=fileURLToPath(new URL('./stakelens.mjs',import.meta.url))
await import('./stakelens.mjs')
