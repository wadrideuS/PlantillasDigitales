import { formats, type StoredAttachment, type Template } from './catalog'

export const acceptFormats = formats.map(format => '.' + format.toLowerCase()).join(',')
export const maxAttachmentSize = 20 * 1024 * 1024

export const detectFormat = (file: File) => formats.find(format => file.name.toLowerCase().endsWith('.' + format.toLowerCase()))

function openDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('uleam-attachments', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('documents')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function transactDocuments<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T> | undefined) {
  const db = await openDatabase()
  try {
    return await new Promise<T | undefined>((resolve, reject) => {
      const transaction = db.transaction('documents', mode)
      const request = run(transaction.objectStore('documents'))
      transaction.oncomplete = () => resolve(request?.result)
      transaction.onabort = () => reject(transaction.error)
    })
  } finally { db.close() }
}

export async function storeAttachment(file: File): Promise<StoredAttachment> {
  const key = crypto.randomUUID()
  await transactDocuments('readwrite', store => store.add(file, key))
  return { key, name: file.name }
}

export function readAttachment(key: string): Promise<Blob | undefined> {
  return transactDocuments('readonly', store => store.get(key))
}

export function removeAttachments(item: Template) {
  return transactDocuments('readwrite', store => {
    for (const version of item.history) {
      if (version.attachment) store.delete(version.attachment.key)
    }
    return undefined
  })
}

const samples: Record<string, [string, number]> = {
  'ACA-001': ['silabo.docx', 3],
  'ADM-002': ['oficio.docx', 2],
  'ACA-003': ['rubrica.xlsx', 2],
  'VIN-004': ['informe.pdf', 1],
  'ADM-005': ['acta.docx', 1],
  'ACA-006': ['planificacion.xlsx', 1],
}

export function exampleFile(item: Template, version: number) {
  const sample = samples[item.id]
  return sample && version <= sample[1] ? sample[0] : undefined
}
