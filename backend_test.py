import sys, io, json, zipfile, time
sys.path.insert(0, "/app/tests")
import requests
import helpers as h

B = h.BASE + "/api"
db = h.mongo()
res = []


def chk(name, cond, info=""):
    res.append((name, bool(cond)))
    print(("PASS " if cond else "FAIL ") + name + (" :: " + str(info) if not cond else ""))


def hd(t):
    return {"Authorization": "Bearer " + t} if t else {}


uids, tok = {}, {}
for k, e in [("admin", "mm.admin+clerk_test@example.com"), ("creator", "mm.creator+clerk_test@example.com"),
             ("member", "mm.member+clerk_test@example.com"), ("applicant", "mm.applicant+clerk_test@example.com")]:
    uids[k], tok[k] = h.token_for(e)

# ---- public catalog
r = requests.get(B + "/products"); j = r.json()
chk("products list", r.status_code == 200 and j["total"] > 10, j.get("total"))
chk("no delivery leak", all("delivery" not in p for p in j["items"]))
for q in ["type=template", "type=pack", "type=plugin", "type=tool", "category=" + j["items"][0]["category"], "aspect=9:16",
          "q=dashboard", "sort=price_asc", "sort=price_desc", "sort=new", "sort=popular", "page=2&limit=5", "q=zzzzzzqq"]:
    r = requests.get(B + "/products?" + q)
    chk("products?" + q, r.status_code == 200, r.text[:100])
r = requests.get(B + "/products?type=template&limit=60").json()
chk("type filter", all(p["type"] == "template" for p in r["items"]))
pr = requests.get(B + "/products?sort=price_asc&limit=5").json()["items"]
chk("price_asc order", [p["price_cents"] for p in pr] == sorted(p["price_cents"] for p in pr))
chk("empty q", requests.get(B + "/products?q=zzzzzzqq").json()["total"] == 0)
chk("pagination", requests.get(B + "/products?limit=5&page=2").json()["page"] == 2)
all_p = requests.get(B + "/products?limit=60").json()["items"]
pack = next(p for p in all_p if p["type"] == "pack")
tpl = next(p for p in all_p if p["type"] == "template")
tool = next(p for p in all_p if p["type"] == "tool")
plugin = next(p for p in all_p if p["type"] == "plugin")
d = requests.get(B + "/products/" + pack["slug"]).json()
chk("pack detail pack_items", len(d["pack_items"]) > 0 and "related" in d)
d = requests.get(B + "/products/" + tpl["slug"]).json()
chk("template in_packs/related", "in_packs" in d and "related" in d, d.keys())
chk("product 404", requests.get(B + "/products/nao-existe").status_code == 404)
m = requests.get(B + "/catalog/meta").json()
chk("catalog meta", m["total_items"] > 0 and m["categories"], m)
pl = requests.get(B + "/payments/plans").json()
chk("plans", len(pl["plans"]) == 2 and pl["currency"] == "brl", pl)
chk("ai models", requests.get(B + "/ai/models").status_code == 200)

# ---- auth
for path in ["/me", "/library", "/ai/quota", "/ai/roteiros", "/admin/stats", "/creator/products", "/users"]:
    chk("401 no token " + path, requests.get(B + path).status_code == 401, requests.get(B + path).status_code)
r = requests.get(B + "/me", headers=hd(tok["member"]))
chk("me member", r.status_code == 200 and r.json()["role"] == "member", r.text)
r = requests.get(B + "/me", headers=hd(tok["admin"]))
chk("me admin", r.json()["role"] == "admin")
for path in ["/admin/stats", "/admin/products", "/admin/sales", "/admin/applications", "/admin/payouts", "/users"]:
    chk("member 403 " + path, requests.get(B + path, headers=hd(tok["member"])).status_code == 403)
    chk("creator 403 " + path, requests.get(B + path, headers=hd(tok["creator"])).status_code == 403)
    chk("admin 200 " + path, requests.get(B + path, headers=hd(tok["admin"])).status_code == 200)
