// Verify a real signed package using local transport, then exercise replacement on isolated copies.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{createHash}=require('node:crypto'),{execFileSync}=require('node:child_process'),{MacUpdates}=require('../electron/mac-updates.cjs');
(async()=>{
 const zip=path.resolve(process.argv[2]),arch=process.argv[3],version=require('../package.json').version,bytes=fs.readFileSync(zip),digest='sha256:'+createHash('sha256').update(bytes).digest('hex'),name=path.basename(zip);
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'ce-upgrade-check-')),target=path.join(root,'ce-answers.app');
 const updater=new MacUpdates('0.0.0',()=>{},{arch:arch==='universal'?process.arch:arch,target,fetch:async url=>url.includes('/releases/latest')?{ok:true,json:async()=>({tag_name:'v'+version,assets:[{name,size:bytes.length,digest,browser_download_url:`https://github.com/easonlin2013927/ce-answers/releases/download/v${version}/${name}`}]})}:{ok:true,body:[bytes]}});
 if((await updater.check()).status!=='available'||(await updater.download()).status!=='ready')throw new Error('Real ZIP failed update verification: '+updater.state.message);
 execFileSync('/usr/bin/ditto',[updater.bundle,target]);const next=path.join(root,'next.app'),backup=path.join(root,'previous.app');execFileSync('/usr/bin/ditto',[updater.bundle,next]);
 // Existing backup must block replacement and preserve both applications.
 fs.mkdirSync(backup);let blocked=false;try{execFileSync('/bin/bash',['electron/mac-install.sh','999999',target,next,backup]);}catch{blocked=true;}if(!blocked||!fs.existsSync(target)||!fs.existsSync(next))throw new Error('Installer failed closed-path test');fs.rmdirSync(backup);
 execFileSync('/bin/bash',['electron/mac-install.sh','999999',target,next,backup],{env:{...process.env,CE_MAC_SMOKE:'1',CI:'true'},timeout:30000});
 if(!fs.existsSync(target)||!fs.existsSync(backup)||fs.existsSync(next))throw new Error('Installer did not preserve old app and replace target');
 execFileSync('/usr/bin/codesign',['--verify','--deep','--strict',target]);console.log('Mac update smoke passed: real ZIP checksum, bundle identity, architecture, signature, fail-closed and replacement with backup');
})().catch(error=>{console.error(error);process.exit(1);});
