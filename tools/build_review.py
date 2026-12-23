"""Assemble the local visual audit and its captured evidence."""
from pathlib import Path
from html import escape
from PIL import Image, ImageOps, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
REVIEW = ROOT / 'review'
steps = [
    ('Home', '01-home', '01-home', '12-mobile-home',
     'The original home used a full-height stacked headline, prominent glass statistics and a moving project strip. This made the first screen visually busy.',
     'Rebuilt the first impression around a real project photo, a concise proposition, restrained gold actions and a featured-project link. Moved the proof points into a clear band and made project links static.',
     'Good: desktop and phone layouts checked; calls to action and project links work.'),
    ('About', '02-about', '04-about', 'mobile-about',
     'Company information was available, but the large condensed banner competed with the content. The experience badge could be read as the age of the company.',
     'Reduced the banner, refined title and body scales, and clarified that the 10+ years refers to partner experience. Both company identities and existing office details are retained.',
     'Good: readable hierarchy, shared navigation and responsive brand cards.'),
    ('Services', '03-services', '05-services', 'mobile-services',
     'Six service links were present, but the repeated large page heading and decorative styling weakened scanning.',
     'Created consistent editorial headings, smaller service numbering, quiet icons and clearer spacing. Existing service jump links and detailed scope sections remain connected.',
     'Good: six service sections and all local fragment targets verified.'),
    ('Process', '04-process', '06-process', 'mobile-process',
     'The three-phase structure was useful. Tabs needed selected-state semantics, panel relationships and arrow-key behavior; steps relied on delayed animation.',
     'Added tab and panel IDs, aria-selected, roving tabindex, arrow/Home/End navigation and explicit hidden panels. Removed delayed step reveals, while preserving all 28 steps.',
     'Good: mouse and keyboard phase changes checked; one visible panel at a time.'),
    ('Team', '05-team', '07-team', 'mobile-team',
     'The original page already explained roles and responsibility. Its banner and card styling needed to match the rest of the site.',
     'Applied the shared typography and spacing, refined the organisation chart and role cards, and described the supplied team visual as illustrative rather than naming pictured staff.',
     'Good: hierarchy and responsive presentation checked; actual personnel identities were not verified.'),
    ('Projects', '06-projects', '16-projects', 'mobile-projects',
     'The portfolio had 49 useful photographs, but the project cards were small and photo tiles depended on pointer interaction.',
     'Expanded the portfolio to two columns on desktop and one on phones. Added keyboard photo activation, accessible viewer labels, image alt text, a photo counter, focus containment and return focus. Added filter states and visible photo counts.',
     'Good: project deep links, filters, photo navigation, Escape and load-more verified. All-project pagination increased the visible set from 13 to 31 of 49 photos.'),
    ('Contact', '07-contact', '10-contact', 'mobile-contact',
     'The long email address wrapped awkwardly. The form did not explain that messages open in external email or WhatsApp apps, and lacked clear required-field guidance.',
     'Fixed wrapping, clarified required and optional fields, added useful placeholders, phone/name validation and delivery instructions. Added a four-question FAQ using existing service and process information.',
     'Good: phone layout, invalid-number feedback, FAQ expansion and map rendering checked. Actual delivery is through the visitor’s email app or WhatsApp; no server inbox was added.'),
]

def picture(path, label):
    return f'<figure><figcaption>{escape(label)}</figcaption><a href="{path}" target="_blank"><img loading="lazy" src="{path}" alt="{escape(label)}" /></a></figure>'

sections = []
for i, (name, before, after, mobile, finding, change, health) in enumerate(steps, 1):
    before_view = 'before/09-mobile-home.png' if name == 'Home' else 'before/'+before+'.png'
    after_view = 'after/12-mobile-home.png' if name == 'Home' else 'after/'+after+'.png'
    view_label = ' phone' if name == 'Home' else ' desktop'
    sections.append(f'''<section id="step-{i}"><p class="eyebrow">Step {i} / {name}</p><h2>{name}</h2>
<p><strong>Finding.</strong> {escape(finding)}</p><p><strong>Implemented.</strong> {escape(change)}</p><p class="health">{escape(health)}</p>
<div class="comparison">{picture(before_view, 'Before — '+name+view_label)}{picture(after_view, 'After — '+name+view_label)}</div>
<details><summary>View phone layout</summary>{picture('after/'+mobile+'.png', name+' — 390px phone viewport')}</details></section>''')

extra = ''.join(picture('after/'+filename+'.png', label) for filename, label in [
    ('02-home-story', 'Home story and engineering introduction'),
    ('03-home-projects', 'Curated home project grid'),
    ('18-process-tabs', 'Construction phase: ten visible steps'),
    ('08-gallery', 'Escrow filter: 16 photographs'),
    ('09-viewer', 'Photo viewer with count and controls'),
    ('11-faq', 'Expanded FAQ'),
    ('13-mobile-menu', 'Phone navigation'),
    ('14-mobile-form', 'Phone enquiry form'),
    ('15-mobile-dark-form', 'Dark appearance on the phone enquiry form'),
    ('17-offices', 'Rendered office maps and direction links'),
])

