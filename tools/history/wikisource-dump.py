import bz2,re,urllib.request,subprocess
U='https://dumps.wikimedia.org/hewikisource/latest/hewikisource-latest-pages-articles-multistream.xml.bz2'
def index(pat):
    offs=[];hits=[];last=None
    for l in bz2.open('idx.bz2','rt',encoding='utf-8'):
        o,i,t=l.rstrip('\n').split(':',2); o=int(o)
        if o!=last: offs.append(o); last=o
        if re.search(pat,t): hits.append((o,i,t))
    offs.append(486905245); nxt=dict(zip(offs,offs[1:])); return hits,nxt
def pages(pat):
    h,n=index(pat); out={}
    for o in sorted({x[0] for x in h}):
        d=subprocess.run(['curl','-s','-r',f'{o}-{n[o]-1}',U],capture_output=True).stdout
        x=bz2.decompress(d).decode('utf-8')
        for p in re.findall(r'<page>.*?</page>',x,re.S):
            t=re.search('<title>(.*?)</title>',p).group(1)
            if re.search(pat,t):
                m=re.search(r'<text[^>]*>(.*?)</text>',p,re.S); out[t]=(m.group(1) if m else '').replace('&lt;','<').replace('&gt;','>').replace('&quot;','"').replace('&amp;','&')
    return out
