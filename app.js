const groups={
'Pecho':'Press plano con barra|Press plano con mancuernas|Press inclinado con barra|Press inclinado con mancuernas|Press declinado con barra|Press de pecho en máquina|Press inclinado en máquina|Aperturas en máquina|Aperturas con mancuernas|Cruce en polea alta|Cruce en polea baja|Flexiones|Flexiones inclinadas|Fondos para pecho',
'Espalda':'Jalón al pecho|Jalón con agarre neutro|Jalón unilateral|Jalón con brazos rectos|Dominadas pronas|Dominadas supinas|Dominadas asistidas|Remo con barra|Remo Pendlay|Remo con mancuerna|Remo sentado en polea|Remo unilateral en polea|Remo con pecho apoyado|Remo en máquina|Remo en T|Remo invertido|Pullover en polea|Extensión lumbar',
'Hombros':'Press militar con barra|Press sentado con mancuernas|Press Arnold|Press de hombro en máquina|Press con landmine|Elevación lateral con mancuernas|Elevación lateral en polea|Elevación lateral en máquina|Elevación frontal con disco|Elevación frontal en polea|Pájaros con mancuernas|Aperturas inversas en máquina|Face pull|Encogimiento con mancuernas',
'Bíceps':'Curl con barra recta|Curl con barra EZ|Curl alterno con mancuernas|Curl inclinado|Curl martillo|Curl martillo con cuerda|Curl predicador|Curl concentrado|Curl bayesiano|Curl en polea baja',
'Tríceps':'Extensión con cuerda|Extensión con barra recta|Extensión unilateral en polea|Extensión sobre cabeza con cuerda|Extensión sobre cabeza con mancuerna|Press francés con barra EZ|Press cerrado|Fondos asistidos|Patada con mancuerna|Extensión acostado con mancuernas',
'Piernas y glúteos':'Sentadilla trasera|Sentadilla frontal|Sentadilla goblet|Sentadilla hack|Sentadilla en Smith|Sentadilla búlgara|Sentadilla a cajón|Prensa inclinada|Prensa horizontal|Prensa unilateral|Peso muerto rumano|Peso muerto convencional|Peso muerto sumo|Peso muerto con trap bar|Peso muerto rumano unilateral|Curl femoral sentado|Curl femoral acostado|Curl femoral unilateral|Extensión de piernas|Extensión unilateral de piernas|Hip thrust con barra|Hip thrust en máquina|Puente de glúteo|Patada de glúteo en polea|Abducción en máquina|Aducción en máquina|Zancada hacia atrás|Subida al banco|Elevación de talón de pie|Elevación de talón sentado',
'Abdomen y core':'Plancha frontal|Plancha lateral|Dead bug|Bird dog|Crunch en polea|Crunch en máquina|Crunch inverso|Elevación de rodillas colgado|Elevación de piernas colgado|Press Pallof|Rueda abdominal|Caminata del granjero|Caminata unilateral|Rotación en polea',
'Cardio':'Caminata en cinta|Caminata inclinada|Trote en cinta|Bicicleta fija|Bicicleta reclinada|Elíptica|Máquina de remo|Escaladora|Cuerdas de batalla|Cuerda de saltar'
};
const baseCatalog=Object.entries(groups).flatMap(([group,names])=>names.split('|').map(name=>({name,group})));

let profileStep = 0;


function profileDraft() {
  return state.draft ||= { ...(state.profile || DEFAULT_PROFILE) };
}

function openProfile() {
  state.draft = { ...(state.profile || DEFAULT_PROFILE) };
  profileStep = 0;
  state.profileStep = 0;
  save();
  go('inicio');
}

function draftAnswer(field, value) {
  profileDraft()[field] = value;
  save();
}

function profileMarkup() {
  const draft = profileDraft();
  const total = PROFILE_STEPS.length + 1;
  const step = PROFILE_STEPS[profileStep];
  let body;
  if (step) {
    body = heading('Tu plan personal', step.title, esc(step.description)) +
      step.fields.map(([key, label, options]) => `<fieldset class="profile-field card">
        <legend>${esc(label)}</legend>
        <div class="profile-options">${options.map((value, i) => `<label class="profile-option">
          <input type="radio" name="${key}" value="${esc(value)}" ${draft[key] === value ? 'checked' : ''} onchange="draftAnswer(this.name,this.value)">
          <span>${esc(value)}${key === 'days' ? ' días' : ''}</span>
        </label>`).join('')}</div>
      </fieldset>`).join('');
  } else {
    const profile = choicesForProfile(draft);
    const preview = personalizedPlans(profile);
    body = heading('Tu plan personal','Así queda tu primera semana','Podés ajustar tus respuestas desde Ajustes cuando quieras.') +
      '<div class="grid">'+metric('Días por semana', profile.days)+metric('Tiempo por sesión', esc(profile.minutes))+'</div>'+
      card(esc(profile.goal), '<p>'+esc(profile.equipment)+' · '+esc(profile.level)+'</p><ul class="plan-preview">'+
        preview.map(([title, items, meta]) => '<li><strong>'+esc(title)+'</strong><small>'+items.length+' ejercicios · '+meta.sets+' series por ejercicio</small></li>').join('')+'</ul>')+
      card('Prioridad al abrir SERIE','<p>'+esc(profile.expectation)+'</p>');
  }
  return `<div class="onboarding">
    <div class="onboard-progress"><span>Paso ${profileStep+1} de ${total}</span><progress aria-label="Configuración inicial" max="${total}" value="${profileStep+1}"></progress></div>
    ${body}
    <div class="onboard-actions">
      ${profileStep ? button('Atrás','advanceProfile(-1)') : (state.profile ? route('Cancelar','ajustes') : button('Empezar sin personalizar','completeProfile(true)'))}
      ${step ? button('Continuar','advanceProfile(1)','primary') : button('Guardar mi plan','completeProfile(false)','primary')}
    </div>
    <p class="onboard-data">Tus respuestas y tus entrenamientos se guardan en este dispositivo.</p>
  </div>`;
}

