"""Confere a edição entregue sem depender de rede ou de pacotes externos."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote
from zipfile import ZipFile
import sys

root = Path(sys.argv[1] if len(sys.argv) > 1 else "docs").resolve()
class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids = set()
        self.refs = set()
        self.sections, self.tables = 0, 0
        self.panels, self.sources = set(), set()
        self.feed(path.read_text(encoding="utf-8"))
        self.close()
        for ref in self.refs:
            url = urlsplit(ref)
            if url.scheme == 'https':
                assert url.hostname and 'chatgpt.com' not in url.hostname, ref
                self.sources.add(ref)
                continue
            assert not (url.scheme or url.netloc or ref.startswith("/")), ref
            if url.path:
                link = (path.parent / unquote(url.path)).resolve()
                assert root in link.parents and link.is_file() and link.stat().st_size > 0, link
            elif url.fragment:
                assert unquote(url.fragment) in self.ids, ref

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'article': self.sections += 1
        if tag == 'table': self.tables += 1
        if tag == 'iframe':
            assert a['title'].strip()
            self.panels.add(a["src"])
        if "id" in a:
            assert a["id"] not in self.ids, a["id"]
            self.ids.add(a["id"])
        for field in ["href", "src"]:
            if a.get(field): self.refs.add(a[field])

home = Page(root / "index.html")
assert home.sections == 13 and home.tables >= 61
assert len(home.panels) == 9 and len(home.sources) >= 145
for link in sorted(home.panels): Page(root / link)
materials = list((root / "materiais").glob("*"))
assert len(materials) >= 9
for f in materials:
    assert f"materiais/{f.name}" in home.refs
    if f.suffix in [".xlsx", ".zip"]:
        with ZipFile(f) as z:
            assert z.testzip() is None
            if f.suffix == ".zip":
                assert sum(b.lower().endswith(".pdf") for b in z.namelist()) == 10
    if f.suffix == ".pdf": assert f.read_bytes().startswith(b"%PDF-")
print("OK", home.sections - 1, "capítulos,", home.tables, "tabelas,", len(home.panels), "painéis,", len(home.sources), "fontes e", len(materials), "arquivos.")
