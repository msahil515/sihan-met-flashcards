"""entities + body lines -> structured text blocks (text untouched)"""
import pickle,re,json
E=pickle.load(open('ents.pkl','rb'))
RIGHT=523.5
def add(a,b):
    if not a: return b
    if a.endswith(' '): return a+b.lstrip()
    if re.search(r'[-‑–/]$',a): return a+b.lstrip()   # Word wrapped inside a hyphenated word
    return a+' '+b.lstrip()
clean=lambda t:re.sub(r'[\s\u200b]+',' ',t).strip()
def txt(sp): return ''.join(s[6] for s in sp)
def fword(sp):
    t=txt(sp).strip(); w=t.split(' ')[0]; return (max(s[2] for s in sp)-sp[0][0])*len(w)/max(1,len(t))
LAB={'Inclusions:':'inc','Exclusions:':'exc','Coded Elsewhere:':'cod','Coding Note:':'note'}
def rows9D90(body):
    X=lambda x:0 if x<200 else 1 if x<340 else 2
    R=[];cells=None
    bands=[(750,650,690),(750,690,745),(751,110,170),(751,185,245),(751,255,315),(751,325,400),(751,410,470),(751,480,500),(751,510,545),(751,555,575)]
    for p,a,b in bands:
        c=[[],[],[]]
        for l in body:
            if l['p']==p and a<l['y']<b:
                for s in l['sp']: c[X(s[0])].append((l['y'],s[6]))
        out=[]
        for col in c:
            z=''
            ps=[]
            for y,t in sorted(col,key=lambda q:q[0]):
                if ps and clean(t)[:1].islower(): ps[-1]+=' '+clean(t)
                else: ps.append(clean(t))
            if col is c[0]: ps=[' '.join(ps)] if ps else []
            out.append(ps)
        R.append(out)
    return R
stat=0
for e in E:
    out=[];mode='d';prev=None;code=bool(e['code']);kind=None
    body=e.get('body',[])
    if e['code']=='9D90':
        T=[l for l in body if (l['p']==750 and l['y']>650) or (l['p']==751 and l['y']<570)]
        ids={id(l) for l in T}; tb=rows9D90(T); body=[l for l in body if id(l) not in ids]
    if e['title']=='WHODAS 2.0 36-item version':
        T=[l for l in body if l['y']>585 and l['p']==1825]; ids={id(l) for l in T}; body=[l for l in body if id(l) not in ids]
        tb=[[[clean(l['sp'][0][6])],[clean(txt(l['sp'][1:]))]] for l in T]
    for l in body:
        sp=[s for s in l['sp']]; x=sp[0][0]
        lab=clean(sp[0][6]) if 'BoldItalic' in sp[0][3] else None
        t=txt(sp)
        if lab is None:
            m=re.match(r'\s*(Coded Elsewhere:|Inclusions:|Exclusions:|Coding Note:)',t)
            if m and 'BoldItalic' in sp[0][3]: lab=m[1]
        if t.startswith('This chapter contains the following'): out.append(['h',t]); mode='d'; prev=None; continue
        if lab in LAB:
            mode=LAB[lab]; rest=sp[1:]; out.append([mode,[]]); 
            if rest and txt(rest).strip(): out[-1][1].append(txt(rest)); prev=dict(y=l['y'],p=l['p'],x=rest[0][0],x2=rest[-1][2])
            else: prev=None
            continue
        if prev is None: gap=99; same=True
        else: same=prev['p']==l['p']; gap=l['y']-prev['y'] if same else 0
        if mode in('inc','exc','cod'):
            cont=prev is not None and ((same and gap<14.6) or (not same and x>prev['x0']+10))
            if x<(150 if code else 72)+5 and mode!='note' and not cont and False: pass
            if cont: out[-1][1][-1]=add(out[-1][1][-1],t)
            else: out[-1][1].append(t)
            if not cont or 'x0' not in (prev or {}): x0=x
            else: x0=prev['x0']
            prev=dict(y=l['y'],p=l['p'],x=x,x2=sp[-1][2],x0=x0); continue
        tgt=out[-1][1] if mode=='note' else None
        bul=re.match(r'\s*(•|\d+\.\s|[a-z]\.\s)',t)
        lim=14.6
        cont=prev is not None and not (bul and (x!=prev['x'] or 88<x<92)) and not re.match(r'\s*•',t) and ((same and gap<lim) or (not same and prev['x2']+3+fword(sp)>RIGHT))
        if mode=='note':
            if cont: tgt[-1]=add(tgt[-1],t)
            else: tgt.append(t)
        else:
            if cont and out and out[-1][0] in('p','l'): out[-1][-1]=add(out[-1][-1],t)
            elif re.match(r'\s*•',t): out.append(['l',re.sub(r'^\s*•\s*','',t)])
            elif bul and x>80 and x<120 and True: out.append(['n',t]) if False else out.append(['p',t])
            else: out.append(['p',t])
        prev=dict(y=l['y'],p=l['p'],x=x,x2=max(s[2] for s in sp if s[6].strip()),x0=x)
    for b in out: b[1]=clean(b[1]) if isinstance(b[1],str) else [clean(q) for q in b[1]]
    # first item of a "Coded Elsewhere" sits on the label line; keep x0
    if e['code']=='9D90':
        i=next(i for i,b in enumerate(out) if b[1].startswith('*1')) if any(isinstance(b[1],str) and b[1].startswith('*1') for b in out) else len(out)
        out.insert(i,['tb',tb])
    if e['title']=='WHODAS 2.0 36-item version': out.append(['tb',tb])
    e['b']=out
pickle.dump(E,open('mms_b.pkl','wb'))
from collections import Counter
print(Counter(b[0] for e in E for b in e['b']))
def show(q):
    for e in E:
        if e['code']==q or e['title']==q: print(e['code'],e['title'],e.get('range')); [print('   ',b if not isinstance(b[1],str) else [b[0],b[1][:200]]) for b in e['b']]
if __name__=='__main__':
    for q in('6A02','EC21.3','9D90','WHODAS 2.0 36-item version','6C50.0','Disorders due to addictive behaviours','6B01','Symptoms, signs or clinical findings, not elsewhere classified'): show(q)
