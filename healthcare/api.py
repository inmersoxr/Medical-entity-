import asyncio
from contextlib import asynccontextmanager, suppress
from pathlib import Path
import logging
from threading import Lock
from uuid import UUID
import json

from fastapi import APIRouter, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from app.auth import current
from app.main import app, append_event, database

from .catalog import CLINIC, DOCTORS, ROOMS, ROLES
from .commands import actions, execute
from .store import current_generation, initialize_healthcare, publish, read, refresh_exchange, rows
from .catalog import entry

router = APIRouter(prefix="/v1/healthcare")
core_lifespan = app.router.lifespan_context
delivery_lock = Lock()
logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(application):
    async with core_lifespan(application):
        initialize_healthcare()
        with database(space=CLINIC, write=True) as db:
            if not rows(db, "Shift"):
                publish(db, [entry("initial-shift", "Shift", "Turno de enfermería", "programado",
                                   generation=current_generation(db), unit="enfermeria", parent="sala")], "seed")
        delivery = asyncio.create_task(deliver_pending())
        try:
            yield
        finally:
            delivery.cancel()
            with suppress(asyncio.CancelledError):
                await delivery

async def deliver_pending():
    while True:
        try:
            await asyncio.to_thread(settle)
        except Exception:
            logger.exception("No fue posible entregar los intercambios pendientes")
        await asyncio.sleep(2)

app.router.lifespan_context = lifespan

def identify():
    principal = current.get()
    for role in ROLES:
        if principal and principal.allows(f"healthcare:{role}"):
            return principal, role
    raise HTTPException(403, "Sesión Healthcare requerida")

def settle():
    with delivery_lock:
        refresh_exchange()

def active_generation():
    with database(space=CLINIC) as db:
        return current_generation(db)

SPATIAL = {"Campus", "Tower", "Floor", "Room", "SiteFeature"}
BROWSE = {
    "direccion": {"Bed", "Equipment", "Camera", "Sensor", "Institution", "OrganizationUnit", "Scenario", "Appointment",
                  "SurgeryRequest", "OperatingRoom", "SurgerySchedule", "SurgicalTeam", "SterileKit", "Inventory", "Incident", "Intervention", "Observation", "WorkOrder",
                  "Purchase", "LedgerEntry", "StockMovement", "CleaningTask", "Shift"},
    "paciente": {"ProfessionalReference", "Slot", "Appointment", "DiagnosticOrder", "DiagnosticResult", "Prescription", "LedgerEntry", "Reminder"},
    "recepcion": {"Appointment", "Admission", "Bed"},
    "enfermeria": {"Bed", "Admission", "NursingTask", "Shift"},
    "quirofano": {"SurgeryRequest", "OperatingRoom", "SurgerySchedule", "SurgicalTeam", "SterileKit", "Equipment", "Shift"},
    "esterilizacion": {"SterileKit", "SurgeryRequest", "OperatingRoom"},
    "laboratorio": {"DiagnosticOrder", "DiagnosticResult"},
    "imagenologia": {"DiagnosticOrder", "DiagnosticResult"},
    "farmacia": {"Prescription", "Inventory", "StockMovement"},
    "limpieza": {"Bed", "CleaningTask", "OperatingRoom"},
    "mantenimiento": {"Equipment", "WorkOrder", "Procedure"},
    "seguridad": {"Camera", "Sensor", "Incident", "Intervention", "Observation"},
    "abastecimiento": {"Inventory", "Purchase", "StockMovement"},
    "finanzas": {"LedgerEntry", "Purchase"},
    "personal": {"Shift", "OrganizationUnit"},
    "calidad": {"Bed", "WorkOrder", "CleaningTask", "SurgeryRequest", "OperatingRoom"},
    "medico": {"Professional", "WorldGrant", "PrivateAgenda", "Appointment", "DiagnosticOrder", "DiagnosticResult", "Prescription", "WorldExchange", "SurgeryRequest"},
}

