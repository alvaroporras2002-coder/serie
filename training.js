const SERIES_TYPES = ['Trabajo', 'Calentamiento', 'Fallo', 'Drop set'];
const DATA_LIMIT = 4_000_000;
let routineDraft;
let routineIndex = -1;
let historyIndex = 0;
let historyQuery = '';
let favoritesOnly = false;

function localKey() {
  return globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
}

function validLoad(value) {
  return value !== '' && value != null && Number.isFinite(Number(value)) && Number(value) >= 0;
}

function validReps(value) {
  return value !== '' && value != null && Number.isInteger(Number(value)) && Number(value) > 0;
}

function blankSet() {
  return {kg:'', reps:'', done:false, type:'Trabajo', rir:''};
}

function editorStart(index, duplicate = false) {
  const plan=currentPlans()[index];
  const customIndex=index-suggestedPlans().length;
  routineIndex=duplicate ? -1 : customIndex;
  routineDraft=plan ? {
    title:plan[0]+(duplicate?' (copia)':''),
    minutes:plan[2]?.minutes || 35,
    entries:plan[1].map((name,i)=>({
      name,
      sets:plan[2]?.entries?.[i]?.sets || plan[2]?.sets || 3,
      reps:plan[2]?.entries?.[i]?.reps || plan[2]?.reps || 8,
      rest:plan[2]?.entries?.[i]?.rest || state.rest,
      block:plan[2]?.entries?.[i]?.block || ''
    }))
  } : {title:'',minutes:35,entries:[]};
  go('editor');
}

function editorChange(index, field, value) {
  routineDraft.entries[index][field]=field==='block'?value:(value===''?'':Number(value));
}

function editorAdd(event) {
  event.preventDefault();
  if(routineDraft.entries.length>=20){toast('Máximo de 20 ejercicios por rutina.');return}
  const index=Number(new FormData(event.target).get('exercise'));
  const exercise=catalog[index];
  if(!exercise)return;
  routineDraft.entries.push({name:exercise.name,sets:3,reps:8,rest:state.rest,block:''});
  render();
}

function editorMove(index, direction) {
  const next=index+direction;
  if(next<0||next>=routineDraft.entries.length)return;
  const entries=routineDraft.entries;
  [entries[index],entries[next]]=[entries[next],entries[index]];
  render();
}

function editorSave(event) {
  event.preventDefault();
  const title=routineDraft.title.trim();
  if(!title||!routineDraft.entries.length){toast('Escribí un nombre y agregá al menos un ejercicio.');return}
  if(!intRange(routineDraft.minutes,10,180)||!routineDraft.entries.every(validEntry)){
    toast('Revisá duración, series, repeticiones y descanso antes de guardar.');return;
  }
  for(const group of ['A','B','C']){
    const positions=routineDraft.entries.flatMap((e,i)=>e.block===group?[i]:[]);
    if(positions.length&&(positions.length!==2||positions[1]!==positions[0]+1)){
      toast('Cada superserie debe tener dos ejercicios consecutivos. Revisá el bloque '+group+'.');return;
    }
  }
  const copy={...routineDraft,title,id:state.routines[routineIndex]?.id||localKey()};
  const target=routineIndex>=0?routineIndex:state.routines.length;
  state.routines[target]=copy;
  state.plan=suggestedPlans().length+target;
  routineDraft=undefined;
  save();go('rutina');toast('Rutina guardada.');
}

function exerciseSelect() {
  return '<select name="exercise" aria-label="Ejercicio">'+catalog.map((e,i)=>'<option value="'+i+'">'+esc(e.name)+'</option>').join('')+'</select>';
}

