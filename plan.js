const PROFILE_STEPS = [
  {
    title: '¿Qué querés lograr?',
    description: 'Con esto elegimos el enfoque de tus primeras rutinas.',
    fields: [
      ['goal', 'Objetivo principal', ['Crear constancia', 'Ganar fuerza', 'Ganar músculo', 'Composición corporal']],
      ['expectation', '¿Qué querés ver primero en SERIE?', ['Mi rutina del día', 'Aprender los ejercicios', 'Ver mi progreso']],
      ['focus', '¿Qué querés priorizar?', ['Cuerpo completo', 'Tren superior', 'Piernas y glúteos']]
    ]
  },
  {
    title: 'Contanos cómo entrenás',
    description: 'Podés empezar con poco volumen y ajustarlo cuando ganés confianza.',
    fields: [
      ['level', 'Experiencia con rutinas de fuerza', ['Estoy empezando', 'Estoy retomando', 'Ya entreno con regularidad']],
      ['effort', '¿Cómo preferís que se sientan tus primeras sesiones?', ['Suaves', 'Moderadas', 'Exigentes']],
      ['structure', '¿Cómo preferís repartir tus ejercicios?', ['Según mis días', 'Cuerpo completo', 'Separar tren superior e inferior']]
    ]
  },
  {
    title: 'Hagamos espacio en tu semana',
    description: 'El tiempo disponible y el equipo determinan qué ejercicios aparecen en tu plan.',
    fields: [
      ['days', 'Días de fuerza por semana', ['1', '2', '3', '4', '5']],
      ['minutes', 'Tiempo aproximado por sesión', ['20 min', '35 min', '50 min', '65 min']],
      ['equipment', '¿Qué equipo tenés a mano?', ['Gimnasio completo', 'Máquinas y poleas', 'Solo mancuernas', 'Solo peso corporal']]
    ]
  },
  {
    title: 'Ajustá el plan a vos',
    description: 'Elegí un descanso inicial y los movimientos que querés omitir del plan.',
    fields: [
      ['avoid', '¿Querés omitir algún movimiento?', ['Ninguno', 'Empujes sobre la cabeza', 'Sentadillas y zancadas', 'Peso muerto y bisagra de cadera']],
      ['rest', 'Descanso entre series', ['60 segundos', '90 segundos', '120 segundos', '180 segundos']],
      ['mode', 'Apariencia inicial', ['Según el iPhone', 'Claro', 'Oscuro']]
    ]
  }
];

const DEFAULT_PROFILE = {
  goal: 'Crear constancia',
  expectation: 'Mi rutina del día',
  focus: 'Cuerpo completo',
  level: 'Estoy empezando',
  effort: 'Moderadas',
  structure: 'Según mis días',
  days: '3',
  minutes: '35 min',
  equipment: 'Gimnasio completo',
  avoid: 'Ninguno',
  rest: '90 segundos',
  mode: 'Según el iPhone'
};

const EXERCISE_POOLS = {
  'Gimnasio completo': {
    push: ['Press plano con mancuernas', 'Press inclinado con mancuernas', 'Flexiones'],
    pull: ['Remo sentado en polea', 'Jalón al pecho', 'Remo con mancuerna'],
    legs: ['Sentadilla goblet', 'Prensa inclinada', 'Zancada hacia atrás'],
    hips: ['Peso muerto rumano', 'Hip thrust en máquina', 'Puente de glúteo'],
    shoulder: ['Press sentado con mancuernas', 'Elevación lateral con mancuernas'],
    core: ['Press Pallof', 'Plancha frontal', 'Dead bug']
  },
  'Máquinas y poleas': {
    push: ['Press de pecho en máquina', 'Press inclinado en máquina', 'Aperturas en máquina'],
    pull: ['Remo en máquina', 'Jalón al pecho', 'Remo unilateral en polea'],
    legs: ['Prensa horizontal', 'Prensa inclinada', 'Extensión de piernas'],
    hips: ['Hip thrust en máquina', 'Curl femoral sentado', 'Patada de glúteo en polea'],
    shoulder: ['Press de hombro en máquina', 'Elevación lateral en máquina'],
    core: ['Press Pallof', 'Crunch en máquina', 'Plancha frontal']
  },
  'Solo mancuernas': {
    push: ['Flexiones', 'Flexiones inclinadas'],
    pull: ['Remo con mancuerna', 'Pájaros con mancuernas'],
    legs: ['Sentadilla goblet', 'Zancada hacia atrás', 'Sentadilla búlgara'],
    hips: ['Peso muerto rumano', 'Peso muerto rumano unilateral', 'Puente de glúteo'],
    shoulder: ['Elevación lateral con mancuernas', 'Curl martillo'],
    core: ['Plancha frontal', 'Dead bug', 'Caminata unilateral']
  },
  'Solo peso corporal': {
    push: ['Flexiones', 'Flexiones inclinadas'],
    pull: ['Bird dog', 'Plancha lateral'],
    legs: ['Zancada hacia atrás', 'Sentadilla a cajón', 'Elevación de talón de pie'],
    hips: ['Puente de glúteo', 'Bird dog'],
    shoulder: [],
    core: ['Dead bug', 'Plancha frontal', 'Crunch inverso']
  }
};

