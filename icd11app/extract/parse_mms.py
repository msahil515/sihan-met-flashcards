"""ICD-11 MMS 2026-01: codes/titles/tree from WHO's tabulation file, texts from WHO's print PDF (mms.pkl).
Every heading in the PDF must match the next tabulation row exactly, or this stops."""
import pickle,csv,re,json,unicodedata
csv.field_size_limit(10**9)
raw=open('dl/tab/SimpleTabulation-ICD-11-MMS-en.txt',encoding='utf-8-sig').read().split('\n')
H=raw[0].rstrip('\r').split('\t'); recs=[]
for ln in raw[1:]:
    if re.match(r'(http://id\.who\.int/icd/entity/\d+)?\thttp://id\.who\.int/icd/release/',ln): recs.append(ln.rstrip('\r'))
    elif ln.strip(): recs[-1]+='\n'+ln.rstrip('\r')   # coding notes contain line breaks
rows=[]
for x in recs:
    c=[(v[1:-1].replace('""','"') if v[:1]=='"' and v[-1:]=='"' else v) for v in x.split('\t')]
    r=dict(zip(H,c+['']*20)); rows.append(r)
ents=[]
for r in rows:
    m=re.match(r'((?:- )*)(.*)$',r['Title'],re.S)
    ents.append(dict(code=r['Code'],title=m[2].strip(),depth=len(m[1])//2,kind=r['ClassKind'],ch=r['ChapterNo'],uri=r['Foundation URI'],lin=r['Linearization URI'],parent=r['Parent'],
        note=(r.get('CodingNote') or '').strip(),sec=r['Primary tabulation']))
R=pickle.load(open('mms.pkl','rb'))
norm=lambda s:re.sub(r'\s+',' ',s.replace('\u2011','-').replace('\xa0',' ')).strip()
key=lambda s:re.sub(r'[\u200b\ufeff\xad\s\u2011\-]+','',s).translate({34:39,0x201c:39,0x201d:39,0x2018:39,0x2019:39})
# visual lines: merge fragments on the same baseline
lines=[]
start=None
for p,L in R:
    if p<38: continue
    vis={}
    for l in L:
        for s in l:
            if s[4]<2 or s[1]>785 or not s[6].strip(): continue
            y=next((k for k in vis if abs(k-s[1])<3),s[1]); vis.setdefault(y,[]).append(s)
    first=True
    for y in sorted(vis):
        sp=sorted(vis[y]); lines.append(dict(p=p,y=y,x=sp[0][0],sp=sp,t=''.join(s[6] for s in sp),first=first,f=sp[0][3],sz=sp[0][4],col=sp[0][5])); first=False
lines=lines[next(i for i,l in enumerate(lines) if l['sz']==18.0):]
heads=[]; i=0; cur=None; out=[]
def is_code(l): return l['x']<73 and ((l['sz']==11.0 and l['col']==16777215) or (l['f']=='Arial-BoldMT' and l['sz']==10.0))
errs=[]
n=0
def starts(e,l):
    if e is None: return False
    w=key(e['title'])
    if e['code']:
        t=l['t'].strip()
        return is_code(l) and t.startswith(e['code']) and w[:25].startswith(key(t[len(e['code']):])[:25])
    if e['kind']=='chapter': return l['sz']==18.0
    t=key(l['t']); return l['x']<73 and l['f']!='ArialMT' and 'BoldItalic' not in l['f'] and not t.startswith('Thischaptercontains') and (t.startswith(w) or (len(t)>12 and w.startswith(t)))
for q,e in enumerate(ents):
    nx=ents[q+1] if q+1<len(ents) else None
    if n>=len(lines): errs.append(('END',e)); break
    l=lines[n]
    want=key(e['title'])
    e['p']=l['p']
    if e['code']:
        c=e['code']
        if not is_code(l) or not l['t'].strip().startswith(c): errs.append(('code',e['code'],e['title'],l['p'],l['t']));break
        got=l['t'].strip()[len(c):]; n+=1
    else:
        got=l['t']; n+=1
        if e['kind']=='chapter' and re.match(r'CHAPTER',got): got=lines[n]['t']; n+=1
    # title may wrap
    def ok(g):
        g=key(g)
        if g==want: return True
        if not e['code']: # block: title + (range)
            return g.startswith(want) and re.fullmatch(r'\([0-9A-Z.]+\)',g[len(want):]) is not None
        return False
    k=0
    while not ok(got) and k<6:
        got=got.rstrip()+' '+lines[n]['t']; n+=1;k+=1
    if not ok(got): errs.append(('title',e['code'],e['title'],l['p'],got[:200]));break
    if not e['code'] and re.match(r'\([0-9A-Z.]+[\s\u2011-]',lines[n]['t']) and re.search(r'\)\s*$',lines[n]['t']) and ok(got+lines[n]['t']): got=got.rstrip()+' '+lines[n]['t'].strip(); n+=1
    if not e['code'] and e['kind']!='chapter':
        m=re.search(r'\(([0-9A-Z.]+)[\s\u2011-]*([0-9A-Z.]*)\s*\)\s*$',got)
        if len(key(got))>len(want): e['range']=norm(got)[len(norm(e['title'])):].strip()
    # body until next heading
    body=[]
    bodyx=151 if e['code'] else 72
    while n<len(lines):
        b=lines[n]
        if starts(nx,b): break
        body.append(b);n+=1
    e['body']=body
print(len(ents),'entities; matched',sum('body' in e for e in ents),'lines left',len(lines)-n); print(errs[:3])
pickle.dump(ents,open('ents.pkl','wb'))
