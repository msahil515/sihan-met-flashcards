import fitz,pickle
d=fitz.open('dl/cddr.pdf');out=[]
for i in range(d.page_count):
    t=d[i];L=[]
    for b in t.get_text('dict',flags=fitz.TEXT_PRESERVE_WHITESPACE)['blocks']:
        for l in b.get('lines',[]):
            for s in l['spans']: L.append((b['number'],round(s['bbox'][0],1),round(s['origin'][1],1),round(s['bbox'][2],1),s['font'],round(s['size'],1),s['color'],s['flags'],s['text']))
    D=[(tuple(round(v,1) for v in r['rect']),r.get('fill'),r.get('type')) for r in t.get_drawings()]
    out.append((i-17,L,D))
pickle.dump(out,open('cddr.pkl','wb'))
