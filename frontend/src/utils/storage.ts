import AsyncStorage from '@react-native-async-storage/async-storage';

// ====== TYPES ======
export type Materia = {
  id: string;
  nombre: string;
  color: string;
  createdAt: string;
};

export type Clase = {
  id: string;
  materiaId: string;
  cursoId?: string;
  fecha: string; // ISO date
  tema: string;
  hastaDonde: string;
  pendientes: string;
  tareas: string[];
  fotos: string[]; // base64 or uri
  pdfs: { uri: string; nombre: string; fecha: string }[];
  createdAt: string;
};

export type Estudiante = {
  id: string;
  nombre: string;
  numeroLista: number;
};

export type Curso = {
  id: string;
  nombre: string;
  estudiantes: Estudiante[];
  createdAt: string;
};

export type AsistenciaRegistro = {
  estudianteId: string;
  estados: string[]; // p.ej. ['presente'] o ['retardo','uniforme']
  observacion?: string;
};

export type Asistencia = {
  id: string;
  cursoId: string;
  fecha: string; // YYYY-MM-DD
  registros: AsistenciaRegistro[];
  createdAt: string;
};

export type Evento = {
  id: string;
  fecha: string; // YYYY-MM-DD
  hora?: string; // HH:MM
  tipo: 'reunion' | 'evento' | 'clase';
  titulo: string;
  descripcion?: string;
  apuntes?: string;
  createdAt: string;
};

export type Tarea = {
  id: string;
  descripcion: string;
  fechaLimite?: string; // YYYY-MM-DD
  completada: boolean;
  origen?: { tipo: 'clase' | 'reunion' | 'manual'; refId?: string; titulo?: string };
  createdAt: string;
};

// ====== KEYS ======
const KEYS = {
  materias: '@am_materias',
  clases: '@am_clases',
  cursos: '@am_cursos',
  asistencias: '@am_asistencias',
  eventos: '@am_eventos',
  tareas: '@am_tareas',
  lastBackup: '@am_last_backup',
};

export const backupMeta = {
  async getLast(): Promise<{ uri: string; name: string; ts: string } | null> {
    try {
      const v = await AsyncStorage.getItem(KEYS.lastBackup);
      return v ? JSON.parse(v) : null;
    } catch { return null; }
  },
  async setLast(info: { uri: string; name: string; ts: string }) {
    await AsyncStorage.setItem(KEYS.lastBackup, JSON.stringify(info));
  },
  async clear() {
    await AsyncStorage.removeItem(KEYS.lastBackup);
  },
};

// ====== GENERIC HELPERS ======
async function getAll<T>(key: string): Promise<T[]> {
  try {
    const v = await AsyncStorage.getItem(key);
    return v ? JSON.parse(v) : [];
  } catch {
    return [];
  }
}

async function saveAll<T>(key: string, items: T[]): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(items));
}

export function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}

// ====== MATERIAS ======
export const materiasStore = {
  list: () => getAll<Materia>(KEYS.materias),
  async add(nombre: string, color: string): Promise<Materia> {
    const items = await getAll<Materia>(KEYS.materias);
    const m: Materia = { id: uid(), nombre, color, createdAt: new Date().toISOString() };
    items.push(m);
    await saveAll(KEYS.materias, items);
    return m;
  },
  async update(id: string, data: Partial<Materia>) {
    const items = await getAll<Materia>(KEYS.materias);
    const idx = items.findIndex(i => i.id === id);
    if (idx >= 0) {
      items[idx] = { ...items[idx], ...data };
      await saveAll(KEYS.materias, items);
    }
  },
  async remove(id: string) {
    const items = (await getAll<Materia>(KEYS.materias)).filter(i => i.id !== id);
    await saveAll(KEYS.materias, items);
  },
};

