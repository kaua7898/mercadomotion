# Testing: Emergent-managed Clerk (web)

On preview the app uses Clerk's development instance. Clerk's bot protection blocks sign-up and password sign-in from automated/headless browsers — expected, not a bug. Never rewrite auth because of it; do not use form automation, `setSession` or handshake URLs.

## Backend (signed-in API calls)
Create a test user + session token with the dev secret key (read from env, falling back to /app/backend/.env inside the script — never print the key or open .env with a view/cat tool):

```python
import os, json, urllib.request
def _dev_secret(name="CLERK_SECRET_KEY"):
    if os.environ.get(name): return os.environ[name]
    for path in ("/app/backend/.env",):
        if os.path.exists(path):
            for line in open(path):
                if line.startswith(name + "="): return line.split("=", 1)[1].strip().strip('"')
    raise SystemExit(name + " is not set")
SK = _dev_secret()
def bapi(path, body):
    req = urllib.request.Request("https://api.clerk.com/v1" + path, data=json.dumps(body).encode(), method="POST",
        headers={"Authorization": "Bearer " + SK, "Content-Type": "application/json", "User-Agent": "emergent-test"})
    return json.load(urllib.request.urlopen(req))
user = bapi("/users", {"email_address": ["jane+clerk_test@example.com"], "password": "Test-pass-12345!", "skip_password_checks": True})
session = bapi("/sessions", {"user_id": user["id"]})
token = bapi(f"/sessions/{session['id']}/tokens", {"expires_in_seconds": 600})["jwt"]
```
Always send a User-Agent header to api.clerk.com.

## Roles (admin / creator / member)
Create admin, creator and member test users, set `role` and `"env": "preview"` directly in the `users` collection (after the first /api/me call creates the doc), record them in /app/memory/test_credentials.md. Check: member → admin route 403; member → another user's record 404; no token 401; role in body ignored; demoting the only admin → 409.

## UI (signed-in screens)
If the browser tool lists a `session` parameter, pass one name per test user. Write a sign-in ticket to a file, open `<preview_url>/sign-in`, wait for `window.Clerk?.loaded`, then:
```
ticket = bapi("/sign_in_tokens", {"user_id": user["id"], "expires_in_seconds": 600})["token"]
open("/tmp/clerk_ticket_admin", "w").write(ticket)
# in page.evaluate: const si = await window.Clerk.client.signIn.create({strategy: "ticket", ticket});
#                   await window.Clerk.setActive({session: si.createdSessionId});
```
`+clerk_test` emails always get verification code 424242.

Verify: protected API 401 without token, 200 with; data isolated per user; signed-in UI renders; sign-out returns to signed-out UI; on the dark app, sign-in page and user menu text readable.
