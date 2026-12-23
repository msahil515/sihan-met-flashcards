import fitz,pickle
d=fitz.open('dl/print/ICD-11-MMS-en.pdf')
from concurrent.futures import ProcessPoolExecutor
def f(r):
    d=fitz.open('dl/print/ICD-11-MMS-en.pdf');out=[]
    for p in range(*r):
        L=[]
        for b in d[p].get_text('dict',flags=fitz.TEXT_PRESERVE_WHITESPACE|fitz.TEXT_PRESERVE_LIGATURES)['blocks']:
            for l in b.get('lines',[]):
                L.append([(round(s['bbox'][0],1),round(s['origin'][1],1),round(s['bbox'][2],1),s['font'],round(s['size'],1),s['color'],s['text']) for s in l['spans']])
        out.append((p+1,L))
    return out
if __name__=='__main__':
    N=d.page_count
    with ProcessPoolExecutor(8) as ex: R=sum(ex.map(f,[(i,min(i+100,N)) for i in range(0,N,100)]),[])
    pickle.dump(R,open('mms.pkl','wb'));print(len(R))
