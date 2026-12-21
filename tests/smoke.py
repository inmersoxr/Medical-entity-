"""HTTP acceptance against an isolated running demo. Resets the selected demo."""
import json
import os
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from uuid import uuid4

import httpx

tokens = json.loads(Path(os.environ.get("SANTA_ANA_PROFILES", ".runtime/profiles.json")).read_text())
client = httpx.Client(base_url=os.environ.get("SANTA_ANA_URL", "http://127.0.0.1:3000"), timeout=15)

def call(actor, path, body=None, expected=200):
    response = client.request("POST" if body else "GET", "/v1/healthcare/" + path,
                              headers={"Authorization": "Bearer " + tokens[actor]}, json=body)
    assert response.status_code == expected, (actor, path, response.status_code, response.text)
    return response.json()

def world(actor):
    return call(actor, "world")

def entity(actor, kind, **attrs):
    return next(item for item in world(actor)["entities"] if item["type"] == kind
                and all(item["attributes"].get(key) == value for key, value in attrs.items()))

def operate(actor, action, key, expected=200, option=None, command_id=None):
    return call(actor, "command", {"id": command_id or str(uuid4()), "generation":world(actor)["generation"],
                                  "action":action,"key":key,"option":option}, expected)

def state(actor, key):
    return call(actor, "entity/" + key)["entity"]["state"]

assert client.get("/ready").status_code == 200
assert client.get("/v1/healthcare/world").status_code == 401
operate("direccion", "reset", "demo")
operate("vega", "cerrar_agenda", "agenda")
assert state("mora", "agenda")["status"] == "disponible"
call("direccion", "entity/agenda", expected=404)
operate("vega", "abrir_agenda", "agenda")
generation = world("paciente")["generation"]
def compete(_):
    return client.post("/v1/healthcare/command", headers={"Authorization":"Bearer " + tokens["paciente"]},
                       json={"id":str(uuid4()), "generation":generation, "action":"reservar", "key":"franja-vega"}).status_code
with ThreadPoolExecutor(max_workers=2) as executor:
    assert sorted(executor.map(compete, range(2))) == [200, 409]
appointment = entity("paciente", "Appointment")["key"]
operate("paciente", "reservar", "franja-vega", expected=409)
payment = str(uuid4())
operate("paciente", "pagar", appointment, command_id=payment)
operate("paciente", "pagar", appointment, command_id=payment)
assert len([x for x in world("finanzas")["entities"] if x["type"] == "LedgerEntry"]) == 1
operate("recepcion", "llegada", appointment)
assert state("vega", appointment)["status"] == "en consulta"
call("mora", "entity/" + appointment, expected=404)
operate("vega", "orden_lab", appointment)
order = entity("laboratorio", "DiagnosticOrder")["key"]
call("imagenologia", "entity/" + order, expected=404)
operate("laboratorio", "recibir_orden", order)
operate("laboratorio", "publicar_resultado", order)
result = entity("vega", "DiagnosticResult")["key"]
assert state("paciente", result)["status"] == "publicado"
operate("vega", "revisar_resultado", result)
operate("vega", "recetar", result)
prescription = entity("farmacia", "Prescription")["key"]
operate("farmacia", "dispensar", prescription)
assert state("paciente", prescription)["status"] == "dispensada"
assert state("farmacia", "stock")["quantity"] == 2
operate("abastecimiento", "reponer", "stock")
purchase = entity("finanzas", "Purchase")["key"]
operate("finanzas", "aprobar_compra", purchase)
operate("abastecimiento", "recibir_compra", purchase)
operate("abastecimiento", "distribuir", purchase)
assert state("farmacia", "stock")["quantity"] == 10

operate("vega", "solicitar_cirugia", appointment)
surgery = entity("quirofano", "SurgeryRequest")
alternatives = surgery["actions"][0]["alternatives"]
assert [(r["key"], r["available"]) for r in alternatives] == [("qx1", False), ("qx2", True)]
operate("quirofano", "programar", surgery["key"], 409, "qx1")
operate("quirofano", "programar", surgery["key"], option="qx2")
assert state("direccion", "qx2")["status"] == "reservado"
assert state("vega", surgery["key"])["room"] == "Quirófano 02"
operate("quirofano", "asignar_equipo", surgery["key"])
operate("quirofano", "preparar", surgery["key"], 409)
operate("esterilizacion", "esterilizar", "kit")
operate("quirofano", "preparar", surgery["key"])
operate("quirofano", "iniciar_cirugia", surgery["key"])
assert state("direccion", "qx2")["status"] == "ocupado"
operate("quirofano", "terminar_cirugia", surgery["key"])
assert state("limpieza", "qx2")["status"] == "por limpiar"
operate("limpieza", "limpiar_quirofano", "qx2")
operate("calidad", "liberar_quirofano", "qx2")
assert state("direccion", "qx2")["status"] == "disponible"

operate("recepcion", "ingreso", "cama01")
operate("enfermeria", "ronda", "cama01")
operate("enfermeria", "alta", "cama01")
operate("recepcion", "ingreso", "cama01", 409)
operate("limpieza", "limpiar", "cama01")
operate("calidad", "inspeccionar", "cama01")
assert state("direccion", "cama01")["status"] == "disponible"
operate("direccion", "congestion", "camara")
incident = entity("seguridad", "Incident")["key"]
operate("seguridad", "asignar", incident)
operate("seguridad", "resolver", incident)
assert state("direccion", incident)["status"] == "resuelto"
old_generation = world("direccion")["generation"]
operate("direccion", "reset", "demo")
assert old_generation != world("direccion")["generation"]
call("vega", "entity/" + appointment, expected=404)
assert state("vega", "agenda")["status"] == "disponible"
print("PASS · mundos profesionales, consulta y diagnóstico, abastecimiento, quirófanos, camas, seguridad y reset")
