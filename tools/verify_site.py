"""Check generated pages and their local navigation/assets without network access."""
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote
import re

ROOT = Path(__file__).resolve().parent.parent / 'site'

class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.path, self.ids, self.refs, self.headings = path, [], [], 0
        self.errors = []
        self.feed(path.read_text(encoding='utf-8'))

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if 'id' in a:
            self.ids.append(a['id'])
        if tag == 'h1':
            self.headings += 1
        for key in ['src', 'href']:
            if a.get(key):
                self.refs.append(a[key])
        if a.get('style'):
            self.refs.extend(re.findall(r"url\(['\"]?([^)'\"]+)", a['style']))
        if tag == 'img' and 'alt' not in a:
            self.errors.append('Image missing alt attribute')

pages = {p.name: Page(p) for p in ROOT.glob('*.html')}
errors = []
for name, page in pages.items():
    if page.headings != 1:
        errors.append(f'{name}: expected one h1, got {page.headings}')
    errors.extend(f'{name}: duplicate id {key}' for key, n in Counter(page.ids).items() if n > 1)
    errors.extend(f'{name}: {x}' for x in page.errors)
    for ref in page.refs:
        url = urlsplit(ref)
        if url.scheme or url.netloc:
            continue
        path = (page.path.parent / unquote(url.path)).resolve() if url.path else page.path
        if not path.exists():
            errors.append(f'{name}: missing local target {ref}')
        elif url.fragment and path.suffix == '.html':
            target = pages.get(path.name)
            # Project hashes are an existing JavaScript filter interface.
            filters = {'all', 'capgemini', 'escrow', 'sitimes', 'morae', 'harivu', 'cmc'} if path.name == 'projects.html' else set()
            if target and url.fragment not in target.ids and url.fragment not in filters:
                errors.append(f'{name}: missing fragment {ref}')
    print(f'{name}: {len(page.refs)} references checked')
if errors:
    raise SystemExit('\n'.join(errors))
print(f'PASS: {len(pages)} pages; local links, fragments, images, stylesheets, scripts, IDs and h1 structure.')