function editorView() {
  if(!routineDraft)return heading('','Editar rutina')+route('Volver a Rutinas','rutinas','wide');
  return heading('','Editor de rutina','Agregá ejercicios y ajustá cada bloque.')+
    '<form class="card" onsubmit="editorSave(event)"><label>Nombre<input required maxlength="80" value="'+esc(routineDraft.title)+'" oninput="routineDraft.title=this.value"></label>'+
    '<label>Minutos estimados<input required type="number" min="10" max="180" value="'+esc(routineDraft.minutes)+'" oninput="routineDraft.minutes=this.value===\'\'?\'\':Number(this.value)"></label>'+
    routineDraft.entries.map((entry,i)=>`<fieldset class="edit-item"><legend>${esc(entry.name)}</legend>
      <div class="triple">
      ${[['sets','Series',1,12],['reps','Reps',1,100],['rest','Descanso (s)',15,600]].map(([field,label,min,max])=>
       `<label>${label}<input required type="number" min="${min}" max="${max}" value="${esc(entry[field])}" oninput="editorChange(${i},'${field}',this.value)"></label>`).join('')}
      </div><label>Superserie<select onchange="editorChange(${i},'block',this.value)"><option value="">Ninguna</option>${choices(['A','B','C'],entry.block)}</select></label>
      <div class="split">
       <button type="button" ${i===0?'disabled':''} onclick="editorMove(${i},-1)">Subir</button>
       <button type="button" ${i===routineDraft.entries.length-1?'disabled':''} onclick="editorMove(${i},1)">Bajar</button>
       <button type="button" onclick="routineDraft.entries.splice(${i},1);render()">Quitar</button>
      </div></fieldset>`).join('')+
    '<button class="primary wide">Guardar rutina</button></form>'+
    '<form class="card" onsubmit="editorAdd(event)"><label>Agregar ejercicio'+exerciseSelect()+'</label><button class="wide">Añadir a la rutina</button></form>'+
    route('Volver a Rutinas','rutinas','wide');
}

function customPlans() {
  return state.routines.map(routine=>[routine.title,routine.entries.map(entry=>entry.name),{minutes:routine.minutes,entries:routine.entries}]);
}

function calendarView() {
  return heading('','Calendario','Programá tus rutinas y movelas cuando cambien tus planes.')+
    '<form class="card" onsubmit="scheduleRoutine(event)"><label>Fecha<input name="date" type="date" required min="'+iso()+'" value="'+iso()+'"></label>'+
    '<label>Rutina<select name="plan">'+currentPlans().map((plan,i)=>'<option value="'+i+'">'+esc(plan[0])+'</option>').join('')+'</select></label>'+
    '<button class="primary wide">Programar rutina</button></form>'+
    (state.schedule.length?state.schedule.map((entry,i)=>
      card(esc(entry.title),`<form onsubmit="moveSchedule(event,${i})"><label>Fecha<input name="date" type="date" required value="${esc(entry.date)}"></label>
        <div class="split"><button>Guardar fecha</button><button type="button" onclick="scheduleStart(${i})">Entrenar</button>
        <button type="button" onclick="removeSchedule(${i})">Quitar del calendario</button></div></form>`)).join('')
     :card('Sin rutinas programadas','<p>Elegí un día y una rutina para empezar.</p>'));
}
function scheduleRoutine(event) {
  event.preventDefault();
  const data=new FormData(event.target);
  const plan=currentPlans()[Number(data.get('plan'))];
  const date=data.get('date');
  if(!plan||!validDate(date))return;
  const [title,names,meta]=plan;
  state.schedule.push({id:localKey(),date,title,entries:names.map((name,i)=>({
    name,sets:meta?.entries?.[i]?.sets||meta?.sets||3,reps:meta?.entries?.[i]?.reps||meta?.reps||8,
    rest:meta?.entries?.[i]?.rest||state.rest,block:meta?.entries?.[i]?.block||''
  }))});
  sortSchedule(); toast('Rutina programada.');
}
function sortSchedule(){state.schedule.sort((a,b)=>a.date.localeCompare(b.date));save();render()}
function moveSchedule(event,index){
  event.preventDefault();
  const date=new FormData(event.target).get('date');
  if(validDate(date)){state.schedule[index].date=date;sortSchedule();toast('Fecha actualizada.')}
}
function removeSchedule(index){state.schedule.splice(index,1);sortSchedule();toast('Rutina retirada del calendario.')}
function scheduleStart(index){
  const entry=state.schedule[index];
  start(false,[entry.title,entry.entries.map(e=>e.name),{entries:entry.entries}]);
}

function copiedSets(name, count) {
  const previous=lastFor(name)?.sets.filter(set=>set.done)||[];
  return Array.from({length:count},(_,i)=>{
    const old=previous[i];
    return old?{...blankSet(),kg:old.kg,reps:old.reps,type:old.type||'Trabajo'}:blankSet();
  });
}

