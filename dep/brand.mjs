import fs from 'node:fs'
import * as R from 'resedit'
let exe=R.NtExecutable.from(fs.readFileSync('win/electron.exe'),{ignoreCert:true})
let res=R.NtExecutableResource.from(exe)
let ic=R.Data.IconFile.from(fs.readFileSync('pro/app.ico'))
let group=R.Resource.IconGroupEntry.fromEntries(res.entries)[0]
console.log(group.id,group.lang)
R.Resource.IconGroupEntry.replaceIconsForResource(res.entries,group.id,group.lang,ic.icons.map(i=>i.data))
let v=R.Resource.VersionInfo.fromEntries(res.entries)[0]
for(let lang of v.getAllLanguagesForStringValues()){
 v.setStringValues(lang,{FileDescription:'CricCast Pro',ProductName:'CricCast Pro',InternalName:'CricCast Pro',OriginalFilename:'CricCast Pro.exe',CompanyName:'CricCast Pro',LegalCopyright:'CricCast Pro / Electron contributors'})
}
v.setFileVersion(2,0,0,0);v.setProductVersion(2,0,0,0);v.outputToResourceEntries(res.entries)
res.outputResource(exe)
fs.writeFileSync('win/CricCast Pro.exe',Buffer.from(exe.generate()))