function advanceProfile(direction) {
  profileStep = Math.min(PROFILE_STEPS.length, Math.max(0, profileStep + direction));
  state.profileStep = profileStep;
  save();
  render();
  window.scrollTo(0,0);
  main.querySelector('h1')?.focus();
}

function completeProfile(useDefaults) {
  const firstStart = !state.profile;
  state.profile = choicesForProfile(useDefaults ? DEFAULT_PROFILE : profileDraft());
  state.goal = state.profile.goal;
  state.days = Number(state.profile.days);
  state.rest = parseInt(state.profile.rest, 10);
  state.mode = ({'Claro':'light','Oscuro':'dark'})[state.profile.mode] || 'sistema';
  state.plan = 0;
  delete state.draft;
  state.profileStep = 0;
  profileStep = 0;
  applyTheme();
  save();
  const destination = state.profile.expectation === 'Aprender los ejercicios' ? 'catalogo'
    : state.profile.expectation === 'Ver mi progreso' ? 'progreso' : 'hoy';
  go(firstStart ? destination : 'hoy');
}

function suggestedPlans() {
  return state.profile ? personalizedPlans(choicesForProfile(state.profile)) : plans;
}
function currentPlans() { return [...suggestedPlans(),...customPlans()]; }

function planInfo(plan) {
  if (!plan[2]) return plan[1].length+' ejercicios · 3 series por ejercicio';
  const { sets, reps, minutes, entries } = plan[2];
  if(entries)return entries.length+' ejercicios · '+entries.reduce((total,item)=>total+item.sets,0)+' series · '+minutes+' min';
  return plan[1].length+' ejercicios · '+sets+' series · '+reps+' reps orientativas · '+minutes+' min disponibles';
}

function copyPrevious() {
  const item = state.work.items[state.work.idx];
  const previous = lastFor(item.name)?.sets.filter(set => set.done) || [];
  item.sets.forEach((set, i) => {
    if (!set.done && previous[i]) {
      if (set.kg === '') set.kg = previous[i].kg;
      if (set.reps === '') set.reps = previous[i].reps;
    }
  });
  save();
  render();
  toast('Se copiaron las cargas y repeticiones disponibles.');
}

function exerciseArt(name, className, label = '') {
  const id = exerciseArtIds.get(name);
  if (!id) return '';
  const accessibility = label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"';
  const direction = continuousExercises.has(name) ? ' data-continuous' : '';
  return `<div class="${className}"${direction} ${accessibility}>
    <div class="neon-cell" style="--exercise-image:url(./media/neon/${id}.webp)"></div>
  </div>`;
}

function demoMarkup(name) {
  const art = exerciseArt(name, 'exercise-loop', 'Demostración en bucle de '+name);
  return art ? '<figure class="exercise-demo">'+art+'</figure>' :
    card('Demostración','<p>La demostración no está disponible.</p>');
}

function routineCard(plan) {
  const [title, names, meta] = plan;
  return '<article class="routine-cover">'+exerciseArt(names[0], 'routine-art')+
    '<div class="routine-copy"><h2>'+esc(title.replace(/^Día \d+ · /,''))+'</h2>'+
    '<div class="routine-meta"><span>'+names.length+' ejercicios</span><span>'+
    (meta ? meta.minutes+' min' : '3 series por ejercicio')+'</span></div></div></article>';
}

function routineDays(options, selected) {
  const count=suggestedPlans().length;
  const custom=options.slice(count);
  const days='<div class="day-picker" aria-label="Días de entrenamiento">'+options.slice(0,count).map((_,i)=>
    `<button aria-pressed="${i===selected}" onclick="selectRoutineDay(${i})">Día ${i+1}</button>`).join('')+'</div>';
  if(!custom.length)return days;
  return days+'<label>Rutinas propias<select onchange="if(this.value!==\'\')selectRoutineDay(Number(this.value))">'+
    '<option value="">Elegí una rutina propia</option>'+custom.map(([title],i)=>
    `<option value="${i+count}" ${i+count===selected?'selected':''}>${esc(title)}</option>`).join('')+'</select></label>';
}

function selectRoutineDay(index) {
  state.plan=index;
  save();
  render();
  document.querySelector('.day-picker [aria-pressed="true"]')?.focus();
}

function workoutProgress(work) {
  const sets=work.items.flatMap(item=>item.sets);
  const done=sets.filter(set=>set.done).length;
  return `<div class="work-progress"><span>${done} de ${sets.length} series</span><progress value="${done}" max="${sets.length}" aria-label="Series completadas"></progress></div>`;
}
let exerciseBack='catalogo';
function techniqueFromSession(){
 const name=state.work.items[state.work.idx].name;
 chosen=catalog.findIndex(item=>item.name===name);
 exerciseBack='series';
 go('ejercicio');
}