function nextTrainingItem(work,index) {
  const current=work.items[index];
  if(current.block){
    const mate=index+(work.items[index+1]?.block===current.block?1:-1);
    if(work.items[mate]?.block===current.block&&work.items[mate].sets.some(set=>!set.done))return mate;
  }
  return index;
}

function completeRest(){
  const next=state.work.timer?.next;
  if(Number.isInteger(next)&&state.work.items[next])state.work.idx=next;
  delete state.work.timer;
  save();go('series');
}

function addActiveExercise(event) {
  event.preventDefault();
  if(state.work.items.length>=25){toast('Máximo de 25 ejercicios por sesión.');return}
  const exercise=catalog[Number(new FormData(event.target).get('exercise'))];
  if(!exercise)return;
  state.work.items.push({name:exercise.name,suggestedReps:8,rest:state.work.rest || state.rest,sets:Array.from({length:3},blankSet)});
  save();render();
}

function moveActiveExercise(direction){
  const work=state.work;const index=work.idx;const next=index+direction;
  if(!work.items[next])return;
  if(work.items[index].block||work.items[next].block){toast('Mantené juntos los ejercicios que forman la superserie.');return}
  [work.items[index],work.items[next]]=[work.items[next],work.items[index]];
  work.idx=next;delete work.timer;save();render();
}

function alterSet(index, operation) {
  const sets=state.work.items[state.work.idx].sets;
  if(operation==='remove'){
    if(sets.length<=1||!sets[index]||sets[index].done)return;
    sets.splice(index,1);
  }else{
    if(sets.length>=12){toast('Máximo de 12 series por ejercicio.');return}
    const from=sets[index];
    sets.push(operation==='duplicate'&&from?{...from,done:false}:blankSet());
  }
  save();render();
}

function adjustSet(index,key,delta) {
  const set=state.work.items[state.work.idx].sets[index];
  if(set.done)return;
  const value=Math.max(key==='reps'?1:0,(Number(set[key])||0)+delta);
  setField(index,key,Math.round(value*100)/100);
  document.querySelector('#set-'+key+'-'+index).value=set[key];
}

function setEditor(set,i){
  const label=i+1;
  const control=(key,name,delta)=>`<div class="stepper-control"><label for="set-${key}-${i}">${name}</label>
    <div class="stepper"><button type="button" aria-label="Quitar ${name.toLowerCase()} serie ${label}" ${set.done?'disabled':''} onclick="adjustSet(${i},'${key}',-${delta})">−</button>
    <input id="set-${key}-${i}" aria-label="${name} serie ${label}" ${set.done?'disabled':''} type="number" inputmode="${key==='kg'?'decimal':'numeric'}" min="${key==='kg'?0:1}" step="${key==='kg'?'any':1}" value="${esc(set[key])}" oninput="setField(${i},'${key}',this.value)">
    <button type="button" aria-label="Agregar ${name.toLowerCase()} serie ${label}" ${set.done?'disabled':''} onclick="adjustSet(${i},'${key}',${delta})">+</button></div></div>`;
  return `<section class="card set-card ${set.done?'set-complete':''}"><div class="series-line"><strong>Serie ${label}</strong><span>${set.done?'✓ Guardada':'Pendiente'}</span></div>
  <div class="grid">${control('kg','Peso',2.5)}${control('reps','Repeticiones',1)}</div>
  <details><summary>Tipo, esfuerzo y opciones</summary><div class="grid">
    <label>Tipo<select onchange="setField(${i},'type',this.value)">${choices(SERIES_TYPES,set.type||'Trabajo')}</select></label>
    <label>RIR<input type="number" min="0" max="10" value="${esc(set.rir??'')}" onchange="setField(${i},'rir',this.value)"></label>
  </div><div class="split">${button('Duplicar serie','alterSet('+i+',\'duplicate\')')}${!set.done?button('Quitar serie','alterSet('+i+',\'remove\')'):''}</div></details>
  ${button(set.done?'Deshacer serie '+label:'Completar serie '+label,'mark('+i+')',set.done?'wide':'primary wide')}</section>`;
}

