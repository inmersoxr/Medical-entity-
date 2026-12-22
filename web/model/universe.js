export const census = { offices:160, doctors:180, beds:128, theaters:8, staff:450, patients:8000 };
const specialties = ['Cirugía general','Medicina interna','Traumatología','Cardiología','Pediatría','Neurología','Ginecología','Urología'];
const names = ['Alba','Mateo','Elena','Julio','Carla','Daniel','Lina','Miguel','Teresa','Luis','Nora','Alonso','Sara','Álvaro','Eva'];
const surnames = ['Arias','Campos','Dávila','Paredes','Mora','León','Reyes','Vera','Ochoa','Ríos','Torres','Santos','Paz','Cruz'];
const hospitals = ['sala','habitacion2','habitaciones-ampliacion','intermedios'];
const offices = ['consulta','consulta2','consultorios-ampliacion'];

function syntheticName(index) {
  return `${names[index % names.length]} ${surnames[Math.floor(index / names.length) % surnames.length]} ${surnames[Math.floor(index/(names.length*surnames.length)) % surnames.length]}`;
}
export const physicianProfiles = Object.fromEntries(Array.from({length:census.doctors-2},(_,i) => {
  const key = 'medico-' + (i+1);
  return [key,{role:'medico',space:key,label:syntheticName(i+1),group:'Atención',directoryOnly:true}];
}));

export function seedUniverse(world, store, record) {
  const add = (key,type,name,status,attrs,state) => store(world,key,record(key,type,name,status,attrs,state));
  for (let i=1; i<=census.offices; i++)
    add('consultorio-demo-'+i,'ConsultingOffice',`Consultorio sintético ${i}`,'disponible',{parent:offices[(i-1)%offices.length],synthetic:true});
  for (const [index,[key,profile]] of Object.entries(physicianProfiles).entries()) {
    const office = 'consultorio-demo-' + (1+index%census.offices);
    const specialty = specialties[index%specialties.length];
    add('prof-'+key,'ProfessionalReference',profile.label,'activo',{specialty,world:key,parent:office,synthetic:true});
    add('grant-'+key,'WorldGrant',`Intercambio con ${profile.label}`,'activo',{peer:key});
    add('franja-'+key,'Slot','15:00 · Consultorios','disponible',{doctor:key,time:'15:00',parent:office});
  }
  for (let i=6; i<=census.beds; i++) {
    const parent = hospitals[i%hospitals.length];
    add('cama-demo-'+i,'Bed',`Cama de simulación ${i}`, i%7===0 ? 'ocupada' : 'disponible',{parent,virtual:true});
  }
  for (let i=3; i<=census.theaters; i++)
    add('qx-demo-'+i,'OperatingRoom',`Quirófano sintético ${i}`,'disponible',{parent:'cirugia',compatibility:'procedimiento menor',window:'12:00–13:30',virtual:true});
  for (let i=4; i<=census.staff; i++)
    add('personal-demo-'+i,'Staff',syntheticName(i+320),'disponible',{department:i%2?'Enfermería':'Quirófano',
      unit:i%2?'enfermeria':'quirofano',parent:i%2?'sala':'cirugia',synthetic:true});
  for (let i=1; i<=census.patients-2; i++)
    add('paciente-demo-'+i,'Patient',syntheticName(i+830),'registrado',{historical:true,synthetic:true});
  for (let day=0; day<365; day++) {
    const date = new Date(Date.UTC(2026,11,1-day)).toISOString().slice(0,10);
    for (let encounter=0; encounter<14; encounter++) {
      const serial = day*14+encounter;
      const id = 'historia-'+serial;
      const kind = encounter%7===0 ? 'hospitalización' : encounter%5===0 ? 'cirugía' : encounter%3===0 ? 'estudio' : 'consulta';
      add(id,'HistoricalActivity',kind,'cerrada',{
        date,kind,patient:'paciente-demo-'+(1+serial%(census.patients-2)),specialty:specialties[serial%specialties.length],
        parent:kind==='cirugía'?'cirugia':kind==='estudio'?'diagnostico':kind==='hospitalización'?'sala':'consulta',
        charge:kind==='cirugía'?380:kind==='estudio'?48:kind==='hospitalización'?240:45,
        waitMinutes:5+serial%31
      });
    }
  }
}
