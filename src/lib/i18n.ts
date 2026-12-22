import { create } from 'zustand'

type Locale = 'en' | 'es' | 'fr' | 'de' | 'hi'

const translations: Record<Locale, Record<string, string>> = {
  en: {
    'nav.dashboard': 'Dashboard',
    'nav.events': 'Events',
    'nav.operations': 'Operations',
    'nav.tasks': 'Tasks',
    'nav.calendar': 'Calendar',
    'nav.inbox': 'Inbox',
    'nav.docs': 'Docs',
    'nav.hrms': 'HRMS',
    'nav.lms': 'LMS',
    'nav.reports': 'Reports',
    'nav.settings': 'Settings',
    'nav.support': 'Support',
    'common.save': 'Save',
    'common.cancel': 'Cancel',
    'common.delete': 'Delete',
    'common.edit': 'Edit',
    'common.create': 'Create',
    'common.search': 'Search…',
    'common.loading': 'Loading…',
    'common.noResults': 'No results found',
    'common.confirm': 'Are you sure?',
    'common.success': 'Success',
    'common.error': 'Something went wrong',
    'task.title': 'Title',
    'task.status': 'Status',
    'task.priority': 'Priority',
    'task.assignee': 'Assignee',
    'task.deadline': 'Deadline',
    'task.pending': 'Pending',
    'task.inProgress': 'In Progress',
    'task.completed': 'Completed',
    'task.blocked': 'Blocked',
    'task.overdue': 'Overdue',
  },
  es: {
    'nav.dashboard': 'Panel',
    'nav.events': 'Eventos',
    'nav.operations': 'Operaciones',
    'nav.tasks': 'Tareas',
    'nav.calendar': 'Calendario',
    'nav.inbox': 'Bandeja',
    'nav.docs': 'Documentos',
    'nav.hrms': 'RRHH',
    'nav.lms': 'Formación',
    'nav.reports': 'Informes',
    'nav.settings': 'Ajustes',
    'nav.support': 'Soporte',
    'common.save': 'Guardar',
    'common.cancel': 'Cancelar',
    'common.delete': 'Eliminar',
    'common.edit': 'Editar',
    'common.create': 'Crear',
    'common.search': 'Buscar…',
    'common.loading': 'Cargando…',
    'common.noResults': 'Sin resultados',
    'common.confirm': '¿Estás seguro?',
    'common.success': 'Éxito',
    'common.error': 'Algo salió mal',
    'task.title': 'Título',
    'task.status': 'Estado',
    'task.priority': 'Prioridad',
    'task.assignee': 'Asignado',
    'task.deadline': 'Fecha límite',
    'task.pending': 'Pendiente',
    'task.inProgress': 'En progreso',
    'task.completed': 'Completada',
    'task.blocked': 'Bloqueada',
    'task.overdue': 'Vencida',
  },
  fr: {
    'nav.dashboard': 'Tableau de bord',
    'nav.events': 'Événements',
    'nav.tasks': 'Tâches',
    'common.save': 'Enregistrer',
    'common.cancel': 'Annuler',
    'common.delete': 'Supprimer',
    'common.search': 'Rechercher…',
    'common.loading': 'Chargement…',
  },
  de: {
    'nav.dashboard': 'Dashboard',
    'nav.events': 'Veranstaltungen',
    'nav.tasks': 'Aufgaben',
    'common.save': 'Speichern',
    'common.cancel': 'Abbrechen',
    'common.delete': 'Löschen',
    'common.search': 'Suchen…',
    'common.loading': 'Laden…',
  },
  hi: {
    'nav.dashboard': 'डैशबोर्ड',
    'nav.events': 'कार्यक्रम',
    'nav.tasks': 'कार्य',
    'common.save': 'सहेजें',
    'common.cancel': 'रद्द करें',
    'common.delete': 'हटाएं',
    'common.search': 'खोजें…',
    'common.loading': 'लोड हो रहा है…',
  },
}

interface I18nState {
  locale: Locale
  setLocale: (locale: Locale) => void
}

export const useI18nStore = create<I18nState>((set) => ({
  locale: (localStorage.getItem('locale') as Locale) || 'en',
  setLocale: (locale) => {
    localStorage.setItem('locale', locale)
    set({ locale })
  },
}))

export function t(key: string): string {
  const locale = useI18nStore.getState().locale
  return translations[locale]?.[key] ?? translations.en[key] ?? key
}

export function useT() {
  const locale = useI18nStore((s) => s.locale)
  return (key: string): string =>
    translations[locale]?.[key] ?? translations.en[key] ?? key
}

export const AVAILABLE_LOCALES: { value: Locale; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Español' },
  { value: 'fr', label: 'Français' },
  { value: 'de', label: 'Deutsch' },
  { value: 'hi', label: 'हिन्दी' },
]
