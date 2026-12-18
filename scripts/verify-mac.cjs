// Audit the actual Mach-O executable slices, not merely the artifact filename.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const [appPath,arch]=process.argv.slice(2);
const required={arm64:['arm64'],x64:['x86_64'],universal:['arm64','x86_64']}[arch];
if(!appPath||!required)throw new Error('Usage: node scripts/verify-mac.cjs APP_PATH arm64|x64|universal');
const files=[path.join(appPath,'Contents/MacOS/ce-answers'),path.join(appPath,'Contents/Frameworks/Electron Framework.framework/Versions/A/Electron Framework')];
const frameworks=path.join(appPath,'Contents/Frameworks');
for(const item of fs.readdirSync(frameworks)){if(item.endsWith('.app')){const dir=path.join(frameworks,item,'Contents/MacOS');for(const executable of fs.readdirSync(dir))files.push(path.join(dir,executable));}}
for(const file of files){execFileSync('lipo',['-verify_arch',...required,file]);console.log(execFileSync('file',[file],{encoding:'utf8'}).trim());}
const minimum=execFileSync('/usr/libexec/PlistBuddy',['-c','Print :LSMinimumSystemVersion',path.join(appPath,'Contents/Info.plist')],{encoding:'utf8'}).trim();
if(minimum!=='12.0.0')throw new Error('Unexpected macOS minimum: '+minimum);
console.log('Architecture audit passed:',arch,'minimum macOS',minimum);
