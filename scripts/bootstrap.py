"""Create independent demo actor credentials in workspace-only runtime files."""
import hashlib
import json
import os
from pathlib import Path
import secrets

from healthcare.catalog import CLINIC, DOCTORS, ROLES

runtime = Path(".runtime")
runtime.mkdir(exist_ok=True)
profiles = runtime / "profiles.json"
auth = runtime / "auth.json"

def write_private(path, data):
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w") as file:
        json.dump(data, file, indent=2)

identities = json.loads(profiles.read_text()) if profiles.exists() else {}
members = {role: (CLINIC, role) for role in ROLES if role != "medico"}
members.update({key: (key, "medico") for key in DOCTORS})
clients = []
for actor, (space, role) in members.items():
    token = identities.setdefault(actor, secrets.token_urlsafe(30))
    clients.append({"actor": actor, "space": space, "sha256": hashlib.sha256(token.encode()).hexdigest(),
                    "permissions": [f"healthcare:{role}"]})
write_private(profiles, identities)
write_private(auth, {"spaces": [CLINIC, *DOCTORS], "clients": clients})
