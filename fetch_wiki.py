import urllib.request
import json
import re
import sys

url = 'https://pt.wikipedia.org/w/api.php?action=parse&page=Lista_de_munic%C3%ADpios_do_Cear%C3%A1_por_regi%C3%A3o_de_planejamento&format=json'
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
response = urllib.request.urlopen(req).read().decode('utf-8')
data = json.loads(response)
html = data['parse']['text']['*']
tables = re.findall(r'<table class="wikitable.*?">(.*?)</table>', html, re.DOTALL)
for table in tables:
    rows = re.findall(r'<tr.*?>(.*?)</tr>', table, re.DOTALL)
    for row in rows:
        cols = re.findall(r'<(?:td|th).*?>(.*?)</(?:td|th)>', row, re.DOTALL)
        clean_cols = [re.sub(r'<[^>]+>', '', c).strip() for c in cols]
        if len(clean_cols) > 0:
            print(" | ".join(clean_cols))