// ====== CLASES ======
export const clasesStore = {
  list: () => getAll<Clase>(KEYS.clases),
  async byMateria(materiaId: string) {
    return (await getAll<Clase>(KEYS.clases))
      .filter(c => c.materiaId === materiaId)
      .sort((a, b) => b.fecha.localeCompare(a.fecha));
  },
  async byId(id: string) {
    return (await getAll<Clase>(KEYS.clases)).find(c => c.id === id) || null;
  },
  async add(data: Omit<Clase, 'id' | 'createdAt'>): Promise<Clase> {
    const items = await getAll<Clase>(KEYS.clases);
    const c: Clase = { ...data, id: uid(), createdAt: new Date().toISOString() };
    items.push(c);
    await saveAll(KEYS.clases, items);
    // Sincronizar tareas al panel
    if (c.tareas?.length) {
      for (const t of c.tareas) {
        await tareasStore.add({
          descripcion: t,
          completada: false,
          origen: { tipo: 'clase', refId: c.id, titulo: c.tema },
        });
      }
    }
    return c;
  },
  async update(id: string, data: Partial<Clase>) {
    const items = await getAll<Clase>(KEYS.clases);
    const idx = items.findIndex(i => i.id === id);
    if (idx >= 0) {
      items[idx] = { ...items[idx], ...data };
      await saveAll(KEYS.clases, items);
    }
  },
  async remove(id: string) {
    const items = (await getAll<Clase>(KEYS.clases)).filter(i => i.id !== id);
    await saveAll(KEYS.clases, items);
  },
};

// ====== CURSOS ======
export const cursosStore = {
  list: () => getAll<Curso>(KEYS.cursos),
  async byId(id: string) {
    return (await getAll<Curso>(KEYS.cursos)).find(c => c.id === id) || null;
  },
  async add(nombre: string): Promise<Curso> {
    const items = await getAll<Curso>(KEYS.cursos);
    const c: Curso = { id: uid(), nombre, estudiantes: [], createdAt: new Date().toISOString() };
    items.push(c);
    await saveAll(KEYS.cursos, items);
    return c;
  },
  async update(id: string, data: Partial<Curso>) {
    const items = await getAll<Curso>(KEYS.cursos);
    const idx = items.findIndex(i => i.id === id);
    if (idx >= 0) {
      items[idx] = { ...items[idx], ...data };
      await saveAll(KEYS.cursos, items);
    }
  },
  async remove(id: string) {
    const items = (await getAll<Curso>(KEYS.cursos)).filter(i => i.id !== id);
    await saveAll(KEYS.cursos, items);
  },
  async addEstudiante(cursoId: string, nombre: string, numeroLista: number) {
    const c = await cursosStore.byId(cursoId);
    if (!c) return;
    c.estudiantes.push({ id: uid(), nombre, numeroLista });
    c.estudiantes.sort((a, b) => a.numeroLista - b.numeroLista);
    await cursosStore.update(cursoId, { estudiantes: c.estudiantes });
  },
  async removeEstudiante(cursoId: string, estudianteId: string) {
    const c = await cursosStore.byId(cursoId);
    if (!c) return;
    c.estudiantes = c.estudiantes.filter(e => e.id !== estudianteId);
    await cursosStore.update(cursoId, { estudiantes: c.estudiantes });
  },
};

// ====== ASISTENCIAS ======
export const asistenciasStore = {
  list: () => getAll<Asistencia>(KEYS.asistencias),
  async byCurso(cursoId: string) {
    return (await getAll<Asistencia>(KEYS.asistencias))
      .filter(a => a.cursoId === cursoId)
      .sort((a, b) => b.fecha.localeCompare(a.fecha));
  },
  async byCursoFecha(cursoId: string, fecha: string) {
    return (await getAll<Asistencia>(KEYS.asistencias)).find(a => a.cursoId === cursoId && a.fecha === fecha) || null;
  },
  async upsert(cursoId: string, fecha: string, registros: AsistenciaRegistro[]) {
    const items = await getAll<Asistencia>(KEYS.asistencias);
    const idx = items.findIndex(a => a.cursoId === cursoId && a.fecha === fecha);
    if (idx >= 0) {
      items[idx] = { ...items[idx], registros };
    } else {
      items.push({ id: uid(), cursoId, fecha, registros, createdAt: new Date().toISOString() });
    }
    await saveAll(KEYS.asistencias, items);
  },
  async remove(id: string) {
    const items = (await getAll<Asistencia>(KEYS.asistencias)).filter(i => i.id !== id);
    await saveAll(KEYS.asistencias, items);
  },
};

