export const scenes = [
  [1,'18:00','Reserva médica','paciente',['reservar','pagar'],'Ana elige a la doctora Vega y recibe su cita, su comprobante y el código de llegada.'],
  [2,'09:30','Primera consulta','vega',['llegada','llamar_paciente','abrir_consulta','orden_lab','orden_imagen'],'Recepción registra la llegada. La médica atiende a Ana y solicita los estudios.'],
  [2,'11:00','Estudios diagnósticos','imagenologia',['publicar_resultado'],'Los servicios procesan y validan los estudios para que Ana y su médica puedan verlos.'],
  [3,'15:00','Evaluación y planificación quirúrgica','vega',['completar_revision','abrir_episodio','reservar_sala_episodio','reservar_recursos_episodio','confirmar_plan_quirurgico'],'La médica revisa el expediente y confirma una combinación compatible de recursos.'],
  [7,'18:00','Preparación preoperatoria','anestesia',['evaluar_anestesia','esterilizar_episodio','verificar_cama_episodio'],'Los equipos preparan las condiciones para el ingreso.'],
  [8,'06:30','Ingreso hospitalario','admisiones',['ingreso_quirurgico'],'Admisiones registra el ingreso y Enfermería recibe la tarea de acompañamiento.'],
  [8,'09:30','Intervención quirúrgica','quirofano',['traslado_quirofano','iniciar_episodio','registrar_control_intraoperatorio','nota_intervencion','terminar_episodio'],'El traslado a quirófano y la intervención cambian la ocupación y activan tareas.'],
  [8,'11:00','Cuidados intensivos','intensivos',['recibir_uci','control_vital'],'UCI recibe a Ana y registra su evolución.'],
  [9,'10:00','Hospitalización','enfermeria',['autorizar_traslado_sala','confirmar_habitacion','recibir_habitacion','documentar_ronda_sala'],'La paciente se traslada a una habitación disponible y UCI queda pendiente de acondicionamiento.'],
  [11,'14:00','Alta médica','vega',['autorizar_alta','preparar_salida','emitir_liquidacion','pagar_liquidacion','autorizar_retiro_alta','preparar_alta','dispensar_alta','salida_hospitalaria'],'El informe, las recetas y la liquidación activan la coordinación de salida.'],
  [12,'08:00','Recuperación domiciliaria','paciente',['dispensar_alta'],'Ana consulta los controles, documentos e indicaciones autorizadas desde su teléfono.'],
];
export const moment = scene => {
  const [day,time] = scenes[scene];
  return `2026-12-${String(day).padStart(2,'0')}T${time}:00-05:00`;
};

const destinations=[
  [['vega','consulta-304'],['paciente','acceso-paucarbamba']],
  [['recepcion','entrada'],['vega','consulta-304']],
  [['laboratorio','laboratorio-t3'],['imagenologia','imagen']],
  [['quirofano','surgery'],['esterilizacion','esterilizacion-t3']],
  [['anestesia','surgery'],['enfermeria','ward']],
  [['admisiones','ward'],['recepcion','entrada']],
  [['quirofano','surgery'],['limpieza','surgery']],
  [['intensivos','intensive'],['enfermeria','ward']],
  [['admisiones','ward'],['seguridad','camaraqx']],
  [['limpieza','ward'],['calidad','ward'],['farmacia','farmacia']],
  [['farmacia','farmacia'],['vega','consulta-304']]
];

export function locationsForScenes(entities) {
  const episode=Object.values(entities).find(item=>item.type==='Episode'&&item.attributes.patient==='paciente');
  const locations={surgery:episode?.state.room??'cirugia',ward:episode?.state.ward??'sala',
    intensive:episode?.state.bed??'uci'};
  return destinations.map(chapter=>chapter.flatMap(([actor,location])=>{
    const item=entities[locations[location]||location];
    return item?[{actor,key:item.key,name:item.attributes.name}]:[];
  }));
}