function saveWorkoutNotes(value){
  state.work.notes=value.slice(0,500);save();
}
function saveItemNotes(value){
  const item=state.work.items[state.work.idx];
  item.notes=value.slice(0,300);
  state.exerciseNotes[item.name]=item.notes;
  save();
}

function trainingSummary(item){
  const count=item.sets.filter(set=>set.done).length;
  return count+' de '+item.sets.length+' series registradas';
}

function historyPage() {
  const term=normalizeSearch(historyQuery);
  const results=state.history.map((session,i)=>({session,i})).filter(({session})=>
    normalizeSearch(session.title+' '+session.date+' '+session.items.map(item=>item.name).join(' ')).includes(term));
  return heading('','Historial','Buscá por rutina, ejercicio o fecha.')+
    '<form class="card" onsubmit="event.preventDefault();historyQuery=new FormData(event.target).get(\'query\');render();"><label>Buscar en historial<input name="query" type="search" value="'+esc(historyQuery)+'"></label><button>Buscar</button></form>'+
    (results.length?results.map(({session,i})=>row(esc(session.title),esc(session.date)+' · '+session.items.length+' ejercicios','openSaved('+i+')')).join('')
      :card('Sin sesiones para mostrar','<p>Guardá una sesión o probá otra búsqueda.</p>'))+
    route('Volver a Progreso','progreso','wide');
}

function openSaved(index){
  historyIndex=index;go('detalle-sesion');
}

function sessionPage(editing) {
  const session=state.history[historyIndex];
  if(!session)return heading('','Sesión no disponible')+route('Volver al historial','historial','wide');
  const list=session.items.map((item,i)=>editing?card(esc(item.name),item.sets.map((set,j)=>set.done?
    `<div class="grid"><label>Peso serie ${j+1}<input type="number" step="any" min="0" required name="kg-${i}-${j}" value="${esc(set.kg)}"></label>
      <label>Reps serie ${j+1}<input type="number" step="1" min="1" required name="reps-${i}-${j}" value="${esc(set.reps)}"></label></div>`:'').join('')):
    card(esc(item.name),'<p>'+summary(item)+'</p>'+(item.notes?'<small>'+esc(item.notes)+'</small>':''))).join('');
  return heading('',editing?'Editar sesión':esc(session.title),esc(session.date))+(editing?
    '<form onsubmit="editSaved(event)"><div class="card"><label>Nombre<input name="title" required maxlength="80" value="'+esc(session.title)+'"></label><label>Fecha<input name="date" required type="date" max="'+iso()+'" value="'+esc(session.date)+'"></label><label>Notas<textarea maxlength="500" name="notes">'+esc(session.notes||'')+'</textarea></label></div>'+
      list+'<button class="primary wide">Guardar correcciones</button></form>'
     :list+(session.notes?card('Notas','<p>'+esc(session.notes)+'</p>'):'')+route('Editar sesión','editar-sesion','primary wide'))+
    route('Volver al historial','historial','wide');
}

function editSaved(event){
  event.preventDefault();
  const form=new FormData(event.target);
  const title=form.get('title').trim(),date=form.get('date');
  if(!title||!validDate(date)||date>iso()){toast('Revisá el nombre y la fecha.');return}
  const session=state.history[historyIndex],copy=structuredClone(session);
  for(const [i,item] of copy.items.entries()){
    for(const [j,set] of item.sets.entries()){
      if(!set.done)continue;
      const kg=form.get('kg-'+i+'-'+j),reps=form.get('reps-'+i+'-'+j);
      if(!validLoad(kg)||!validReps(reps)){toast('Revisá las cargas y repeticiones.');return}
      set.kg=Number(kg);set.reps=Number(reps);
    }
  }
  Object.assign(copy,{title,date,notes:form.get('notes').slice(0,500)});
  const last=state.last;
  if(last&&(last.id&&last.id===session.id||JSON.stringify(last)===JSON.stringify(session)))state.last=copy;
  state.history[historyIndex]=copy;
  state.history.sort((a,b)=>b.date.localeCompare(a.date));
  historyIndex=state.history.indexOf(copy);
  save();go('detalle-sesion');toast('Correcciones guardadas.');
}

