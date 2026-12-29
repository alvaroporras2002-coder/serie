const dataKeys=['routines','schedule','customExercises','favorites','history','measures','scans'];

function intRange(value,min,max) {
  return Number.isInteger(value)&&value>=min&&value<=max;
}
function validDate(value) {
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const date=new Date(value+'T00:00:00Z');
  return !Number.isNaN(date.getTime())&&date.toISOString().slice(0,10)===value;
}
function boundedText(value,max) {
  return typeof value==='string'&&value.trim().length>0&&value.length<=max;
}
function validEntry(entry) {
  return entry&&boundedText(entry.name,120)&&intRange(entry.sets,1,12)&&intRange(entry.reps,1,100)&&
    intRange(entry.rest,15,600)&&['','A','B','C'].includes(entry.block);
}
function boundedArray(value,limit,valid,min=0) {
  return Array.isArray(value)&&value.length>=min&&value.length<=limit&&value.every(valid);
}
function validSet(set){
  return set&&typeof set.done==='boolean'&&
    (set.done?validLoad(set.kg)&&validReps(set.reps):
      (set.kg===''||validLoad(set.kg))&&(set.reps===''||validReps(set.reps)))&&
    (set.type==null||SERIES_TYPES.includes(set.type))&&
    (set.rir==null||set.rir===''||intRange(Number(set.rir),0,10));
}
function validRecord(item) {
  return item&&boundedText(item.name,120)&&boundedArray(item.sets,12,validSet,1)&&
    (item.notes==null||typeof item.notes==='string'&&item.notes.length<=300);
}
function goodNumber(value,min,max){
  return typeof value==='number'&&Number.isFinite(value)&&value>=min&&value<=max;
}
function validScan(scan){
  if(!scan||!validDate(scan.date)||!Array.isArray(scan.entry)||scan.entry.length!==8)return false;
  const [date,model,height,weight,muscle,pct,fat,visceral]=scan.entry;
  return date===scan.date&&boundedText(model,80)&&goodNumber(height,1,300)&&goodNumber(weight,1,1000)&&
    goodNumber(muscle,0,1000)&&goodNumber(pct,0,100)&&goodNumber(fat,0,1000)&&boundedText(visceral,100);
}

function backupData() {
  return heading('','Respaldo y exportación','Los archivos se generan y se leen en este dispositivo.')+
    '<form class="card" onsubmit="backupExport(event)"><h2>Crear respaldo JSON</h2><label class="check-row"><input type="checkbox" name="body" checked> Incluir medidas e InBody</label><button class="primary wide">Descargar respaldo</button></form>'+
    '<form class="card" onsubmit="backupImport(event)"><h2>Restaurar respaldo</h2><p>Importá un respaldo de SERIE. Se agregan registros nuevos y se conservan los actuales si coinciden.</p><label>Archivo JSON<input type="file" name="backup" accept=".json,application/json" required></label><button class="wide">Restaurar registros</button></form>'+
    card('Exportación CSV','<p>Una fila por serie registrada. El CSV de entrenamiento excluye notas y medidas corporales.</p>'+
      button('Exportar series','exportSessions()','wide')+button('Exportar medidas e InBody','exportMeasurements()','wide'))+
    route('Volver a Ajustes','ajustes','wide');
}

