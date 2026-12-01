// הטבעה מחדש של CHANGELOG.md ו-ROADMAP.md אחרי עריכה ידנית (אותו פורמט של tools/release.js)
const fs=require('fs'),path=require('path');const root=path.resolve(__dirname,'../..');const p=f=>path.join(root,f);
const cl=fs.readFileSync(p('CHANGELOG.md'),'utf8');
fs.writeFileSync(p('guides/_shared/changelog-embedded.js'),`// נוצר אוטומטית על ידי build/pack.ps1 מתוך CHANGELOG.md - אל תערכו ביד, זה יידרס.\r\nconst EMBEDDED_CHANGELOG_MD = ${JSON.stringify(cl)};\r\n`);
if(fs.existsSync(p('ROADMAP.md'))){const rm=fs.readFileSync(p('ROADMAP.md'),'utf8');const f='guides/_shared/roadmap-embedded.js';const old=fs.readFileSync(p(f),'utf8');const head=old.split('const ')[0];fs.writeFileSync(p(f),head+'const EMBEDDED_ROADMAP_MD = '+JSON.stringify(rm)+';\r\n');}
console.log('reembedded');
