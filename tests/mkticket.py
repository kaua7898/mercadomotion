import sys
sys.path.insert(0,"/app/tests")
from clerk_helper import *
name,email=sys.argv[1],sys.argv[2]
u=get_user(email); open(f"/tmp/clerk_ticket_{name}","w").write(ticket(u["id"])); print("ok",u["id"])