chk("member 403 creator/products", requests.get(B + "/creator/products", headers=hd(tok["member"])).status_code == 403)
chk("member 403 uploads", requests.post(B + "/uploads", headers=hd(tok["member"]), files={"file": ("a.txt", b"x")}, data={"kind": "project"}).status_code == 403)
r = requests.patch(B + f"/users/{uids['member']}/role", headers=hd(tok["member"]), json={"role": "admin"})
chk("member cannot set role", r.status_code == 403)
r = requests.patch(B + f"/users/{uids['admin']}/role", headers=hd(tok["admin"]), json={"role": "member"})
chk("cannot demote last admin 409", r.status_code == 409, r.status_code)
r = requests.patch(B + f"/users/nonexistent/role", headers=hd(tok["admin"]), json={"role": "member"})
chk("role patch unknown user 404", r.status_code == 404)
r = requests.patch(B + f"/users/{uids['admin']}/role", headers=hd(tok["admin"]), json={"role": "superman"})
chk("role invalid 403", r.status_code == 403)

# ---- access/download
r = requests.get(B + f"/products/{tpl['id']}/download", headers=hd(tok["member"]))
chk("download non-owner 404", r.status_code == 404, r.status_code)
r = requests.get(B + f"/products/{tpl['id']}/download")
chk("download no auth 401", r.status_code == 401)
r = requests.get(B + f"/products/{tpl['id']}/download", headers=hd(tok["admin"]))
chk("download admin zip", r.status_code == 200 and r.headers["content-type"].startswith("application/zip"), r.status_code)
if r.status_code == 200:
    z = zipfile.ZipFile(io.BytesIO(r.content)); print("   template zip:", z.namelist()[:8])
r = requests.get(B + f"/products/{plugin['id']}/download", headers=hd(tok["admin"]))
chk("plugin zip admin", r.status_code == 200)
if r.status_code == 200:
    z = zipfile.ZipFile(io.BytesIO(r.content)); names = z.namelist(); print("   plugin zip:", names)
    chk("plugin has .jsx", any(n.endswith(".jsx") for n in names))
r = requests.get(B + f"/products/{pack['id']}/download", headers=hd(tok["admin"]))
chk("pack zip admin", r.status_code == 200)
r = requests.get(B + f"/products/{tool['id']}/download", headers=hd(tok["admin"]))
chk("tool never downloadable 400", r.status_code == 400, r.status_code)
r = requests.get(B + f"/products/{tool['id']}/access", headers=hd(tok["member"])).json()
chk("tool access no delivery for non-owner", r["delivery"] is None and not r["can_download"], r)
r = requests.get(B + f"/products/{tool['id']}/access", headers=hd(tok["admin"])).json()
chk("tool access delivery for admin", bool(r["delivery"]))

# ---- payments (no real pay)
origin = h.BASE
r = requests.post(B + "/payments/checkout", json={"lookup_key": "mm_mensal", "origin_url": origin})
chk("checkout no auth 401", r.status_code == 401)
r = requests.post(B + "/payments/checkout", headers=hd(tok["member"]), json={"lookup_key": "bogus", "origin_url": origin})
chk("checkout unknown key 400", r.status_code == 400, r.status_code)
r = requests.post(B + "/payments/checkout", headers=hd(tok["member"]), json={"lookup_key": "mm_mensal", "origin_url": "https://evil.com"})
chk("checkout bad origin 400", r.status_code == 400)
sessions = {}
for lk in ["mm_mensal", "mm_anual"]:
    r = requests.post(B + "/payments/checkout", headers=hd(tok["member"]),
                      json={"lookup_key": lk, "origin_url": origin, "amount": 1, "price": 1})
    ok = r.status_code == 200 and "checkout.stripe.com" in r.json().get("checkout_url", "")
    chk("checkout " + lk, ok, r.text[:200])
    if ok:
        sid = r.json()["session_id"]; sessions[lk] = sid
        tx = db.payment_transactions.find_one({"session_id": sid})
        chk("tx record " + lk, tx and tx["status"] == "initiated" and tx["payment_status"] == "pending" and tx["amount_cents"] == (5990 if lk == "mm_mensal" else 47900), tx and tx.get("amount_cents"))
        s = requests.get(B + "/payments/status/" + sid).json()
        chk("status pending " + lk, s["payment_status"] == "pending", s)
chk("status unknown 404", requests.get(B + "/payments/status/cs_test_unknown").status_code == 404)
r = requests.post(B + "/stripe/webhook", data=b'{"id":"evt_fake"}', headers={"stripe-signature": "bad"})
chk("webhook bad sig 400", r.status_code == 400, r.status_code)

