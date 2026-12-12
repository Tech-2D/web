export const adminPanelPath = 'central-detwo-7m4'

// Paths are relative to the panel and also used to generate the static Pages entries.
export const adminSectionPaths = {
  activities: 'agenda/atividades',
  recurrences: 'agenda/atividades-recorrentes',
  notices: 'agenda/avisos',
  suggestions: 'agenda/sugestoes',
  recovery: 'agenda/recuperacao',
  schedules: 'professores/horarios',
  scheduleImport: 'professores/importar-horarios',
  teachersAvailability: 'professores/disponibilidade',
  representatives: 'turmas-e-acessos/representantes',
  administrators: 'turmas-e-acessos/administradores',
  classLinks: 'turmas-e-acessos/trocas-de-turma',
  classes: 'turmas-e-acessos/novas-turmas',
  users: 'turmas-e-acessos/usuarios',
  updates: 'portal/atualizacoes',
  feedback: 'portal/feedback',
  access: 'portal/estatisticas-de-acesso',
  assistant: 'portal/assistente',
  retention: 'manutencao/atividades-antigas',
  agendaClosure: 'manutencao/fechamento',
  storage: 'manutencao/arquivos',
  yearReset: 'manutencao/virada-de-ano',
} as const

export type AdminTabId = keyof typeof adminSectionPaths
