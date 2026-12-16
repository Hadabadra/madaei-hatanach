#!/usr/bin/env python3
"""check-spec.py <plugin-dir> [minApp=0.9.98.3] — every Otzaria.call method and manifest permission vs spec.json (dev)."""
import json,re,sys,os,glob
root=sys.argv[1]; MIN=sys.argv[2] if len(sys.argv)>2 else '0.9.98.3'
import urllib.request
SP='/tmp/spec-dev.json'
if not os.path.exists(SP): urllib.request.urlretrieve('https://raw.githubusercontent.com/Otzaria/otzaria/dev/docs/plugin-sdk/spec.json', SP)
spec=json.load(open(SP))
def v(s): return [int(x) for x in re.findall(r'\d+',s)]
methods=set(spec['apiMethods'].keys() if isinstance(spec['apiMethods'],dict) else spec['apiMethods'])
methods|=set(spec.get('undocumentedApiMethods') or [])
mmin=spec['methodMinVersions']; pmin=spec['permissionMinVersions']
perms=spec['permissions']; perms=set(perms.keys() if isinstance(perms,dict) else perms)
bad=[]
used=set()
for f in glob.glob(root+'/**/*.js',recursive=True)+glob.glob(root+'/**/*.html',recursive=True):
    if '/node_modules/' in f or '/_עבודה/' in f or '/tools/' in f or '/vendor/' in f or '/.git/' in f: continue
    try: t=open(f,encoding='utf-8',errors='ignore').read()
    except: continue
    for m in re.findall(r"""(?:Otzaria\.call|\bcall|\botz|callOtz)\(\s*['"]([a-z]+\.[A-Za-z_.]+)['"]""",t):
        used.add(m)
        if m not in methods: bad.append(f'UNKNOWN method {m} in {f}')
        elif m in mmin and v(mmin[m])>v(MIN): bad.append(f'method {m} needs {mmin[m]} ({f})')
man=json.load(open(os.path.join(root,'manifest.json')))
for p in man.get('permissions',[]):
    base=p.split(':')[0]
    if p not in perms and base not in perms: bad.append(f'UNKNOWN permission {p}')
    if p in pmin and v(pmin[p])>v(MIN): bad.append(f'permission {p} needs {pmin[p]}')
s=json.dumps(man)
for k in ['allowMultipleInstances','newTab','commentary']:
    if k in s: bad.append(f'manifest contains {k} (check min version)')
print(f'{len(used)} methods used; minApp={man.get("minAppVersion")}; problems: {len(bad)}')
for b in sorted(set(bad)): print(' -',b)