def view_allowed(entity, role, actor, generation):
    attrs = entity["attributes"]
    if attrs.get("generation", generation) != generation and entity["type"] != "WorldExchange":
        return False
    if entity["type"] not in BROWSE[role] | SPATIAL:
        return False
    if role == "paciente" and attrs.get("patient", actor) != actor:
        return False
    if role in {"laboratorio", "imagenologia"} and entity["type"] == "DiagnosticOrder":
        return attrs.get("department") == role
    if role in {"laboratorio", "imagenologia"} and entity["type"] == "DiagnosticResult":
        return attrs.get("department") == role
    return True

@router.get("/world")
def world():
    principal, role = identify()
    settle()
    generation = active_generation()
    with database() as db:
        entities = []
        for item in rows(db):
            if view_allowed(item, role, principal.actor, generation):
                item["actions"] = actions(role, item)
                if item["type"] == "SurgeryRequest" and role == "quirofano":
                    for action in item["actions"]:
                        if action["command"] == "programar":
                            action["alternatives"] = [
                                {"key": room["key"], "name": room["attributes"]["name"], "status": room["state"]["status"],
                                 "available": room["state"]["status"] == "disponible"}
                                for room in rows(db, "OperatingRoom") if room["attributes"]["window"] == item["attributes"]["window"]
                                and room["attributes"]["compatibility"] == item["attributes"]["compatibility"]
                            ]
                if item["type"] == "WorldExchange":
                    item["attributes"] = {field: item["attributes"][field]
                                          for field in ("name", "target", "message_type", "generation")}
                entities.append(item)
    return {"space": principal.space, "actor": principal.actor, "role": role, "generation": generation,
            "entities": entities, "spatial": ROOMS if role != "medico" else []}

@router.get("/entity/{key}")
def entity_detail(key: str):
    principal, role = identify()
    generation = active_generation()
    with database() as db:
        item = read(db, key)
        if item["type"] == "WorldExchange" or not view_allowed(item, role, principal.actor, generation):
            raise HTTPException(404, "Entidad no encontrada")
        events = db.execute("""SELECT type,occurred_at,source FROM events WHERE entity_id=?
                                ORDER BY occurred_at DESC LIMIT 20""", (item["id"],))
        relations = db.execute("""SELECT type,target_id FROM relations WHERE source_id=?""", (item["id"],))
        return {"entity": item, "events": [dict(e) for e in events], "relations": [dict(r) for r in relations]}

class Command(BaseModel):
    id: UUID
    generation: str = Field(min_length=32, max_length=32)
    action: str = Field(max_length=50)
    key: str = Field(max_length=100)
    option: str | None = Field(default=None, max_length=100)

@router.post("/command")
def command(body: Command):
    principal, role = identify()
    generation = active_generation()
    fingerprint = body.model_dump(mode="json")
    with database(write=True) as db:
        receipt_key = f"command-{principal.actor}-{body.id.hex}"
        prior = db.execute("SELECT 1 FROM entity_sources WHERE namespace='healthcare' AND external_key=?", (receipt_key,)).fetchone()
        if prior:
            if read(db, receipt_key)["attributes"]["command"] != fingerprint:
                raise HTTPException(409, "Identificador ya utilizado por otra operación")
        else:
            if body.generation != (current_generation(db) if principal.space == CLINIC else generation):
                raise HTTPException(409, "El ensayo cambió. Actualiza la vista")
            execute(db, principal, role, body.action, body.key, body.id, body.generation, body.option)
            entity_id = read(db, body.key)["id"]
            append_event(db, entity_id, f"healthcare.{body.action}", {"command_id": str(body.id)}, principal.actor)
            publish(db, [entry(receipt_key, "CommandReceipt", body.action, "confirmado", command=fingerprint)], principal.actor)
    settle()
    return {"confirmed": True}

@router.get("/profiles")
def profiles():
    principal, role = identify()
    if role != "direccion" or principal.space != CLINIC:
        raise HTTPException(403, "Función reservada al presentador")
    return json.loads(Path(".runtime/profiles.json").read_text())

app.include_router(router)
assets = Path("web/dist")
if assets.is_dir():
    app.mount("/", StaticFiles(directory=assets, html=True), name="web")