html = '''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sri Skanda — Website review & improvements</title><style>
*{box-sizing:border-box}body{margin:0;background:#f8f6f1;color:#18233f;font:16px/1.75 system-ui,sans-serif}main{max-width:1180px;margin:auto;padding:60px 28px}header{border-bottom:1px solid #ccc4b5;padding-bottom:36px}h1{font:500 clamp(30px,5vw,56px)/1.15 Georgia,serif;letter-spacing:-.03em;margin:18px 0}h2{font:500 36px Georgia,serif;margin:8px 0 24px}.eyebrow{font-size:11px;text-transform:uppercase;letter-spacing:.16em;color:#85632d}a{color:#795a2b;text-underline-offset:4px}nav{display:flex;gap:18px;flex-wrap:wrap;margin-top:24px}section{padding:55px 0;border-bottom:1px solid #ccc4b5}.health{border-left:2px solid #92703b;padding:10px 18px;background:#ede8df}.comparison,.extras{display:grid;grid-template-columns:1fr 1fr;gap:20px}figure{margin:14px 0 0;min-width:0}figcaption{font-size:12px;margin-bottom:8px;color:#626a74}figure img{display:block;width:100%;height:355px;object-fit:cover;object-position:top;border:1px solid #ddd5c8;border-radius:5px;background:#fff}details{margin-top:24px}summary{cursor:pointer;color:#795a2b}details figure{max-width:390px}details img{height:auto}li{margin-bottom:8px}.extras figure img{height:350px;object-fit:contain}.button{display:inline-block;background:#18233f;color:#f8f6f1;padding:10px 18px;border-radius:4px;text-decoration:none}@media(max-width:700px){main{padding:30px 20px}.comparison,.extras{grid-template-columns:1fr}figure img{height:auto}}
</style><main><header><p class="eyebrow">Sri Skanda / Website review / 11 December 2026</p><h1>A calmer, more confident<br>design-to-delivery presence.</h1><p>Seven existing pages reviewed and updated in the local project. The navy and gold identity, supplied project photos, routes and contact information form the basis of the refinement.</p><a class="button" href="../site/">Open updated website</a><nav>'''
html += ''.join(f'<a href="#step-{i}">{i}. {escape(row[0])}</a>' for i,row in enumerate(steps,1))
html += '</nav></header>' + ''.join(sections)
html += '''<section><h2>Validation and limits</h2><ul>
<li>Generated all seven pages with <code>python tools/build.py</code>.</li>
<li>Verified local links, fragments, images, stylesheets, scripts, unique IDs and one H1 per page with <code>python tools/verify_site.py</code>. JavaScript syntax passed <code>node --check</code>.</li>
<li>Every page checked at the desktop viewport (1256px) and phone viewport (390px). No document-level horizontal overflow or broken sourced images was observed. The home page was also checked at 320px.</li>
<li>Light and dark appearances, mobile navigation, process keyboard controls, gallery filters, photo viewer navigation, Escape, load-more, invalid-phone feedback and FAQ expansion were checked in the browser.</li>
<li>Reduced-motion rules, skip navigation, labels and modal background isolation were implemented. This is not a full WCAG conformance certification or a screen-reader audit.</li>
<li>No enquiry was sent. External email/WhatsApp delivery, exact map pin accuracy, production hosting, search indexing and real-device performance have not been certified. The website remains a static local preview.</li>
<li>Business claims and supplied project status were carried forward from the source; independent verification of project ownership, staff identity or live construction status was outside this review.</li>
</ul><p>Original editable sources and assets are preserved in <code>review/original/</code>. Accepted browser captures are stored in <code>review/before/</code> and <code>review/after/</code>.</p></section>'''
html += '<section><h2>Interaction and detail evidence</h2><div class="extras">'+extra+'</div></section></main></html>'
(REVIEW/'report.html').write_text(html, encoding='utf-8')

# Inspection sheets use saved captures; report links retain the exact full images.
for group, paths in [('before', sorted((REVIEW/'before').glob('*.png'))),
                     ('desktop', [REVIEW/'after'/f'{row[2]}.png' for row in steps]),
                     ('mobile', [REVIEW/'after'/f'{row[3]}.png' for row in steps])]:
    w,h = (360,300) if group != 'mobile' else (240,545)
    cols = 3 if group != 'mobile' else 4
    sheet = Image.new('RGB', (cols*w, ((len(paths)+cols-1)//cols)*h), '#e9e5dc')
    draw = ImageDraw.Draw(sheet)
    for i,path in enumerate(paths):
        im = Image.open(path).convert('RGB')
        # Fit a top-of-page view in the inspection sheet without changing source files.
        if group != 'mobile':
            im = im.crop((0,0,im.width,min(im.height,1000)))
        thumb = ImageOps.contain(im, (w-16,h-34))
        x,y = (i%cols)*w+8,(i//cols)*h+26
        sheet.paste(thumb,(x,y))
        draw.text((x,y-20),path.stem,fill='#18233f')
    sheet.save(REVIEW/f'inspect-{group}.jpg',quality=90)
print('Saved review/report.html and inspection sheets.')
