"""Independent check of the ICD-11 MMS text: poppler's reading of WHO's print PDF vs. the app blocks."""
import pickle,re,subprocess
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
E=pickle.load(open('mms_b.pkl','rb'))
def pg(r): return subprocess.run(['pdftotext','-raw','-x','0','-y','60','-W','596','-H','719','-f',str(r),'-l',str(min(r+99,2563)),'dl/print/ICD-11-MMS-en.pdf','-'],capture_output=True,text=True).stdout
with ThreadPoolExecutor(12) as ex: T=''.join(ex.map(pg,range(1,2564,100)))
pages=T.split('\f')
sq=lambda t:re.sub(r'[\s\u200b\ufeff\u00ad•\uf0b7]+','',t).replace('\u2011','-')
S=[sq(p) for p in pages]
q=lambda t:sq(t).replace('"',"'").replace('“',"'").replace('”',"'").replace('’',"'").replace('‘',"'")
app=Counter();bad=[]
def flat(b):
    if b[0]=='tb': return [c for r in b[1] for x in r for c in x]
    return [b[1]] if isinstance(b[1],str) else b[1]
L={'inc':'Inclusions:','exc':'Exclusions:','cod':'CodedElsewhere:','note':'CodingNote:'}
for e in E:
    near=''.join(S[e['p']-1:(e['body'][-1]['p'] if e['body'] else e['p'])+1])
    app+=Counter(e['code']+q(e['title'])+q(e.get('range','')))
    if q(e['title']) not in q(near): bad.append(('T',e['code'],e['title']))
    for b in e['b']:
        if b[0] in L: app+=Counter(L[b[0]])
        for t in flat(b):
            app+=Counter(q(t))
            if sq(t) not in near: bad.append((b[0],e['code'],t[:90]))
i=next(i for i,p in enumerate(S) if p.startswith('CHAPTER01Certain'))
src=Counter(q(''.join(S[i:])))
d={c:(app[c],src[c]) for c in set(app)|set(src) if app[c]!=src[c]}
print('entries',len(E),'chars app',sum(app.values()),'src',sum(src.values()),'diff',d); print('not verbatim',len(bad)); [print(b) for b in bad[:40]]
