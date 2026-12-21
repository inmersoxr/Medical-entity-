"""Healthcare transactions use the Entity Core store and Entidadizador directly."""
import json
from uuid import UUID, uuid4

from fastapi import HTTPException
from app.entityization import Batch, apply_batch
from app.main import append_event, database, set_state

from .catalog import CLINIC, DOCTORS, clinic_seed, doctor_seed, entry

def ref(key):
    return {"namespace": "healthcare", "key": key}

def publish(db, items, actor, request_id=None, provenance=None):
    relations = {"parent": "locatedIn", "encounter": "partOfEncounter", "order": "fulfills",
                 "result": "basedOn", "patient": "concernsPatient", "bed": "assignedBed",
                 "equipment": "usesEquipment", "observation": "triggeredBy", "incident": "respondsTo",
                 "appointment": "remindsAbout"}
    keys = {item["key"] for item in items}
    links = []
    for item in items:
        for field, relation_type in relations.items():
            target = item["attributes"].get(field)
            if target and (target in keys or db.execute(
                "SELECT 1 FROM entity_sources WHERE namespace='healthcare' AND external_key=?", (target,)
            ).fetchone()):
                links.append({"source": ref(item["key"]), "target": ref(target), "type": relation_type})
    batch = Batch(request_id=request_id or uuid4(), source="healthcare", entities=items, relations=links,
                  provenance=provenance or {})
    return apply_batch(db, batch, actor)["entities"]

def read(db, key):
    row = db.execute(
        """SELECT e.* FROM entities e JOIN entity_sources s ON s.entity_id=e.id
           WHERE s.namespace='healthcare' AND s.external_key=?""", (key,)).fetchone()
    if not row:
        raise HTTPException(404, "Entidad no encontrada")
    states = db.execute("SELECT key,value FROM entity_state WHERE entity_id=?", (row["id"],))
    return {"id": row["id"], "key": key, "type": row["type"], "attributes": json.loads(row["attributes"]),
            "state": {s["key"]: json.loads(s["value"]) for s in states}}

def rows(db, kind=None):
    keys = db.execute(
        """SELECT s.external_key FROM entity_sources s JOIN entities e ON e.id=s.entity_id
           WHERE s.namespace='healthcare' AND (? IS NULL OR e.type=?) ORDER BY e.rowid""", (kind, kind))
    return [read(db, row["external_key"]) for row in keys]

def update(db, key, actor, **changes):
    obj = read(db, key)
    for field, value in changes.items():
        set_state(db, obj["id"], field, value, actor)
    return obj

def require_status(db, key, *allowed):
    obj = read(db, key)
    if obj["state"].get("status") not in allowed:
        raise HTTPException(409, "El estado actual impide esta operación")
    return obj

def current_generation(db):
    return read(db, "demo")["state"]["generation"]

def initialize_healthcare():
    for space in (CLINIC, *DOCTORS):
        with database(space=space, write=True) as db:
            if rows(db):
                continue
            seed = clinic_seed() if space == CLINIC else doctor_seed(space)
            if space == CLINIC:
                next(item for item in seed if item["key"] == "demo")["state"] = {"generation": uuid4().hex}
            publish(db, seed, "seed")

def grant(db, peer):
    require_status(db, f"grant-{peer}", "activo")

def send(db, actor, source, target, message_type, payload, generation):
    grant(db, target)
    message_id = uuid4()
    item = entry(f"exchange-{message_id}", "WorldExchange", message_type, "pendiente",
                 source=source, target=target, message_type=message_type, payload=payload,
                 generation=generation, request_id=str(message_id))
    publish(db, [item], actor)
    return item["key"]

def refresh_exchange():
    # Read outside the target write transaction. Delivery and acknowledgement can be retried independently.
    allowed = {(CLINIC, key): {"Appointment", "DiagnosticResult", "SurgeryRequest"} for key in DOCTORS}
    allowed.update({(key, CLINIC): {"DiagnosticOrder", "Prescription", "SurgeryRequest"} for key in DOCTORS})
    with database(space=CLINIC) as db:
        generation = current_generation(db)
    for source in (CLINIC, *DOCTORS):
        with database(space=source) as db:
            pending = [e for e in rows(db, "WorldExchange") if e["state"]["status"] == "pendiente"]
        for item in pending:
            attrs = item["attributes"]
            target = attrs["target"]
            if attrs["generation"] != generation:
                acknowledge(source, item["key"], "caducado")
                continue
            if attrs["source"] != source or attrs["message_type"] not in allowed.get((source, target), set()):
                acknowledge(source, item["key"], "rechazado")
                continue
            try:
                with database(space=source) as db:
                    grant(db, target)
                with database(space=target, write=True) as db:
                    grant(db, source)
                    if target == CLINIC and current_generation(db) != generation:
                        continue
                    payload = attrs["payload"]
                    publish(db, [payload], f"exchange:{source}", UUID(attrs["request_id"]),
                            {"source_world": source, "target_world": target})
            except HTTPException as error:
                if error.status_code not in {404, 409}:
                    raise
                continue
            acknowledge(source, item["key"], "entregado")

def acknowledge(source, key, result):
    with database(space=source, write=True) as db:
        if read(db, key)["state"]["status"] == "pendiente":
            update(db, key, "exchange", status=result)
