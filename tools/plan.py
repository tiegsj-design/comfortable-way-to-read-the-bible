"""Splits the whole Bible into N days of six readings, one from each section, balanced by word count.
Usage: BIBLE_DATA=folder python3 plan.py 313 out.json"""
import sys,os,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from load import *
SEC=[("Genesis to Esther","Genesis Exodus Leviticus Numbers Deuteronomy Joshua Judges Ruth 1_Samuel 2_Samuel 1_Kings 2_Kings 1_Chronicles 2_Chronicles Ezra Nehemiah Esther"),
("Psalms","Psalms"),("Wisdom","Proverbs Ecclesiastes Song_of_Songs Job"),
("Isaiah to Malachi","Isaiah Jeremiah Lamentations Ezekiel Daniel Hosea Joel Amos Obadiah Jonah Micah Nahum Habakkuk Zephaniah Haggai Zechariah Malachi"),
("Matthew to Acts","Matthew Mark Luke John Acts"),
("Romans to Revelation","Romans 1_Corinthians 2_Corinthians Galatians Ephesians Philippians Colossians 1_Thessalonians 2_Thessalonians 1_Timothy 2_Timothy Titus Philemon Hebrews James 1_Peter 2_Peter 1_John 2_John 3_John Jude Revelation")]
SEC=[(a,[b.replace('_',' ') for b in c.split()]) for a,c in SEC]
ENDS={}
def get(b):
    v,brk,_=load({'Song of Songs':'songofsolomon'}.get(b,b.lower().replace(' ','')))
    if b=='Romans':
        for i in(24,25,26):
            v[(16,i+1)]=v.pop((14,i))
        brk.discard((14,24)); brk.add((16,25))
    e=END[{'Song of Songs':'songofsolomon'}.get(b,b.lower().replace(' ',''))]
    if b=='Romans':
        for i in(24,25,26): e[(16,i+1)]=e.pop((14,i))
    ks=sorted(v)
    ENDS.update({(b,)+k:e.get(k,'') for k in ks})
    for c in {k[0] for k in ks}:
        assert [k[1] for k in ks if k[0]==c]==list(range(1,1+sum(k[0]==c for k in ks))),(b,c)
    return [(k[0],k[1],v[k],k in brk) for k in ks]
BOOKS={b:get(b) for _,bs in SEC for b in bs}
N=int(sys.argv[1]) if len(sys.argv)>1 else 313
def seg(bs):
    V=[(b,)+x for b in bs for x in BOOKS[b]]; n=len(V)
    P=[0]
    for x in V:P.append(P[-1]+x[3])
    T=P[-1]/N
    start=[i==0 or V[i][0]!=V[i-1][0] for i in range(n)]
    def bp(i):
        if i==n or start[i] or V[i][2]==1:return 0
        b,c,v=V[i][:3]
        if b=='Psalms' and c==119:return 0 if v%8==1 else 1
        if b=='Proverbs' and 10<=c<=29:return .12
        return .08 if V[i][4] else .5
    B=[bp(i)+(0 if i in(0,n) or start[i] or ENDS[V[i-1][:3]] in '.?!' else .4) for i in range(n+1)]
    INF=1e18; f=[0]+[INF]*n; back=[]
    for d in range(N):
        g=[INF]*(n+1); bk=[0]*(n+1)
        for j in range(1,n+1):
            if abs(P[j]-T*(d+1))>12*T:continue
            i=j-1; cross=0
            while i>=0:
                w=P[j]-P[i]
                if w>3.2*T and i<j-1:break
                if f[i]<INF:
                    short=.35 if j-i<2 and V[i][0]!='Esther' and w<.5*T else 0
                    c=f[i]+((w-T)/T)**2+B[j]+cross+short
                    if c<g[j]:g[j]=c;bk[j]=i
                if start[i]:break
                if V[i][2]==1: cross+=.3 if V[i][0]=='Psalms' else .06
                i-=1
        f=g;back.append(bk)
    assert f[n]<INF
    out=[];j=n
    for d in range(N-1,-1,-1):
        i=back[d][j];out.append((i,j));j=i
    assert j==0
    res=[]
    for i,j in out[::-1]:
        b,c1,v1=V[i][:3];_,c2,v2=V[j-1][:3]
        first=v1==1;last=j==n or V[j][0]!=b or V[j][1]!=c2
        one=BOOKS[b][-1][0]==1
        nm='Psalm' if b=='Psalms' else b
        if start[i] and (j==n or start[j]):r=nm
        elif one:r=f"{nm} {v1}-{v2}" if v1!=v2 else f"{nm} {v1}"
        elif first and last:
            r=f"{nm} {c1}" if c1==c2 else f"{'Psalms' if b=='Psalms' else nm} {c1}-{c2}"
        elif c1==c2:r=f"{nm} {c1}:{v1}-{v2}" if v1!=v2 else f"{nm} {c1}:{v1}"
        else:r=f"{nm} {c1}:{v1}-{c2}:{v2}"
        res.append(dict(ref=r,words=P[j]-P[i],verses=[V[k][:3] for k in range(i,j)],mid=B[j]>=.4))
    return res
if __name__=='__main__':
    import multiprocessing as mp
    plan=mp.get_context('fork').Pool(6).map(seg,[bs for _,bs in SEC])
    allv=[tuple(v) for s in plan for x in s for v in x['verses']]
    exp=[(b,)+x[:2] for _,bs in SEC for b in bs for x in BOOKS[b]]
    assert allv==exp and len(set(allv))==31102 and len({x[:2] for x in allv})==1189 and len(BOOKS)==66
    tot=[sum(s[i]['words'] for s in plan) for i in range(N)]
    print(N,'days; words a day: least',min(tot),'average',sum(tot)//N,'most',max(tot))
    json.dump([[s[i]['ref'] for s in plan] for i in range(N)],open(sys.argv[2],'w'))