const scans=[];
const plans=[
 ['Tren superior',['Press plano con mancuernas','Jalón al pecho','Remo sentado en polea','Elevación lateral con mancuernas','Extensión con cuerda']],
 ['Tren inferior',['Sentadilla goblet','Peso muerto rumano','Prensa inclinada','Curl femoral sentado','Elevación de talón de pie']],
 ['Cuerpo completo',['Prensa horizontal','Press de pecho en máquina','Remo en máquina','Hip thrust en máquina','Press Pallof']]
];
const initial={mode:'sistema',accent:'azul',scans:[],goal:'Composición corporal',days:3,rest:90,plan:0,work:null,history:[],measures:[],last:null,routines:[],schedule:[],customExercises:[],favorites:[],exerciseNotes:{}};
let state;try{state={...initial,...JSON.parse(localStorage.getItem('serie-v1')||'{}')}}catch{state={...initial}}
const catalog=[...baseCatalog,...state.customExercises];
const exerciseArtIds = new Map(globalThis.SERIE_NEON);
const continuousExercises = new Set([
  ...groups.Cardio.split('|').filter(name => name !== 'Máquina de remo'),
  'Caminata del granjero',
  'Caminata unilateral'
]);
let storageIssue=false;
function save(){
 try{localStorage.setItem('serie-v1',JSON.stringify(state));storageIssue=false}
 catch{storageIssue=true;toast('No se pudieron guardar los cambios en este dispositivo.')}
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>new Intl.NumberFormat('es-CR',{maximumFractionDigits:2}).format(n);
const iso=()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);

const systemTheme=matchMedia('(prefers-color-scheme: dark)');
const palettes=[['azul','Azul','#005ac9'],['violeta','Violeta','#6436bd'],['menta','Menta','#006b50'],['terracota','Terracota','#a43826'],['rosa','Rosa','#a32d60']];
function applyTheme(){
 const mode=state.mode==='sistema'?(systemTheme.matches?'dark':'light'):state.mode;
 document.documentElement.dataset.mode=mode;
 document.documentElement.dataset.accent=state.accent;
 document.querySelector('#theme-color').content=mode==='dark'?'#111116':'#f2f2f7';
}
function appearance(key,value){state[key]=value;applyTheme();save();render();document.querySelector('[data-choice="'+value+'"]')?.focus({preventScroll:true});}
if(systemTheme.addEventListener)systemTheme.addEventListener('change',applyTheme);
else systemTheme.addListener(applyTheme);
applyTheme();
const shapes={
 brand:'<path d="M3 12h18M5 9v6m3-8v10m8-10v10m3-8v6"/>',
 settings:'<path d="M4 7h16M4 12h16M4 17h16"/><circle cx="8" cy="7" r="2" fill="var(--panel)"/><circle cx="15" cy="12" r="2" fill="var(--panel)"/><circle cx="10" cy="17" r="2" fill="var(--panel)"/>',
 hoy:'<path d="M3 11 12 4l9 7M5 10v10h14V10M10 20v-6h4v6"/>',
 rutinas:'<rect x="5" y="4" width="14" height="17" rx="3"/><path d="M9 8h6M9 12h6M9 16h4"/>',
 catalogo:'<rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/>',
 progreso:'<path d="M4 19h16M6 15l4-4 4 2 5-7m-4 0h4v4"/>',
 inbody:'<circle cx="12" cy="6" r="2.5"/><path d="M6 20v-3a6 6 0 0 1 12 0v3M3 11H1m22 0h-2"/>'
};
const icon=name=>'<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">'+shapes[name]+'</svg>';
document.querySelector('#brand-icon').innerHTML=icon('brand');
document.querySelector('#settings-icon').innerHTML=icon('settings');

