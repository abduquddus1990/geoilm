import re,sys
from reportlab.lib.pagesizes import A5
from reportlab.platypus import *
from reportlab.lib.styles import ParagraphStyle as PS
from reportlab.lib.colors import HexColor as C
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
D='/usr/share/fonts/truetype/dejavu/'
for n,f in [('S','DejaVuSerif'),('SB','DejaVuSerif-Bold'),('N','DejaVuSans'),('NB','DejaVuSans-Bold'),('NI','DejaVuSans-Oblique')]: pdfmetrics.registerFont(TTFont(n,D+f+'.ttf'))
body=PS('b',fontName='S',fontSize=14.5,leading=24,spaceAfter=8,textColor=C('#111111'))
h=PS('h',fontName='NB',fontSize=13,leading=17,textColor=C('#B45309'),spaceBefore=4)
tone=PS('t',fontName='N',fontSize=10.5,leading=14.5,textColor=C('#1E3A8A'),backColor=C('#E8EEFB'),borderPadding=(5,6,5,6),spaceBefore=7,spaceAfter=13)
T1=PS('T1',fontName='SB',fontSize=22,leading=28,spaceAfter=4); sm=PS('sm',fontName='N',fontSize=10.5,leading=15.5,spaceAfter=4)
def fmt(s):
    s=s.replace('&','&amp;').replace("'",'ʻ' if False else "'")
    s=re.sub(r"([oOgG])'",r"\1ʻ",s).replace("'","ʼ")
    s=re.sub(r'\*\*(.+?)\*\*',r'<font name="SB">\1</font>',s)
    s=re.sub(r'\{(.+?)\}',r'<font name="NI" size="10" color="#1E3A8A">[\1]</font>',s)
    s=re.sub(r' (//?)(?= |$)',lambda m:'\u00a0<font name="NB" color="#DC2626">%s</font>'%m[1],s)
    return s
def build(src,out):
    st=[]; L=open(src,encoding='utf-8').read().split('\n'); first=True; title=''
    for l in L:
        l=l.strip()
        if not l: continue
        if l[0]=='=': title=l[1:].strip(); st.append(Paragraph(fmt(title),T1))
        elif l[0]=='~': st.append(Paragraph(fmt(l[1:].strip()),sm))
        elif l[0]=='#':
            n,t,o=[x.strip() for x in l[1:].split('|')]
            st.append(PageBreak() if first else Spacer(1,10)); first=False
            st+= [CondPageBreak(150),Paragraph(fmt((n+' · ' if n else '')+t),h),Paragraph('<font name="NB">Ohang:</font> '+fmt(o),tone)]
        else: st.append(Paragraph(fmt(l),body))
    def foot(c,d): c.setFont('N',8); c.setFillColor(C('#777777')); c.drawString(34,18,fmt(title)); c.drawRightString(A5[0]-34,18,str(d.page))
    SimpleDocTemplate(out,pagesize=A5,leftMargin=34,rightMargin=34,topMargin=32,bottomMargin=36,title=title).build(st,onFirstPage=foot,onLaterPages=foot)
build(sys.argv[1],sys.argv[2])
