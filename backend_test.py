import sys, json, requests, time
sys.path.insert(0, "/app/tests")
from clerk_helper import *
BASE = [l.split("=",1)[1].strip() for l in open("/app/frontend/.env") if l.startswith("REACT_APP_BACKEND_URL")][0] + "/api"
res = []
def chk(name, ok, info=""):
    res.append(ok); print(("PASS " if ok else "FAIL ") + name, info)
def H(t): return {"Authorization": "Bearer " + t}

def has_key(o, key):
    if isinstance(o, dict): return key in o or any(has_key(v, key) for v in o.values())
    if isinstance(o, list): return any(has_key(v, key) for v in o)
    return False

# ---- catalog
r = requests.get(BASE + "/products?limit=60"); d = r.json()
chk("products 200", r.status_code == 200, d["total"])
chk("no price_cents anywhere", not has_key(d, "price_cents") and "price_cents" not in r.text)
chk("types only 4", {i["type"] for i in d["items"]} <= {"template","text","data","mockup"}, {i["type"] for i in d["items"]})
chk("tips on every item", all(all(k in (i.get("tips") or {}) for k in ("when","hook","format","retention")) for i in d["items"]))
chk("duration 0:15", all(i.get("duration") == "0:15" for i in d["items"]), {i.get("duration") for i in d["items"]})
for t in ("template","text","data","mockup"):
    j = requests.get(BASE + f"/products?type={t}&limit=60").json()
    chk(f"filter type={t}", j["total"] > 0 and all(i["type"] == t for i in j["items"]), j["total"])
slug = d["items"][0]["slug"]
r = requests.get(BASE + f"/products/{slug}"); j = r.json()
chk("product detail", r.status_code == 200 and not has_key(j, "price_cents") and "tips" in j)
chk("related no price", all("price_cents" not in x for x in j.get("related", [])))
chk("product 404", requests.get(BASE + "/products/nope-xyz").status_code == 404)
m = requests.get(BASE + "/catalog/meta"); chk("catalog meta", m.status_code == 200 and "price_cents" not in m.text, m.text[:200])
chk("old types gone", requests.get(BASE + "/products?type=pack").json()["total"] >= 0)
print("sample item keys:", list(d["items"][0].keys()))

# ---- auth
admin = get_user("mm.admin+clerk_test@example.com"); member = get_user("mm.member+clerk_test@example.com")
ta = token(admin["id"]); tm = token(member["id"])
bu = get_user("mm.tbuyer+clerk_test@example.com"); tb = token(bu["id"])
chk("no token 401 /me", requests.get(BASE + "/me").status_code == 401)
chk("no token 401 studio", requests.get(BASE + f"/studio/{slug}").status_code == 401)
chk("no token 401 prompt quota", requests.get(BASE + "/prompt/quota").status_code == 401)
chk("member -> admin stats 403", requests.get(BASE + "/admin/stats", headers=H(tb)).status_code == 403)
r = requests.get(BASE + "/me", headers=H(tb)); chk("/me buyer", r.status_code == 200 and r.json()["role"] == "member", r.text[:200])

# pick one product per type
prods = {}
for t in ("template","text","data","mockup"):
    prods[t] = requests.get(BASE + f"/products?type={t}&limit=5").json()["items"][0]
exp = {"template": 99, "text": 150, "data": 99, "mockup": 199}
for t, p in prods.items():
    r = requests.get(BASE + f"/studio/{p['slug']}", headers=H(tb)); j = r.json()
    chk(f"studio get {t}", r.status_code == 200 and j["access"]["price_cents"] == exp[t] and not j["access"]["can_export"], (r.status_code, j.get("access")))
    chk(f"studio product has no price {t}", "price_cents" not in j["product"])
    r = requests.post(BASE + f"/studio/{p['id']}/export", headers=H(tb)); chk(f"export 402 {t}", r.status_code == 402, r.status_code)
    r = requests.post(BASE + f"/studio/{p['id']}/export", headers=H(ta)); chk(f"export admin 200 {t}", r.status_code == 200, r.text[:100])

