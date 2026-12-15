async function unzip(buf,budget=350e6){const v=new DataView(buf),b=new Uint8Array(buf);
let e=-1;
for(let i=b.length-22;
i>=Math.max(0,b.length-65557);
i--)if(v.getUint32(i,true)===0x06054b50&&i+22+v.getUint16(i+20,true)===b.length){e=i;
break}if(e<0)throw Error('ZIP end record not found');
let count=v.getUint16(e+10,true),p=v.getUint32(e+16,true),out=[],total=0;
const directory=p
if(p+v.getUint32(e+12,true)!==e||count!==v.getUint16(e+8,true))throw Error("Invalid ZIP directory bounds");
if(count===65535||v.getUint32(e+4,true)!==0||count>5000)throw Error('Split, ZIP64 or too many entries');
for(let i=0;
i<count;
i++){if(p+46>e||v.getUint32(p,true)!==0x02014b50)throw Error('Invalid ZIP directory');
let expected=v.getUint32(p+16,true),flags=v.getUint16(p+8,true),method=v.getUint16(p+10,true),size=v.getUint32(p+20,true),raw=v.getUint32(p+24,true),nl=v.getUint16(p+28,true),ex=v.getUint16(p+30,true),co=v.getUint16(p+32,true),loc=v.getUint32(p+42,true),name=new TextDecoder().decode(b.subarray(p+46,p+46+nl));
p+=46+nl+ex+co;
if(p>e)throw Error('Truncated ZIP directory');
if(!/\.json$/i.test(name)||name.includes('__MACOSX'))continue;
if(flags&1)throw Error('Encrypted ZIP is unsupported');
if(size===4294967295||loc===4294967295)throw Error("ZIP64 unsupported");
if(raw>160e6||total+raw>budget)throw Error('Archive exceeds local processing size limit');
if(loc+30>directory||v.getUint32(loc,true)!==0x04034b50)throw Error('Invalid ZIP entry');
let pos=loc+30+v.getUint16(loc+26,true)+v.getUint16(loc+28,true);
if(v.getUint16(loc+8,true)!==method||v.getUint16(loc+6,true)&1)throw Error('Inconsistent ZIP entry');
if(pos+size>directory)throw Error('Truncated ZIP entry');
if(method===0&&size!==raw)throw Error('ZIP size mismatch')
let bytes=b.subarray(pos,pos+size);
if(method===8){if(typeof DecompressionStream==='undefined')throw Error('ZIP decompression unsupported, extract the JSON files first');
bytes=await inflate(bytes,raw)}else if(method!==0)throw Error('Unsupported ZIP compression');
if(bytes.length!==raw)throw Error('ZIP size mismatch');
if(crc(bytes)!==expected)throw Error('Damaged entry');
total+=raw;
out.push({name,raw,text:new TextDecoder().decode(bytes)})}
if(p!==e)throw Error('Invalid ZIP entry count')
return out}
const crcTable=Uint32Array.from({length:256},(_,n)=>{
 for(let i=0;i<8;i++) n=(n&1)?(0xedb88320^(n>>>1)):n>>>1
 return n
})
function crc(bytes){
 let n=-1
 for(const b of bytes)n=(n>>>8)^crcTable[(n^b)&255]
 return (n^-1)>>>0
}
async function inflate(bytes,length){
 const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
 const result=new Uint8Array(length)
 let offset=0
 for(;;){
  const {done,value}=await reader.read()
  if(done)break
  if(offset+value.length>length){await reader.cancel();throw Error('Invalid size')}
  result.set(value,offset);offset+=value.length
 }
 if(offset!==length)throw Error('Incomplete compressed data')
 return result
}
