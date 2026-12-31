"""Stage the GitHub Pages project mirror without changing the canonical build."""
import re
import sys
from pathlib import Path
import shutil

source, dest = map(Path, sys.argv[1:])
prefix = "/resume"
assert source.is_dir() and not dest.exists()
shutil.copytree(source, dest)

# Scope rewriting to root-relative resource URLs; absolute canonical/SEO links,
# fragment-only links, external URLs and relative paths remain untouched.
resource = re.compile(r'''(\b(?:href|src|poster|action|data-src)\s*=\s*["'])(/(?!/)[^"'<>\s]*)''', re.I)
css_url = re.compile(r'''(url\(\s*["']?)(/(?!/)[^"'()\s]+)''', re.I)
srcset = re.compile(r'''(\bsrcset\s*=\s*)(["'])(.*?)\2''', re.I)
def rewrite_srcset(m):
    value = re.sub(r'(^|,\s*)(/(?!/)[^\s,]+)', lambda n: n[1]+prefix+n[2], m[3])
    return m[1]+m[2]+value+m[2]

def add_prefix(match):
    return match[1]+prefix+match[2]

for file in dest.rglob("*.html"):
    raw = file.read_text(encoding="utf-8")
    transformed = srcset.sub(rewrite_srcset, resource.sub(add_prefix, css_url.sub(add_prefix, raw)))
    file.write_text(transformed, encoding="utf-8")

for file in dest.rglob("*.css"):
    raw = file.read_text(encoding="utf-8")
    file.write_text(css_url.sub(add_prefix, raw), encoding="utf-8")

# Only rewrite known site URL literals in the shared utilities, avoiding
# arbitrary script content, external API endpoints and published example code.
url_literal = re.compile(r'''(["'])(/(?:#|(?:blog|open-source-projects|fde|frontend-architect|ai-engineer|assets|css|js|img|favicons)(?:/|\.html)|AnkitParekh_Resume\.|privacy\.html)[^"'\n]*|/)(?=["'])''')
for name in ("js/avatar-theme.js", "js/header-tools.js", "js/site-theme.js", "js/visitor-analytics.js",
             "blog/assets/theme.js", "blog/assets/ui.js"):
    file = dest / name
    if not file.exists():
        continue
    raw = file.read_text(encoding="utf-8")
    transformed = url_literal.sub(add_prefix, raw)
    if name == "js/header-tools.js":
        # Google Translate fallback always uses the primary domain, without the
        # GitHub Pages project base path.
        original = "location.pathname+location.hash,sourceOrigin"
        replacement = "location.pathname.replace(/^\\/resume(?=\\/|$)/,'')+location.hash,sourceOrigin"
        assert original in transformed
        transformed = transformed.replace(original, replacement)
    file.write_text(transformed, encoding="utf-8")

# GitHub Pages ignores _redirects, so the mirror keeps a small stub for the legacy URL.
(dest / "open-source-projects.html").write_text(
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Open Source AI Projects | Ankit Parekh</title>'
    '<link rel="canonical" href="https://ankit-parekh.org/open-source-projects/">'
    f'<meta http-equiv="refresh" content="0;url={prefix}/open-source-projects/"></head>'
    f'<body><p><a href="{prefix}/open-source-projects/">Open-source projects</a></p></body></html>\n', encoding="utf-8")

# The workflow serves this as a separate artifact; never modify _site.
index = (dest / "index.html").read_text(encoding="utf-8")
assert 'src="/resume/js/site-theme.js"' in index
assert 'href="/resume/css/site-header.css"' in index
assert 'href="/resume/blog/"' in index
assert 'href="/resume/open-source-projects/"' in index
assert 'href="/resume/about/"' in index
assert 'src="/resume/img/portfolio-avatars/aurora-classic-light.webp"' in (dest / "about/index.html").read_text(encoding="utf-8")
assert "src=\"/js/site-theme.js\"" in (source / "index.html").read_text(encoding="utf-8")
header = (dest / "js/header-tools.js").read_text(encoding="utf-8")
assert "'/resume/css/header-tools.css'" in header
assert "const paths=['/resume/','/resume/open-source-projects/','/resume/blog/']" in header
assert not (dest / "de" / "index.html").exists()
print("Verified GitHub Pages base paths without changing the primary portfolio")
