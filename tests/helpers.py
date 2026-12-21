import os, json, urllib.request, urllib.parse
from pymongo import MongoClient

BASE = None
for line in open("/app/frontend/.env"):
    if line.startswith("REACT_APP_BACKEND_URL="):
        BASE = line.split("=", 1)[1].strip().strip('"')


def _env(name, path="/app/backend/.env"):
    if os.environ.get(name):
        return os.environ[name]
    for line in open(path):
        if line.startswith(name + "="):
            return line.split("=", 1)[1].strip().strip('"')


SK = _env("CLERK_SECRET_KEY")


def capi(path, body=None, method=None):
    req = urllib.request.Request("https://api.clerk.com/v1" + path, data=json.dumps(body).encode() if body is not None else None,
                                 method=method or ("POST" if body is not None else "GET"),
                                 headers={"Authorization": "Bearer " + SK, "Content-Type": "application/json", "User-Agent": "emergent-test"})
    return json.load(urllib.request.urlopen(req))


def get_user(email):
    r = capi("/users?email_address=" + urllib.parse.quote(email))
    if r:
        return r[0]
    return capi("/users", {"email_address": [email], "password": "Test-pass-12345!", "skip_password_checks": True})


def token_for(email):
    u = get_user(email)
    s = capi("/sessions", {"user_id": u["id"]})
    return u["id"], capi(f"/sessions/{s['id']}/tokens", {"expires_in_seconds": 3000})["jwt"]


def mongo():
    url = _env("MONGO_URL")
    name = _env("DB_NAME")
    return MongoClient(url)[name]
