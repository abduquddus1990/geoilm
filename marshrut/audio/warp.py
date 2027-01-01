"""Reja vaqtini haqiqiy ovozga bog'laydi: episodes/<nom>.audio.json dagi "anchors" [[reja s, qator, so'z tartibi | "end", siljish]] -> <nom>.warp.json
  python audio/warp.py okean"""
import json, os, sys

D = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); ep = sys.argv[1]
c = json.load(open(f"{D}/episodes/{ep}.audio.json")); v = json.load(open(f"{D}/audio/voice/{ep}.tez.json")); vo = c["voice"]["at"]
W = [[0, 0]]
for plan, li, wi, off in c["anchors"]:
    l = v["lines"][li]; W.append([plan, round((l["b"] if wi == "end" else l["words"][wi][1]) + vo + off, 3)])
W.append([c["plan_dur"], round(v["lines"][-1]["b"] + vo + c["tail"], 1)])
for (a, x), (b, y) in zip(W, W[1:]):
    assert b > a and y > x, (a, b, x, y); print(f"{a:6.2f}-{b:6.2f} -> {x:6.2f}-{y:6.2f}  tezlik {(b-a)/(y-x):.2f}")
json.dump(W, open(f"{D}/episodes/{ep}.warp.json", "w"))
