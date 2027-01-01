"""Reads the World English Bible (public domain) from the npm package "world-english-bible".
Set BIBLE_DATA to the folder that holds its json files."""
import json,os,collections
END={}
D=os.path.join(os.environ.get('BIBLE_DATA','bible-data'),'')
def load(b):
    v=collections.OrderedDict(); types=collections.Counter(); brk=set(); pend=None; ends={}
    for x in json.load(open(D+b+'.json')):
        t=x['type']; types[t]+=1
        if 'verseNumber' in x:
            k=(x['chapterNumber'],x['verseNumber'])
            if k not in v:
                v[k]=0
                if pend: brk.add(k)
            if x.get('value','').strip(): ends[k]=x['value'].strip().rstrip('”’"\')]')[-1:]
            v[k]+=len(x.get('value','').split()); pend=None
        elif t in('paragraph start','stanza start'): pend=t
    END.setdefault(b,ends)
    return v,brk,types
