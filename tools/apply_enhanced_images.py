"""Connect reviewed enhanced photo assets to the existing static website."""
from pathlib import Path
from html import escape
import json,re,shutil

ROOT=Path(__file__).resolve().parent.parent
REVIEW=ROOT/'review/image-enhancement'
records=json.loads((REVIEW/'packaged.json').read_text())
mapping={source:r['enhanced'] for r in records for source in [r['source']]+r['aliases']}
for p in (ROOT/'src').rglob('*.html'):
    raw=p.read_text(encoding='utf-8')
    updated=raw
    for source,target in mapping.items():
        updated=updated.replace(source,target)
    if p.name=='index.html' and p.parent.name=='pages':
        m=re.match(r'(\s*<!--meta\s+)(\{.*?\})(\s*-->)',updated,re.S)
        meta=json.loads(m[2])
        meta['og_image']=mapping['assets/img/home-hero.png']
        updated=updated[:m.start(2)]+json.dumps(meta,ensure_ascii=False)+updated[m.end(2):]
    if updated!=raw:
        backup=REVIEW/'source-backup'/p.relative_to(ROOT/'src')
        backup.parent.mkdir(parents=True,exist_ok=True)
        if not backup.exists(): shutil.copy2(p,backup)
        p.write_text(updated,encoding='utf-8',newline='\n')

prompt=(REVIEW/'prompt.txt').read_text(encoding='utf-8')
panels=[]
ordered=sorted(records,key=lambda r:(r['source']!='assets/img/home-hero.png',r['source']))
for i,r in enumerate(ordered):
    source=escape(r['source']); enhanced=escape(r['enhanced'])
    panels.append(f'''<details {'open' if i==0 else ''}><summary>{source}</summary><div class="pair">
<figure><figcaption>Original · {r['original_size'][0]} × {r['original_size'][1]}</figcaption><a href="originals/{source}"><img loading="lazy" src="originals/{source}" alt="Original {source}" /></a></figure>
<figure><figcaption>Enhanced · {r['enhanced_size'][0]} × {r['enhanced_size'][1]}</figcaption><a href="../../site/{enhanced}"><img loading="lazy" src="../../site/{enhanced}" alt="Enhanced {source}" /></a></figure></div></details>''')
html='''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Website photo enhancements</title><style>
*{box-sizing:border-box}body{margin:0;background:#f8f6f1;color:#18233f;font:15px/1.7 system-ui,sans-serif}main{max-width:1360px;margin:auto;padding:40px 28px}h1{font:400 44px Georgia,serif}details{margin:18px 0;border:1px solid #d6d0c4;padding:14px;border-radius:6px}summary{cursor:pointer;font-weight:600}.pair{display:grid;grid-template-columns:1fr 1fr;gap:20px}figure{margin:20px 0 0;min-width:0}img{width:100%;height:440px;object-fit:contain;background:#eee}figcaption{font-size:12px;color:#626a74;margin-bottom:8px}pre{white-space:pre-wrap;font-size:13px}a{color:#85632d}code{font-size:12px}@media(max-width:700px){.pair{grid-template-columns:1fr}img{height:auto}}
</style><main><h1>Website photo enhancements</h1>'''
html+=f'<p>{len(records)} unique images enhanced, covering {len(mapping)} original photo files. Originals and source templates are preserved. Enhanced WebP assets are stored in <code>site/assets/img/enhanced/</code>.</p>'
html+='<p>Method: built-in image_gen, individual edit calls with conservative enhancement instructions, followed by WebP format conversion. Website layout and CSS were retained. As with AI restoration, fine details reconstructed from low-resolution images may differ from the original; use the comparisons below to inspect them.</p>'
html+='<p><a href="../../site/index.html?preview=enhanced-photos">Open updated website</a> · <a href="packaged.json">Asset manifest</a> · <a href="prompt.txt">Enhancement prompt</a></p>'
html+=''.join(panels)+'<details><summary>Exact prompt and constraints</summary><pre>'+escape(prompt)+'</pre></details></main></html>'
(REVIEW/'report.html').write_text(html,encoding='utf-8')
print(f'Connected {len(mapping)} original photo paths to {len(records)} enhanced WebP files. Saved comparison report and original-source backups.')
