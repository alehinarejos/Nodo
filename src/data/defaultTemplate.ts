import { CategoryId, CategoryMeta, QuickPreset, TemplateItem } from '../types';

export const CATEGORIES: Record<CategoryId, CategoryMeta> = {
  workout: {
    id: 'workout',
    label: 'Entrenos',
    shortLabel: 'GYM / ENTRENO',
    unitSingular: 'sesión',
    unitPlural: 'sesiones',
    metricMode: 'count',
    color: '#FF6B35',
    bgSoft: 'rgba(255, 107, 53, 0.16)',
    borderSoft: 'rgba(255, 107, 53, 0.42)',
    textAccent: '#FF8C61',
    googleColorId: '6' // Tangerine
  },
  reading: {
    id: 'reading',
    label: 'Lectura',
    shortLabel: 'LECTURA',
    unitSingular: 'noche',
    unitPlural: 'sesiones',
    metricMode: 'count',
    color: '#A855F7',
    bgSoft: 'rgba(168, 85, 247, 0.17)',
    borderSoft: 'rgba(168, 85, 247, 0.45)',
    textAccent: '#C084FC',
    googleColorId: '3' // Grape
  },
  entertainment: {
    id: 'entertainment',
    label: 'Entretenimiento',
    shortLabel: 'OCIO',
    unitSingular: 'hora',
    unitPlural: 'horas',
    metricMode: 'hours',
    color: '#FACC15',
    bgSoft: 'rgba(250, 204, 21, 0.15)',
    borderSoft: 'rgba(250, 204, 21, 0.42)',
    textAccent: '#FDE047',
    googleColorId: '5' // Banana
  },
  tasks: {
    id: 'tasks',
    label: 'Tareas',
    shortLabel: 'RECORDATORIO',
    unitSingular: 'tarea',
    unitPlural: 'recordatorios',
    metricMode: 'count',
    color: '#30D158',
    bgSoft: 'rgba(48, 209, 88, 0.16)',
    borderSoft: 'rgba(48, 209, 88, 0.45)',
    textAccent: '#5CE07B',
    googleColorId: '10' // Basil
  },
  dev: {
    id: 'dev',
    label: 'Deep Work',
    shortLabel: 'DEV FOCUS',
    unitSingular: 'bloque',
    unitPlural: 'bloques',
    metricMode: 'hours',
    color: '#38BDF8',
    bgSoft: 'rgba(56, 189, 248, 0.15)',
    borderSoft: 'rgba(56, 189, 248, 0.40)',
    textAccent: '#7DD3FC',
    googleColorId: '7' // Peacock
  },
  gcal: {
    id: 'gcal',
    label: 'Agenda / Sync',
    shortLabel: 'AGENDA',
    unitSingular: 'evento',
    unitPlural: 'eventos',
    metricMode: 'count',
    color: '#FF375F',
    bgSoft: 'rgba(255, 55, 95, 0.16)',
    borderSoft: 'rgba(255, 55, 95, 0.45)',
    textAccent: '#FF6987',
    googleColorId: '11' // Tomato
  }
};

