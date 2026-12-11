import time, re
from epey_common import new_session, post_listele, total_count
tests=[
 (["marka:36","1027:16[e]192","1422:256[e]16384","1430:45[e]120"],"batarya>=45"),
 (["marka:36","1027:16[e]192","1422:256[e]16384","1430:45[e]120","panel-tipi:led-ips"],"panel slug"),
]
for f,tag in tests:
    s,ts,_=new_session(); html=post_listele(s,ts,f,limit=64)
    print(tag, total_count(html))
    time.sleep(3)
