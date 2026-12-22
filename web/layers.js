export const layers = {
  Consultorios: ['ConsultingOffice','ProfessionalReference','Slot'],
  Ocupación: ['Bed','Room','OperatingRoom'],
  'Pacientes autorizados': ['Patient','Episode','Admission'],
  'Actividad clínica': ['Appointment','DiagnosticOrder','DiagnosticResult','CareTask','CareRecord'],
  Hospitalización: ['Bed','Admission','NursingTask','Episode','CareTask'],
  Quirófanos: ['OperatingRoom','SurgeryRequest','SurgerySchedule','Episode','SterileKit'],
  Personal: ['Staff','Shift','SurgicalTeam'],
  Equipamiento: ['Equipment','SterileKit'],
  Mantenimiento: ['Equipment','WorkOrder'],
  Limpieza: ['Bed','CleaningTask','OperatingRoom'],
  'Incidencias': ['Incident','AccessIncident','Intervention'],
  'Presencia y circulación': ['Observation'],
  'Sensores y estados': ['Sensor','Observation'],
  Seguridad: ['Incident','AccessIncident','Observation','Intervention'],
  'Cámaras y sensores': ['Camera','Sensor'],
  Logística: ['Inventory','StockMovement','ServiceRequest','Purchase'],
  Infraestructura: ['Tower','Floor','Room','SiteFeature']
};