// ====== EVENTOS ======
export const eventosStore = {
  list: () => getAll<Evento>(KEYS.eventos),
  async byId(id: string) {
    return (await getAll<Evento>(KEYS.eventos)).find(e => e.id === id) || null;
  },
  async byFecha(fecha: string) {
    return (await getAll<Evento>(KEYS.eventos)).filter(e => e.fecha === fecha);
  },
  async add(data: Omit<Evento, 'id' | 'createdAt'>): Promise<Evento> {
    const items = await getAll<Evento>(KEYS.eventos);
    const e: Evento = { ...data, id: uid(), createdAt: new Date().toISOString() };
    items.push(e);
    await saveAll(KEYS.eventos, items);
    return e;
  },
  async update(id: string, data: Partial<Evento>) {
    const items = await getAll<Evento>(KEYS.eventos);
    const idx = items.findIndex(i => i.id === id);
    if (idx >= 0) {
      items[idx] = { ...items[idx], ...data };
      await saveAll(KEYS.eventos, items);
    }
  },
  async remove(id: string) {
    const items = (await getAll<Evento>(KEYS.eventos)).filter(i => i.id !== id);
    await saveAll(KEYS.eventos, items);
  },
};

// ====== TAREAS ======
export const tareasStore = {
  list: () => getAll<Tarea>(KEYS.tareas),
  async add(data: Omit<Tarea, 'id' | 'createdAt'>): Promise<Tarea> {
    const items = await getAll<Tarea>(KEYS.tareas);
    const t: Tarea = { ...data, id: uid(), createdAt: new Date().toISOString() };
    items.push(t);
    await saveAll(KEYS.tareas, items);
    return t;
  },
  async toggle(id: string) {
    const items = await getAll<Tarea>(KEYS.tareas);
    const idx = items.findIndex(i => i.id === id);
    if (idx >= 0) {
      items[idx].completada = !items[idx].completada;
      await saveAll(KEYS.tareas, items);
    }
  },
  async update(id: string, data: Partial<Tarea>) {
    const items = await getAll<Tarea>(KEYS.tareas);
    const idx = items.findIndex(i => i.id === id);
    if (idx >= 0) {
      items[idx] = { ...items[idx], ...data };
      await saveAll(KEYS.tareas, items);
    }
  },
  async remove(id: string) {
    const items = (await getAll<Tarea>(KEYS.tareas)).filter(i => i.id !== id);
    await saveAll(KEYS.tareas, items);
  },
};

// ====== EXPORT / IMPORT ======
export async function exportAllData(): Promise<string> {
  const data = {
    version: 1,
    exportedAt: new Date().toISOString(),
    materias: await materiasStore.list(),
    clases: await clasesStore.list(),
    cursos: await cursosStore.list(),
    asistencias: await asistenciasStore.list(),
    eventos: await eventosStore.list(),
    tareas: await tareasStore.list(),
  };
  return JSON.stringify(data, null, 2);
}

export async function importAllData(json: string): Promise<void> {
  const data = JSON.parse(json);
  if (data.materias) await saveAll(KEYS.materias, data.materias);
  if (data.clases) await saveAll(KEYS.clases, data.clases);
  if (data.cursos) await saveAll(KEYS.cursos, data.cursos);
  if (data.asistencias) await saveAll(KEYS.asistencias, data.asistencias);
  if (data.eventos) await saveAll(KEYS.eventos, data.eventos);
  if (data.tareas) await saveAll(KEYS.tareas, data.tareas);
}

export async function clearAllData(): Promise<void> {
  await AsyncStorage.multiRemove(Object.values(KEYS));
}
