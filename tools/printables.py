"""Makes the PDFs in downloads/. Needs reportlab and segno."""
import io,json,os
import segno
from reportlab.lib.pagesizes import letter,landscape
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase.pdfmetrics import stringWidth as width
from reportlab.pdfgen import canvas
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
SITE="https://tiegsj-design.github.io/comfortable-way-to-read-the-bible/"
TITLE="A Comfortable Way to Read the Bible";CREDIT="From the handwritten plan of Sterling Theobald"
HEADS=["Genesis to Esther","Psalms","Proverbs to Job","Isaiah to Malachi","Matthew to Acts","Romans to Revelation"]
SIX=["Genesis to Esther","Psalms","Proverbs, Ecclesiastes, Song of Songs and Job","Isaiah to Malachi","Matthew to Acts","Romans to Revelation"]
INK=(.13,.11,.1);LINE=(.72,.69,.63);RED=(.49,.165,.15)
b=io.BytesIO();segno.make(SITE,error='m').save(b,kind='png',scale=10,border=2);b.seek(0);QR=ImageReader(b)
def meta(c,t):c.setTitle(t);c.setAuthor("Sterling Theobald");c.setSubject(CREDIT+". CC BY 4.0")
def wrap(t,font,size,w):
    out=[''];
    for x in t.split():
        if out[-1] and width(out[-1]+' '+x,font,size)>w:out.append(x)
        else:out[-1]=(out[-1]+' '+x).strip()
    return out
def schedule(days,name,how):
    W,H=landscape(letter);M=36;c=canvas.Canvas('downloads/'+name,pagesize=(W,H));meta(c,f"{TITLE}: {how}")
    c.setFillColorRGB(*INK);c.setFont('Times-Bold',30);c.drawString(72,H-96,TITLE)
    c.setFont('Times-Italic',16);c.drawString(72,H-124,f"The whole Bible in a year, {how}")
    c.setFont('Times-Roman',14);c.drawString(72,H-148,CREDIT)
    y=H-196;c.setFont('Times-Bold',16);c.drawString(72,y,"Read a little every day from each of the six sections");y-=24;c.setFont('Times-Roman',14)
    for i,s in enumerate(SIX):c.drawString(86,y,f"{i+1}.  {s}");y-=20
    y-=14;c.setFont('Times-Bold',16);c.drawString(72,y,"How to use it");y-=24;c.setFont('Times-Roman',14)
    for t in ["Start on any day. Keep these pages and a pencil in your Bible, and check each box as you read.",
      "Plan on about 12 minutes a day. Sundays are open for church and rest, or to finish the week." if days=='313' else "Plan on about 10 minutes a day.",
      "If you miss a day, take the next one on the list. The boxes will show you where you are."]:c.drawString(86,y,t);y-=20
    c.drawImage(QR,W-72-92,58,92,92);c.setFont('Times-Roman',11);c.drawString(72,72,"Read it on your phone:  "+SITE);c.showPage()
    P=json.load(open('tools/schedules.json'))[days];dw=52;cw=(W-2*M-dw)/6;block=6 if days=='313' else 7;per=24 if block==6 else 28
    rh=19.6 if block==6 else 17
    for p in range(0,len(P),per):
        c.setFillColorRGB(*INK);c.setFont('Times-Bold',14);c.drawString(M,H-40,f"Days {p+1} to {min(p+per,len(P))}")
        c.setFont('Times-Italic',10.5);c.drawRightString(W-M,H-40,TITLE)
        y=H-60;c.setFont('Helvetica-Bold',9.5)
        for i,h in enumerate(HEADS):c.drawString(M+dw+i*cw,y,h)
        y-=6;c.setStrokeColorRGB(*INK);c.setLineWidth(1);c.line(M,y,W-M,y)
        for k,day in enumerate(P[p:p+per]):
            if k and k%block==0:y-=5;c.setStrokeColorRGB(*INK);c.setLineWidth(.9);c.line(M,y+5,W-M,y+5)
            c.setFont('Helvetica-Bold',9.5);c.drawString(M+2,y-13,f"Day {p+k+1}")
            for i,r in enumerate(day):
                X=M+dw+i*cw;c.setStrokeColorRGB(*INK);c.setLineWidth(.7);c.rect(X,y-14,8.5,8.5);fs=9.5
                while width(r,'Helvetica',fs)>cw-15:fs-=.25
                assert fs>=7.25,(r,fs)
                c.setFont('Helvetica',fs);c.drawString(X+12,y-13,r)
            y-=rh;c.setStrokeColorRGB(*LINE);c.setLineWidth(.4);c.line(M,y,W-M,y)
        assert y>20,y
        c.showPage()
    c.save()
def bookmark():
    W,H=letter;c=canvas.Canvas('downloads/bookmark.pdf',pagesize=letter);meta(c,TITLE+": bookmark")
    bw=W/4
    for n in range(4):
        x=n*bw;L=x+15;w=bw-30;y=H-46
        c.setFillColorRGB(*INK);c.setFont('Times-Bold',16)
        for t in wrap(TITLE,'Times-Bold',16,w):c.drawString(L,y,t);y-=19
        y-=6;c.setFont('Times-Italic',11)
        for t in wrap("Read a few verses daily from each section. Keep your place with a pencil.",'Times-Italic',11,w):c.drawString(L,y,t);y-=13.5
        y-=10
        for i,s in enumerate(SIX):
            c.setFillColorRGB(*RED);c.setFont('Times-Bold',11.5);c.drawString(L,y,f"{i+1}.");c.setFillColorRGB(*INK)
            for t in wrap(s,'Times-Bold',11.5,w-15):c.drawString(L+15,y,t);y-=13.5
            c.setStrokeColorRGB(*LINE);c.setLineWidth(.6)
            for _ in range(3):y-=15;c.line(L,y,L+w,y);y-=2
            y-=14
        assert y>118,y
        c.drawImage(QR,L-3,34,58,58);c.setFont('Times-Roman',8.5);yy=80
        for t in wrap(CREDIT,'Times-Roman',8.5,w-62):c.drawString(L+60,yy,t);yy-=10
        if n:c.setDash(2,3);c.setStrokeColorRGB(*LINE);c.line(x,18,x,H-18);c.setDash()
    c.showPage();c.save()
schedule('313','one-year-six-days-a-week.pdf','six days a week');schedule('365','one-year-every-day.pdf','every day');bookmark()
