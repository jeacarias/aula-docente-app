# Aula Docente

**App móvil gratuita y de código abierto para docentes de básica secundaria en Colombia.**
Organiza cursos, asistencia, reportes, reuniones, tareas y evidencias de clase desde el celular, con los datos guardados en el propio dispositivo.

> *English summary:* Aula Docente is a free, open-source mobile app (React Native + Expo) for public-school teachers in Colombia. It handles class rosters, attendance, per-student reports (PDF/CSV), meeting notes, tasks, photo evidence and an optional AI teaching assistant. Data stays on the device (AsyncStorage) with JSON backups — built for teachers with limited connectivity and no institutional software.

Creada por **Jesús Emilio Arias Cruz**, docente de matemáticas del Colegio Carlos Albán Holguín IED (Bosa, Bogotá), a partir de las necesidades reales de un docente con cinco cursos y más de 130 estudiantes.

---

## ¿Para qué sirve?

| Módulo | Qué hace |
|---|---|
| **Cursos y estudiantes** | Crear cursos, agregar estudiantes, importar/exportar listas en CSV (UTF-8, con tildes y ñ) con plantilla descargable. |
| **Asistencia** | Pase de lista con 6 estados, marcado masivo ("Marcar todos como…") y corrección individual. |
| **Reportes** | Totales por curso y reporte individual por estudiante: porcentaje de asistencia, desglose y detalle por fecha. Exporta a PDF o CSV/Excel y se comparte por WhatsApp, correo o Drive. |
| **Clases** | Registro de clases por materia con asistente IA contextual. |
| **Calendario** | Vista mensual de clases, eventos y reuniones, con recordatorios. |
| **Reuniones** | Apuntes escritos o por voz y generación de tareas. |
| **Tareas** | Panel unificado con filtros y recordatorios locales. |
| **Evidencias** | Fotos con la cámara convertidas a PDF con nombre `[Curso] [Tema] [AAAA-MM-DD] [HH:MM].pdf`. |
| **Asistente IA** *(opcional)* | Chat y sugerencias pedagógicas. Requiere el backend y una clave de API propia. |
| **Copias de seguridad** | Exportar, actualizar y restaurar todos los datos en un archivo `.json`. |

## Principios de diseño

- **Datos locales:** la información de los estudiantes no sale del celular salvo que el docente la exporte.
- **Funciona sin conexión:** todo, excepto el asistente IA, opera sin internet.
- **Sin cuentas ni suscripciones:** una sola persona, un solo dispositivo.
- **Accesible:** íconos Unicode sin fuentes externas, entrada por voz y navegación inferior de 5 pestañas.

## Estructura

```
frontend/   App Expo (React Native + TypeScript, expo-router)
  app/        Pantallas (tabs, curso, asistencia, reportes, cámara, ajustes)
  src/        Componentes, tema y utilidades (almacenamiento, CSV, archivos, voz, notificaciones)
backend/    API FastAPI opcional para el asistente IA (/api/ai/suggest, /api/ai/chat)
memory/     PRD.md — documento de requisitos
tests/      Pruebas
```

## Instalación

### App (frontend)

Requisitos: Node.js 18+ y la app **Expo Go** en el celular.

```bash
cd frontend
npm install
npx expo start
```

Escanea el código QR con Expo Go. Las notificaciones y el reconocimiento de voz nativos requieren un *development build* (`npx expo run:android`).

### Asistente IA (backend, opcional)

Requisitos: Python 3.11+.

```bash
cd backend
pip install -r requirements.txt
export EMERGENT_LLM_KEY="tu_clave"     # no subas nunca tu clave al repositorio
uvicorn server:app --reload --port 8001
```

## Privacidad

La app maneja datos de menores de edad. Por eso:

- No incluyas listas reales de estudiantes, copias `.json` ni archivos `.env` en el repositorio.
- Comparte reportes solo por canales institucionales autorizados.
- Usa datos ficticios para pruebas y capturas de pantalla.

## Contribuir

Se reciben sugerencias de otros docentes y desarrolladores. Abre un *issue* para reportar errores o proponer funciones (por ejemplo, calificaciones por periodo o el formato de boletín de tu institución) o envía un *pull request*.

## Historial

La primera versión (mayo–junio de 2026) se prototipó con la plataforma de desarrollo asistido por IA Emergent; por eso los primeros commits son automáticos. El mantenimiento y la evolución del proyecto están a cargo del autor.

## Licencia

[MIT](LICENSE) © 2026 Jesús Emilio Arias Cruz