# cart checkout
r = requests.post(B + "/payments/checkout-cart", headers=hd(tok["member"]), json={"product_ids": [tpl["id"], pack["id"]], "origin_url": origin})
chk("cart checkout", r.status_code == 200 and "checkout.stripe.com" in r.json().get("checkout_url", ""), r.text[:200])
cart_sid = r.json().get("session_id")
if cart_sid:
    tx = db.payment_transactions.find_one({"session_id": cart_sid})
    chk("cart tx amount", tx and tx["amount_cents"] == tpl["price_cents"] + pack["price_cents"])
r = requests.post(B + "/payments/checkout-cart", headers=hd(tok["member"]), json={"product_ids": ["nope"], "origin_url": origin})
chk("cart invalid item 400", r.status_code == 400)
r = requests.post(B + "/payments/checkout-cart", json={"product_ids": [tpl["id"]], "origin_url": origin})
chk("cart no auth 401", r.status_code == 401)
r = requests.post(B + "/payments/checkout-cart", headers=hd(tok["member"]), json={"product_ids": [], "origin_url": origin})
chk("cart empty 422", r.status_code == 422)

# simulate paid fulfilment to test purchases / library / download / earnings (via DB-level simulated paid via mark_paid logic)
# (Real Stripe payment tested separately in UI)

# ---- creator flow
r = requests.post(B + "/creator/apply", headers=hd(tok["applicant"]), json={"bio": "short"})
chk("apply validation 422", r.status_code == 422)
r = requests.post(B + "/creator/apply", headers=hd(tok["applicant"]), json={"bio": "TEST_ Sou motion designer com 5 anos de experiência", "portfolio": "https://x.com", "pix_key": "test@pix"})
chk("apply ok", r.status_code == 200 and r.json()["status"] == "pending", r.text)
r = requests.post(B + "/creator/apply", headers=hd(tok["creator"]), json={"bio": "TEST_ bio bio bio bio"})
chk("apply by creator 409", r.status_code == 409)
apps = requests.get(B + "/admin/applications", headers=hd(tok["admin"])).json()
chk("admin sees application", any(a["user_id"] == uids["applicant"] for a in apps))
r = requests.post(B + f"/admin/applications/{uids['applicant']}", headers=hd(tok["admin"]), json={"action": "bogus"})
chk("application bad action 400", r.status_code == 400)
r = requests.post(B + f"/admin/applications/{uids['applicant']}", headers=hd(tok["admin"]), json={"action": "approve"})
chk("approve application", r.status_code == 200)
r = requests.get(B + "/me", headers=hd(tok["applicant"])).json()
chk("applicant now creator", r["role"] == "creator", r["role"])

# uploads
ct = tok["creator"]
r = requests.post(B + "/uploads", headers=hd(ct), files={"file": ("TEST_proj.zip", b"PK\x03\x04test")}, data={"kind": "project"})
chk("upload project", r.status_code == 200 and "storage_path" not in r.json(), r.text[:200])
proj = r.json().get("id")
png = bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000002000001e221bc330000000049454e44ae426082")
r = requests.post(B + "/uploads", headers=hd(ct), files={"file": ("TEST_cover.png", png)}, data={"kind": "cover"})
chk("upload cover", r.status_code == 200, r.text[:200])
cover = r.json().get("id")
r = requests.get(B + f"/media/{cover}")
chk("public media cover", r.status_code == 200 and r.headers["content-type"].startswith("image/png"), r.status_code)
r = requests.get(B + f"/media/{proj}")
chk("project media not public 404", r.status_code == 404)
r = requests.post(B + "/uploads", headers=hd(ct), files={"file": ("TEST_vid.mp4", b"\x00\x00\x00\x18ftypmp42")}, data={"kind": "preview"})
chk("upload preview mp4", r.status_code == 200, r.text[:200])
vid = r.json().get("id")
r = requests.post(B + "/uploads", headers=hd(ct), files={"file": ("bad.exe", b"MZ")}, data={"kind": "project"})
chk("upload bad ext 400", r.status_code == 400)
r = requests.post(B + "/uploads", headers=hd(ct), files={"file": ("a.zip", b"x")}, data={"kind": "weird"})
chk("upload bad kind 400", r.status_code == 400)
r = requests.post(B + "/uploads", headers=hd(ct), files={"file": ("a.png", b"x")}, data={"kind": "project"})
chk("upload ext/kind mismatch 400", r.status_code == 400)
big = b"0" * (50 * 1024 * 1024 + 10)
r = requests.post(B + "/uploads", headers=hd(ct), files={"file": ("big.zip", big)}, data={"kind": "project"})
chk("upload >50MB 413", r.status_code == 413, r.status_code)
del big