const titles={inicio:'Configuración inicial',hoy:'Hoy',rutinas:'Rutinas',rutina:'Detalle de rutina',entreno:'Entrenamiento activo',series:'Registro de series',descanso:'Descanso',catalogo:'Catálogo',ejercicio:'Ficha de ejercicio',cambio:'Sustitución',resumen:'Resumen de sesión',progreso:'Progreso',medidas:'Registrar medidas',inbody:'Historial InBody',ajustes:'Ajustes',editor:'Editor de rutina',calendario:'Calendario',historial:'Historial','detalle-sesion':'Detalle de sesión','editar-sesion':'Editar sesión',datos:'Respaldo y exportación'};
const pages=Object.keys(titles);const tabs=[['hoy','⌂','Hoy'],['rutinas','▤','Rutinas'],['catalogo','⊞','Ejercicios'],['progreso','↗','Progreso'],['inbody','◉','InBody']];
let page='hoy', chosen=1, filter='', query='', notice='';
let catalogPage=0;
profileStep=Math.min(PROFILE_STEPS.length,Math.max(0,Number(state.profileStep)||0));
const main=document.querySelector('#main');
const heading=(label,title,sub='')=>'<div class="eyebrow">'+label+'</div><h1>'+title+'</h1>'+(sub?'<p>'+sub+'</p>':'');
const button=(label,action,classes='')=>'<button class="'+classes+'" onclick="'+action+'">'+label+'</button>';
const route=(label,id,classes='')=>button(label,"go('"+id+"')",classes);
const row=(title,sub,action,right='›')=>'<button type="button" class="row" onclick="'+action+'"><span>'+title+'<small>'+sub+'</small></span><b>'+right+'</b></button>';
const metric=(label,value)=>'<div class="card"><small>'+label+'</small><strong class="value">'+value+'</strong></div>';
const card=(title,body)=>'<section class="card"><h2>'+title+'</h2>'+body+'</section>';
function toast(message){notice=storageIssue?'No se pudieron guardar los cambios en este dispositivo.':message;const box=document.querySelector('#notice');if(box)box.textContent=message}
function go(id){if(!pages.includes(id))return;if(!state.profile)id='inicio';if(['entreno','series','descanso','cambio'].includes(id)&&!state.work)id='hoy';page=id;if(location.hash!=='#'+id)location.hash=id;window.scrollTo(0,0);render()}
window.addEventListener('hashchange',()=>{const id=location.hash.slice(1);if(pages.includes(id)&&id!==page)go(id)});
function lastFor(name){return state.history.flatMap(s=>s.items).find(item=>item.name===name&&item.sets.some(s=>s.done))}
function summary(item){return item.sets.filter(s=>s.done).map(s=>fmt(s.kg)+' kg × '+fmt(s.reps)).join(' · ')}
function start(copy = false, fallbackPlan) {
 if(state.work){go(state.work.timer && seconds()>0?'descanso':'series');return}
 const options=currentPlans();
 const [title,names,meta]=fallbackPlan||options[state.plan]||options[0];
 state.work={title,idx:0,rest:state.rest,notes:'',startedAt:Date.now(),items:names.map((name,i)=>{
   const entry=meta?.entries?.[i];
   return {
     name, suggestedReps:entry?.reps||meta?.reps||8,
     rest:entry?.rest||state.rest,block:entry?.block||'',notes:state.exerciseNotes[name]||'',
     sets:copiedSets(copy?name:null,entry?.sets||meta?.sets||3)
   };
 })};
 save();go('entreno');
}
function openPlan(i){state.plan=i;save();go('rutina')}
function openItem(i){if(state.work.idx!==i)delete state.work.timer;state.work.idx=i;save();go('series')}
function setField(i,key,value){state.work.items[state.work.idx].sets[i][key]=value;save()}
function mark(i){
 const work=state.work,item=work.items[work.idx],set=item.sets[i];
 if(set.done){set.done=false;delete work.timer;save();render();toast('Serie reabierta.');return}
 if(!validLoad(set.kg)||!validReps(set.reps)){toast('Ingresá un peso de 0 kg o más y repeticiones enteras.');return}
 if(set.rir!==''&&set.rir!=null&&!intRange(Number(set.rir),0,10)){toast('Ingresá un RIR entero del 0 al 10.');return}
 set.done=true;
 const next=nextTrainingItem(work,work.idx);
 if(item.block&&work.items[work.idx+1]?.block===item.block&&next!==work.idx){
   openItem(next);toast('Serie guardada. Seguí con el segundo ejercicio del bloque.');return;
 }
 resetTimer(next);
 go('descanso');
}
function finish(){
 const entries=state.work.items.filter(item=>item.sets.some(set=>set.done));
 if(!entries.length){toast('Registrá al menos una serie para guardar la sesión.');return}
 const work=state.work;
 const session={id:localKey(),title:work.title,date:iso(),items:entries,notes:work.notes||'',
   duration:work.startedAt?Math.max(0,Math.round((Date.now()-work.startedAt)/1000)):null};
 state.history.unshift(session);state.last=session;state.work=null;save();go('resumen');
}
function restLength(){return state.work?.timer?.duration||state.work?.items[state.work.idx]?.rest||state.work?.rest||state.rest}
function resetTimer(next=state.work.timer?.next){
 const duration=restLength();
 state.work.timer={deadline:Date.now()+duration*1000,paused:0,duration,next};save();
}
function seconds(){const timer=state.work?.timer;return timer?(timer.paused||Math.max(0,Math.ceil((timer.deadline-Date.now())/1000))):0}
function clock(){const s=seconds();return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
function pause(){
 const timer=state.work?.timer;
 if(!timer)return;
 if(timer.paused){timer.deadline=Date.now()+timer.paused*1000;timer.paused=0}
 else if(seconds())timer.paused=seconds();
 save();render();
}
function addRest(){
 const timer=state.work?.timer;
 if(!timer)return;
 if(timer.paused)timer.paused+=15;
 else timer.deadline=Math.max(Date.now(),timer.deadline)+15000;
 save();render();
}
function timerAngle() {
  return Math.min(1,seconds()/restLength())*360+'deg';
}

setInterval(()=>{
  const el=document.querySelector('#clock');
  if(!el)return;
  el.textContent=clock();
  document.querySelector('.timer-ring')?.style.setProperty('--progress',timerAngle());
},250);
function inspect(i){if(!catalog[i])return;chosen=i;exerciseBack='catalogo';go('ejercicio')}
function swap(i){const item=state.work.items[state.work.idx];if(item.sets.some(s=>s.done)){toast('Este ejercicio ya tiene series guardadas.');return}item.name=catalog[i].name;item.sets=item.sets.map(()=>({kg:'',reps:'',done:false}));save();go('series')}
function addScan(event){
 const f=new FormData(event.target);
 event.preventDefault();
 const date=f.get('when');
 state.scans=state.scans.filter(x=>x.date!==date);
 state.scans.push({date,entry:[date,f.get('model'),Number(f.get('height')),Number(f.get('weight')),Number(f.get('muscle')),Number(f.get('fatPct')),Number(f.get('fatKg')),f.get('visceral')||'Sin dato']});
 state.scans.sort((a,b)=>b.date.localeCompare(a.date));
 save();render();toast('Prueba guardada.');
}
function measure(event){event.preventDefault();const f=new FormData(event.target);const record={date:f.get('date'),kg:Number(f.get('kg')),waist:Number(f.get('waist'))};state.measures=state.measures.filter(m=>m.date!==record.date);state.measures.push(record);state.measures.sort((a,b)=>b.date.localeCompare(a.date));save();go('progreso')}
function normalizeSearch(value) {
  return value.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
}

function changeCatalogPage(delta) {
  catalogPage += delta;
  catalogRows();
  document.querySelector('#results').focus({preventScroll:true});
}

function updateCatalog(field, value) {
  if(field==='query') query=value;
  else filter=value;
  catalogPage=0;
  catalogRows();
}

function catalogRows() {
  const el=document.querySelector('#results');
  if(!el)return;
  const term=normalizeSearch(query);
  const matches=catalog.map((item,i)=>({...item,i})).filter(item=>
    (!filter||item.group===filter)&&(!favoritesOnly||state.favorites.includes(item.name))&&
    normalizeSearch(item.name+' '+(SEARCH_ALIASES[item.name]||'')).includes(term));
  if(!matches.length){el.innerHTML='<p class="card">No encontramos ejercicios con esos filtros.</p>';return}
  const pageSize=6;
  const pages=Math.ceil(matches.length/pageSize);
  catalogPage=Math.max(0,Math.min(pages-1,catalogPage));
  const start=catalogPage*pageSize;
  el.innerHTML='<p class="catalog-count">'+matches.length+' ejercicios</p>'+
    '<div class="exercise-grid">'+matches.slice(start,start+pageSize).map(({name, group, i})=>
      `<button class="exercise-tile" onclick="inspect(${i})">
        ${exerciseArt(name,'exercise-thumb')}
        <span><strong>${esc(name)}</strong><small>${esc(group)}</small></span>
      </button>`).join('')+'</div>'+
    (pages>1?`<div class="pagination">
      <button onclick="changeCatalogPage(-1)" ${catalogPage===0?'disabled':''}>Anterior</button>
      <span>Página ${catalogPage+1} de ${pages}</span>
      <button onclick="changeCatalogPage(1)" ${catalogPage===pages-1?'disabled':''}>Siguiente</button>
    </div>`:'');
}
function choices(list,current){return list.map(x=>'<option '+(String(x)===String(current)?'selected':'')+'>'+esc(x)+'</option>').join('')}
async function shareWorkout(){
 const s=state.last;
 if(!s)return;
 const details=[s.title,s.date,...s.items.map(x=>x.name+' · '+summary(x))].join(String.fromCharCode(10));
 if(navigator.share){try{await navigator.share({title:'Entrenamiento · SERIE',text:details});return}catch(error){if(error.name==='AbortError')return}}
 const file=URL.createObjectURL(new Blob([details],{type:'text/plain'}));
 const link=document.createElement('a');
 link.href=file;link.download='SERIE-'+s.date+'.txt';link.click();
 setTimeout(()=>URL.revokeObjectURL(file),1000);
}
function weeklyActivity() {
  const today=new Date(iso()+'T12:00:00');
  const dateFormatter=new Intl.DateTimeFormat('es-CR',{weekday:'short'});
  const keyFormatter=new Intl.DateTimeFormat('sv-SE',{year:'numeric',month:'2-digit',day:'2-digit'});
  const counts=new Map();
  for(const session of state.history)counts.set(session.date,(counts.get(session.date)||0)+1);
  const days=Array.from({length:7},(_,i)=>{
    const date=new Date(today);
    date.setDate(today.getDate()+i-6);
    return {label:dateFormatter.format(date).replace('.', ''),count:counts.get(keyFormatter.format(date))||0};
  });
  const maximum=Math.max(1,...days.map(day=>day.count));
  const total=days.reduce((sum,day)=>sum+day.count,0);
  return '<section class="card activity-chart"><h2>Actividad</h2><strong class="chart-count">'+total+'</strong><p class="chart-caption">Sesiones en los últimos 7 días</p>'+
    '<div class="activity-bars">'+days.map(({label,count})=>
      `<div class="activity-bar" role="img" aria-label="${esc(label)}: ${count} sesiones" data-empty="${!count}"><i style="--height:${count?Math.round(count/maximum*52):4}px"></i><span>${esc(label)}</span></div>`
    ).join('')+'</div></section>';
}

function render(){
notice='';let html='';
main.dataset.page=page;
const options=currentPlans();
const selected=options[state.plan] ? state.plan : 0;
const plan=options[selected], item=state.work?.items[state.work.idx], ex=catalog[chosen];
switch(page){
case 'editor': html=editorView();break;
case 'calendario': html=calendarView();break;
case 'historial': html=historyPage();break;
case 'detalle-sesion': html=sessionPage(false);break;
case 'editar-sesion': html=sessionPage(true);break;
case 'datos': html=backupData();break;
case 'inicio':
 html=profileMarkup();
 break;
case 'ajustes': {
 const modes=[['sistema','Sistema'],['light','Claro'],['dark','Oscuro']];
 const modeButtons=modes.map(([id,label])=>`<button data-choice="${id}" aria-pressed="${state.mode===id}" onclick="appearance('mode','${id}')">${label}</button>`).join('');
 const colorButtons=palettes.map(([id,label,color])=>`<button data-choice="${id}" aria-pressed="${state.accent===id}" onclick="appearance('accent','${id}')"><i style="--swatch:${color}">${state.accent===id?'✓':''}</i>${label}</button>`).join('');
 html=heading('','Ajustes','Elegí el estilo que querés llevar al gimnasio.')+card('Tema y color','<div class="segmented">'+modeButtons+'</div><div class="swatches">'+colorButtons+'</div>')+card('Plan personalizado','<p>'+esc(state.goal)+' · '+state.days+' días por semana</p>'+button('Editar mis respuestas','openProfile()','wide'));
 html+=card('Pantalla de inicio','<p>Desde la versión alojada, abrí SERIE en Safari y elegí Compartir → Añadir a pantalla de inicio → Abrir como app web.</p>');
 html+=route('Respaldo y exportación','datos','primary wide');
}
break;
case 'hoy':
html=heading('','Hoy',state.profile?esc(state.profile.equipment)+' · '+esc(state.profile.minutes)+' por sesión':'Tu rutina y tus registros en un solo lugar.')+
'<section class="hero">'+exerciseArt(state.work?.items[state.work.idx]?.name||plan[1][0],'routine-art')+
'<div class="hero-copy"><div class="eyebrow">'+(state.work?'Sesión en curso':'Rutina seleccionada')+'</div><h2>'+esc(state.work?.title||plan[0])+'</h2><p>'+(state.work?.items.length||plan[1].length)+' ejercicios · '+esc(state.goal)+'</p>'+button(state.work?'Retomar sesión':'Empezar sesión','start()','primary')+'</div></section>'+
'<div class="section-label">Tu actividad</div><div class="grid">'+metric('Sesiones guardadas',state.history.length)+metric('Días previstos por semana',state.days)+'</div>'+
row('Ver mis rutinas','Elegí la próxima sesión',"go('rutinas')")+row('Calendario','Revisá tus rutinas programadas',"go('calendario')")+row('Registrar peso y cintura','Añadí una medición actual',"go('medidas')");
break;
case 'rutinas':
html=heading('','Rutinas',suggestedPlans().length+' días sugeridos · '+state.routines.length+' rutinas propias')+
routineDays(options,selected)+routineCard(plan)+
button('Ver rutina','openPlan('+selected+')','primary wide')+
'<div class="split">'+button('Crear rutina','editorStart(-1)')+route('Calendario','calendario')+'</div>'+
(state.work?row('Sesión en curso','Volvé al ejercicio que estabas registrando','start()'):'')+
'<details class="card"><summary>Importar rutina JSON</summary><form onsubmit="importRoutine(event)"><label>Plantilla de SERIE<input name="routine" type="file" accept=".json,application/json" required></label><button class="wide">Revisar plantilla</button></form></details>';
break;
case 'rutina':
html=route('‹ Rutinas','rutinas','back-link')+heading(selected<suggestedPlans().length?'Día '+(selected+1):'Rutina propia',esc(plan[0].replace(/^Día \d+ · /,'')),planInfo(plan))+
routineCard(plan)+
'<details class="card routine-details"><summary>Ver el orden de los '+plan[1].length+' ejercicios</summary><ol>'+
plan[1].map(name=>'<li>'+esc(name)+'</li>').join('')+'</ol></details>'+
button(state.work?'Retomar sesión activa':'Empezar esta rutina','start()','primary wide')+
(!state.work&&plan[1].some(name=>lastFor(name))?button('Empezar con cargas anteriores','start(true)','wide'):'')+
'<div class="split">'+button(selected<suggestedPlans().length?'Personalizar rutina':'Editar rutina','editorStart('+selected+')')+
button('Duplicar rutina','editorStart('+selected+',true)')+button('Exportar rutina','exportRoutine('+selected+')')+'</div>';
break;
case 'entreno': {
const next=state.work.items[state.work.idx+1];
html=heading('Sesión activa',esc(state.work.title), (state.work.idx+1)+' de '+state.work.items.length+' ejercicios')+
workoutProgress(state.work)+
'<div class="section-label">Ejercicio actual</div>'+
'<article class="current-exercise">'+exerciseArt(item.name,'routine-art exercise-loop','Demostración en bucle de '+item.name)+'<div><h2>'+esc(item.name)+'</h2><p>'+item.sets.filter(set=>set.done).length+' de '+item.sets.length+' series completas</p></div></article>'+
button('Registrar series','openItem('+state.work.idx+')','primary wide')+
(next?row('Siguiente · '+esc(next.name),next.sets.length+' series','openItem('+(state.work.idx+1)+')'):'')+
(state.work.idx>0?button('‹ Ejercicio anterior','openItem('+(state.work.idx-1)+')','wide'):'')+
'<details class="card"><summary>Ajustar sesión</summary><div class="split">'+
 button('Mover ejercicio arriba','moveActiveExercise(-1)')+button('Mover ejercicio abajo','moveActiveExercise(1)')+'</div>'+
 '<form onsubmit="addActiveExercise(event)"><label>Agregar ejercicio'+exerciseSelect()+'</label><button>Añadir a la sesión</button></form>'+
 '<label>Notas de sesión<textarea maxlength="500" oninput="saveWorkoutNotes(this.value)">'+esc(state.work.notes||'')+'</textarea></label></details>'+
 button('Guardar sesión','finish()','wide');
break;
}
case 'series':{
const prev=lastFor(item.name);
html=heading('Ejercicio '+(state.work.idx+1)+' de '+state.work.items.length,esc(item.name),
  'Carga en kg · '+(item.suggestedReps||8)+' reps orientativas'+(item.block?' · Superserie '+item.block:''))+
card('Última vez','<p>'+(prev?summary(prev):'Todavía no tenés registros para este ejercicio.')+'</p>'+(prev?button('Copiar última sesión','copyPrevious()','wide'):''))+
item.sets.map(setEditor).join('')+
button('Añadir serie',"alterSet(-1,'add')",'wide')+
'<details class="card"><summary>Descanso y notas del ejercicio</summary>'+
'<label>Descanso (segundos)<input type="number" min="15" max="600" value="'+(item.rest||state.work.rest||state.rest)+'" onchange="if(this.checkValidity()&&this.value){state.work.items[state.work.idx].rest=Number(this.value);save()}"></label>'+
'<label>Notas<textarea maxlength="300" oninput="saveItemNotes(this.value)">'+esc(item.notes??state.exerciseNotes[item.name]??'')+'</textarea></label></details>'+
'<div class="split">'+route('Ver sesión','entreno')+button('Ver demostración','techniqueFromSession()')+(item.sets.some(s=>s.done)?'':route('Sustituir ejercicio','cambio'))+'</div>';
break}
case 'descanso':
html=heading('Entre series','Descanso',esc(item.name))+
'<section class="card timer-card"><div class="timer-ring" style="--progress:'+timerAngle()+'"><div class="timer-core"><div id="clock" class="clock" aria-label="Tiempo restante">'+clock()+'</div><p>'+restLength()+' segundos por serie</p></div></div>'+
'<div class="split">'+button(state.work?.timer?.paused?'Continuar':'Pausar','pause()')+button('+15 s','addRest()')+button('Reiniciar','resetTimer();render()')+'</div></section>'+
button('Volver a mis series','completeRest()','primary wide');
break;
case 'catalogo':
html=heading('','Ejercicios','Biblioteca de '+catalog.length+' movimientos')+
'<label class="catalog-search">Buscar ejercicio<input type="search" placeholder="Ej. bench press, sentadilla…" oninput="updateCatalog(\'query\',this.value)" value="'+esc(query)+'"></label>'+
'<label>Grupo muscular<select onchange="updateCatalog(\'group\',this.value)"><option value="">Todos</option>'+choices(Object.keys(groups),filter)+'</select></label>'+
'<label class="check-row"><input type="checkbox" '+(favoritesOnly?'checked':'')+' onchange="favoritesOnly=this.checked;catalogPage=0;catalogRows()"> Solo favoritos</label>'+
'<div id="results" tabindex="-1"></div>'+
'<details class="card"><summary>Crear ejercicio personalizado</summary><form onsubmit="addCustomExercise(event)"><label>Nombre<input name="name" required maxlength="120"></label><label>Grupo muscular<select name="group">'+choices(Object.keys(groups))+'</select></label><button class="primary wide">Guardar ejercicio</button></form></details>';
break;
case 'ejercicio':{
const near=catalog.map((e,i)=>({...e,i})).filter(e=>e.group===ex.group&&e.i!==chosen).sort((a,b)=>Math.abs(a.i-chosen)-Math.abs(b.i-chosen)).slice(0,2);
const techniques={'Press plano con mancuernas':['Banco plano y mancuernas','Apoyá los pies y estabilizá los hombros. Bajá ambas mancuernas con control y empujá sin rebotar.'],'Sentadilla goblet':['Mancuerna o pesa rusa','Sostené la carga cerca del pecho. Descendé con los pies apoyados y mantené las rodillas en línea con los dedos.'],'Jalón al pecho':['Polea alta','Ajustá el apoyo de muslos, llevá los codos hacia abajo y controlá el retorno.']};
const technique=techniques[ex.name];
html=route(exerciseBack==='series'?'‹ Registro de series':'‹ Ejercicios',exerciseBack,'back-link')+heading(esc(ex.group),esc(ex.name),'')+favoriteControl(chosen,ex.name)+demoMarkup(ex.name)+exerciseHistory(ex.name)+(technique?card('Equipo y ejecución','<p><strong>'+technique[0]+'</strong><br>'+technique[1]+'</p>'):'')+card('Explorá el mismo grupo',near.map(e=>row(esc(e.name),esc(e.group),'inspect('+e.i+')')).join(''))+route(exerciseBack==='series'?'Volver a mis series':'Volver al catálogo',exerciseBack,'wide');
break}
case 'cambio':{
const index=catalog.findIndex(x=>x.name===item.name), group=catalog[index].group;
const gear=equipmentChoices(state.profile);
 const alternatives=catalog.map((e,i)=>({...e,i})).filter(e=>e.group===group&&e.i!==index&&(!gear||gear.has(e.name))&&movementAllowed(e.name,state.profile?.avoid)).sort((a,b)=>Math.abs(a.i-index)-Math.abs(b.i-index)).slice(0,4);
html=heading('Equipo ocupado','Cambiar ejercicio','Reemplazá '+esc(item.name)+' por otro ejercicio del mismo grupo.')+(alternatives.length?alternatives.map(e=>row(esc(e.name),esc(e.group),'swap('+e.i+')','Cambiar')).join(''):'<p>Por ahora no hay otra alternativa con tu equipo y preferencias para este grupo.</p>')+route('Cancelar','series','wide');
break}
case 'resumen':{
const s=state.last;
html=heading('Historial','Resumen de sesión',s?esc(s.title)+' · '+s.date:'Guardá una sesión para ver el resumen.')+(s?'<div class="grid">'+metric('Ejercicios registrados',s.items.length)+metric('Series completadas',s.items.flatMap(x=>x.sets).filter(v=>v.done).length)+'</div>'+s.items.map(x=>card(esc(x.name),'<p>'+summary(x)+'</p>')).join(''):'')+route('Ver progreso','progreso','primary wide')+route('Historial de sesiones','historial','wide')+(s?button('Compartir sesión','shareWorkout()','wide'):'');
break}
case 'progreso':{
const m=state.measures[0], cutoff=new Date(iso()+'T00:00:00');cutoff.setDate(cutoff.getDate()-6);
const week=state.measures.filter(v=>new Date(v.date+'T00:00:00')>=cutoff);
const latest=state.history[0], seen=new Set();
const lifting=state.history.flatMap(s=>s.items.map(item=>({item,date:s.date}))).filter(({item})=>{if(seen.has(item.name))return false;seen.add(item.name);return true}).slice(0,8);
html=heading('','Progreso','Revisá medidas corporales y cargas registradas.')+weeklyActivity()+'<div class="grid">'+metric('Peso medio · últimos 7 días',week.length?fmt(week.reduce((n,x)=>n+x.kg,0)/week.length)+' kg':'—')+metric('Última cintura',m?fmt(m.waist)+' cm':'—')+'</div>'+
route('Registrar medidas','medidas','primary wide')+
card('Cargas recientes',lifting.length?lifting.map(({item,date})=>'<p><strong>'+esc(item.name)+'</strong><br>'+date+' · '+summary(item)+'</p>').join('<br>'):'<p>Tus ejercicios aparecerán al guardar una sesión.</p>')+
(latest?row('Última sesión',esc(latest.title),"go('resumen')"):'')+
progressDetail()+
card('Medidas recientes',state.measures.length?state.measures.slice(0,5).map(x=>'<p>'+x.date+' · '+fmt(x.kg)+' kg · '+fmt(x.waist)+' cm</p>').join(''):'<p>Agregá tu primer peso y medida de cintura.</p>');
break}
case 'medidas':
html=heading('Seguimiento','Registrar medidas','Una medición por fecha. Si ya existe, se actualiza.')+'<form class="card" onsubmit="measure(event)"><label>Fecha<input type="date" name="date" required max="'+iso()+'" value="'+iso()+'"></label><label>Peso en kg<input type="number" name="kg" required min="1" step="0.01" inputmode="decimal" placeholder="Ej. 105,5"></label><label>Cintura en cm<input type="number" name="waist" required min="1" step="0.01" placeholder="Ej. 99,0"></label><button class="primary wide">Guardar medición</button></form>';
break;
case 'inbody':
html=heading('','InBody','Historial de composición corporal')+compareScans()+(state.scans.length?'':card('Tu primera evaluación','<p>Guardá los datos de tu informe para compararlos en el tiempo.</p>'))+
[...state.scans.map(x=>x.entry),...scans.slice().reverse()].map(([date,model,height,weight,muscle,pct,fat,visceral])=>card(esc(date),'<p>InBody '+esc(model)+' · '+height+' cm · '+fmt(weight)+' kg</p><div class="grid">'+metric('Músculo estimado',fmt(muscle)+' kg')+metric('Grasa corporal',fmt(pct)+' %')+'</div><p>Grasa estimada '+fmt(fat)+' kg · Visceral '+esc(visceral)+'</p>')).join('')+
'<details class="card"><summary>Registrar prueba InBody</summary><form onsubmit="addScan(event)"><label>Fecha<input type="date" name="when" required max="'+iso()+'"></label><label>Modelo<input name="model" required placeholder="Ej. 270"></label><div class="grid"><label>Estatura (cm)<input name="height" type="number" min="1" required></label><label>Peso (kg)<input name="weight" type="number" min="1" step="0.01" required></label><label>Músculo esquelético (kg)<input name="muscle" type="number" min="0" step="0.01" required></label><label>Grasa corporal (%)<input name="fatPct" type="number" min="0" max="100" step="0.01" required></label><label>Grasa corporal (kg)<input name="fatKg" type="number" min="0" step="0.01" required></label><label>Grasa visceral<input name="visceral" placeholder="Ej. Nivel 9"></label></div><button class="primary wide">Guardar prueba</button></form></details>';

break;
}
document.title=titles[page]+' · SERIE';
main.innerHTML=html+'<p class="notice" id="notice" role="status"></p>';
if(storageIssue)toast('');
document.querySelector('#nav').hidden=page==='inicio';
document.querySelector('#settings-icon').hidden=page==='inicio';
main.querySelector('h1')?.setAttribute('tabindex','-1');
const active={editor:'rutinas',calendario:'rutinas',historial:'progreso','detalle-sesion':'progreso','editar-sesion':'progreso',rutina:'rutinas',entreno:'hoy',series:'hoy',descanso:'hoy',cambio:'hoy',ejercicio:'catalogo',medidas:'progreso',resumen:'progreso'}[page]||page;
document.querySelector('#nav').innerHTML=tabs.map(([id,,label])=>route(icon(id)+label,id,id===active?'active':'')).join('');
document.querySelector('#nav .active')?.setAttribute('aria-current','page');
catalogRows();
}
go(pages.includes(location.hash.slice(1))?location.hash.slice(1):'hoy');
if('serviceWorker' in navigator && isSecureContext)navigator.serviceWorker.register('./sw.js').catch(()=>{});
