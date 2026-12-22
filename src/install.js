// node src/install.js [--restore] [game folder]
const fs=require('fs'),path=require('path'),cp=require('child_process');const {build,isPatched}=require('./patch.js');
const args=process.argv.slice(2),restore=args.includes('--restore'),given=args.find(a=>!a.startsWith('--'));const NAME='ACE COMBAT ZERO THE BELKAN WAR (Steam Version)';
function find(){const c=[];if(given)c.push(given,path.join(given,'ACZero'));else{const roots=[];for(const k of['HKCU\\Software\\Valve\\Steam','HKLM\\SOFTWARE\\WOW6432Node\\Valve\\Steam'])try{const m=cp.execFileSync('reg',['query',k],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).match(/(?:SteamPath|InstallPath)\s+REG_SZ\s+(.+)/);if(m)roots.push(m[1].trim())}catch{}
    roots.push('C:/Program Files (x86)/Steam');for(const r of[...roots])try{for(const m of fs.readFileSync(path.join(r,'steamapps/libraryfolders.vdf'),'utf8').matchAll(/"path"\s+"([^"]+)"/g))roots.push(m[1].replace(/\\\\/g,'\\'))}catch{}
    for(const r of roots)c.push(path.join(r,'steamapps/common',NAME,'ACZero'))}
  const g=c.find(d=>fs.existsSync(path.join(d,'a.arc'))&&fs.existsSync(path.join(d,'d.arc')));if(!g)throw Error('게임 폴더를 찾지 못했습니다. 게임 폴더를 install.bat 위로 끌어다 놓아 주세요.');return g}
try{const g=find(),d=path.join(g,'d.arc'),o=path.join(g,'d.arc.orig'),t=path.join(g,'d.arc.tmp');console.log('게임 폴더: '+g);
  if(restore){if(!isPatched(d))console.log('이미 원본 상태입니다.');else if(!fs.existsSync(o)||isPatched(o))throw Error('원본 백업(d.arc.orig)이 없습니다. Steam에서 게임 파일 무결성 검사를 실행해 주세요.');else{fs.copyFileSync(o,t);fs.renameSync(t,d);console.log('원본으로 되돌렸습니다.')}}
  else{if(isPatched(d)){if(!fs.existsSync(o)||isPatched(o))throw Error('원본 백업(d.arc.orig)이 없습니다. Steam에서 게임 파일 무결성 검사를 한 뒤 다시 실행해 주세요.')}else{fs.copyFileSync(d,t);fs.renameSync(t,o);console.log('원본을 d.arc.orig 로 백업했습니다.')}
    console.log('한글 파일을 만드는 중입니다...');try{const n=build(path.join(g,'a.arc'),o,t);fs.renameSync(t,d);console.log(`완료했습니다. (${n}개 항목)\n게임에서 자막 언어를 "한국어"로 고르세요.`)}finally{fs.rmSync(t,{force:true})}}
}catch(e){console.error('\n오류: '+(['EPERM','EACCES','EBUSY'].includes(e.code)?'파일을 쓸 수 없습니다. 게임을 끄고 다시 해 보세요. 그래도 안 되면 관리자 권한으로 실행하세요.':e.message));process.exitCode=1}