body = {"type": "template", "title": "TEST_ Template Criador", "subtitle": "sub", "description": "desc", "category": "SaaS",
        "tags": ["a"], "price_cents": 2990, "aspects": ["16:9"], "software": ["After Effects"], "file_ids": [proj], "cover_id": cover,
        "preview": {"variant": "bold", "mockup": "phone", "palette": {"bg": "#000000", "surface": "#111111", "accent": "#ff0000", "accent2": "#00ff00", "text": "#ffffff"},
                    "scenes": [{"title": "Gancho t", "text": "x"}, {"title": "Problema", "text": "y"}, {"title": "Solucao"}, {"title": "Benef"}, {"title": "CTA"}]},
        "featured": True, "delivery": "hack", "included_in_subscription": True}
r = requests.post(B + "/creator/products", headers=hd(ct), json=body)
chk("creator create pending", r.status_code == 200 and r.json()["status"] == "pending", r.text[:300])
cp = r.json()
chk("creator cannot set featured/delivery", not cp.get("featured") and not cp.get("delivery"), (cp.get("featured"), cp.get("delivery")))
r = requests.post(B + "/creator/products", headers=hd(ct), json={**body, "type": "tool"})
chk("creator type tool 403", r.status_code == 403)
r = requests.post(B + "/creator/products", headers=hd(ct), json={**body, "price_cents": 100})
chk("price<500 422", r.status_code == 422)
r = requests.post(B + "/creator/products", headers=hd(ct), json={**body, "preview": {**body["preview"], "palette": {"bg": "red"}}})
chk("bad color 400", r.status_code == 400, r.status_code)
r = requests.post(B + "/creator/products", headers=hd(ct), json={**body, "file_ids": ["nonexistent"]})
chk("bad file id 400", r.status_code == 400)
r = requests.get(B + "/products/" + cp["slug"])
chk("pending not public", r.status_code == 404)
# other creator's file usage
r = requests.post(B + "/creator/products", headers=hd(tok["applicant"]), json={**body, "title": "TEST_ stolen"})
chk("creator can't use others' files 400", r.status_code == 400, r.status_code)
# other creator cannot edit
r = requests.put(B + f"/creator/products/{cp['id']}", headers=hd(tok["applicant"]), json={**body, "file_ids": [], "cover_id": None})
chk("other creator edit 404", r.status_code == 404)
# admin approve
r = requests.post(B + f"/admin/products/{cp['id']}/review", headers=hd(tok["admin"]), json={"action": "approve"})
chk("admin approve", r.status_code == 200)
chk("approved public", requests.get(B + "/products/" + cp["slug"]).status_code == 200)
r = requests.put(B + f"/creator/products/{cp['id']}", headers=hd(ct), json={**body, "title": "TEST_ Template Criador v2"})
chk("creator PUT returns pending", r.status_code == 200 and r.json()["status"] == "pending", r.text[:200])
r = requests.post(B + f"/admin/products/{cp['id']}/review", headers=hd(tok["admin"]), json={"action": "reject", "note": "n"})
chk("reject", r.status_code == 200 and r.json()["status"] == "rejected")
r = requests.post(B + f"/admin/products/{cp['id']}/review", headers=hd(tok["admin"]), json={"action": "x"})
chk("review bad action 400", r.status_code == 400)
r = requests.post(B + f"/admin/products/nope/review", headers=hd(tok["admin"]), json={"action": "approve"})
chk("review 404", r.status_code == 404)
r = requests.put(B + f"/admin/products/{cp['id']}", headers=hd(tok["admin"]), json={**body, "title": "TEST_ Admin edit", "featured": True, "file_ids": []})
chk("admin PUT", r.status_code == 200 and r.json()["featured"] is True, r.text[:200])
r = requests.post(B + f"/admin/products/{cp['id']}/review", headers=hd(tok["admin"]), json={"action": "approve"})
chk("re-approve", r.status_code == 200)
chk("creator products list", any(p["id"] == cp["id"] for p in requests.get(B + "/creator/products", headers=hd(ct)).json()))
chk("admin products filter", all(p["status"] == "approved" for p in requests.get(B + "/admin/products?status=approved", headers=hd(tok["admin"])).json()))
r = requests.get(B + "/creator/earnings", headers=hd(ct)); chk("earnings", r.status_code == 200 and "pending_cents" in r.json())

