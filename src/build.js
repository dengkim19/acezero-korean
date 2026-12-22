const F=require('./fontblk.js'),fs=require('fs');const al=F.al;
// ---- styles: px, baseline, reported glyph height, line cell, keepOrig(use original glyphs when present)
// HUD/cutscene text is stretched ~1.28x horizontally by the game (16:9), so those styles are condensed (sx) and use a high-contrast palette (hc)
const ST={dd:{px:23,bl:23.5,h:32,cw:24,sx:.78,hc:1},cap:{px:16,bl:17.2,h:22,cw:15},radio:{px:20.5,bl:20.5,h:24,cw:21,sx:.69,hc:1},menu:{px:15.5,bl:17,h:22,cw:15,keep:1},pause:{px:18,bl:18,h:22,cw:18,sx:.7}};
// index 0 clear, 1-5 black outline, 6-15 grey->white opaque
const HC=Buffer.alloc(64);for(let i=1;i<16;i++){const g=i<6?0:Math.round(70+185*(i-6)/9);HC[i*4]=HC[i*4+1]=HC[i*4+2]=g;HC[i*4+3]=i<6?[24,56,88,112,124][i-1]:128}
// glyph coverage is pre-rendered in data/glyphs.bin.gz (see make-glyphs.js)
let GL;function raster(style,chars){if(!GL){GL={};const z=require('zlib').gunzipSync(fs.readFileSync(require('path').join(__dirname,'../data/glyphs.bin.gz')));let p=0;while(p<z.length){const n=z[p],name=z.toString('latin1',p+1,p+1+n);p+=1+n;const c=z.readUInt32LE(p);p+=4;const m=GL[name]={};for(let k=0;k<c;k++,p+=1028)m[String.fromCharCode(z.readUInt16LE(p))]={adv:z.readUInt16LE(p+2)/16,cov:z.subarray(p+4,p+1028)}}}
  const g=GL[style];for(const c of chars)if(!(c in g))throw Error('글꼴 데이터에 없는 글자: '+c+' (node src/make-glyphs.js 로 다시 만드세요)');return g}
function glyph(style,r,pal){const s=ST[style],idx=Buffer.alloc(512);const near=a=>{let bi=0,bd=1e9;for(let i=0;i<16;i++){const d=Math.abs(pal[i*4+3]-a);if(d<bd){bd=d;bi=i}}return bi};
  for(let y=0;y<32;y++)for(let x=0;x<32;x++){let c=r.cov[y*32+x]/255,v;if(s.hc){let d=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const X=x+i,Y=y+j;if(X>=0&&Y>=0&&X<32&&Y<32)d=Math.max(d,r.cov[Y*32+X]/255*(i&&j?.75:1))}v=c>.18?Math.min(15,6+Math.round(9*Math.min(1,(c-.18)/.5))):Math.min(5,Math.round(d*5.4))}else if(s.out){let d=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const X=x+i,Y=y+j;if(X>=0&&Y>=0&&X<32&&Y<32)d=Math.max(d,r.cov[Y*32+X]/255*(i&&j?.7:1))}v=Math.round(Math.max(c*(s.top||15),d*4))}else v=near(c*128);idx[y*16+(x>>1)]|=x&1?v<<4:v}
  return idx}
