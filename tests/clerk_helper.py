import os, json, urllib.request, urllib.parse
def _sk():
    if os.environ.get("CLERK_SECRET_KEY"): return os.environ["CLERK_SECRET_KEY"]
    for line in open("/app/backend/.env"):
        if line.startswith("CLERK_SECRET_KEY="): return line.split("=",1)[1].strip().strip('"')
SK=_sk()
def capi(method, path, body=None):
    req=urllib.request.Request("https://api.clerk.com/v1"+path, data=json.dumps(body).encode() if body is not None else None, method=method,
      headers={"Authorization":"Bearer "+SK,"Content-Type":"application/json","User-Agent":"emergent-test"})
    return json.load(urllib.request.urlopen(req))
def get_user(email, create=True):
    r=capi("GET","/users?email_address="+urllib.parse.quote(email))
    if r: return r[0]
    return capi("POST","/users",{"email_address":[email],"password":"Test-pass-12345!","skip_password_checks":True})
def token(user_id, secs=3000):
    s=capi("POST","/sessions",{"user_id":user_id})
    return capi("POST",f"/sessions/{s['id']}/tokens",{"expires_in_seconds":secs})["jwt"]
def ticket(user_id):
    return capi("POST","/sign_in_tokens",{"user_id":user_id,"expires_in_seconds":900})["token"]
