// CSV utils con soporte UTF-8 (tildes y ñ)
// Formato esperado: Número,Apellidos,Nombres

export type CSVStudentRow = {
  numero: number;
  apellidos: string;
  nombres: string;
};

export const PLANTILLA_CSV =
  'Número,Apellidos,Nombres\n' +
  '1,Pérez García,María Fernanda\n' +
  '2,Rodríguez Núñez,Juan José\n' +
  '3,Muñoz Sánchez,Andrés Felipe\n';

// Parser básico que soporta comillas y comas dentro de campos
function parseCSVLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQ && line[i + 1] === '"') { cur += '"'; i++; }
      else inQ = !inQ;
    } else if (ch === ',' && !inQ) {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out.map(s => s.trim());
}

export function parseStudentsCSV(text: string): { rows: CSVStudentRow[]; errors: string[] } {
  // Remover BOM si existe
  if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
  const lines = text.split(/\r?\n/).filter(l => l.trim().length > 0);
  const errors: string[] = [];
  const rows: CSVStudentRow[] = [];
  if (lines.length === 0) return { rows, errors: ['Archivo vacío'] };

  // Detectar y saltar cabecera (si la primera fila contiene "número" o "numero" o "apellido")
  const firstNorm = lines[0].toLowerCase();
  const startIdx = /n[uú]mero|apellido|nombre/.test(firstNorm) ? 1 : 0;

  for (let i = startIdx; i < lines.length; i++) {
    const cells = parseCSVLine(lines[i]);
    if (cells.length < 3) { errors.push(`Fila ${i + 1}: faltan columnas`); continue; }
    const numero = parseInt(cells[0], 10);
    const apellidos = cells[1] || '';
    const nombres = cells[2] || '';
    if (!apellidos && !nombres) { errors.push(`Fila ${i + 1}: nombre vacío`); continue; }
    rows.push({
      numero: isNaN(numero) ? rows.length + 1 : numero,
      apellidos,
      nombres,
    });
  }
  return { rows, errors };
}

export function studentsToCSV(students: { numeroLista: number; nombre: string }[]): string {
  const head = 'Número,Apellidos,Nombres\n';
  const body = students
    .slice()
    .sort((a, b) => a.numeroLista - b.numeroLista)
    .map(s => {
      // Intentar separar apellidos y nombres por la primera coma o asumir todo como nombres
      const parts = s.nombre.split(',').map(p => p.trim());
      const apellidos = parts.length > 1 ? parts[0] : '';
      const nombres = parts.length > 1 ? parts.slice(1).join(' ') : s.nombre;
      const esc = (v: string) => /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
      return `${s.numeroLista},${esc(apellidos)},${esc(nombres)}`;
    })
    .join('\n');
  return head + body + '\n';
}
