"""Reads schedules.json back as plain references and checks that each verse is covered exactly once.
The verse counts come from a second source, the npm package "es-kjv" (King James Version).
Usage: python3 check.py schedules.json path/to/es-kjv/json/verses-1769.js"""
import collections,json,re,sys
count=collections.Counter()
for m in re.finditer(r'"((?:\d )?[A-Z][A-Za-z ]+) (\d+):(\d+)"\s*:',open(sys.argv[2]).read()):count[(m[1],int(m[2]))]+=1
for c,n in enumerate([17,17,11,16,16,13,13,14],1):count[('Song of Songs',c)]=n
chapters=collections.Counter(b for b,_ in count)
def verses(ref):
    ref=re.sub(r'^Psalm\b','Psalms',ref)
    b=max((a for a in chapters if ref==a or ref.startswith(a+' ')),key=len);t=ref[len(b):].strip()
    L=lambda c:count[(b,c)]
    if not t:s,e=(1,1),(chapters[b],L(chapters[b]))
    elif chapters[b]==1:q=[int(x) for x in t.split('-')];s,e=(1,q[0]),(1,q[-1])
    elif ':' not in t:q=[int(x) for x in t.split('-')];s,e=(q[0],1),(q[-1],L(q[-1]))
    else:
        q=t.split('-');s=tuple(map(int,q[0].split(':')))
        e=s if len(q)==1 else tuple(map(int,q[1].split(':'))) if ':' in q[1] else (s[0],int(q[1]))
    for c in range(s[0],e[0]+1):
        for v in range(s[1] if c==s[0] else 1,(e[1] if c==e[0] else L(c))+1):yield b,c,v
want={(b,c,v) for (b,c),n in count.items() for v in range(1,n+1)};ok=True
for days,plan in json.load(open(sys.argv[1])).items():
    seen=collections.Counter(v for d in plan for r in d for v in verses(r))
    good=len(plan)==int(days) and all(len(d)==6 for d in plan) and set(seen)==want and max(seen.values())==1
    ok&=good;print(days,'days:',len({v[0] for v in seen}),'books,',len({v[:2] for v in seen}),'chapters,',len(seen),'verses,','each once' if good else 'WRONG')
sys.exit(not ok)