function choicesForProfile(value) {
  const result = {};
  for (const { fields } of PROFILE_STEPS) {
    for (const [key, , values] of fields) {
      result[key] = values.includes(value?.[key]) ? value[key] : DEFAULT_PROFILE[key];
    }
  }
  return result;
}

function movementAllowed(name, preference) {
  if (preference === 'Empujes sobre la cabeza') return !/militar|Arnold|landmine|Press sentado|Press de hombro|sobre cabeza/i.test(name);
  if (preference === 'Sentadillas y zancadas') return !/sentadilla|zancada|prensa|subida al banco/i.test(name);
  if (preference === 'Peso muerto y bisagra de cadera') return !/peso muerto|extensión lumbar|remo pendlay|remo con barra|remo en t/i.test(name);
  return true;
}

function personalizedPlans(profile) {
  const minutes = parseInt(profile.minutes, 10);
  const days = Number(profile.days);
  const pool = EXERCISE_POOLS[profile.equipment];
  const experience = profile.level === 'Ya entreno con regularidad';
  const isStrength = profile.goal === 'Ganar fuerza';
  const reps = isStrength && experience ? 6 : profile.goal === 'Ganar músculo' ? 10 : 8;
  const sets = profile.effort === 'Suaves' || minutes === 20 ? 2
    : profile.effort === 'Exigentes' && experience && minutes >= 50 ? 4
    : profile.level === 'Estoy empezando' ? 2 : 3;
  const maxItems = minutes === 20 ? 3 : minutes === 35 ? 4 : minutes === 50 ? 5 : 6;
  const split = days > 1 && (profile.structure === 'Separar tren superior e inferior' ||
    (profile.structure === 'Según mis días' && days >= 4));
  const full = profile.focus === 'Piernas y glúteos'
    ? ['legs', 'hips', 'push', 'pull', 'core', 'legs']
    : profile.focus === 'Tren superior'
      ? ['push', 'pull', 'legs', 'shoulder', 'hips', 'core']
      : ['legs', 'push', 'pull', 'hips', 'core', 'shoulder'];

  return Array.from({ length: days }, (_, index) => {
    const upper = (index % 2 === 0) !== (profile.focus === 'Piernas y glúteos');
    const slots = split ? upper
      ? ['push', 'pull', 'shoulder', 'pull', 'core', 'push']
      : ['legs', 'hips', 'legs', 'core', 'hips', 'core']
      : full;
    const exercises = [];
    for (const slot of [...slots, 'core', 'push', 'legs', 'hips', 'pull']) {
      const candidates = pool[slot].filter(name => movementAllowed(name, profile.avoid) && !exercises.includes(name));
      if (candidates.length) exercises.push(candidates[index % candidates.length]);
      if (exercises.length === maxItems) break;
    }
    return [`Día ${index + 1} · ${split ? (upper ? 'Tren superior' : 'Tren inferior') : 'Cuerpo completo'}`, exercises, { sets, reps, minutes }];
  });
}

function equipmentChoices(profile) {
  return profile && profile.equipment !== 'Gimnasio completo'
    ? new Set(Object.values(EXERCISE_POOLS[profile.equipment]).flat().filter(name => movementAllowed(name, profile.avoid)))
    : null;
}
