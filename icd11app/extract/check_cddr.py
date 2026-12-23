"""Independent check: poppler (pdftotext) vs. the blocks built from MuPDF. Letters, order, words."""
import pickle,re,subprocess,html,sys
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
B,dropped,hidden=pickle.load(open('blocks.pkl','rb'))
strip=lambda h:html.unescape(re.sub(r'<[^>]+>','',h))
def pg(i): return subprocess.run(['pdftotext','-raw','-x','0','-y','45','-W','594','-H','790' if 754<=i-18<=809 else '760','-f',str(i),'-l',str(i),'dl/cddr.pdf','-'],capture_output=True,text=True).stdout
with ThreadPoolExecutor(12) as ex: P=dict(zip(range(-1,835),ex.map(pg,range(17,853))))
P={k:v for k,v in P.items() if k!=0 and k<=834}
N={'ﬁ':'fi','ﬂ':'fl','ﬀ':'ff','ﬃ':'ffi','ﬄ':'ffl'}
def sq(t):
    for a,b in N.items(): t=t.replace(a,b)
    return re.sub(r'[\s•\u00ad\u200b\x0c\uf0b7\x07]+','',t)
def texts(b):
    if b['k']=='tb': return [c[1] for r in b['rows'] for x in r for c in x]
    return ([b['code']] if 'code' in b else [])+([b['c']] if 'c' in b else [])+[b['t']]
app=Counter();src=Counter()
for b in B:
    for t in texts(b): app+=Counter(sq(strip(t)))
for p,t in dropped: app+=Counter(sq(strip(t)))
for p,t in hidden: app+=Counter(sq(t))
for t in P.values(): src+=Counter(sq(t))
d={c:(app[c],src[c]) for c in set(app)|set(src) if app[c]!=src[c]}
print('chars app',sum(app.values()),'src',sum(src.values()),'diff',d)
S={p:sq(t) for p,t in P.items()}
for b in B:   # set aside code labels and footnotes, which sit between lines in the raw stream
    if b['k']=='fn': 
        f=sq(strip(b['t'])); S[b['p']]=S[b['p']].replace(f,'')+f
C2=re.compile(r'(?m)^(?:[0-9A-Z][A-Z][0-9A-Z]{2}(?:\.[0-9A-Zxy]{1,4})? ?/?|XS\w\w)\s*$')
S2={p:sq(C2.sub('',t)) for p,t in P.items()}
for b in B:
    if b['k']=='fn': f=sq(strip(b['t'])); S2[b['p']]=S2[b['p']].replace(f,'')+f
if len(sys.argv)>1:
    pa=Counter();
bad=0;badl=[]
for b in B:
    ps=b.get('ps',[b['p']])
    near=''.join(S.get(q,'') for q in range(ps[0],ps[-1]+2))
    for t in texts(b):
        s=sq(strip(t))
        if s and s not in near and s not in ''.join(S2.get(q,'') for q in range(ps[0],ps[-1]+2)): bad+=1; badl.append((b['p'],b['k'],strip(t)[:150]))
print('blocks not found verbatim',bad)
for x in badl[:int(sys.argv[1]) if len(sys.argv)>1 else 40]: print(x)

hid265=[z for z in re.split(r'\n',subprocess.run(['pdftotext','-raw','-x','0','-y','95','-W','594','-H','105','-f','283','-l','283','dl/cddr.pdf','-'],capture_output=True,text=True).stdout)]
print('p265 painted-over text:',' '.join(hid265)[:700])
def toks(t):
    for a,b in N.items(): t=t.replace(a,b)
    t=re.sub(r'(?<=\w)[-–/]\n',lambda m:m[0][0],t.replace('\u00ad\n',''))
    return re.sub('[•\u00ad\uf0b7]',' ',t).split()
W=Counter(w for t in P.values() for w in toks(t))
AW=Counter(w for b in B for t in texts(b) for w in strip(t).split())
new=[(w,n) for w,n in AW.items() if w not in W]
miss=[(w,n) for w,n in W.items() if w not in AW]
print('app tokens not in source',len(new),new[:120]); print('source tokens not in app',len(miss),miss[:120])
