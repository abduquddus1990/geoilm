import json, sys
VOICE = [33.228, 30.354, 37.251, 35.318, 19.801, 17.476, 26.671]; GAP = [1.5, 1.6, 2.4, 1.6, 1.4, 1.2, 1.4]
T = []; a = 0
for i in range(7): a += GAP[i]; T.append(a); a += VOICE[i]
C = {
1: [[0,4.24,"Dunyoda dengiz orqali tashiladigan neftning qariyb uchdan biri..."],[4.78,9.08,"eng tor joyi uch kilometrga ham yetmaydigan yoʻlakdan oʻtadi."],[9.22,11.62,"Bu — Malakka boʻgʻozi."],[11.68,15.02,"Boʻgʻoz Hind okeanini Tinch okeani bilan bogʻlaydi."],[15.54,18.16,"Uzunligi qariyb 900 kilometr."],[18.3,21.3,"Bir tomonda — Indoneziyaning Sumatra oroli,"],[21.54,23.52,"ikkinchi tomonda — Malayziya,"],[23.74,25.44,"oxirida esa — Singapur."],[25.86,29.18,"Eng tor joyi — Singapur yonidagi Fillips kanali,"],[29.18,32.96,"kengligi bor-yoʻgʻi ikki yarim kilometrdan sal koʻproq."]],
2: [[0,5.36,"2025-yilda bu yerdan 102 mingdan ortiq kema oʻtgan."],[5.52,8.54,"Bu — kuniga oʻrtacha 280 ta kema."],[9.12,12.72,"Neft boʻyicha esa bu dunyodagi eng gavjum boʻgʻoz:"],[12.94,15.12,"kuniga 23 million barrel."],[15.52,17.08,"Hatto Hormuzdan ham koʻp."],[17.64,18.5,"Bundan tashqari,"],[18.76,22.6,"Xitoy, Yaponiya va Koreyaga ketadigan suyultirilgan gaz,"],[23.06,26.0,"Osiyo zavodlariga ketadigan ruda va koʻmir,"],[26.18,28.4,"Yevropaga ketadigan konteynerlar —"],[28.4,30.14,"hammasi shu yoʻldan oʻtadi."]],
3: [[0,3.76,"Bu boʻgʻoz uchun 600 yildan beri kurash ketmoqda."],[3.9,8.26,"XV asr boshida shu yerda Malakka sultonligi tashkil topdi."],[8.48,12.62,"Hind, arab va xitoy savdogarlari shu portda uchrashardi."],[13.36,17.36,"1511-yilda Malakkani portugallar bosib oldi."],[17.58,20.92,"Keyin uni gollandlar, soʻng inglizlar egalladi."],[21.92,26.76,"1819-yilda inglizlar boʻgʻoz chiqishida yangi port qurdi —"],[26.92,28.6,"bu Singapur edi."],[28.6,32.54,"Bugun Singapur — dunyodagi eng yirik portlardan biri."],[33.04,36.98,"Kichkina orol-davlat boyligining asosi — aynan shu boʻgʻoz."]],
4: [[0,5.9,"Xitoy dengiz orqali import qiladigan neftining toʻrtdan uch qismi shu boʻgʻozdan oʻtadi."],[6.04,9.38,"Yaponiyada bu koʻrsatkich 80 foizga yaqin."],[9.64,15.7,"2003-yilda Xitoy rahbari Xu Szintao bu muammoni «Malakka dilemmasi» deb atagan:"],[16.32,21.52,"agar boʻgʻoz yopilsa, dunyoning ikkinchi iqtisodiyoti energiyasiz qolishi mumkin."],[22.12,24.76,"Shuning uchun Xitoy aylanib oʻtish yoʻllarini qurdi:"],[24.76,30.28,"Myanma orqali neft va gaz quvurlari, Pokistondagi Gvadar porti."],[30.7,35.04,"Lekin bu yoʻllar boʻgʻozdagi hajmning faqat kichik qismini oʻrnini bosa oladi."]],
5: [[0,3.62,"Boʻgʻozning yana bir muammosi — dengiz qaroqchilari."],[4.08,9.84,"Oʻtgan yili bu hududda kemalarga qarshi yuzdan ortiq hujum va oʻgʻirlik qayd etilgan."],[10.22,12.62,"Bundan tashqari, boʻgʻoz sayoz."],[13.0,15.92,"Eng katta supertankerlar bu yerdan oʻta olmaydi"],[15.92,19.52,"va Indoneziya orollari atrofidan aylanib oʻtishga majbur."]],
6: [[0,1.52,"Muqobil yoʻllar bormi?"],[1.92,5.0,"Ha — Sunda va Lombok boʻgʻozlari."],[5.28,6.74,"Lekin ular uzoqroq,"],[6.92,9.16,"demak, yuk tashish qimmatroq."],[9.5,13.16,"Tailanddagi Kra boʻyni orqali kanal qazish gʻoyasi esa"],[13.16,15.46,"300 yildan beri muhokama qilinadi —"],[15.68,17.2,"lekin hali ham qurilmagan."]],
7: [[0,3.52,"Hormuz inqirozi paytida ham Malakka ochiq qoldi."],[3.78,9.72,"Indoneziya, Malayziya va Singapur boʻgʻozni erkin saqlashga yana bir bor vaʼda berdi."],[9.96,11.94,"Lekin bitta haqiqat oʻzgarmaydi:"],[12.44,15.38,"Malakka yopilsa, Osiyo zavodlari toʻxtaydi,"],[15.86,17.9,"butun dunyoda narxlar oshadi."],[18.42,20.84,"Keyingi videoda — Suvaysh kanali."],[21.18,23.14,"Obuna boʻling va izohda yozing:"],[23.5,26.44,"Malakka yopilsa, birinchi boʻlib kim zarar koʻradi?"]],
}
def ts(x): h=int(x//3600); m=int(x%3600//60); s=x%60; return f"{h:02}:{m:02}:{int(s):02},{int(round((s%1)*1000)):03}"
def write(path, secs, off):
    n=1; out=[]
    for k in secs:
        for a,b,t in C[k]: out.append(f"{n}\n{ts(T[k-1]+a-off)} --> {ts(T[k-1]+b+0.25-off)}\n{t}\n"); n+=1
    open(path,"w",encoding="utf-8").write("\n".join(out))
write("out/malakka_16x9.uz.srt", range(1,8), 0)
for k in (1,3,4): write(f"out/malakka_short{k}.uz.srt", [k], T[k-1]-0.9)
print([round(t-g,2) for t,g in zip(T,GAP)])