export const QUICK_PRESETS: QuickPreset[] = [
  {
    id: 'preset-workout',
    label: 'Entreno',
    category: 'workout',
    dotColor: '#FF6B35',
    variants: [
      { label: 'Fuerza Superior', title: 'Empuje · Pecho + Hombro', subtitle: 'Gym · Fuerza', durationMinutes: 90, defaultStart: '08:00' },
      { label: 'Tracción / Espalda', title: 'Espalda · Bíceps + Core', subtitle: 'Gym · Fuerza', durationMinutes: 90, defaultStart: '08:00' },
      { label: 'Pierna / FullBody', title: 'Pierna + Kettlebell', subtitle: 'Gym · Fuerza', durationMinutes: 90, defaultStart: '08:00' },
      { label: 'Running', title: 'Running Zona 2', subtitle: 'Cardio exterior · 8km', durationMinutes: 60, defaultStart: '09:30' },
      { label: 'Movilidad', title: 'Movilidad Lumbar & Cuello', subtitle: 'Pausa postural dev', durationMinutes: 20, defaultStart: '09:00' }
    ]
  },
  {
    id: 'preset-reading',
    label: 'Lectura',
    category: 'reading',
    dotColor: '#A855F7',
    variants: [
      { label: 'Lectura noche', title: 'Lectura antes de dormir', subtitle: 'Sin pantallas · 30 min', durationMinutes: 40, defaultStart: '22:30' },
      { label: 'Libro técnico', title: 'Lectura arquitectura / sistemas', subtitle: 'Designing Data-Intensive Apps', durationMinutes: 45, defaultStart: '19:00' },
      { label: 'Papers / Blogs', title: 'Engineering Blogs & RFCs', subtitle: 'Aprendizaje continuo', durationMinutes: 30, defaultStart: '13:30' }
    ]
  },
  {
    id: 'preset-entertainment',
    label: 'Entretenimiento',
    category: 'entertainment',
    dotColor: '#FACC15',
    variants: [
      { label: 'Gaming', title: 'Sesión Gaming', subtitle: 'Desconexión mental', durationMinutes: 120, defaultStart: '20:30' },
      { label: 'Serie / Película', title: 'Serie o Película', subtitle: 'Relax noche', durationMinutes: 90, defaultStart: '21:00' },
      { label: 'Plan Amigos', title: 'Cena / Plan social', subtitle: 'Tiempo libre', durationMinutes: 150, defaultStart: '20:30' },
      { label: 'Side Hobby', title: 'Música / YouTube / Relax', subtitle: 'Tiempo libre', durationMinutes: 60, defaultStart: '19:30' }
    ]
  },
  {
    id: 'preset-tasks',
    label: 'Recordatorio / Tarea',
    category: 'tasks',
    dotColor: '#30D158',
    variants: [
      { label: 'Recordatorio rápido', title: 'Revisar pendientes del día', subtitle: 'Inbox zero', durationMinutes: 30, defaultStart: '09:00', isReminderOnly: true },
      { label: 'Revisar PRs', title: 'Revisar PRs y desbloquear equipo', subtitle: 'GitHub / GitLab', durationMinutes: 30, defaultStart: '10:00' },
      { label: 'Deploy / Checks', title: 'Verificar deploy & métricas', subtitle: 'Producción', durationMinutes: 30, defaultStart: '16:30' },
      { label: 'Gestión personal', title: 'Recados / Trámites / Compras', subtitle: 'Vida personal', durationMinutes: 45, defaultStart: '18:00' }
    ]
  },
  {
    id: 'preset-dev',
    label: 'Deep Work Dev',
    category: 'dev',
    dotColor: '#38BDF8',
    variants: [
      { label: 'Deep Coding', title: 'Deep Work · Feature Principal', subtitle: 'Modo sin notificaciones', durationMinutes: 150, defaultStart: '10:00' },
      { label: 'Side Project', title: 'Side Project / Indie Hacking', subtitle: 'Construir producto propio', durationMinutes: 120, defaultStart: '17:30' },
      { label: 'Refactor & Tests', title: 'Deuda técnica & Tests', subtitle: 'Calidad de código', durationMinutes: 90, defaultStart: '15:00' }
    ]
  },
  {
    id: 'preset-gcal',
    label: 'Reunión / Agenda',
    category: 'gcal',
    dotColor: '#FF375F',
    variants: [
      { label: 'Daily Standup', title: 'Daily Sync Equipo', subtitle: '15m bloqueo y foco', durationMinutes: 30, defaultStart: '09:30' },
      { label: '1:1 / Planning', title: 'Sprint Planning / 1:1', subtitle: 'Google Meet', durationMinutes: 60, defaultStart: '12:00' },
      { label: 'Cita / Evento', title: 'Cita personal', subtitle: 'Agenda externa', durationMinutes: 60, defaultStart: '17:00' }
    ]
  }
];