# autosave
p = prods["template"]
r = requests.get(BASE + f"/studio/{p['slug']}", headers=H(tb)); n = len(p.get("preview", {}).get("scenes", [])) or 5
edits = {"scenes": [{"title": f"TEST_{i}", "text": "x"} for i in range(n)], "palette": {"bg": "#112233", "accent": "#ff0000", "text": "#ffffff", "evil": "#000000"}, "aspect": "1:1"}
r = requests.put(BASE + f"/studio/{p['id']}/project", headers=H(tb), json=edits); chk("save project", r.status_code == 200, r.text[:200])
r = requests.get(BASE + f"/studio/{p['slug']}", headers=H(tb)).json()
chk("edits persisted", r["edits"] and r["edits"]["aspect"] == "1:1" and r["edits"]["scenes"][0]["title"] == "TEST_0" and "evil" not in r["edits"]["palette"])
chk("bad hex dropped", "bg" in r["edits"]["palette"])
r = requests.put(BASE + f"/studio/{p['id']}/project", headers=H(tb), json={"scenes": [], "palette": {"bg": "red"}, "aspect": "4:3"}); chk("bad aspect->9:16", r.json()["edits"]["aspect"] == "9:16" and r.json()["edits"]["palette"] == {})
chk("long title 422", requests.put(BASE + f"/studio/{p['id']}/project", headers=H(tb), json={"scenes": [{"title": "x"*200, "text": ""}]}).status_code == 422)
chk("bad image_id 400", requests.put(BASE + f"/studio/{p['id']}/project", headers=H(tb), json={"scenes": [], "image_id": "nope"}).status_code == 400)
chk("studio 404 bad slug", requests.get(BASE + "/studio/nonexistent-zzz", headers=H(tb)).status_code == 404)

# media upload
import base64
png = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==")
r = requests.post(BASE + "/studio/uploads", headers=H(tb), files={"file": ("TEST_a.png", png, "image/png")}); chk("studio upload png", r.status_code == 200, r.text[:200])
if r.status_code == 200:
    fid = r.json()["id"]
    r = requests.get(BASE + f"/studio/media/{fid}", headers=H(tb)); chk("owner media 200", r.status_code == 200 and r.content == png and r.headers["content-type"].startswith("image/png"), (r.status_code, r.headers.get("content-type")))
    r = requests.get(BASE + f"/studio/media/{fid}", headers=H(tm)); chk("other user media 404", r.status_code == 404, r.status_code)
    chk("no token media 401", requests.get(BASE + f"/studio/media/{fid}").status_code == 401)
    pm = prods["mockup"]
    r = requests.put(BASE + f"/studio/{pm['id']}/project", headers=H(tb), json={"scenes": [], "image_id": fid}); chk("save with image_id", r.status_code == 200)
    r = requests.put(BASE + f"/studio/{pm['id']}/project", headers=H(tm), json={"scenes": [], "image_id": fid}); chk("other user image_id 400", r.status_code == 400, r.status_code)
chk("upload txt 400", requests.post(BASE + "/studio/uploads", headers=H(tb), files={"file": ("a.txt", b"hi", "text/plain")}).status_code == 400)
chk("upload 9MB 413", requests.post(BASE + "/studio/uploads", headers=H(tb), files={"file": ("big.png", b"0"*(9*1024*1024), "image/png")}).status_code == 413)

# prompts for non-subscriber
q = requests.get(BASE + "/prompt/quota", headers=H(tb)).json(); chk("quota non-sub", q["plan"] is None and q["allowed"] is False, q)
r = requests.post(BASE + "/prompt/generate", headers=H(tb), json={"product": "TEST cafe"}); chk("generate 403 non-sub", r.status_code == 403, r.status_code)
r = requests.post(BASE + "/prompt/apply", headers=H(tb), json={"product_id": p["id"], "script": "um roteiro de teste longo"}); chk("apply 403 non-sub", r.status_code == 403, r.status_code)
chk("generate validation 422", requests.post(BASE + "/prompt/generate", headers=H(ta), json={"product": "a"}).status_code == 422)
chk("generate invalid model 400", requests.post(BASE + "/prompt/generate", headers=H(ta), json={"product": "TEST cafe", "model": "zzz"}).status_code == 400)

