// Free, read-only watch. Use Node 24+ and stakelens-purchase-agent 1.0.1.
import { check } from 'stakelens-purchase-agent/monitor-change.mjs'
import { setTimeout as pause } from 'node:timers/promises'
const args = process.argv.slice(2)
const once = args.includes('--once')
const positional = args.filter(x => x !== '--once')
const size = Number(positional[0] ?? 50)
const threshold = Number(positional[1] ?? 5)
if (![10,50,100].includes(size) || !Number.isFinite(threshold) || threshold < 0 || positional.length > 2)
  throw Error('Usage: node watch.mjs [10|50|100] [minimum absolute bps] [--once]')
let previous = ''
do {
  try {
    const row = await check(size, threshold, previous, (url, init) =>
      fetch(url, {...init, headers:{'X-StakeLens-Check':'evaluation'}}))
    if (row.at && row.state !== 'waiting') previous = row.at
    console.log(JSON.stringify(row))
  } catch {
    console.error('No reliable signal. Check connectivity and offer terms.')
    if (once) process.exitCode = 1
  }
  if (!once) await pause(30 * 60 * 1000)
} while (!once)
