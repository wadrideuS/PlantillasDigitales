export const states = ['Borrador', 'En revisión', 'Aprobado', 'Rechazado', 'Publicado', 'Obsoleto'] as const
export type Status = typeof states[number]
export const formats = ['DOCX', 'PPTX', 'XLSX', 'PDF', 'AI'] as const
export const documentTypes = ['Oficios', 'Memorandos', 'Informes técnicos', 'Presentaciones', 'Certificados', 'Actas', 'Identidad gráfica', 'Sílabos', 'Rúbricas', 'Planificación'] as const
export const unitGroups = ['Académicas', 'Administrativas'] as const
export type StoredAttachment = { key: string; name: string }

const academicUnits = new Set(['Facultad de Ciencias Informáticas', 'Dirección de Vinculación'])
const administrativeUnits = new Set(['Secretaría General'])

export function unitGroup(unit: string) {
  if (academicUnits.has(unit)) return 'Académicas'
  if (administrativeUnits.has(unit)) return 'Administrativas'
  return 'Sin clasificar'
}

export type Template = {
  id: string
  name: string
  unit: string
  category: string
  format: typeof formats[number]
  status: Status
  tags: string[]
  history: { version: number; date: string; author: string; reason: string; attachment?: StoredAttachment }[]
}

export const initialCatalog: Template[] = [
  ['ACA-001', 'Sílabo de asignatura', 'Facultad de Ciencias Informáticas', 'Sílabos', 'DOCX', 'Publicado', 'docencia', 3, '2026-11-25'],
  ['ADM-002', 'Oficio institucional', 'Secretaría General', 'Oficios', 'DOCX', 'Publicado', 'correspondencia', 2, '2026-11-21'],
  ['ACA-003', 'Rúbrica de evaluación', 'Facultad de Ciencias Informáticas', 'Rúbricas', 'XLSX', 'En revisión', 'evaluación', 2, '2026-11-19'],
  ['VIN-004', 'Informe de vinculación', 'Dirección de Vinculación', 'Informes técnicos', 'PDF', 'Publicado', 'informes', 1, '2026-11-15'],
  ['ADM-005', 'Acta de reunión', 'Secretaría General', 'Actas', 'DOCX', 'Borrador', 'actas', 1, '2026-11-12'],
  ['ACA-006', 'Planificación de actividades', 'Facultad de Ciencias Informáticas', 'Planificación', 'XLSX', 'Obsoleto', 'planificación', 1, '2026-10-30'],
].map(([id, name, unit, category, format, status, tag, version, date]) => ({
  id: String(id), name: String(name), unit: String(unit), category: String(category),
  format: format as Template['format'], status: status as Status, tags: [String(tag)],
  history: Array.from({ length: Number(version) }, (_, index) => ({
    version: Number(version) - index,
    date: index ? String(date).slice(0, 7) + '-01' : String(date),
    author: 'Equipo de demostración',
    reason: Number(version) - index === 1 ? 'Registro inicial' : 'Actualización del formato',
  })),
}))

export function migrateCatalog(records: Template[]) {
  return records.map(record => {
    if (!['Académica', 'Administrativa', 'Vinculación'].includes(record.category)) return record
    const example = initialCatalog.find(item => item.id === record.id)
    return example ? { ...record, category: example.category } : record
  })
}

const fold = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export function matchesSearch(item: Template, query: string) {
  const searchable = fold([item.id, item.name, item.unit, unitGroup(item.unit), item.category, item.format, '.' + item.format, ...item.tags].join(' '))
  return fold(query.trim()).split(/\s+/).every(word => searchable.includes(word))
}

export const transitions: Record<Status, Status[]> = {
  Borrador: ['En revisión'],
  'En revisión': ['Aprobado', 'Rechazado'],
  Aprobado: ['Publicado'],
  Rechazado: ['Borrador'],
  Publicado: ['Obsoleto'],
  Obsoleto: [],
}

export const latest = (item: Template) => item.history[0]
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guayaquil' }).format(new Date())
export const displayDate = (date: string) => new Intl.DateTimeFormat('es-EC', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
}).format(new Date(date + 'T00:00:00Z'))
