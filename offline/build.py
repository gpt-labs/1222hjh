# -*- coding: utf-8 -*-
"""Rebuild the self-contained HTML. Python standard library only."""
from pathlib import Path
import re
ROOT=Path(__file__).resolve().parent
SRC=ROOT/'src'
TITLE='일일 실적 보고'
MODULE='reports.js'
CSS='\n'.join((SRC/n).read_text(encoding='utf8') for n in ['ui.css','experience.css'])
JS='globalThis.WorkProduct={standalone:true};\n'+'\n'.join((SRC/n).read_text(encoding='utf8') for n in ['core.js','data.js','presentation.js','ui.js','experience.js',MODULE])
JS=re.sub(r'</script',r'<\\/script',JS,flags=re.I)
HEAD='<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="format-detection" content="telephone=no"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data:; form-action \'none\'; base-uri \'none\'"><link rel="icon" href="data:,">'
HTML='<!doctype html><html lang="ko"><head>'+HEAD+'<title>'+TITLE+'</title><style>'+CSS+'</style></head><body><noscript>이 도구는 JavaScript가 필요합니다.</noscript><script>'+JS+'</script></body></html>'
(ROOT/'index.html').write_text(HTML,encoding='utf8')
guide=(SRC/'guide-body.html').read_text(encoding='utf8')
presentation=(SRC/'presentation.js').read_text(encoding='utf8')
(ROOT/'사용안내.html').write_text('<!doctype html><html lang="ko"><head>'+HEAD+'<title>'+TITLE+' 사용 안내</title><style>'+CSS+'</style></head><body>'+guide+'<script>'+presentation+'</script></body></html>',encoding='utf8')
print('Built index.html and 사용안내.html')