// strings: array of JS strings or null(keep original). returns new block buffer without trailing extra
function block(t,strs,style){const s=ST[style],orig=new Map();t.glyphs.forEach((g,i)=>{if(!orig.has(g.code))orig.set(g.code,i)});
  const glyphs=[],bm=[],map=new Map();const all=strs.map((x,i)=>x??null);const CT=/<[0-9a-f]{4}>/g,tok=x=>x.match(/<[0-9a-f]{4}>|[\s\S]/g)??[];const txt=all.filter(x=>x!=null).join('').replace(CT,'').replace(/\n/g,'');
  const useOrig=ch=>s.keep&&orig.has(ch.charCodeAt(0));const r=raster(style,[...txt].filter(c=>!useOrig(c)));
  const addO=i=>{const k='o'+i;if(!map.has(k)){map.set(k,glyphs.length);glyphs.push(t.glyphs[i]);bm.push(t.bmp.subarray(i*512,i*512+512))}return map.get(k)};
  const addC=ch=>{if(useOrig(ch))return addO(orig.get(ch.charCodeAt(0)));if(!map.has(ch)){const q=r[ch];map.set(ch,glyphs.length);glyphs.push({w:Math.max(1,Math.round(q.adv+(ch==' '?0:1))),h:s.h,z:0,code:ch.charCodeAt(0)});bm.push(ch==' '?Buffer.alloc(512):glyph(style,q,t.pal))}return map.get(ch)};
  if(s.keep)t.glyphs.forEach((_,i)=>addO(i));const seqs=all.map((x,i)=>x==null?t.strings[i].map(v=>v>=t.ng?v:addO(v)):tok(x).map(c=>c=='\n'?0xffff:c.length==6?parseInt(c.slice(1,5),16):addC(c)));
  const off=[],len=[],data=[];let pos=0;const seen=new Map();for(const q of seqs){off.push(pos);len.push(q.length);data.push(q);pos+=q.length}
  const ns=t.ns,ng=glyphs.length,o1=16+ng*16,o2=al(o1+2*ns+2,4),o3=o2+4*ns,o4=al(o3+2*pos+2,16);const b=Buffer.alloc(o4+64+512*ng);
  b.writeUInt32LE(ns,0);b.writeUInt16LE(ng,4);t.head.copy(b,6,6,16);if(!s.keep)b.writeUInt16LE(s.cw,14);
  glyphs.forEach((g,i)=>{const o=16+i*16;b.writeUInt16LE(g.w,o);b.writeUInt16LE(g.h,o+2);b.writeUInt32LE(g.z,o+4);b.writeUInt16LE(g.code,o+8)});
  len.forEach((n,i)=>b.writeUInt16LE(n,o1+2*i));off.forEach((n,i)=>b.writeUInt32LE(n,o2+4*i));let p=o3;for(const q of data)for(const v of q){b.writeUInt16LE(v,p);p+=2}
  (s.hc?HC:t.pal).copy(b,o4);bm.forEach((m,i)=>m.copy(b,o4+64+i*512));return b}
function load(b,q){const t=F.parse(b,q);t.head=b.subarray(q,q+16);t.bmpEnd=t.end-48;return t}
// container rebuilders. rep(blockIndexInFile,t)->Buffer|null
function caption(b,rep){const n=b.readUInt32LE(0),H=al(4+4*n,16),hd=Buffer.from(b.subarray(0,H)),so=[H];for(let i=1;i<n;i++)so.push(H+b.readUInt32LE(4+4*i));
  const sig=F.find(b),out=[hd];let pos=H;so.forEach((s,si)=>{const se=so[si+1]??b.length,m=b.readUInt32LE(s),fb=s+16+al(4*(m-1),16);const st=[fb];for(let i=0;i<m-1;i++)st.push(fb+b.readUInt32LE(s+16+4*i));st.push(se);
    const h=Buffer.from(b.subarray(s,fb));let rel=0;const parts=[];for(let i=0;i<m;i++){const k=sig.indexOf(st[i]);let d=b.subarray(st[i],st[i+1]);if(k>=0){const t=load(b,st[i]),r=rep(k,t);if(r)d=Buffer.concat([r,b.subarray(t.bmpEnd,st[i+1])])}if(i)h.writeUInt32LE(rel,16+4*(i-1));parts.push(d);rel+=d.length}
    if(si)hd.writeUInt32LE(pos-H,4+4*si);out.push(h,...parts);pos+=h.length+rel});return Buffer.concat(out)}
