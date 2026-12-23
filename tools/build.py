"""Build the Sri Skanda static site.

Each page in src/pages/*.html starts with a meta comment:
    <!--meta {"title": "...", "description": "...", "nav": "about", "og_image": "..."} -->
The shared head, header and footer in src/partials/ are wrapped around it and the
result is written to site/<same name>.html.

Run:  python tools/build.py
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
OUT = ROOT / "site"

NAV = [
    ("about", "about.html", "About"),
    ("services", "services.html", "Services"),
    ("process", "process.html", "Process"),
    ("team", "team.html", "Team"),
    ("projects", "projects.html", "Projects"),
]

META_RE = re.compile(r"^\s*<!--meta\s+(\{.*?\})\s*-->\s*", re.S)

SITE_URL = "https://sriskandagroup.in"
PAGES = ("index", "about", "services", "process", "team", "projects", "contact")
# href="about.html#x" -> href="/about#x", href="index.html" -> href="/"
PAGE_LINK_RE = re.compile(r'href="(' + "|".join(PAGES) + r')\.html(#[^"]*)?"')
# Root-relative assets, so pages also work from any depth (e.g. the 404 page)
ASSET_RE = re.compile(r"""(src=|href=|url\()(["']?)assets/""")


def clean_url(stem: str) -> str:
    # Folder-style addresses (/about/ -> about/index.html) work on any host, even
    # where .htaccess rewrites are missing or overridden.
    return "/" if stem == "index" else f"/{stem}/"


REDIRECT_STUB = """<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8" />
<title>Moved — Sri Skanda</title>
<meta name="robots" content="noindex" />
<link rel="canonical" href="{url}" />
<meta http-equiv="refresh" content="0; url={path}" />
<script>location.replace('{path}' + location.search + location.hash);</script>
</head><body><p>This page has moved to <a href="{path}">{url}</a>.</p></body></html>
"""


def clean_links(html: str) -> str:
    html = PAGE_LINK_RE.sub(lambda m: f'href="{clean_url(m.group(1))}{m.group(2) or ""}"', html)
    return ASSET_RE.sub(lambda m: f"{m.group(1)}{m.group(2)}/assets/", html)


def partial(name: str) -> str:
    return (SRC / "partials" / name).read_text(encoding="utf-8")


def nav_links(active: str) -> str:
    out = []
    for key, href, label in NAV:
        if key == active:
            out.append(f'        <a href="{href}" class="is-current" aria-current="page">{label}</a>')
        else:
            out.append(f'        <a href="{href}">{label}</a>')
    cta_cls = "btn btn--gold btn--sm" + (" is-current" if active == "contact" else "")
    out.append(f'        <a href="contact.html" class="{cta_cls}">Get a Quote</a>')
    return "\n".join(out)


def build() -> None:
    head, header, footer = partial("head.html"), partial("header.html"), partial("footer.html")
    pages = sorted((SRC / "pages").glob("*.html"))
    for page in pages:
        raw = page.read_text(encoding="utf-8")
        m = META_RE.match(raw)
        if not m:
            raise SystemExit(f"{page.name}: missing <!--meta {{...}} --> header")
        meta = json.loads(m.group(1))
        body = raw[m.end():]
        html = (
            head.replace("{{title}}", meta["title"])
                .replace("{{description}}", meta["description"])
                .replace("{{og_image}}", SITE_URL + "/" + meta.get("og_image", "assets/img/enhanced/home-hero.webp"))
                .replace("{{page}}", page.stem)
                .replace("{{canonical}}", SITE_URL + clean_url(page.stem) if page.stem in PAGES else SITE_URL + "/")
                .replace("{{robots}}", "noindex" if page.stem not in PAGES else "index, follow")
            + header.replace("{{nav_links}}", nav_links(meta.get("nav", "")))
            + body
            + footer
        )
        html = clean_links(html)
        if page.stem not in PAGES:  # e.g. 404: no canonical for an error page
            html = re.sub(r'\s*<link rel="canonical"[^>]*>\s*<meta property="og:url"[^>]*>', "", html)
        if page.stem in PAGES and page.stem != "index":
            target = OUT / page.stem / "index.html"
            target.parent.mkdir(exist_ok=True)
            target.write_text(html, encoding="utf-8", newline="\n")
            # Old links (about.html) forward to the new address
            path = clean_url(page.stem)
            (OUT / page.name).write_text(REDIRECT_STUB.format(path=path, url=SITE_URL + path),
                                         encoding="utf-8", newline="\n")
            print(f"built site/{page.stem}/index.html (+ {page.name} redirect)")
        else:
            (OUT / page.name).write_text(html, encoding="utf-8", newline="\n")
            print(f"built site/{page.name}")
    write_sitemap()


def write_sitemap() -> None:
    urls = "\n".join(
        f"  <url><loc>{SITE_URL}{clean_url(p)}</loc><changefreq>monthly</changefreq>"
        f"<priority>{'1.0' if p == 'index' else '0.8'}</priority></url>"
        for p in PAGES
    )
    (OUT / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls + "\n</urlset>\n",
        encoding="utf-8", newline="\n")
    (OUT / "robots.txt").write_text(
        f"User-agent: *\nAllow: /\n\nSitemap: {SITE_URL}/sitemap.xml\n", encoding="utf-8", newline="\n")
    print("built site/sitemap.xml, site/robots.txt")


if __name__ == "__main__":
    build()