# owner downloads own product
r = requests.get(B + f"/products/{cp['id']}/download", headers=hd(ct))
chk("creator downloads own", r.status_code == 200)
if r.status_code == 200:
    print("   creator zip:", zipfile.ZipFile(io.BytesIO(r.content)).namelist())

# simulate purchase through payments fulfil (backend internal logic) by inserting tx and calling mark_paid-like path
import asyncio, os
sys.path.insert(0, "/app/backend")
os.environ.setdefault("DB_NAME", h._env("DB_NAME"))
os.environ.setdefault("MONGO_URL", h._env("MONGO_URL"))
try:
    import payments
    from db import db as adb
    sid = "cs_test_TEST_sim_" + str(int(time.time()))
    db.payment_transactions.insert_one({"session_id": sid, "user_id": uids["member"], "kind": "cart", "lookup_key": None,
        "items": [{"product_id": cp["id"], "title": cp["title"], "type": "template", "price_cents": 2990, "owner_id": uids["creator"]},
                  {"product_id": tool["id"], "title": tool["title"], "type": "tool", "price_cents": tool["price_cents"], "owner_id": "mercadomotion"}],
        "amount_cents": 2990 + tool["price_cents"], "status": "initiated", "payment_status": "pending",
        "created_at": __import__("datetime").datetime.now(__import__("datetime").timezone.utc)})
    # use real code path
    async def sim():
        from motor.motor_asyncio import AsyncIOMotorClient
        await payments.mark_paid({"id": sid, "customer": None, "subscription": None, "payment_intent": None})
        await payments.mark_paid({"id": sid})  # second call must not double-fulfil
    asyncio.get_event_loop().run_until_complete(sim())
    n_earn = db.earnings.count_documents({"session_id": sid})
    chk("sim fulfil: earnings created once (70%)", n_earn == 1 and db.earnings.find_one({"session_id": sid})["amount_cents"] == round(2990 * 0.7), n_earn)
    chk("sim fulfil: purchases", db.purchases.count_documents({"session_id": sid}) == 2)
    r = requests.get(B + f"/products/{cp['id']}/download", headers=hd(tok["member"]))
    chk("purchaser downloads", r.status_code == 200, r.status_code)
    r = requests.get(B + f"/products/{tool['id']}/access", headers=hd(tok["member"])).json()
    chk("tool owner sees delivery", bool(r["delivery"]) and r["owned"], r)
    lib = requests.get(B + "/library", headers=hd(tok["member"])).json()
    chk("library lists items", len(lib["items"]) >= 2 and any(i.get("delivery") for i in lib["items"] if i["type"] == "tool"))
    r = requests.post(B + "/payments/checkout-cart", headers=hd(tok["member"]), json={"product_ids": [cp["id"], tool["id"]], "origin_url": origin})
    chk("owned-only cart 400", r.status_code == 400, r.status_code)
    r = requests.post(B + "/payments/checkout-cart", headers=hd(tok["member"]), json={"product_ids": [cp["id"], tpl["id"]], "origin_url": origin})
    chk("owned skipped in mixed cart", r.status_code == 200)
    if r.status_code == 200:
        tx = db.payment_transactions.find_one({"session_id": r.json()["session_id"]})
        chk("owned item excluded from tx", len(tx["items"]) == 1 and tx["items"][0]["product_id"] == tpl["id"])
        db.payment_transactions.delete_one({"session_id": r.json()["session_id"]})
    # payouts
    po = requests.get(B + "/admin/payouts", headers=hd(tok["admin"])).json()
    chk("payouts lists creator", any(x["creator_id"] == uids["creator"] for x in po), po)
    r = requests.post(B + f"/admin/payouts/{uids['creator']}/mark-paid", headers=hd(tok["admin"]))
    chk("mark paid", r.status_code == 200 and r.json()["updated"] >= 1, r.text)
    e = requests.get(B + "/creator/earnings", headers=hd(ct)).json()
    chk("earnings paid", e["paid_cents"] >= 2093 and e["pending_cents"] == 0, e)
    chk("admin sales shows tx", any(s["session_id"] == sid for s in requests.get(B + "/admin/sales", headers=hd(tok["admin"])).json()))
    st = requests.get(B + "/admin/stats", headers=hd(tok["admin"])).json()
    chk("admin stats keys", all(k in st for k in ["revenue_cents", "orders", "pending_review", "users"]))
    # cleanup sim
    db.earnings.delete_many({"session_id": sid}); db.purchases.delete_many({"session_id": sid})
    db.payment_transactions.delete_one({"session_id": sid})
    db.products.update_one({"id": tool["id"]}, {"$inc": {"sales": -1}})
