// Text block with embedded font. parse(buf,off) -> {glyphs,strings,pal,bmp,tail,size}; build(...)
const zlib=require('zlib');
const al=(x,a)=>(x+a-1)&~(a-1);
const SIG=Buffer.from('0500200000e001e0','hex');
function find(b){let p=-1,r=[];while((p=b.indexOf(SIG,p+1))>=0)if(p>=6)r.push(p-6);return r}
function parse(b,q){const ns=b.readUInt32LE(q),ng=b.readUInt16LE(q+4),cw=b.readUInt16LE(q+14);let o=q+16;const glyphs=[];
  for(let k=0;k<ng;k++,o+=16)glyphs.push({w:b.readUInt16LE(o),h:b.readUInt16LE(o+2),z:b.readUInt32LE(o+4),code:b.readUInt16LE(o+8)});
  const L=[],O=[];for(let i=0;i<ns;i++)L.push(b.readUInt16LE(o+2*i));o=q+al(o-q+2*ns+2,4);for(let i=0;i<ns;i++)O.push(b.readUInt32LE(o+4*i));o+=4*ns;
  const base=o;let e=0;const strings=L.map((n,i)=>{const s=[];for(let j=0;j<n;j++)s.push(b.readUInt16LE(base+2*(O[i]+j)));e=Math.max(e,O[i]+n);return s});
  o=q+al(base-q+2*e+2,16);const pal=b.subarray(o,o+64);o+=64;const bmp=b.subarray(o,o+ng*512);o+=ng*512;const tail=b.subarray(o,o+48);
  return{q,ns,ng,cw,glyphs,L,O,strings,pal,bmp,tail,end:o+48}}
const text=(t)=>t.strings.map(s=>s.map(v=>v==0xffff?'\n':t.glyphs[v]?String.fromCharCode(t.glyphs[v].code):'<'+v.toString(16)+'>').join(''));
function crc(b){let c=~0;for(const x of b){c^=x;for(let k=0;k<8;k++)c=c&1?(c>>>1)^0xEDB88320:c>>>1}return ~c>>>0}
function png(w,h,rgba){const raw=Buffer.alloc((w*4+1)*h);for(let y=0;y<h;y++)rgba.copy(raw,y*(w*4+1)+1,y*w*4,(y+1)*w*4);
  const ch=(t,d)=>{const x=Buffer.concat([Buffer.from(t),d]),l=Buffer.alloc(4),c=Buffer.alloc(4);l.writeUInt32BE(d.length);c.writeUInt32BE(crc(x));return Buffer.concat([l,x,c])};
  const i=Buffer.alloc(13);i.writeUInt32BE(w);i.writeUInt32BE(h,4);i[8]=8;i[9]=6;return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),ch('IHDR',i),ch('IDAT',zlib.deflateSync(raw)),ch('IEND',Buffer.alloc(0))])}
module.exports={parse,find,text,png,al};
