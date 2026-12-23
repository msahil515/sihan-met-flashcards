"""WHO CDDR (2024) -> structured blocks, text untouched. Input cddr.pkl (dumpcddr.py)."""
import pickle,re,json,html
R=pickle.load(open('cddr.pkl','rb'))
CODE=r'[0-9A-Z][A-Z][0-9A-Z]{2}(?:\.[0-9A-Zx]{1,3})?(?:[&/][0-9A-Z.]+)*'
B=[]      # output blocks
hidden=[]
dropped=[]  # (page,text) of repeated table furniture
esc=lambda s:html.escape(s,quote=False)
def white(s): return s[6]==0xffffff
def run(sp,base=None):
    """spans -> html with i/b/sup kept"""
    out='' ; 
    for s in sp:
        t=esc(s[8].replace('\t',' ').replace('\xa0',' '))
        if not t.strip(): out+=t; continue
        f=s[4]
        if base and s[5]<base*.72 and s[5]<7: t='<sup>'+t+'</sup>'
        elif f.startswith('MinionPro'):
            if 'BoldIt' in f or 'SemiboldIt' in f: t='<b><i>'+t+'</i></b>'
            elif f.endswith('It'): t='<i>'+t+'</i>'
            elif 'Bold' in f and not white(s): t='<b>'+t+'</b>'
        out+=t
    for k in 'ib': out=out.replace(f'</{k}><{k}>','')
    return out.replace('</i></b><b><i>','')
def join(a,b):
    pa=re.sub(r'<[^>]+>','',a); 
    if not pa.strip(): return b
    if pa.rstrip().endswith(' beh') and b.startswith('aviour'): return a.rstrip()+b   # WHO's page breaks this word across lines with no hyphen (p. 583)
    if pa.rstrip().endswith('\xad'): return re.sub(r'\xad\s*((?:</\w+>)*)\s*$',r'\1',a)+b.lstrip()
    if pa.endswith((' ','/')) or re.search(r'\w[-–]$',pa) : return a+b.lstrip()
    return a+' '+b.lstrip()
clean=lambda t:re.sub(r'\s+',' ',t).strip()
def vis(spans,tol=3.0):
    """group spans to visual lines"""
    L=[]
    big=max([s[5] for s in spans if s[8].strip()] or [0])
    sup=[s for s in spans if s[5]<big*.72 and s[5]<6.6]
    if len(sup)==len(spans): sup=[]
    sid={id(s) for s in sup}
    for s in sorted([s for s in spans if id(s) not in sid],key=lambda s:(s[2],s[1])):
        if not s[8].strip() and not L: continue
        for l in reversed(L[-6:]):
            t=6.5 if (s[5]<7 and l['sz']>=9) or (l['sz']<7 and s[5]>=9) or (s[5]<5.5 and l['sz']>=7) else tol
            if abs(l['y']-s[2])<=t: l['sp'].append(s); break
        else: L.append(dict(y=s[2],sz=s[5],sp=[s])); continue
        if s[5]>l['sz']: l['sz']=s[5]; l['y']=s[2]
    for s in sup:
        c=[l for l in L if -1<l['y']-s[2]<7 and any(abs(s[1]-z[3])<14 or z[1]<=s[1]<=z[3] for z in l['sp'])] or [l for l in L if abs(l['y']-s[2])<7]
        if c: min(c,key=lambda l:(abs(l['y']-s[2]-3)))['sp'].append(s)
        else: L.append(dict(y=s[2],sz=s[5],sp=[s])); L.sort(key=lambda l:l['y'])
    for l in L: l['sp'].sort(key=lambda s:s[1])
    return [l for l in L if any(s[8].strip() for s in l['sp'])]
def cell(spans):
    """table cell -> list of paragraphs"""
    out=[];prev=None
    for l in vis(spans,2.0):
        sp=l['sp'];t=''.join(s[8] for s in sp)
        while sp and not sp[0][8].strip(): sp=sp[1:]
        bold=('Bold' in sp[0][4] or 'Medium' in sp[0][4]); bul=bool(re.match(r'\s*•',sp[0][8])); it='Italic' in sp[0][4]
        h=run(sp,l['sz'])
        kind=(bold,it)
        if prev and not bul and l['y']-prev[0]<10.6 and prev[1]==kind: out[-1][1]=join(out[-1][1],h)
        else: out.append(['b' if bold else 'i' if it else 'p',h])
        if bul: out[-1][0]='l'
        prev=(l['y'],kind)
    return [[k,clean(re.sub(r'^\s*•','',t)) if k=='l' else clean(t)] for k,t in out]
