"""Núcleo simulation for demo payments; the economic effect commits in Core."""
from fastapi import HTTPException

from app.main import append_event
from app.nucleo.capabilities import CapabilityDescriptor, SimulatedAdapter, execute

PAYMENT_SCHEMA = {
    "type": "object",
    "required": ["amount", "currency"],
    "properties": {"amount": {"const": 45}, "currency": {"const": "USD"}},
    "additionalProperties": False,
}

def confirm_payment(db, appointment, request_id):
    descriptor = CapabilityDescriptor(
        capability_id="payment-simulation", canonical_id="healthcare.payment.confirm",
        resource_id=appointment["id"], category="healthcare", modality="action",
        input_schema=PAYMENT_SCHEMA, output_schema=PAYMENT_SCHEMA, semantics="Confirmación sintética de consulta",
        permission="healthcare:paciente", provenance={"origin": "santaana-demo"},
    )
    result = execute(descriptor, {"amount": 45, "currency": "USD"}, str(request_id), SimulatedAdapter())
    if result["status"] != "verified" or not result["simulated"]:
        raise HTTPException(502, "No se pudo confirmar el pago simulado")
    append_event(db, appointment["id"], "capability.executed", result, "nucleo")
    return result["value"]
