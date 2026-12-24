export type Point = [number, number] // fractions of the picture, 0 to 1
export type Part = { name: string; text: string; start: number; end: number; pts: Point[] }
export type Drawing = { id: string; title: string; by: string; width: number; height: number; picture: Blob; voice: Blob; parts: Part[]; made: number }

const open = () => new Promise<IDBDatabase>((ok, no) => {
  const r = indexedDB.open('tada', 1)
  r.onupgradeneeded = () => r.result.createObjectStore('drawings', { keyPath: 'id' })
  r.onsuccess = () => ok(r.result)
  r.onerror = () => no(r.error)
})
async function run<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  return new Promise((ok, no) => {
    const t = db.transaction('drawings', mode), r = f(t.objectStore('drawings'))
    t.oncomplete = () => { db.close(); ok(r.result) }
    t.onerror = t.onabort = () => { db.close(); no(t.error) }
  })
}
export const save = (d: Drawing) => run('readwrite', s => s.put(d))
export const load = (id: string) => run<Drawing | undefined>('readonly', s => s.get(id))
export const remove = (id: string) => run('readwrite', s => s.delete(id))
export const all = async () => (await run<Drawing[]>('readonly', s => s.getAll())).sort((a, b) => b.made - a.made)
