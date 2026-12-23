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
                .replace("{{og_image}}", meta.get("og_image", "assets/img/projects/capgemini-01.jpg"))
                .replace("{{page}}", page.stem)
            + header.replace("{{nav_links}}", nav_links(meta.get("nav", "")))
            + body
            + footer
        )
        (OUT / page.name).write_text(html, encoding="utf-8", newline="\n")
        print(f"built site/{page.name}")


if __name__ == "__main__":
    build()