except Exception as ex:
    import traceback; traceback.print_exc()
    chk("sim fulfil exception", False, ex)

# subscriber download: simulate active subscription for applicant? use member w/ sub tx
sid2 = "cs_test_TEST_sub_" + str(int(time.time()))
db.payment_transactions.insert_one({"session_id": sid2, "user_id": uids["member"], "kind": "subscription", "lookup_key": "mm_mensal",
    "items": [], "amount_cents": 5990, "status": "completed", "payment_status": "paid", "subscription_status": "active",
    "created_at": __import__("datetime").datetime.now(__import__("datetime").timezone.utc)})
r = requests.get(B + f"/products/{tpl['id']}/download", headers=hd(tok["member"]))
chk("subscriber downloads template", r.status_code == 200, r.status_code)
r = requests.get(B + f"/products/{tool['id']}/download", headers=hd(tok["member"]))
chk("subscriber tool not downloadable", r.status_code in (400, 404), r.status_code)
r = requests.post(B + "/payments/checkout", headers=hd(tok["member"]), json={"lookup_key": "mm_anual", "origin_url": origin})
chk("checkout active sub 409", r.status_code == 409, r.status_code)
q = requests.get(B + "/ai/quota", headers=hd(tok["member"])).json()
chk("subscriber unlimited quota", q["unlimited"] is True)
db.payment_transactions.delete_one({"session_id": sid2})

# ---- AI
r = requests.post(B + "/ai/roteiro", json={"briefing": "Lançamento de app de finanças"})
chk("ai no auth 401", r.status_code == 401)
r = requests.post(B + "/ai/roteiro", headers=hd(tok["applicant"]), json={"briefing": "x"})
chk("ai short briefing 422", r.status_code == 422)
r = requests.post(B + "/ai/roteiro", headers=hd(tok["applicant"]), json={"briefing": "Lançamento de app de finanças", "model": "bogus"})
chk("ai bad model 400", r.status_code == 400)

# use a fresh free member: the 'member' user would be unlimited? no, sub removed. clear its scripts first for deterministic quota
db.scripts.delete_many({"user_id": uids["member"], "briefing": {"$regex": "^TEST_"}})
before = db.scripts.count_documents({"user_id": uids["member"], "created_at": {"$gte": (__import__("datetime").datetime.now(__import__("datetime").timezone.utc) - __import__("datetime").timedelta(hours=24)).isoformat()}})
print("   member scripts in last 24h before:", before)
def ai_call(model, brief="TEST_ App de finanças pessoais, vídeo curto"):
    t0 = time.time()
    r = requests.post(B + "/ai/roteiro", headers=hd(tok["member"]), json={"briefing": brief, "model": model, "duration": "15s", "template_id": tpl["id"]}, stream=True, timeout=180)
    if r.status_code != 200:
        return r.status_code, None, 0, r.text
    chunks, done, err = 0, None, None
    txt = ""
    for line in r.iter_lines():
        if line and line.startswith(b"data: "):
            ev = json.loads(line[6:])
            if "delta" in ev: chunks += 1; txt += ev["delta"]
            if ev.get("done"): done = ev["id"]
            if ev.get("error"): err = ev["error"]
    return 200, done, chunks, (err or txt), r.headers.get("content-type"), time.time() - t0

