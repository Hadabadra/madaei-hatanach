import json,re,urllib.parse,subprocess,os,sys
idx=json.load(open('/tmp/idx.json'))  # curl -s https://www.sefaria.org/api/index/ -o /tmp/idx.json;he={}
def walk(n):
  if isinstance(n,list): [walk(x) for x in n]
  elif isinstance(n,dict):
    if 'title' in n and 'heTitle' in n: he[n['title']]=n['heTitle']
    if 'contents' in n: walk(n['contents'])
walk(idx)
T=[t for t in json.load(open('/tmp/tos-pick.json')) if 'Kifshutah' not in t and t!="Tosefta Ta'anit"]
ok=0
for t in T:
  f='/tmp/tos/'+re.sub(r'\W+','_',t)+'.json'
  if os.path.exists(f): ok+=1; continue
  r=subprocess.run(['curl','-s','https://www.sefaria.org/api/v3/texts/'+urllib.parse.quote(t)+'?version=hebrew'],capture_output=True,text=True)
  try:
    d=json.loads(r.stdout); txt=d['versions'][0]['text']
    json.dump({'title':t,'he':he.get(t,t),'text':txt},open(f,'w'),ensure_ascii=False); ok+=1
  except Exception as e: print('fail',t,str(e)[:80])
print('fetched',ok,'of',len(T))
