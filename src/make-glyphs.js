// Windows only; needs the NanumGothic font installed. Renders all glyphs used by the translation (plus KS X 1001 Hangul) to data/glyphs.bin.gz
const fs=require('fs'),os=require('os'),path=require('path'),cp=require('child_process'),zlib=require('zlib');const {ST}=require('./build.js');const root=path.join(__dirname,'..');
const chars=new Set();for(let c=32;c<127;c++)chars.add(String.fromCharCode(c));const td=new TextDecoder('euc-kr');for(let h=0xB0;h<=0xC8;h++)for(let l=0xA1;l<=0xFE;l++)chars.add(td.decode(Uint8Array.of(h,l)));
for(const f of fs.readdirSync(path.join(root,'translation')))if(f.endsWith('.tsv'))for(const c of fs.readFileSync(path.join(root,'translation',f),'utf8'))if(c>=' '&&c.length==1)chars.add(c);chars.delete('\uFFFD');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'acz-')),i=path.join(tmp,'c.txt'),out=[];fs.writeFileSync(i,[...chars].join(''));
for(const k in ST){const s=ST[k],o=path.join(tmp,k+'.bin');cp.execFileSync('powershell',['-NoProfile','-ExecutionPolicy','Bypass','-File',path.join(__dirname,'raster.ps1'),'-In',i,'-Out',o,'-Font','NanumGothic','-Px',s.px,'-Base',s.bl,'-Bold',1,'-Sx',s.sx||1],{stdio:['ignore','ignore','inherit']});
  const b=fs.readFileSync(o),h=Buffer.alloc(5+k.length);h[0]=k.length;h.write(k,1,'latin1');h.writeUInt32LE(b.length/1028,1+k.length);out.push(h,b)}
fs.writeFileSync(path.join(root,'data/glyphs.bin.gz'),zlib.gzipSync(Buffer.concat(out),{level:9}));fs.rmSync(tmp,{recursive:true});console.log(chars.size+'자 완료');
