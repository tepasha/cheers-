# Генерує публічні юридичні HTML-сторінки з Markdown-документів; зміни оформлення вносяться в цей генератор.

"""Builds the public legal pages (privacy, terms, account deletion) from docs/store/*.md into legal-site/public.

Run from the repo root:  .venv-store/bin/python legal-site/tools/build.py   (needs `pip install markdown`)
Deploy:                  npx firebase-tools deploy --only hosting --project gen-lang-client-0429616726
"""
from pathlib import Path
import markdown

ROOT = Path(__file__).resolve().parents[2]
DOCS = ROOT / "docs/store"
OUT = ROOT / "legal-site/public"

CSS = """
:root{color-scheme:light dark;--bg:#0a0a0a;--fg:#f5f5f5;--dim:#a3a3a3;--accent:#f59e0b;--line:#262626}
@media (prefers-color-scheme: light){:root{--bg:#fff;--fg:#171717;--dim:#525252;--line:#e5e5e5;--accent:#b45309}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
main{max-width:760px;margin:0 auto;padding:24px 16px 64px}a{color:var(--accent)}
nav{display:flex;gap:16px;flex-wrap:wrap;padding-bottom:16px;border-bottom:1px solid var(--line);margin-bottom:24px;font-size:14px}
h1{font-size:28px;line-height:1.25}h2{margin-top:32px}table{border-collapse:collapse;width:100%;font-size:14px;display:block;overflow-x:auto}
td,th{border:1px solid var(--line);padding:8px;vertical-align:top;text-align:left}.lang{margin-top:48px;padding-top:24px;border-top:1px solid var(--line)}
"""

NAV = '<nav><a href="/privacy">Політика конфіденційності / Privacy</a><a href="/terms">Умови / Terms</a><a href="/delete-account">Видалення акаунта / Delete account</a><a href="/child-safety">Безпека дітей / Child safety</a></nav>'

def md(name: str) -> str:
    return markdown.markdown((DOCS / name).read_text(encoding="utf-8"), extensions=["tables"])

def page(slug: str, title: str, body: str) -> None:
    html = f"""<!doctype html><html lang="uk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title><style>{CSS}</style></head><body><main>{NAV}{body}</main></body></html>"""
    (OUT / f"{slug}.html").write_text(html, encoding="utf-8")

OUT.mkdir(parents=True, exist_ok=True)
page("privacy", "Будьмо! — Політика конфіденційності / Privacy Policy",
     md("privacy-policy.uk.md") + '<section class="lang" lang="en">' + md("privacy-policy.en.md") + "</section>")
page("terms", "Будьмо! — Умови / Terms of Use",
     md("terms.uk.md") + '<section class="lang" lang="en">' + md("terms.en.md") + "</section>")
page("delete-account", "Будьмо! — Видалення акаунта / Delete account", md("account-deletion.md"))
page("child-safety", "Будьмо! — Стандарти безпеки дітей / Child safety standards", md("child-safety.md"))
page("index", "Будьмо!", "<h1>Будьмо! / Cheers!</h1><p>Знайди компанію на вечір. Find company for the evening.</p>")
import shutil
shutil.copy(ROOT / "store-assets/google-play/icon-512-beta.png", OUT / "icon-512.png")
# AdMob seller verification: the Play listing's website must be this domain
(OUT / "app-ads.txt").write_text("google.com, pub-4499806129725037, DIRECT, f08c47fec0942fa0\n", encoding="utf-8")
print("built", sorted(p.name for p in OUT.iterdir()))
