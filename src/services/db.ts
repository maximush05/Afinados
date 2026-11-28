// Adaptador de almacenamiento. HOY: localStorage. MAÑANA: Supabase con la misma interfaz.
// Los componentes nunca importan este archivo: usan los servicios de dominio.

const PREFIX = 'afinados:v1:';

export interface Table<T extends { id: string }> {
  list(): Promise<T[]>;
  get(id: string): Promise<T | undefined>;
  upsert(item: T): Promise<T>;
  remove(id: string): Promise<void>;
  replaceAll(items: T[]): Promise<void>;
}

function readJSON<V>(key: string, fallback: V): V {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as V) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key: string, value: unknown) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch (e) {
    console.warn('[Afinados] No se pudo guardar en localStorage', e);
  }
}

export function localTable<T extends { id: string }>(name: string): Table<T> {
  const all = () => readJSON<T[]>(name, []);
  return {
    async list() {
      return all();
    },
    async get(id) {
      return all().find((x) => x.id === id);
    },
    async upsert(item) {
      const items = all();
      const i = items.findIndex((x) => x.id === item.id);
      if (i >= 0) items[i] = item;
      else items.push(item);
      writeJSON(name, items);
      return item;
    },
    async remove(id) {
      writeJSON(
        name,
        all().filter((x) => x.id !== id),
      );
    },
    async replaceAll(items) {
      writeJSON(name, items);
    },
  };
}

export const kv = {
  async get<V>(key: string, fallback: V): Promise<V> {
    return readJSON(key, fallback);
  },
  async set(key: string, value: unknown) {
    writeJSON(key, value);
  },
  async clearAll() {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(PREFIX))
      .forEach((k) => localStorage.removeItem(k));
  },
};

// Para migrar: exportar aquí `supabaseTable` en lugar de `localTable`.
export const table = localTable;