function exerciseHistory(name) {
  const records=state.history.flatMap(session=>session.items.filter(item=>item.name===name).map(item=>({date:session.date,item})));
  if(!records.length)return card('Historial del ejercicio','<p>Tu primera serie guardada aparecerá acá.</p>');
  const best=new Map();
  for(const {item} of records)for(const set of item.sets){
    if(!set.done||set.type==='Calentamiento'||!validLoad(set.kg)||!validReps(set.reps))continue;
    const reps=Number(set.reps),kg=Number(set.kg);
    if(!best.has(reps)||kg>best.get(reps))best.set(reps,kg);
  }
  const marks=[...best].sort((a,b)=>b[1]-a[1]||a[0]-b[0]).slice(0,3);
  return card('Marcas por repeticiones',
    marks.length?'<ul class="record-list">'+marks.map(([reps,kg])=>'<li><b>'+fmt(kg)+' kg</b> × '+reps+' reps</li>').join('')+'</ul>':
    '<p>Todavía no hay series de trabajo para comparar.</p>')+
    card('Sesiones recientes','<ul class="record-list">'+records.slice(0,6).map(({date,item})=>'<li><b>'+esc(date)+'</b><br>'+summary(item)+'</li>').join('')+'</ul>');
}

function toggleFavorite(index){
  const name=catalog[index]?.name;if(!name)return;
  state.favorites=state.favorites.includes(name)?state.favorites.filter(n=>n!==name):[...state.favorites,name];
  save();render();
  document.querySelector('#favorite-action')?.focus();
}

function favoriteControl(index,name){
  const active=state.favorites.includes(name);
  return `<button id="favorite-action" aria-pressed="${active}" onclick="toggleFavorite(${index})">${active?'★ En favoritos':'☆ Añadir a favoritos'}</button>`;
}

const SEARCH_ALIASES={
  'Press plano con barra':'press banca bench press',
  'Press plano con mancuernas':'dumbbell bench press',
  'Peso muerto rumano':'romanian deadlift rdl',
  'Sentadilla goblet':'goblet squat',
  'Jalón al pecho':'lat pulldown',
  'Remo sentado en polea':'seated cable row',
  'Flexiones':'push up pushup'
};

function addCustomExercise(event){
  event.preventDefault();
  const form=new FormData(event.target);
  const name=form.get('name').trim(),group=form.get('group');
  if(!name||!Object.hasOwn(groups,group)||catalog.some(e=>normalizeSearch(e.name)===normalizeSearch(name))){
    toast('Elegí un nombre distinto y un grupo muscular válido.');return
  }
  const entry={name,group};
  state.customExercises.push(entry);
  catalog.push(entry);
  save();inspect(catalog.length-1);
}

function compareScans() {
  if(state.scans.length<2)return '';
  const [latest,previous]=state.scans;
  const labelDelta=(value,prev,unit)=>new Intl.NumberFormat('es-CR',{maximumFractionDigits:2,signDisplay:'exceptZero'}).format(value-prev)+' '+unit;
  return card('Cambio entre evaluaciones','<p>'+esc(previous.date)+' → '+esc(latest.date)+'</p>'+
    '<p>Equipo: '+esc(previous.entry[1])+' → '+esc(latest.entry[1])+'</p>'+
    '<div class="grid">'+metric('Peso',labelDelta(latest.entry[3],previous.entry[3],'kg'))+
    metric('Músculo estimado',labelDelta(latest.entry[4],previous.entry[4],'kg'))+
    metric('Grasa corporal',labelDelta(latest.entry[5],previous.entry[5],'pp'))+'</div>');
}

let progressRange=28;
let trendField='kg';

