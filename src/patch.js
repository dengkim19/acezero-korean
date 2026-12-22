// Builds a Korean d.arc from the user's own a.arc and d.arc. New files are added under lang/1us/ (the English (US) slot).
const fs=require('fs'),path=require('path'),B=require('./build.js'),F=require('./fontblk.js'),{Arc}=require('./arc.js');
const MARK='lang/1us/data/radio/m01a/m01aCapUsa.bin'; // not present in the original d.arc
// Captions are built from the Japanese files (jp), so their split and timing follow the Japanese voice.
function translation(){const T={},dir=path.join(__dirname,'../translation');let n=0;for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.tsv')).sort())for(const l of fs.readFileSync(path.join(dir,f),'utf8').split(/\r?\n/)){const i=l.indexOf('\t');if(i<0)continue;const[k,b,s]=l.slice(0,i).split('|');((T[k]??={})[b]??={})[s]=l.slice(i+1).replace(/\\(.)/g,(_,c)=>c=='n'?'\n':c);n++}return{T,n}}
const isPatched=p=>{const a=new Arc(p);try{return a.entries.some(e=>e.name==MARK)}finally{fs.closeSync(a.fd)}};
function build(aPath,dPath,out){const A=new Arc(aPath),D=new Arc(dPath),{T,n}=translation(),idx=a=>new Map(a.entries.map(e=>[path.posix.normalize(e.name.replace(/\\/g,'/')),e]));const ia=idx(A),id=idx(D);
  const src=(a,m,name)=>{const e=m.get(name);if(!e)throw Error('게임 파일에 '+name+' 이 없습니다. 게임 버전이 다를 수 있습니다.');return a.get(e)};const extra=new Map();let used=0;
  for(const k in T){const st=style=>(bi,t)=>{const m=T[k][bi];if(!m)return null;const ids=Object.keys(m);if(ids.some(i=>i>=t.ns))throw Error('문장 번호가 맞지 않습니다: '+k);used+=ids.length;const strs=t.strings.map((_,i)=>m[i]??null),sty=typeof style=='function'?style(bi,t):style;if(!B.ST[sty].keep){const o=F.text(t);strs.forEach((s,i)=>{if(s==null)strs[i]=o[i]})}return B.block(t,strs,sty)};
    let name,r;if(k.startsWith('caption/')){const[,c,f]=k.split('/');name=`data/caption/${c}/us/${f}`;r=B.caption(src(A,ia,`data/caption/${c}/jp/${f}`),st((bi,t)=>t.pal[4]==0?'dd':'cap'))}
    else if(k.startsWith('radio/')){const d=k.slice(6);name=`data/radio/${d}/${d}CapUsa.bin`;r=B.seq(src(A,ia,name),st('radio'))}
    else if(k.startsWith('pausetxt/')){name='data/pausetxt/ntsc/'+k.slice(9);r=B.fhm(src(A,ia,name),st('pause'))}
    else{name='data/select/'+k;const b=src(D,id,'lang/1us/'+name);r=k.endsWith('msa')?B.msa(b,st('menu')):B.seq(b,st('menu'))}
    extra.set('lang/1us/'+name,r)}
  if(used!=n)throw Error(`번역 ${n}개 중 ${used}개만 적용되었습니다. 게임 버전이 다를 수 있습니다.`);
  B.pack(D,extra,out);const C=new Arc(out),[s,w]=C.verify();if(s!=w)throw Error('만든 파일의 검사합이 맞지 않습니다.');
  for(const e of C.entries){const want=extra.get(e.name)??D.get(D.entries.find(x=>x.name==e.name));if(!C.get(e).equals(want))throw Error('만든 파일이 올바르지 않습니다: '+e.name)}
  for(const x of[A,D,C])fs.closeSync(x.fd);return n}
module.exports={build,isPatched};
