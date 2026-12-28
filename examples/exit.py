"""Free preview only. Never follows redirects or submits authorizations."""
from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.error import HTTPError
import base64, json, os, re, sys
size, mint, chain = (sys.argv[1:] + ['1000','So11111111111111111111111111111111111111112','Solana'][len(sys.argv)-1:])
if not re.fullmatch('[1-9][0-9]{0,7}',size) or not re.fullmatch('[1-9A-HJ-NP-Za-km-z]{32,44}',mint):
    raise SystemExit('Invalid position or mint')
host='stakelens-billing.onrender.com'
path='/research/v1/public/exit?mint='+mint+'&positionUsd='+size
url='https://'+host+path
pins={
    'Solana': ('solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp','EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v','FxoHpMZWQcimAMqvepa8JXfEig3xaGcWcuWPuFWm77vt'),
    'Base': ('eip155:8453','0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913','0x9b2c344bD53CA299955Eb5D70845d76492D0E709')
}
pin=pins[chain]
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args):
        return None
headers={'X-StakeLens-Check':'evaluation'} if os.getenv('STAKELENS_EVALUATION')=='1' else {}
try:
    r=build_opener(NoRedirect).open(Request(url,headers=headers),timeout=30)
except HTTPError as error:
    r=error
if r.status!=402 or r.headers.get('x-payment-status')!='not_charged':
    raise SystemExit('No unpaid offer')
offer=json.loads(base64.b64decode(r.headers.get('payment-required')))
preview=json.load(r)['preview']
terms=next(t for t in offer['accepts'] if t['network']==pin[0])
if (offer['x402Version']!=2 or offer['resource']['url']!=url or preview['mint']!=mint
    or preview['positionUsd']!=int(size) or terms['scheme']!='exact' or terms['amount']!='20000'
    or (terms['network'],terms['asset'],terms['payTo'])!=pin):
    raise SystemExit('Unexpected offer')
print(json.dumps(dict(preview=preview,url=url,terms=terms,spent=0),indent=2))