function rangeCutoff(days){
  const date=new Date(iso()+'T12:00:00');
  date.setDate(date.getDate()-days+1);
  return date.toLocaleDateString('sv-SE');
}
function rangeChart(entries,unit){
  const shown=entries.slice(0,8).reverse();
  if(!shown.length)return '<p>No hay registros en este intervalo.</p>';
  const values=shown.map(x=>x.value);
  const min=Math.min(...values),max=Math.max(...values);
  return '<div class="trend-rows">'+shown.map(({label,value,date})=>{
    const width=max===min?100:20+80*(value-min)/(max-min);
    return `<div class="trend-row"><span>${esc(label||date)}</span><i aria-hidden="true" style="--width:${width}%"></i><strong>${fmt(value)} ${esc(unit)}</strong></div>`;
  }).join('')+'</div>';
}
function progressDetail(){
  const cutoff=rangeCutoff(progressRange);
  const sessions=state.history.filter(x=>x.date>=cutoff&&x.date<=iso());
  const byDay=new Map(),groupsDone=new Map();
  let workSets=0;
  for(const session of sessions){
    const day=byDay.get(session.date)||0;
    let volume=0;
    for(const item of session.items){
      const group=catalog.find(ex=>ex.name===item.name)?.group||'Otros';
      const sets=item.sets.filter(set=>set.done&&set.type!=='Calentamiento');
      if(sets.length)groupsDone.set(group,(groupsDone.get(group)||0)+sets.length);
      workSets+=sets.length;
      for(const set of sets)volume+=Number(set.kg)*Number(set.reps);
    }
    byDay.set(session.date,day+volume);
  }
  const series=[...byDay.entries()].sort(([a],[b])=>b.localeCompare(a)).map(([date,value])=>({date,value}));
  const dd=state.measures.filter(m=>m.date>=cutoff&&m.date<=iso()).map(m=>({date:m.date,value:m[trendField]}));
  return '<div class="segmented" aria-label="Intervalo">'+[7,28,90].map(days=>
    `<button aria-pressed="${progressRange===days}" onclick="progressRange=${days};render()">${days} días</button>`).join('')+'</div>'+
    '<div class="grid">'+metric('Sesiones del intervalo',sessions.length)+metric('Series de trabajo',workSets)+'</div>'+
    card('Volumen por fecha',rangeChart(series,'kg')+'<small>Carga registrada × repeticiones. Se excluyen calentamientos.</small>')+
    (groupsDone.size?card('Series por grupo','<ul class="record-list">'+[...groupsDone.entries()].sort((a,b)=>b[1]-a[1]).map(([group,count])=>'<li>'+esc(group)+' · '+count+' series</li>').join('')+'</ul>'):'')+
    card('Tendencia corporal','<div class="split">'+
      `<button aria-pressed="${trendField==='kg'}" onclick="trendField='kg';render()">Peso</button><button aria-pressed="${trendField==='waist'}" onclick="trendField='waist';render()">Cintura</button>`+
      '</div>'+rangeChart(dd,trendField==='kg'?'kg':'cm'));
}

function addRoutineCopy(plan) {
  const [title,names,meta]=plan;
  return {
    title,
    id:localKey(),
    minutes:meta?.minutes||35,
    entries:names.map((name,i)=>({
      name,sets:meta?.entries?.[i]?.sets||meta?.sets||3,reps:meta?.entries?.[i]?.reps||meta?.reps||8,
      rest:meta?.entries?.[i]?.rest||state.rest,block:meta?.entries?.[i]?.block||''
    }))
  };
}
function exportRoutine(index){
  const plan=currentPlans()[index];
  if(!plan)return;
  const routine=addRoutineCopy(plan);
  delete routine.id;
  downloadData(JSON.stringify({format:'serie-routine',version:1,routine},null,2),'application/json','SERIE-rutina.json');
}
async function importRoutine(event){
  event.preventDefault();
  const file=new FormData(event.currentTarget).get('routine');
  if(!file?.size)return;
  if(file.size>25000){toast('La plantilla supera el tamaño admitido.');return}
  try{
    const payload=JSON.parse(await file.text()),r=payload.routine;
    const names=new Set(catalog.map(item=>item.name));
    if(payload.format!=='serie-routine'||payload.version!==1||!r||!boundedText(r.title,80)||
      !intRange(r.minutes,10,180)||!boundedArray(r.entries,20,e=>validEntry(e)&&names.has(e.name),1)){
      throw new Error('Plantilla incompatible o con ejercicios que todavía no están en tu biblioteca.');
    }
    routineIndex=-1;
    routineDraft={title:r.title,minutes:r.minutes,entries:r.entries.map(({name,sets,reps,rest,block})=>({name,sets,reps,rest,block}))};
    go('editor');toast('Revisá la plantilla y guardala cuando esté lista.');
  }catch(error){toast(error instanceof SyntaxError?'No se pudo leer la plantilla.':error.message);}
}