function downloadData(content,mime,filename) {
  const url=URL.createObjectURL(new Blob([content],{type:mime}));
  const anchor=document.createElement('a');
  anchor.href=url;anchor.download=filename;document.body.append(anchor);anchor.click();anchor.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function backupExport(event){
  event.preventDefault();
  const includeBody=new FormData(event.target).has('body');
  const data=Object.fromEntries(dataKeys.map(key=>[key,(!includeBody&&['measures','scans'].includes(key))?[]:state[key]]));
  downloadData(JSON.stringify({format:'serie-backup',version:1,data},null,2),'application/json','SERIE-respaldo-'+iso()+'.json');
}

function csv(data){
  return '\uFEFF'+data.map(row=>row.map(value=>{
    let s=String(value??'');
    if(typeof value==='string'&&/^\s*[=+\-@\t\r\n]/.test(s))s="'"+s;
    return '"'+s.replace(/"/g,'""')+'"';
  }).join(',')).join('\r\n');
}
function exportSessions(){
  const rows=[['Fecha','Sesión','Ejercicio','Serie','Carga (kg)','Repeticiones','Tipo','RIR']];
  for(const session of state.history)for(const item of session.items)for(const [index,set] of item.sets.entries()){
    if(set.done)rows.push([session.date,session.title,item.name,index+1,Number(set.kg),Number(set.reps),set.type||'Trabajo',set.rir??'']);
  }
  downloadData(csv(rows),'text/csv;charset=utf-8','SERIE-series-'+iso()+'.csv');
}
function exportMeasurements(){
  const rows=[['Fecha','Tipo','Equipo','Peso (kg)','Cintura (cm)','Músculo (kg)','Grasa (%)','Grasa (kg)']];
  for(const m of state.measures)rows.push([m.date,'Medición manual','',m.kg,m.waist,'','','']);
  for(const scan of state.scans){
    const [date,model,,weight,muscle,pct,fat]=scan.entry;
    rows.push([date,'InBody',model,weight,'',muscle,pct,fat]);
  }
  downloadData(csv(rows),'text/csv;charset=utf-8','SERIE-medidas-'+iso()+'.csv');
}

function checkBackup(envelope){
  if(envelope?.format!=='serie-backup'||envelope.version!==1||!envelope.data)throw new Error('Formato de respaldo no compatible.');
  const data=envelope.data;
  if(!boundedArray(data.customExercises,300,e=>e&&boundedText(e.name,120)&&Object.hasOwn(groups,e.group))||
     !boundedArray(data.favorites,500,e=>boundedText(e,120))||
     !boundedArray(data.routines,250,r=>r&&boundedText(r.id,100)&&boundedText(r.title,80)&&intRange(r.minutes,10,180)&&boundedArray(r.entries,20,validEntry,1))||
     !boundedArray(data.schedule,1500,r=>r&&boundedText(r.id,100)&&boundedText(r.title,160)&&validDate(r.date)&&boundedArray(r.entries,20,validEntry,1))||
     !boundedArray(data.history,10000,s=>s&&validDate(s.date)&&boundedText(s.title,160)&&
        (s.id==null||boundedText(s.id,100))&&(s.notes==null||typeof s.notes==='string'&&s.notes.length<=500)&&boundedArray(s.items,25,validRecord,1))||
     !boundedArray(data.measures,10000,m=>m&&validDate(m.date)&&goodNumber(m.kg,1,1000)&&goodNumber(m.waist,1,500))||
     !boundedArray(data.scans,10000,validScan)) throw new Error('El archivo contiene registros con datos incompatibles.');
  return data;
}
function mergeRecords(current,incoming,key) {
  const seen=new Set(current.map(key));
  const added=[];
  for(const item of incoming){
    const id=key(item);
    if(!seen.has(id)){seen.add(id);added.push(item);}
  }
  return [...current,...added];
}
function sessionIdentity(session) {
  return session.id||JSON.stringify([session.date,session.title,session.items]);
}
function restoreData(data){
  const keys={
    routines:item=>item.id,
    schedule:item=>item.id,
    customExercises:item=>normalizeSearch(item.name),
    favorites:item=>normalizeSearch(item),
    history:sessionIdentity,
    measures:item=>item.date,
    scans:item=>item.date
  };
  const next={...state};
  for(const key of dataKeys)next[key]=mergeRecords(state[key],data[key],keys[key]);
  const ids=new Set(baseCatalog.map(item=>normalizeSearch(item.name)));
  next.customExercises=next.customExercises.filter(item=>{
    const key=normalizeSearch(item.name);
    if(ids.has(key))return false;
    ids.add(key);return true;
  });
  for(const key of ['history','measures','scans'])next[key].sort((a,b)=>b.date.localeCompare(a.date));
  next.schedule.sort((a,b)=>a.date.localeCompare(b.date));
  next.last=next.history[0]||state.last;
  const payload=JSON.stringify(next);
  if(new Blob([payload]).size>DATA_LIMIT)throw new Error('La restauración supera el tamaño admitido en este dispositivo.');
  localStorage.setItem('serie-v1',payload);
  state=next;
  storageIssue=false;
  catalog.splice(baseCatalog.length,catalog.length-baseCatalog.length,...state.customExercises);
}
async function backupImport(event){
  event.preventDefault();
  const form=event.currentTarget;
  const file=new FormData(form).get('backup');
  if(!file||!file.size)return;
  if(file.size>DATA_LIMIT){toast('El respaldo supera el máximo de 4 MB.');return}
  const submit=form.querySelector('button');
  submit.disabled=true;
  try{
    restoreData(checkBackup(JSON.parse(await file.text())));
    render();toast('Respaldo restaurado. Se conservaron los registros actuales y se omitieron los duplicados.');
  }catch(error){
    toast(error instanceof SyntaxError?'No se pudo leer un archivo JSON válido.':error.message);
  }finally{
    submit.disabled=false;
  }
}
