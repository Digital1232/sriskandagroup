"""Package AI-enhanced photos as WebP and prepare visual review sheets.

This performs format conversion only; photographic edits were made by image_gen.
Original photos are retained in review/image-enhancement/originals.
"""
from pathlib import Path
from PIL import Image, ImageOps, ImageDraw
import json

ROOT = Path(__file__).resolve().parent.parent
REVIEW = ROOT/'review/image-enhancement'
manifest = json.loads((REVIEW/'manifest.json').read_text())
jobs = json.loads((REVIEW/'jobs.json').read_text())
lookup = {x['source']:x for x in manifest}
assert len(lookup) == len(jobs), 'Not all unique images were generated'
records, issues = [], []
for j in jobs:
    entry = lookup[j['source']]
    original = REVIEW/'originals'/j['source']
    generated = Path(entry['generated'])
    relative = Path(j['source']).relative_to('assets/img').with_suffix('.webp')
    target = ROOT/'site/assets/img/enhanced'/relative
    target.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(original) as before, Image.open(generated) as after:
        ratio_error = abs((after.width/after.height)/(before.width/before.height)-1)
        if ratio_error > .02:
            issues.append({'source':j['source'],'ratio_error':round(ratio_error,4)})
        after.convert('RGB').save(target,'WEBP',quality=90,method=6)
        records.append({
            'source':j['source'], 'aliases':j['aliases'],
            'enhanced':target.relative_to(ROOT/'site').as_posix(),
            'original_size':[before.width,before.height],
            'enhanced_size':[after.width,after.height],
            'original_bytes':original.stat().st_size,
            'enhanced_bytes':target.stat().st_size,
            'aspect_ratio_difference':round(ratio_error,5),
        })

for start in range(0,len(records),6):
    group=records[start:start+6]
    sheet=Image.new('RGB',(1200,6*300),'#eeeeee')
    draw=ImageDraw.Draw(sheet)
    for n,r in enumerate(group):
        draw.text((12,n*300+5),r['source']+'  |  ORIGINAL / ENHANCED',fill='#111111')
        for col,key in enumerate(['source','enhanced']):
            image_path = REVIEW/'originals'/r[key] if key == 'source' else ROOT/'site'/r[key]
            with Image.open(image_path) as im:
                thumb=ImageOps.contain(im.convert('RGB'),(580,265))
                sheet.paste(thumb,(col*600+10,n*300+28))
    sheet.save(REVIEW/f'comparison-{start//6+1}.jpg',quality=93)

(REVIEW/'packaged.json').write_text(json.dumps(records,indent=2),encoding='utf-8')
print(json.dumps({'images':len(records),'source_files':sum(1+len(r['aliases']) for r in records),
    'original_MB':round(sum(r['original_bytes'] for r in records)/1048576,2),
    'enhanced_MB':round(sum(r['enhanced_bytes'] for r in records)/1048576,2),
    'aspect_ratio_issues':issues},indent=2))
