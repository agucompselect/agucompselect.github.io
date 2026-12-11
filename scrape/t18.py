import re
from curl_cffi import requests as cr
s=cr.Session(impersonate="chrome")
u="https://www.akakce.com/laptop-notebook.html/134220,46519"
r=s.get(u, timeout=40)
print(u, r.status_code, len(r.text))
print("title:", re.findall(r"<title>(.*?)</title>", r.text)[:1])
print("crumb:", [t.strip() for t in re.findall(r'class="[^"]*crumb[^"]*"[^>]*>(.*?)<', r.text)][:8])
# hangi filtreler uygulanmis? JSON-LD item sayisi
print("jsonld items:", len(re.findall(r'"@type":"ListItem"', r.text)))
print("canonical:", re.findall(r'rel="canonical" href="([^"]+)"', r.text)[:1])