/**
 * Plantilla base semanal realista pensada para un Desarrollador:
 * Equilibra Deep Work, Entrenos (4 sesiones + movilidad), Lectura diaria,
 * Entretenimiento sin culpa y Recordatorios clave de tareas.
 */
export const DEFAULT_DEV_TEMPLATE: TemplateItem[] = [
  // LUNES (0)
  {
    id: 'tpl-mon-1',
    title: 'Plan de semana & PRs urgentes',
    subtitle: 'Priorizar 3 objetivos clave',
    category: 'tasks',
    dayIndex: 0,
    startTime: '09:00',
    endTime: '09:30'
  },
  {
    id: 'tpl-mon-2',
    title: 'Daily & Weekly Sync',
    subtitle: 'Equipo ingeniería',
    category: 'gcal',
    dayIndex: 0,
    startTime: '09:30',
    endTime: '10:00'
  },
  {
    id: 'tpl-mon-3',
    title: 'Deep Work · Arquitectura & Código',
    subtitle: 'Sin Slack · Foco máximo',
    category: 'dev',
    dayIndex: 0,
    startTime: '10:00',
    endTime: '12:30'
  },
  {
    id: 'tpl-mon-4',
    title: 'Empuje · Pecho + Hombro + Core',
    subtitle: 'Gym Fuerza',
    category: 'workout',
    dayIndex: 0,
    startTime: '18:00',
    endTime: '19:30'
  },
  {
    id: 'tpl-mon-5',
    title: 'Lectura técnica / Ficción',
    subtitle: '30 min sin pantallas',
    category: 'reading',
    dayIndex: 0,
    startTime: '22:30',
    endTime: '23:10'
  },

  // MARTES (1)
  {
    id: 'tpl-tue-1',
    title: 'Movilidad Lumbar & Estiramientos',
    subtitle: 'Salud espalda dev',
    category: 'workout',
    dayIndex: 1,
    startTime: '08:45',
    endTime: '09:15'
  },
  {
    id: 'tpl-tue-2',
    title: 'Revisar PRs pendientes',
    subtitle: 'Code review mañana',
    category: 'tasks',
    dayIndex: 1,
    startTime: '09:30',
    endTime: '10:15'
  },
  {
    id: 'tpl-tue-3',
    title: 'Deep Work · Desarrollo Feature',
    subtitle: 'Bloque principal',
    category: 'dev',
    dayIndex: 1,
    startTime: '10:15',
    endTime: '13:00'
  },
  {
    id: 'tpl-tue-4',
    title: 'Gaming / Serie desconexión',
    subtitle: 'Recargar batería mental',
    category: 'entertainment',
    dayIndex: 1,
    startTime: '20:30',
    endTime: '22:00'
  },
  {
    id: 'tpl-tue-5',
    title: 'Lectura nocturna',
    subtitle: 'Hábito diario',
    category: 'reading',
    dayIndex: 1,
    startTime: '22:30',
    endTime: '23:10'
  },

  // MIÉRCOLES (2)
  {
    id: 'tpl-wed-1',
    title: 'Inbox Zero & Actualizar tickets',
    subtitle: 'Linear / Jira al día',
    category: 'tasks',
    dayIndex: 2,
    startTime: '09:00',
    endTime: '09:30'
  },
  {
    id: 'tpl-wed-2',
    title: 'Deep Work · Backend / UI',
    subtitle: 'Foco sin interrupciones',
    category: 'dev',
    dayIndex: 2,
    startTime: '10:00',
    endTime: '12:30'
  },
  {
    id: 'tpl-wed-3',
    title: 'Tracción · Espalda + Bíceps',
    subtitle: 'Gym Fuerza',
    category: 'workout',
    dayIndex: 2,
    startTime: '18:00',
    endTime: '19:30'
  },
  {
    id: 'tpl-wed-4',
    title: 'Lectura libro técnico',
    subtitle: 'System Design / Clean Arch',
    category: 'reading',
    dayIndex: 2,
    startTime: '22:15',
    endTime: '23:00'
  },

  // JUEVES (3)
  {
    id: 'tpl-thu-1',
    title: 'Preparar demo / Validar staging',
    subtitle: 'QA antes del viernes',
    category: 'tasks',
    dayIndex: 3,
    startTime: '09:15',
    endTime: '10:00'
  },
  {
    id: 'tpl-thu-2',
    title: 'Deep Work & Refactor',
    subtitle: 'Tests + Pulido',
    category: 'dev',
    dayIndex: 3,
    startTime: '10:00',
    endTime: '12:30'
  },
  {
    id: 'tpl-thu-3',
    title: 'Pierna & FullBody Kettlebell',
    subtitle: 'Gym Fuerza',
    category: 'workout',
    dayIndex: 3,
    startTime: '18:00',
    endTime: '19:30'
  },
  {
    id: 'tpl-thu-4',
    title: 'Serie / Podcast / Ocio',
    subtitle: 'Tarde-noche libre',
    category: 'entertainment',
    dayIndex: 3,
    startTime: '20:45',
    endTime: '22:15'
  },
  {
    id: 'tpl-thu-5',
    title: 'Lectura antes de dormir',
    subtitle: '30 min',
    category: 'reading',
    dayIndex: 3,
    startTime: '22:30',
    endTime: '23:10'
  },

  // VIERNES (4)
  {
    id: 'tpl-fri-1',
    title: 'Cierre semanal & Notas para el lunes',
    subtitle: 'Dejar contexto limpio',
    category: 'tasks',
    dayIndex: 4,
    startTime: '09:00',
    endTime: '09:45'
  },
  {
    id: 'tpl-fri-2',
    title: 'Side Project / Aprendizaje',
    subtitle: 'Explorar nuevas herramientas',
    category: 'dev',
    dayIndex: 4,
    startTime: '10:30',
    endTime: '13:00'
  },
  {
    id: 'tpl-fri-3',
    title: 'Cena / Plan amigos o Gaming',
    subtitle: 'Desconexión viernes',
    category: 'entertainment',
    dayIndex: 4,
    startTime: '20:30',
    endTime: '23:00'
  },

  // SÁBADO (5)
  {
    id: 'tpl-sat-1',
    title: 'Running Zona 2 al aire libre',
    subtitle: 'Cardio · 8 km',
    category: 'workout',
    dayIndex: 5,
    startTime: '10:00',
    endTime: '11:15'
  },
  {
    id: 'tpl-sat-2',
    title: 'Compras / Orden casa',
    subtitle: 'Recados fin de semana',
    category: 'tasks',
    dayIndex: 5,
    startTime: '12:00',
    endTime: '13:00'
  },
  {
    id: 'tpl-sat-3',
    title: 'Tarde de Cine / Gaming / Amigos',
    subtitle: 'Ocio fin de semana',
    category: 'entertainment',
    dayIndex: 5,
    startTime: '18:00',
    endTime: '20:30'
  },
  {
    id: 'tpl-sat-4',
    title: 'Lectura tranquila',
    subtitle: 'Ficción / Biografía',
    category: 'reading',
    dayIndex: 5,
    startTime: '22:30',
    endTime: '23:15'
  },

  // DOMINGO (6)
  {
    id: 'tpl-sun-1',
    title: 'Revisión semanal & Planificar lunes',
    subtitle: 'Sincronizar ALIFE OS con Google',
    category: 'tasks',
    dayIndex: 6,
    startTime: '18:30',
    endTime: '19:15'
  },
  {
    id: 'tpl-sun-2',
    title: 'Película / Relax domingo',
    subtitle: 'Recargar para la semana',
    category: 'entertainment',
    dayIndex: 6,
    startTime: '20:00',
    endTime: '22:00'
  },
  {
    id: 'tpl-sun-3',
    title: 'Lectura noche domingo',
    subtitle: 'Empezar la semana descansado',
    category: 'reading',
    dayIndex: 6,
    startTime: '22:15',
    endTime: '23:00'
  }
];
