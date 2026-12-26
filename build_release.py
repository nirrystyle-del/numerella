"""Assemble release/ = exactly what Vercel deploys.
Private things (server code, Nina's knowledge, the Numerella instruction) live under api/_lib and
api/_data: Vercel never serves the api/ folder as static files, and files starting with _ are not
turned into endpoints. Everything else at the root is the public Mini App."""
import os, re, shutil, glob, json, subprocess
ROOT = os.path.dirname(os.path.abspath(__file__))
R = os.path.join(ROOT, "release")
subprocess.run(["python3", os.path.join(ROOT, "build_content.py")], check=True)
subprocess.run(["python3", os.path.join(ROOT, "build_backend.py")], check=True)
shutil.rmtree(R, ignore_errors=True); os.makedirs(R)
A = os.path.join(ROOT, "app")
for f in ["index.html", "platba.html", "vzkaz.html", "soukromi.html", "podminky.html", "privacy.html", "terms.html", "content.js", "manifest.json"]:
    shutil.copy(os.path.join(A, f), R)
for d in ["css", "js", "symbols", "cards", "share", "art", "numerella", "icons"]:
    src = os.path.join(A, d)
    if os.path.isdir(src):
        shutil.copytree(src, os.path.join(R, d))
B = os.path.join(ROOT, "backend")
# the service worker carries the release stamp, so a deploy refreshes the cached shell
import time
sw = open(os.path.join(A, "sw.js"), encoding="utf-8").read().replace("__V__", time.strftime("%Y%m%d%H%M"))
open(os.path.join(R, "sw.js"), "w", encoding="utf-8").write(sw)
shutil.copytree(os.path.join(B, "api"), os.path.join(R, "api"))
shutil.copytree(os.path.join(B, "lib"), os.path.join(R, "api", "_lib"))
shutil.copytree(os.path.join(B, "data"), os.path.join(R, "api", "_data"))
shutil.copytree(os.path.join(B, "sql"), os.path.join(R, "sql"))
shutil.copytree(os.path.join(B, "test"), os.path.join(R, "test"))
shutil.copy(os.path.join(B, "README.md"), R)

def rewrite(path, pairs):
    s = open(path).read()
    for a, b in pairs: s = re.sub(a, b, s)
    open(path, "w").write(s)

for f in glob.glob(os.path.join(R, "api", "*.js")):
    rewrite(f, [(r'require\("\.\./lib/', 'require("./_lib/'), (r'"\.\.", "data"', '"_data"'), (r"'\.\.', 'data'", "'_data'")])
for f in glob.glob(os.path.join(R, "api", "_lib", "*.js")):
    rewrite(f, [(r'"\.\.", "data"', '"..", "_data"'), (r"'\.\.', 'data'", "'..', '_data'")])
for f in glob.glob(os.path.join(R, "test", "*.js")):
    rewrite(f, [(r'require\("\.\./lib/', 'require("../api/_lib/'), (r'"\.\./data/', '"../api/_data/')])

vercel = json.load(open(os.path.join(B, "vercel.json")))
vercel["functions"] = {"api/*.js": {"maxDuration": 60, "includeFiles": "api/{_data,_lib/gen}/**"}}
vercel["headers"] = [
    {"source": "/(.*)\\.(jpg|png|svg)", "headers": [{"key": "Cache-Control", "value": "public, max-age=604800, immutable"}]},
    {"source": "/(css|js)/(.*)", "headers": [{"key": "Cache-Control", "value": "public, max-age=3600, must-revalidate"}]},
    {"source": "/content.js", "headers": [{"key": "Cache-Control", "value": "public, max-age=3600, must-revalidate"}]},
    {"source": "/(.*)", "headers": [
        {"key": "X-Content-Type-Options", "value": "nosniff"},
        {"key": "Referrer-Policy", "value": "strict-origin-when-cross-origin"}
    ]}
]
json.dump(vercel, open(os.path.join(R, "vercel.json"), "w"), indent=2)
open(os.path.join(R, ".vercelignore"), "w").write("sql\ntest\nREADME.md\n")
open(os.path.join(R, ".gitignore"), "w").write("node_modules\n.vercel\n.env*\n")
json.dump({"name": "numerella", "private": True, "engines": {"node": "22.x"}, "scripts": {"test": "node test/run.js"}},
          open(os.path.join(R, "package.json"), "w"), indent=2)
print("release ready")
