import { census, physicianProfiles } from './universe.js';

export const profiles = {
  ...physicianProfiles,
  presentador:{ role:'presentador', label:'Presentation Studio', group:'Dirección' },
  anestesia:{ role:'anestesia', label:'Anestesiología', group:'Atención' },
  intensivos:{ role:'intensivos', label:'Cuidados intensivos', group:'Atención' },
  direccion: { role: 'direccion', label: 'Hospital Operations Center', group: 'Dirección' },
  ana: { role:'paciente', label:'Mi Santa Ana · Ana Torres', group:'Atención', directoryOnly:true },
  paciente: { role: 'paciente', label: 'Mi Santa Ana', group: 'Atención' },
  vega: { role: 'medico', label: 'Dra. Elena Vega', group: 'Atención', space: 'vega' },
  mora: { role: 'medico', label: 'Dr. Mateo Mora', group: 'Atención', space: 'mora' },
  recepcion: { role: 'recepcion', label: 'Recepción', group: 'Atención' },
  admisiones: { role: 'admisiones', label: 'Admisiones y hospitalización', group: 'Atención' },
  urgencias:{role:'urgencias',label:'Emergencias · Llegadas',group:'Atención'},
  triaje:{role:'triaje',label:'Emergencias · Triaje',group:'Atención'},
  'medicina-urgencias':{role:'medicina-urgencias',label:'Emergencias · Atención médica',group:'Atención'},
  enfermeria: { role: 'enfermeria', label: 'Estación de enfermería', group: 'Atención', staffKey:'enf-santos', coordination:true },
  'enfermeria-individual':{role:'enfermeria',label:'Enfermería · Turno individual',group:'Atención',staffKey:'personal-demo-198'},
  quirofano: { role: 'quirofano', label: 'Coordinación de quirófanos', group: 'Atención' },
  esterilizacion: { role: 'esterilizacion', label: 'Preparación y esterilización', group: 'Atención' },
  laboratorio: { role: 'laboratorio', label: 'Laboratorio', group: 'Diagnóstico y farmacia' },
  imagenologia: { role: 'imagenologia', label: 'Imagenología', group: 'Diagnóstico y farmacia' },
  farmacia: { role: 'farmacia', label: 'Farmacia', group: 'Diagnóstico y farmacia' },
  limpieza: { role: 'limpieza', label: 'Limpieza hospitalaria', group: 'Operaciones' },
  mantenimiento: { role: 'mantenimiento', label: 'Mantenimiento biomédico', group: 'Operaciones' },
  abastecimiento: { role: 'abastecimiento', label: 'Abastecimiento e inventarios', group: 'Operaciones' },
  compras: { role: 'compras', label: 'Compras', group: 'Gestión' },
  personal: { role: 'personal', label: 'Personal', group: 'Gestión' },
  finanzas: { role: 'finanzas', label: 'Finanzas y administración', group: 'Gestión' },
  seguridad: { role: 'seguridad', label: 'Seguridad y Spatial Intelligence', group: 'Operaciones' },
  logistica: { role: 'logistica', label: 'Servicios generales y logística', group: 'Operaciones' },
  calidad: { role: 'calidad', label: 'Calidad', group: 'Operaciones' },
};

export function profileFor(key) {
  if (Object.hasOwn(profiles,key)) return profiles[key];
  const numbered=typeof key==='string'&&key.match(/^paciente-demo-([1-9]\d{0,3})$/);
  if (numbered&&Number(numbered[1])<=census.patients-2) return profiles.paciente;
  return null;
}

export const spatialTypes = ['Campus', 'Tower', 'Floor', 'Room', 'ConsultingOffice', 'Elevator', 'SiteFeature', 'Bed', 'OperatingRoom', 'Equipment', 'Camera', 'Sensor','EmergencyBox'];

