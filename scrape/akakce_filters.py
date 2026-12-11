"""Akakce'nin sayfaya gomdugu (Qwik/devalue serilestirmesi) filtre agacini cikarir.

Sayfa icinde HTML-escape edilmis bir serilestirme var:
  [0,{"name":[0,"Panel Tipi"],"filters":[1,[[0,{"name":[0,"IPS"],"id":[0,1112830]}]]]}]
Bu modul escape'i cozer, parantez dengeleyerek her filtre grubunu bulur ve
{gruP: {secenek: id}} haritasini uretir. Bu id'ler akakce'nin coklu filtre
URL'lerinde kullanilir: /laptop-notebook.html/<id1>,<id2>,...
"""
import html
import json
import re

GROUP_RE = re.compile(r'\[0,\{"name":\[0,"([^"]+)"\],"filters":\[1,\[')
PAIR_RE = re.compile(r'\{"name":\[0,"([^"]*)"\],"id":\[0,(\d+)\]')


def _match_bracket(s, start):
    """start'taki '[' veya '{' ile baslayan dengeli blogun bitis indeksini verir."""
    open_ch = s[start]
    close_ch = "]" if open_ch == "[" else "}"
    depth = 0
    i = start
    in_str = False
    while i < len(s):
        ch = s[i]
        if in_str:
            if ch == "\\":
                i += 2
                continue
            if ch == '"':
                in_str = False
        elif ch == '"':
            in_str = True
        elif ch == open_ch:
            depth += 1
        elif ch == close_ch:
            depth -= 1
            if depth == 0:
                return i
        i += 1
    return -1


def extract_filters(page_html):
    i = page_html.find('&quot;type&quot;:[0,&quot;filters&quot;]')
    if i < 0:
        raise RuntimeError("filters payload bulunamadi")
    j = page_html.find('&quot;type&quot;', i + 12)
    seg = html.unescape(page_html[i:j if j > 0 else i + 400000])
    groups = {}
    for m in GROUP_RE.finditer(seg):
        gname = m.group(1)
        end = _match_bracket(seg, m.start())
        body = seg[m.start():end if end > 0 else len(seg)]
        opts = {}
        for pm in PAIR_RE.finditer(body):
            opts[pm.group(1)] = int(pm.group(2))
        if opts:
            groups.setdefault(gname, {}).update(opts)
    # marka listesi ayri bir blokta ("Markası" grubu showMore ile geliyor)
    for m in re.finditer(r'\[0,\{"name":\[0,"([^"]+)"\],"showMore":\[0,true\],"filters"', seg):
        end = _match_bracket(seg, m.start())
        body = seg[m.start():end if end > 0 else len(seg)]
        opts = {pm.group(1): int(pm.group(2)) for pm in PAIR_RE.finditer(body)}
        if opts:
            groups.setdefault(m.group(1), {}).update(opts)
    return groups


if __name__ == "__main__":
    import sys
    groups = extract_filters(open(sys.argv[1]).read())
    print(json.dumps(groups, ensure_ascii=False, indent=1))
