"""Writes verses.js: how many verses each chapter has. Uses the npm package "es-kjv" (King James Version), as check.py does.
Usage: python3 verses.py path/to/es-kjv/json/verses-1769.js ../verses.js"""
import collections,json,re,sys
count=collections.defaultdict(collections.Counter)
for m in re.finditer(r'"((?:\d )?[A-Z][A-Za-z ]+) (\d+):(\d+)"\s*:',open(sys.argv[1]).read()):count[m[1]][int(m[2])]+=1
count['Song of Songs']=dict(enumerate([17,17,11,16,16,13,13,14],1))
books=re.findall(r'\["([^"]+)",(\d+)\]',open(sys.argv[2].replace('verses.js','schedules.js')).read().split('const SCHEDULES')[0])
out={}
for name,chapters in books:
    c=count['Psalms' if name=='Psalm' else name]
    assert sorted(c)==list(range(1,int(chapters)+1)),name
    out[name]=[c[i] for i in range(1,int(chapters)+1)]
total=(len(out),sum(map(len,out.values())),sum(map(sum,out.values())))
print('books, chapters, verses:',total);assert total==(66,1189,31102)
open(sys.argv[2],'w').write('// Built by tools/verses.py. Verses in each chapter.\nconst VERSES='+json.dumps(out,separators=(',',':'))+';\n')