created_ids = []
for m in ["chatgpt", "gemini", "claude"]:
    out = ai_call(m)
    if out[0] == 402:
        print("   quota hit before", m); chk("ai quota 402 reached", True); break
    st, done, chunks, txt = out[0], out[1], out[2], out[3]
    print(f"   {m}: status={st} chunks={chunks} done={bool(done)} t={out[5]:.1f}s ct={out[4]} len={len(txt)} :: {txt[:80]!r}" if len(out) > 4 else out)
    chk(f"ai stream {m}", st == 200 and done and chunks > 1 and "[HEADLINE]" in txt, txt[:200])
    if done: created_ids.append(done)
    time.sleep(1)
q = requests.get(B + "/ai/quota", headers=hd(tok["member"])).json(); print("   quota:", q)
# force quota to exhaustion by inserting dummy scripts
now_iso = __import__("datetime").datetime.now(__import__("datetime").timezone.utc).isoformat()
need = max(0, 3 - q["used"]) if not q["unlimited"] else None
if need is not None:
    dummies = [{"id": "TEST_dummy_%d" % i, "user_id": uids["member"], "briefing": "TEST_dummy", "content": "x", "created_at": now_iso} for i in range(need)]
    if dummies: db.scripts.insert_many(dummies)
    r = requests.post(B + "/ai/roteiro", headers=hd(tok["member"]), json={"briefing": "TEST_ quarta chamada"})
    chk("ai 402 after 3 free", r.status_code == 402, r.status_code)
    db.scripts.delete_many({"id": {"$regex": "^TEST_dummy_"}})
lst = requests.get(B + "/ai/roteiros", headers=hd(tok["member"])).json()
chk("ai history lists", all(any(s["id"] == i for s in lst) for i in created_ids), len(lst))
for i in created_ids:
    r = requests.delete(B + f"/ai/roteiros/{i}", headers=hd(tok["member"])); chk("ai delete", r.status_code == 200)
    chk("ai delete again 404", requests.delete(B + f"/ai/roteiros/{i}", headers=hd(tok["member"])).status_code == 404)
lst = requests.get(B + "/ai/roteiros", headers=hd(tok["member"])).json()
chk("ai soft-deleted hidden", not any(s["id"] in created_ids for s in lst))
chk("ai other user's script delete 404", requests.delete(B + f"/ai/roteiros/{created_ids[0] if created_ids else 'x'}", headers=hd(tok["admin"])).status_code == 404)
db.scripts.delete_many({"id": {"$in": created_ids}})

# ---- role patch + env isolation
db.users.insert_one({"user_id": "TEST_other_env", "email": "TEST_other@x.com", "role": "admin", "env": "other"})
users = requests.get(B + "/users", headers=hd(tok["admin"])).json()
chk("other env hidden", not any(u["user_id"] == "TEST_other_env" for u in users["users"]))
r = requests.patch(B + "/users/TEST_other_env/role", headers=hd(tok["admin"]), json={"role": "member"})
chk("other env patch 404", r.status_code == 404)
r = requests.patch(B + f"/users/{uids['admin']}/role", headers=hd(tok["admin"]), json={"role": "member"})
chk("other env admin not counted -> still 409", r.status_code == 409, r.status_code)
db.users.delete_one({"user_id": "TEST_other_env"})
# promote then demote
r = requests.patch(B + f"/users/{uids['applicant']}/role", headers=hd(tok["admin"]), json={"role": "admin"})
chk("promote to admin", r.status_code == 200)
r = requests.patch(B + f"/users/{uids['applicant']}/role", headers=hd(tok["admin"]), json={"role": "member"})
chk("demote", r.status_code == 200)
r = requests.get(B + "/admin/stats", headers=hd(tok["applicant"])); chk("demoted denied", r.status_code == 403)
# body role ignored
r = requests.post(B + "/creator/apply", headers=hd(tok["applicant"]), json={"bio": "TEST_ bio bio bio bio", "role": "admin"})
chk("role in body ignored", requests.get(B + "/me", headers=hd(tok["applicant"])).json()["role"] == "member")
# restore applicant
db.creator_applications.delete_one({"user_id": uids["applicant"]})

# cleanup created items
db.products.delete_many({"id": cp["id"]})
db.files.delete_many({"owner_id": uids["creator"], "original_filename": {"$regex": "^TEST_"}})
db.downloads.delete_many({"title": {"$regex": "^TEST_"}})

p = sum(1 for _, ok in res if ok)
print(f"\n{p}/{len(res)} passed")
for n, ok in res:
    if not ok: print("FAILED:", n)
