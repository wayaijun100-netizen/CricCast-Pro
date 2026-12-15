set -eu
if [ -d pro/data ]; then echo "Move local data out of pro before packaging"; exit 1; fi
dep/node_modules/.bin/asar pack pro win/resources/app.asar
python - <<'PY'
from pathlib import Path
with open('files.nsh','w') as f:
 for p in sorted(Path('win').rglob('*'),reverse=True):
  if p.name in ['electron.exe','default_app.asar']:continue
  print(('RMDir' if p.is_dir() else 'Delete')+' "$INSTDIR\\'+str(p.relative_to('win')).replace('/','\\')+'"',file=f)
PY
makensis -V2 installer.nsi
7z t out/CricCast-Pro-Setup-x64.exe | tail -15
7z x -y -overified out/CricCast-Pro-Setup-x64.exe >installation-test.log
cmp verified/resources/app.asar win/resources/app.asar
cmp "verified/CricCast Pro.exe" "win/CricCast Pro.exe"
file "verified/CricCast Pro.exe"
