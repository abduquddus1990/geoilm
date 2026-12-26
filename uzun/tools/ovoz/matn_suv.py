import json,re
t=json.load(open('/home/claude/geoilm/episodes/suvaysh/tts.json')); t=[re.sub(r'\s+',' ',re.sub(r'\[.*?\]','',x)).strip() for x in t]
def r(k,a,b):
    assert a in t[k-1],(k,a); t[k-1]=t[k-1].replace(a,b)
r(3,"Har kuni bu yerdan ellik-oltmishta kema o'tadi, ularning har biri bilan milliardlab dollarlik yuk.","Ikki ming yigirma uchinchi yilda bu yerdan har kuni yetmishdan ortiq kema o'tgan. Ular bilan birga — milliardlab dollarlik yuk.")
r(4,"olti ming besh yuz kilometr","olti yarim ming kilometr")
r(5,"Bu Misr uchun eng katta valyuta manbai.","Bu Misrning eng katta valyuta manbalaridan biri.")
r(6,"haydaldi, ularning ko'pi qaytib kelmadi.","haydaldi. Minglab odam uyiga qaytib kelmadi.")
r(6,"Olti yil o'tib qarzga","Qarzga")          # ovozda 'O'n yil o'tib' deyilgan — kesildi
r(7,"Amerika va Britaniya ikki yuz yetmish million dollar kredit va'da qildi.","Amerika, Britaniya va Jahon banki ikki yuz yetmish million dollar va'da qildi.")
r(8,"Bosqinchilar orqaga","Ular orqaga"); r(8,"O'sha kuni Yaqin","O'shanda Yaqin")
r(10,"Birlashgan Millatlar Tashkiloti","BMT")
r(13,"kelishuvidan keyin Amerika Misrga har yili qariyb bir milliard uch yuz million dollar harbiy yordam bera boshladi.","kelishuvi Amerika Misrga qariyb har yili bir milliard uch yuz million dollar harbiy yordam berishini ko'rsatardi.")
r(16,"bir milliard bir yuz ellik","bir milliard yuz ellik")
if __name__=='__main__': json.dump(t,open('/home/claude/geoilm/episodes/suvaysh/voice/matn.json','w'),ensure_ascii=False,indent=1)