lastT=None  # last open table
prevtext=None
sameparabreak=parabreak=None
fnpend=[]
def emit(b): B.append(b); return b
for p,L,D in R:
    if p<-1 or p in(0,) or p>834: continue
    if p<1 and p!=-1: continue
    BOT=835 if 754<=p<=809 else 802
    S=[s for s in L if 45<s[2]<BOT and s[1]<590 and not(p==265 and s[2]<199 and s[5]<20)]  # p265: leftover text painted over by the title band
    if not any(s[8].strip() for s in S): continue
    if p==834: S=[s for s in S if s[8].strip()]
    small=[s for s in S if s[4].startswith('Inter') and s[5]<=9.1 or (s[4]=='Symbol' and s[5]<9)]
    segs=sorted({(round(r[0][1],1),round(r[0][0],1),round(r[0][2],1)) for r in D if abs(r[0][3]-r[0][1])<1 and 45<r[0][1]<BOT and r[0][2]-r[0][0]>30})
    table=None
    if sum(1 for s in small if s[8].strip())>=15:
        cs={(a,b) for _,a,b in segs if a>20 and b<580}
        cs={c for c in cs if not any(o!=c and o[0]>=c[0]-1 and o[1]<=c[1]+1 for o in cs)}
        cols=[]
        for c in sorted(cs):
            if not cols or c[0]>=cols[-1][1]-3: cols.append(c)
        ys=[]
        for y,a,b in segs:
            if any(abs(a-c[0])<3 for c in cols) and (b-a)<520 or (a>20 and b<580):
                if not ys or y-ys[-1]>3: ys.append(y)
        table=(cols,ys)
    used=set()
    pre=[];post=[]
    if table:
        cols,ys=table
        y0,y1=ys[0],ys[-1]
        T=[s for s in small if y0<s[2]<y1+2]
        # last row may run past the final rule when the table continues overleaf
        rows=[]
        for a,b in zip(ys,ys[1:]):
            band=[s for s in T if a<s[2]<=b+.5]
            if not any(s[8].strip() for s in band): continue
            row=[]
            for i,(ca,cb) in enumerate(cols):
                hi=cols[i+1][0] if i+1<len(cols) else 999
                lo=ca if i else 0
                row.append(cell([s for s in band if lo-1<=s[1]<hi-1]))
            rows.append(row)
        used={id(s) for s in T}
        rest=[s for s in S if id(s) not in used]
        pre=[s for s in rest if s[2]<=y0]; post=[s for s in rest if s[2]>y0]
    else: pre=S
    def flow(S,p):
        global prevtext
        if not any(s[8].strip() for s in S): return
        first=True
        # pills: white code labels
        pills=[s for s in S if s[4].startswith('MinionPro') and white(s)]
        PL=[]
        for l in vis(pills,2): 
            t=clean(''.join(s[8] for s in l['sp']))
            r=[d for d in D if d[1] and d[0][0]-2<=l['sp'][0][1] and d[0][2]>=l['sp'][-1][1] and d[0][1]<l['y']-2<d[0][3] and d[0][3]-d[0][1]<60]
            f=min(r,key=lambda d:(d[0][2]-d[0][0])*(d[0][3]-d[0][1]))[1] if r else None
            grey=bool(f and max(f)-min(f)<.06 and .3<f[0]<.95)
            PL.append(dict(y=l['y'],x=l['sp'][0][1],t=t,grey=grey,used=False))
        for a,b in zip(PL,PL[1:]):
            if a['t'].endswith('/') and 0<b['y']-a['y']<17 and abs(a['x']-b['x'])<25: b['t']=a['t']+' '+b['t']; b['y']=(a['y']+b['y'])/2; a['t']=None
        PL=[q for q in PL if q['t']]
        if p==78: hidden.append((78,'6D10')); PL=[q for q in PL if q['t']!='6D10']  # painted over by the visible 6C90 label
        ids={id(s) for s in pills}
        body=[s for s in S if id(s) not in ids]
        fn=[s for s in body if s[4].startswith('Inter') and s[5]<=7 and s[6]==0x5a5a5b or (s[4].startswith('Inter') and s[5]<=6.6)]
        fid={id(s) for s in fn}
        body=[s for s in body if id(s) not in fid]
        twocol= 16<=p<=20 or 811<=p<=834
        lines=[]
        if twocol:
            full=[];lc=[];rc=[]
            for l in vis([s for s in body if s[1]<298]): lc.append(l)
            for l in vis([s for s in body if s[1]>=298]): rc.append(l)
            # spans that start right of the split but continue a full-width left line
            keep=[]
            for r in rc:
                m=[] if p<=20 else [l for l in lc if abs(l['y']-r['y'])<3 and r['sp'][0][1]-max(s[3] for s in l['sp'] if s[8].strip())<9]
                if m: m[0]['sp']+=r['sp']; m[0]['full']=1
                else: keep.append(r)
            rc=keep
            for l in lc:
                if p>20 and max(s[3] for s in l['sp'])>303: l['full']=1
                if any(s[4].startswith('Inter') and s[5]>=10 for s in l['sp']) : l['full']=1
            fy=sorted(l['y'] for l in lc if l.get('full'))
            band=lambda y:sum(1 for f in fy if f<=y+1)
            allb=sorted({band(l['y']) for l in lc+rc})
            for b in allb:
                lines+= [l for l in lc if band(l['y'])==b]+[l for l in rc if band(l['y'])==b]
        else: lines=vis(body)
        prevline=None
        boxes=[d[0] for d in D if d[1] and d[0][0]>90 and d[0][2]<520 and d[0][3]-d[0][1]>45 and d[0][2]-d[0][0]>250 and min(d[1])>.6]
        for l in lines:
            sp=[s for s in l['sp']]
            while sp and not sp[0][8].strip(): sp=sp[1:]
            if not sp: continue
            s0=sp[0]; f=s0[4]; sz=s0[5]; col=s0[6]
            box=any(b[0]<s0[1] and b[1]<l['y']<b[3] for b in boxes)
            x2=max(s[3] for s in sp if s[8].strip())
            bul=re.match(r'\s*•',s0[8])
            kind=None
            if f.startswith('Inter'):
                if sz>=18: kind='h1'
                elif col==0xffffff: kind='hd'
                elif sz>=13.5: kind='h2'
                elif f=='Inter-Regular' and 9.8<=sz<=12.3 and (re.match(r'(Table|Box) ',''.join(s[8] for s in sp)) or (prevline and prevline[0]=='cap' and l['y']-prevline[1]<16)): kind='cap'
                elif sz<=9.1: kind='tn'
                elif 'Semi' in f or 'Bold' in f: kind='h4' if sz>=10.8 else 'h5'
                elif sz>=10.8: kind='h3'
                else: kind='h5'
                x=s0[1]
                h=run(sp,sz)
                if prevline and prevline[0]==kind and 0<l['y']-prevline[1]<sz*1.62 and abs(prevline[2]-sz)<.6 and prevline[4]==f and (kind!='tn' or not bul) and not (kind in('h3','h5') and sameparabreak(prevline,x2,sp)):
                    B[-1]['t']=join(B[-1]['t'],h); B[-1]['y2']=l['y']
                else: 
                    b=emit(dict(k=kind,t=h,p=p,y=l['y'],y2=l['y'],x=x))
                    if col==0x808285: b['g']=1
                    if kind=='tn' and bul: b['k']='tl'
                    if box: b['box']=1
                prevline=(kind,l['y'],sz,x2,f,x,l); prevtext=None if kind!='tn' else prevtext; first=False
                continue
            # serif text
            plain=''.join(s[8] for s in sp).replace('\t',' ')
            lvl=0;tx=s0[1]
            if bul:
                sp2=list(sp); s=list(sp2[0]); s[8]=re.sub(r'^\s*•\s*','',s[8]); sp2[0]=tuple(s)
                while sp2 and not sp2[0][8].strip(): sp2=sp2[1:]
                tx=sp2[0][1] if sp2 else tx
                if sp2 and tx==s0[1]: tx+=9.8
                lvl=1 if s0[1]<119 else 2 if s0[1]<136 else 3
                b=emit(dict(k='li',l=lvl,t=run(sp2,10.5),p=p,y=l['y'],y2=l['y'],x=tx))
            else:
                # code row?
                m=re.match(r'\s*('+CODE+r'(?: ?[&/] ?'+CODE+r')*)(?=\s|$|\()',plain)
                gap=None
                if m:
                    c='';i=0
                    while i<len(sp) and len(re.sub(r'\s','',c))<len(re.sub(r'\s','',m[1])): c+=sp[i][8]; i+=1
                    tail=[s for s in sp[i:] if s[8].strip()]
                    if clean(c)==clean(m[1]) or re.sub(r'\s','',c)==re.sub(r'\s','',m[1]):
                        if tail:
                            lead=len(tail[0][8])-len(tail[0][8].lstrip())
                            gap=tail[0][1]-sp[i-1][3]
                    elif re.match(r'\s*'+re.escape(m[1])+r'[ ]*\t',''.join(s[8] for s in sp)): gap=99
                if m and gap is not None and (gap>9 or '\t' in ''.join(s[8] for s in sp)[:len(m[0])+2]):
                    full=run(sp,10.5); 
                    # strip code from html
                    k=0;cc=re.sub(r'\s','',esc(m[1])); 
                    txt=''.join(s[8] for s in sp); 
                    n=0;j=0;need=re.sub(r'\s','',m[1])
                    while n<len(need): 
                        if not txt[j].isspace(): n+=1
                        j+=1
                    restsp=[];acc=0
                    for s in sp:
                        a=acc;acc+=len(s[8])
                        if acc<=j: continue
                        q=list(s); q[8]=s[8][max(0,j-a):]; restsp.append(tuple(q))
                    vis_rest=[s for s in restsp if s[8].strip()]
                    txx=vis_rest[0][1] if vis_rest else 999
                    b=emit(dict(k='c',c=clean(m[1]),t=run(restsp,10.5),p=p,y=l['y'],y2=l['y'],x=txx,x0=s0[1]))
                    if vis_rest and vis_rest[0][6]==0x58595b: b['g']=1
                else:
                    h=run(sp,10.5); pt=prevtext; cont=False
                    if pt is not None:
                        if pt.get('pp',pt['p'])==p and prevline and not twocol or (twocol and pt.get('pp',pt['p'])==p):
                            g=l['y']-pt['y2']
                            cont= (g<14.6 and g>0 or (twocol and g<0 and not re.match(r'\s*\d+\.\s',plain) and pt.get('ref'))) 
                            if pt['k']=='c': cont=cont and abs(s0[1]-pt['x'])<16 and not re.match(r'\s*Specify',plain)
                            elif pt['k']=='li': cont=cont and abs(s0[1]-pt['x'])<4
                            elif cont and not pt.get('ref'): cont=not parabreak(pt,sp,box) or (pt['k']=='p' and plain.strip()[:1].islower() and re.sub(r'<[^>]+>','',pt['t']).rstrip()[-1:].isalpha() or pt['t'].rstrip().endswith(('posturing,',)))
                            if re.match(r'\s*'+CODE+r'\s+(…|[A-Z][a-z])',plain) and pt['k']!='li' and (pt['k']=='c' or re.match(CODE+r'\s',re.sub('<[^>]+>','',pt['t']))): cont=False
                            if re.match(r'\s*\d+\.\t',''.join(s[8] for s in sp)) and twocol: cont=False
                        elif first:
                            q=re.sub(r'<[^>]+>','',pt['t']).rstrip()
                            nx=re.sub(r'<[^>]+>','',h).lstrip()
                            cont=(pt['k'] in('p','li','c')) and (not re.search(r'[.:;!?]["”’)]*$',q) or nx[:1].islower())
                            if pt['k']=='li' and abs(s0[1]-pt['x'])>14: cont=False
                            if pt['k']=='p' and s0[1]-pt['x']>25: cont=False
                            if re.match(r'\s*Specify',plain) or re.match(r'\s*'+CODE+r'\s+[…A-Z]',plain): cont=False
                            if twocol: cont=bool(pt.get('ref')) and not re.match(r'\s*\d+\.\s',plain)
                    if cont:
                        pt['t']=join(pt['t'],h); pt['y2']=l['y']; pt['pp']=p; pt['x2']=x2
                        prevline=('txt',l['y'],sz,x2,f,s0[1],l); first=False; continue
                    b=emit(dict(k='p',t=h,p=p,y=l['y'],y2=l['y'],x=s0[1],x0=s0[1]))
                    if twocol and re.match(r'\s*\d+\.\s',plain): b['ref']=1
                    if col==0x58595b: b['g']=1
            b['x2']=x2
            if box: b['box']=1
            prevtext=b; prevline=('txt',l['y'],sz,x2,f,s0[1],l); first=False
        # attach pills to titles
        for q in PL:
            c=[b for b in B if b['p']==p and b['k'] in('hd','h3','h4','h2','h5') and 'code' not in b and b['x']>q['x'] and b['y']-9<=q['y']<=b['y2']+9]
            if c:
                b=min(c,key=lambda b:abs((b['y']+b['y2'])/2-q['y'])); b['code']=q['t']; b['y']=min(b['y'],q['y'])
                if q['grey']: b['g']=1
            else:
                hidden.append((p,q['t']))  # leftover label under another object, not visible on WHO's page
        for l in vis(fn):
            t=run(l['sp'],None); 
            if re.match(r'\s*\d+\s',re.sub('<[^>]+>','',t)) or not B or B[-1]['k']!='fn': emit(dict(k='fn',t=t,p=p,y=l['y'],y2=l['y'],x=0))
            else: B[-1]['t']=join(B[-1]['t'],t)
    def wordw(sp):
        t=''.join(s[8] for s in sp).strip(); w=t.split(' ')[0]; 
        wd=max(s[3] for s in sp)-sp[0][1]
        return wd*len(w)/max(1,len(t))
    def sameparabreak(pl,x2,sp): return False
    def parabreak(pt,sp,box):
        right=468 if box else 498.5
        if pt['x']>150 and not box: right=min(right,498.5)
        return pt.get('x2',999)+2.6+wordw(sp)<right-4
    flow(pre,p)
    if table:
        contd=False
        if B and B[-1]['k']=='cap' and 'contd' in B[-1]['t']: dropped.append((p,B.pop()['t'])); contd=True
        if p>754: contd=True
        if contd and lastT:
            if [[c[1] for c in x] for x in rows[0]]==[[c[1] for c in x] for x in lastT['rows'][0]]: dropped.append((p,' '.join(c[1] for x in rows[0] for c in x))); rows=rows[1:]
            else: print('HEAD differs',p,rows[0][:3])
            if rows and not rows[0][0]:
                for a,b in zip(lastT['rows'][-1],rows[0]):
                    if a and b and a[-1][0]==b[0][0] and a[-1][0] in 'pl' and not re.search(r'[.:;)]$',a[-1][1]) and b[0][1][:1].islower(): a[-1][1]=join(a[-1][1],b[0][1]); b=b[1:]
                    a+=b
                rows=rows[1:]
            lastT['rows']+=rows; lastT['ps'].append(p)
        else:
            lastT=emit(dict(k='tb',rows=rows,p=p,y=ys[0],y2=ys[-1],x=0,t='',ps=[p])); prevtext=None
        flow(post,p)
