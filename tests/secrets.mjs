// Defensive checks of tracked files and reachable Git history. Print no matched values.
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const git=(...args)=>execFileSync('git',args,{maxBuffer:32*1024*1024})
const rules=[
 /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/,
 /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{50,}|npm_[A-Za-z0-9]{36,}|AKIA[A-Z0-9]{16}|sk-(?:proj-)?[\w-]{28,})\b/,
 /\b(?:(?:spotify[_-]?)?client[_-]?secret|refresh[_-]?token|access[_-]?token|api[_-]?key|private[_-]?key|password)["']?\s*[:=]\s*["']?[A-Za-z\d_.+\/=-]{16,}/i,
 /\bBearer\s+[A-Za-z0-9_.+\/-]{24,}/i
]
const suspicious=s=>rules.some(r=>r.test(s))
assert.ok(suspicious('client'+'_secret = '+'0'.repeat(32)))
assert.ok(!suspicious('client_id = '+'0'.repeat(32)))
const blocked=/(?:^|\/)(?:\.env(?:\..*)?|\.npmrc|\.vercel\/.*|(?:tokens|spotify-credentials.*|Streaming[_ ]?History.*|YourLibrary|Playlist.*|Audexify-history.*)\.json|.*\.(?:pem|key|p12|pfx|db|sqlite|zip))$/i
const paths=git('ls-files','-z').toString().split('\0').filter(Boolean)
let failures=0
function check(buf,label){
 if(!buf.includes(0)&&suspicious(buf.toString())){console.error('Possible credential in',label);failures++}
}
for(const p of paths){
 if(blocked.test(p)&&!['.env.example','tests/synthetic.zip'].includes(p)){
  console.error('Private file pattern in tracked files. Review locally.');failures++
 }
 check(readFileSync(p),p)
}
let blobs=0
if(process.argv.includes('--history')){
 const objects=git('rev-list','--objects','--all').toString().trim().split('\n').map(x=>x.split(' ')[0])
 const types=execFileSync('git',['cat-file','--batch-check=%(objecttype) %(objectname)'],{input:objects.join('\n')+'\n'}).toString()
 for(const line of types.split('\n')){
  const [type,id]=line.split(' ')
  if(type!=='blob')continue
  check(git('cat-file','blob',id),'Git blob '+id.slice(0,12));blobs++
 }
}
if(failures)throw Error('Review credentials privately. Revoke real leaked secrets before cleaning history.')
console.log('PASS credential patterns in',paths.length,'tracked files and',blobs,'historical blobs')