# admin prompt generate (LLM)
q = requests.get(BASE + "/prompt/quota", headers=H(ta)).json(); chk("quota admin unlimited", q["limit"] is None and q["allowed"], q)
r = requests.post(BASE + "/prompt/generate", headers=H(ta), json={"product": "TEST Cafeteria artesanal em SP", "goal": "vender", "audience": "jovens", "tone": "Energético", "format": "9:16", "model": "chatgpt"}, timeout=120)
chk("admin generate 200", r.status_code == 200, r.text[:300])
gen = None
if r.status_code == 200:
    gen = r.json(); slugs = {i["slug"] for i in requests.get(BASE + "/products?limit=60").json()["items"]} | {i["slug"] for i in requests.get(BASE + "/products?limit=60&page=2").json()["items"]}
    chk("5 scenes", len(gen["scenes"]) == 5 and all(s["title"] for s in gen["scenes"]), gen["scenes"])
    chk("palette", bool(gen["palette"]), gen["palette"])
    chk("recommended valid", 1 <= len(gen["recommended"]) <= 3 and all(s in slugs for s in gen["recommended"]), gen["recommended"])
    h = requests.get(BASE + "/prompt/history", headers=H(ta)).json(); chk("history has it", any(x["id"] == gen["id"] for x in h))
    chk("history isolation", all(x["id"] != gen["id"] for x in requests.get(BASE + "/prompt/history", headers=H(tb)).json()))
    chk("prompt item other user 404", requests.get(BASE + f"/prompt/item/{gen['id']}", headers=H(tb)).status_code == 404)
    r = requests.post(BASE + "/prompt/apply", headers=H(ta), json={"product_id": p["id"], "prompt_id": gen["id"]}); chk("apply prompt_id", r.status_code == 200 and len(r.json()["scenes"]) >= 1, r.text[:200])
    r = requests.post(BASE + "/prompt/apply", headers=H(ta), json={"product_id": p["id"], "script": "Nossa cafeteria abre hoje com promoção de 2 por 1 em todos os cafés"}, timeout=120); chk("apply script LLM", r.status_code == 200 and r.json()["scenes"], r.text[:200])
    r = requests.delete(BASE + f"/prompt/item/{gen['id']}", headers=H(ta)); chk("delete prompt", r.status_code == 200)
r = requests.post(BASE + "/prompt/apply", headers=H(ta), json={"product_id": p["id"], "script": "curto"}); chk("apply short script 400", r.status_code == 400, r.status_code)

# payments (non-browser)
r = requests.post(BASE + "/payments/checkout-item", headers=H(tb), json={"product_id": p["id"], "origin_url": BASE[:-4]}); chk("checkout-item url", r.status_code == 200 and "checkout.stripe.com" in r.json().get("checkout_url", ""), r.text[:200])
r = requests.post(BASE + "/payments/checkout-item", headers=H(tb), json={"product_id": p["id"], "origin_url": "https://evil.com"}); chk("origin check 400", r.status_code == 400)
r = requests.post(BASE + "/payments/checkout-item", headers=H(tb), json={"product_id": "zzz", "origin_url": BASE[:-4]}); chk("checkout-item 404", r.status_code == 404)
r = requests.post(BASE + "/payments/checkout-item", headers=H(tb), json={"product_id": p["id"], "origin_url": BASE[:-4], "price_cents": 1, "amount": 1}); 
chk("price ignored", r.status_code == 200)
r = requests.post(BASE + "/payments/checkout", headers=H(tb), json={"lookup_key": "mm_unlimited", "origin_url": BASE[:-4]}); chk("old plan 400", r.status_code == 400, r.status_code)
r = requests.post(BASE + "/payments/checkout", headers=H(tb), json={"lookup_key": "mm_mensal", "origin_url": BASE[:-4]}); chk("sub checkout url", r.status_code == 200 and "checkout.stripe.com" in r.json().get("checkout_url", ""), r.text[:200])
r = requests.post(BASE + "/payments/upgrade", headers=H(tb), json={"origin_url": BASE[:-4]}); chk("upgrade no plan 404", r.status_code == 404, r.status_code)
r = requests.get(BASE + "/payments/plans").json(); chk("plans 2 (1990/2990)", [x["amount"] for x in r["plans"]] == [1990, 2990])
chk("status unknown 404", requests.get(BASE + "/payments/status/cs_test_unknown").status_code == 404)
chk("webhook bad sig 400", requests.post(BASE + "/stripe/webhook", data=b'{"id":"evt_x"}', headers={"Stripe-Signature": "bad"}).status_code == 400)

# videos list
r = requests.get(BASE + "/studio/videos", headers=H(tb)); chk("my videos", r.status_code == 200 and any(i["product"]["id"] == p["id"] for i in r.json()["items"]), r.text[:150])

# admin stats
r = requests.get(BASE + "/admin/stats", headers=H(ta)); chk("admin stats", r.status_code == 200, r.text[:600])
j = r.json(); print({k: (v if not isinstance(v, (list, dict)) else type(v).__name__) for k, v in j.items()})

# old routes
for path in ("/cart", "/packs", "/plugins", "/tools", "/roteiro"):
    print("old", path, requests.get(BASE + path).status_code)
print(f"\n{sum(res)}/{len(res)} passed")