export const views = {
  presentador: [['Capítulos', []]],
  anestesia: [['Evaluaciones', ['Episode','CareTask','CareRecord']]],
  intensivos: [['Vigilancia posoperatoria', ['Admission','CareTask','CareRecord','Episode','CareRecord','CareOrder','Bed','Episode']]],
  paciente: [
    ['Especialistas', ['ProfessionalReference', 'Slot', 'ConsultingOffice']],
    ['Mis citas', ['Appointment', 'Reminder', 'LedgerEntry', 'Invoice', 'Followup', 'Notification', 'PaymentAttempt', 'Episode','VisitGrant']],
    ['Mis estudios', ['DiagnosticOrder', 'DiagnosticResult']],
    ['Mis recetas y documentos', ['Prescription','ClinicalDocument']]
  ],
  medico: [
    ['Agenda clínica', ['Appointment', 'SurgeryRequest', 'Notification', 'Episode']],
    ['Práctica privada', ['Professional', 'PrivateAgenda']],
    ['Resultados y recetas', ['DiagnosticOrder', 'DiagnosticResult', 'Prescription', 'Followup', 'ClinicalNote', 'CareRecord','CareOrder','ClinicalDocument']],
    ['Instituciones', ['WorldGrant', 'WorldExchange']]
  ],
  recepcion: [['Llegadas y turnos', ['Appointment', 'ReceptionTurn']], ['Confirmaciones y caja', ['Reminder', 'LedgerEntry']]],
  admisiones: [['Mapa de camas', ['Bed']], ['Estancias y traslados', ['Patient', 'Admission', 'Episode']]],
  urgencias:[['Llegadas',['EmergencyDesk','EmergencyVisit']],['Boxes',['EmergencyBox']]],
  triaje:[['Triaje y asignación',['EmergencyVisit','EmergencyBox']],['Cuidados',['CareRecord']]],
  'medicina-urgencias':[['Atención y observación',['EmergencyVisit','EmergencyBox']],['Órdenes y resultados',['DiagnosticOrder','DiagnosticResult','CareRecord','Prescription']]],
  enfermeria: [['Rondas y cuidados', ['NursingTask', 'Admission','CareTask','CareRecord','Episode']], ['Camas y turnos', ['Bed', 'Shift']], ['Solicitudes internas', ['ServiceRequest']]],
  quirofano: [['Agenda quirúrgica', ['SurgeryRequest', 'SurgerySchedule', 'Episode']], ['Salas y franjas', ['OperatingRoom']], ['Equipos y personal', ['SurgicalTeam', 'Equipment', 'Shift']]],
  esterilizacion: [['Preparación de sala', ['SurgeryRequest', 'OperatingRoom','CareTask']], ['Instrumental', ['SterileKit']]],
  laboratorio: [['Órdenes y agenda', ['DiagnosticOrder']], ['Resultados autorizados', ['DiagnosticResult']]],
  imagenologia: [['Órdenes y agenda', ['DiagnosticOrder']], ['Equipos de imagen', ['Equipment']], ['Resultados autorizados', ['DiagnosticResult']]],
  farmacia: [['Dispensación', ['Prescription','CareOrder']], ['Existencias y movimientos', ['Inventory', 'StockMovement']]],
  limpieza: [['Tareas de limpieza', ['CleaningTask']], ['Habitaciones y salas', ['Bed', 'OperatingRoom']]],
  mantenimiento: [['Equipos biomédicos', ['Equipment']], ['Preventivos y órdenes', ['WorkOrder']]],
  abastecimiento: [['Existencias y consumo', ['Inventory', 'StockMovement']], ['Reposición departamental', ['Purchase', 'ServiceRequest']]],
  compras: [['Solicitudes y órdenes', ['Purchase']], ['Proveedores', ['Supplier']]],
  personal: [['Personal y servicios', ['Staff', 'OrganizationUnit','StaffTeam','StaffDocument']], ['Turnos y asignaciones', ['Shift', 'SurgicalTeam']]],
  finanzas: [['Ingresos y facturación', ['LedgerEntry', 'Invoice','Episode']], ['Compras y egresos', ['Purchase', 'Supplier']]],
  seguridad: [['Centro espacial', ['Camera', 'Sensor', 'Observation']], ['Incidencias e intervenciones', ['Incident', 'AccessIncident','Intervention']]],
  logistica: [['Rutas y distribución', ['Purchase', 'StockMovement']], ['Lavandería y alimentación', ['ServiceRequest']]],
  calidad: [['Inspecciones habilitantes', ['Bed', 'OperatingRoom', 'EmergencyBox', 'CleaningTask']], ['Protocolos y verificaciones', ['Protocol', 'Inspection', 'WorkOrder']]],
  direccion: [
    ['Centro de operaciones', ['Appointment', 'Bed', 'OperatingRoom', 'SurgeryRequest', 'Inventory','Episode', 'Incident','EmergencyDesk','EmergencyVisit','EmergencyBox', 'Scenario']],
    ['Actividad institucional', ['Admission', 'ProfessionalReference', 'Slot', 'NursingTask', 'CleaningTask', 'SurgicalTeam', 'Shift', 'OrganizationUnit', 'Staff','StaffTeam','StaffDocument', 'ServiceRequest', 'WorkOrder', 'Inspection', 'SurgerySchedule','CareTask']],
    ['Recursos y finanzas', ['Equipment', 'SterileKit', 'Inventory', 'Purchase', 'LedgerEntry', 'Invoice', 'StockMovement', 'Supplier']],
    ['Seguridad y cobertura', ['Camera', 'Sensor', 'Observation', 'Incident','AccessIncident', 'Intervention']]
  ]
};
