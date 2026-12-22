// ACE COMBAT ZERO (Steam) .arc library/CLI. Format knowledge from aczarc.py by Volcano Water.
// node arc.js list|verify|extract <file.arc> [outdir] [regex]
const fs=require('fs'),path=require('path');
function xor(buf,pos,A,B){ // in place; pos = body position
  let i=0,n=buf.length,w=Math.floor(pos/4),k=(A+Math.imul(B,w))|0,o=pos&3;
  if(o){for(;o<4&&i<n;o++,i++)buf[i]^=(k>>>(8*o))&255;k=(k+B)|0}
  for(;i+4<=n;i+=4){buf[i]^=k&255;buf[i+1]^=(k>>>8)&255;buf[i+2]^=(k>>>16)&255;buf[i+3]^=k>>>24;k=(k+B)|0}
  for(o=0;i<n;i++,o++)buf[i]^=(k>>>(8*o))&255;
  return buf}
function lz4d(s,raw){const d=Buffer.allocUnsafe(raw);let i=0,o=0;
  while(i<s.length){const t=s[i++];let l=t>>4,b;if(l==15)do{b=s[i++];l+=b}while(b==255);
    s.copy(d,o,i,i+l);i+=l;o+=l;if(i>=s.length)break;
    const f=s[i]|s[i+1]<<8;i+=2;let m=(t&15);if(m==15)do{b=s[i++];m+=b}while(b==255);m+=4;
    if(!f||f>o)throw Error('lz4 offset');
    if(f>=m){d.copy(d,o,o-f,o-f+m);o+=m}else for(let e=o+m;o<e;o++)d[o]=d[o-f]}
  if(o!=raw)throw Error('lz4 size '+o+'!='+raw);return d}
class Arc{constructor(p){this.fd=fs.openSync(p,'r');this.size=fs.fstatSync(this.fd).size;const h=this.at(0,12),t=this.at(this.size-8,8);
    if(h.readUInt32LE(0)!=0x454758C3)throw Error('magic');const k3=t.readUInt32LE(0);
    this.A=(h.readUInt32LE(4)^k3^0x5DF38C35)|0;this.B=(h.readUInt32LE(8)^k3^0x4CE49F4D)|0;this.sum=t.subarray(4);
    const q=this.read(0,16);if(q.readUInt32LE(0)!=0x414758E1)throw Error('inner magic');
    const n=q.readUInt32LE(4),ns=q.readUInt32LE(8);this.ver=q.readUInt32LE(12);
    const nm=this.read(16,ns).toString('utf8').split('\0'),z=this.ver?12:8,e=this.read(16+ns,n*z);this.entries=[];
    for(let i=0;i<n;i++){const off=e.readUInt32LE(i*z),raw=e.readUInt32LE(i*z+4);this.entries.push({name:nm[i],off,raw,stored:this.ver?e.readUInt32LE(i*z+8):raw})}}
  at(p,n){const b=Buffer.allocUnsafe(n);let g=0;while(g<n){const r=fs.readSync(this.fd,b,g,n-g,p+g);if(!r)throw Error('eof');g+=r}return b}
  read(p,n){return xor(this.at(12+p,n),p,this.A,this.B)}
  get(e){const d=this.read(e.off,e.stored);return e.stored==e.raw?d:lz4d(d,e.raw)}
  verify(){const body=this.size-20;let s=0;for(let p=0;p<body;p+=1<<26){const n=Math.min(1<<26,body-p),b=this.at(12+p,n),w=new Uint32Array(b.buffer,b.byteOffset,n>>2);for(let i=0;i<w.length;i++)s=(s+((w[i]>>>7)|(w[i]<<25)))|0}
    return [(s>>>0),xor(Buffer.from(this.sum),body,this.A,this.B).readUInt32LE(0)]}}
module.exports={Arc,xor,lz4d};
if(require.main===module){const [,,cmd,f,out,re]=process.argv,a=new Arc(f);
  if(cmd=='verify'){const[s,w]=a.verify();console.log(f,s==w?'OK':'MISMATCH',s,w)}
  else if(cmd=='list')for(const e of a.entries)console.log([e.off,e.raw,e.stored,e.name].join('\t'));
  else{const r=re&&new RegExp(re);let c=0;for(const e of a.entries){if(r&&!r.test(e.name))continue;
      const parts=path.posix.normalize(e.name.replace(/\\/g,'/')).split('/').filter(x=>x&&x!='.'&&x!='..'&&!/[:]/.test(x));
      const d=path.join(out,...parts);fs.mkdirSync(path.dirname(d),{recursive:true});fs.writeFileSync(d,a.get(e));c++}console.log(f,c,'extracted')}}