CR=re.compile(r'^((?:<b>)?)('+CODE+r'(?:/'+CODE+r')*)((?:</b>)?) (?=(?:<b>)?(?:…|[A-Z][a-z-]|with|without|currently|current|unspecified))(.*)$')
for i,b in enumerate(B):
    b['t']=clean(b['t'])
    if b['k']=='tl': b['t']=clean(re.sub('^•','',b['t']))
    if b['k'] in('h3','h5') and b['x']>150 and 'code' in b: b['k']='pl'
    if b['k']=='h5' and 'code' in b: b['k']='h3'
for i,b in enumerate(B):
    if b['k']=='p' and len(b['t'])<200:
        m=CR.match(b['t'])
        nb=[B[j] for j in(i-1,i+1) if 0<=j<len(B)]
        if m and (b.get('box') or any(z['k']=='c' or (z['k']=='p' and CR.match(z['t'])) for z in nb)):
            b['k']='c'; b['c']=m[2]; b['t']=m[1]+m[4] if m[3]=='' else m[4]
pickle.dump((B,dropped,hidden),open('blocks.pkl','wb'))
from collections import Counter
print(len(B),Counter(b['k'] for b in B)); print('hidden',hidden); print(Counter(b.get('code') is None for b in B if b['k']=='hd'))