function fhm(b,rep){const n=b.readUInt32LE(0),o=[];for(let i=0;i<n;i++)o.push(b.readUInt32LE(4+4*i));const h=Buffer.from(b.subarray(0,o[0])),out=[h];let p=h.length;const sig=F.find(b);o.forEach((s,i)=>{const e=o[i+1]??b.length;let d=b.subarray(s,e);const k=sig.indexOf(s);if(k>=0){const t=load(b,s),r=rep(k,t);if(r)d=Buffer.concat([r,b.subarray(t.bmpEnd,e)])}h.writeUInt32LE(p,4+4*i);out.push(d);p+=d.length});return Buffer.concat(out)}
function seq(b,rep){const q=F.find(b),out=[b.subarray(0,q[0]??0)];q.forEach((s,i)=>{const e=q[i+1]??b.length,t=load(b,s),r=rep(i,t);out.push(r?Buffer.concat([r,b.subarray(t.bmpEnd,e)]):b.subarray(s,e))});return Buffer.concat(out)}
function msa(b,rep){const n=b.readUInt32LE(4),sig=F.find(b),T=[];for(let i=0;i<n;i++)T.push([b.readUInt32LE(8+8*i),b.readUInt32LE(12+8*i)]);const h=Buffer.from(b.subarray(0,T[0][0])),out=[h];let p=h.length;
  T.forEach(([s,z],i)=>{const e=T[i+1]?.[0]??b.length;let d=b.subarray(s,e),nz=z;const k=sig.indexOf(s);if(k>=0){const t=load(b,s),r=rep(k,t);if(r){const rest=b.subarray(t.bmpEnd,e);d=Buffer.concat([r,rest]);nz=z+d.length-(e-s)}}h.writeUInt32LE(p,8+8*i);h.writeUInt32LE(nz,12+8*i);out.push(d);p+=d.length});return Buffer.concat(out)}
// arc writer (uncompressed entries unless unchanged raw copies supplied)
function pack(arc,extra,outp){const {xor}=require('./arc.js');const M=0x100000000;const ents=arc.entries.filter(e=>!extra.has(e.name)).map(e=>({name:e.name,raw:e.raw,d:()=>arc.read(e.off,e.stored),n:e.stored}));for(const[k,d]of extra)ents.push({name:k,raw:d.length,n:d.length,d:()=>d});
  const nm=Buffer.from(ents.map(e=>e.name+'\0').join('')),ns=al(nm.length,4),names=Buffer.alloc(ns);nm.copy(names);let off=al(16+ns+ents.length*12,16);const tb=Buffer.alloc(ents.length*12);ents.forEach((e,i)=>{tb.writeUInt32LE(off,i*12);tb.writeUInt32LE(e.raw,i*12+4);tb.writeUInt32LE(e.n,i*12+8);off=al(off+e.n,16)});
  const body=Buffer.alloc(off);body.writeUInt32LE(0x414758E1,0);body.writeUInt32LE(ents.length,4);body.writeUInt32LE(ns,8);body.writeUInt32LE(1,12);names.copy(body,16);tb.copy(body,16+ns);ents.forEach((e,i)=>e.d().copy(body,tb.readUInt32LE(i*12)));
  const k1=0x1357ACE0,k2=0x2468BDF1,k3=0x0F1E2D3C;const A=(k1^k3^0x5DF38C35)|0,B=(k2^k3^0x4CE49F4D)|0;xor(body,0,A,B);let s=0;for(let i=0;i<body.length;i+=4){const w=body.readUInt32LE(i);s=(s+((w>>>7)|(w<<25)))|0}
  const h=Buffer.alloc(12),t=Buffer.alloc(8),c=Buffer.alloc(4);h.writeUInt32LE(0x454758C3,0);h.writeUInt32LE(k1,4);h.writeUInt32LE(k2,8);c.writeUInt32LE(s>>>0);xor(c,body.length,A,B);t.writeUInt32LE(k3,0);c.copy(t,4);fs.writeFileSync(outp,Buffer.concat([h,body,t]))}
module.exports={ST,block,load,caption,fhm,seq,msa,pack,raster};
