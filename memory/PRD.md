# Aula Docente - PRD

## Visión
App móvil React Native Expo para docentes colombianos de básica secundaria. Single-user, datos locales (AsyncStorage), respaldo JSON con gestión completa, integración IA (Gemini 3 Flash vía Emergent LLM Key).

## Módulos implementados
1. **Gestión de Clases**: materias, registro de clase, asistente IA contextual.
2. **Calendario**: vista mensual, eventos/reuniones/clases con hora, notificación local (build nativo).
3. **Reuniones**: apuntes + voz, generación de tareas.
4. **Cursos**: crear cursos, gestión de estudiantes con confirmación al eliminar.
5. **Importación/Exportación CSV de estudiantes**: con plantilla descargable, codificación UTF-8 (tildes y ñ), opciones "Reemplazar todos" o "Agregar".
6. **Asistencia**: pase de lista con 6 estados multi-selección, **selección masiva** (Marcar todos como...), modificación individual posterior.
7. **Reporte del curso**: totales agregados y por estudiante.
8. **Reporte individual del estudiante** (al tocar un estudiante): porcentaje de asistencia, desglose por tipo, detalle por fecha, **export como PDF o CSV/Excel** con share nativo (WhatsApp, correo, Drive).
9. **Tareas**: panel unificado, filtros, recordatorios locales.
10. **Evidencias fotográficas**: cámara → PDF con formato `[Curso] [Tema] [YYYY-MM-DD] [HH:MM].pdf` + share nativo.
11. **Entrada por voz**: Web Speech API (web) + expo-speech-recognition (dev build).
12. **Asistente IA**: chat conversacional y sugerencias contextuales con Gemini 3 Flash.
13. **Configuración / Copia de seguridad**:
    - **Generar nueva copia**: exporta todo en `.json` con fecha/hora en el nombre y share nativo
    - **Actualizar copia existente**: sobrescribe el archivo de la última copia
    - **Restaurar desde copia**: selecciona `.json` y reemplaza todo el estado
    - **Borrar todos los datos** (zona de peligro)

## API Backend (FastAPI)
- `POST /api/ai/suggest` - sugerencias pedagógicas
- `POST /api/ai/chat` - chat libre

## Diseño
- Paleta: azul oscuro / blanco / acentos verde / amarillo
- Navegación inferior: 5 tabs
- Íconos: emoji/Unicode (sin dependencia de fuentes externas — funciona 100% en Expo Go)
- Safe area en bottom tabs respetando barra de navegación Android

## Notas técnicas
- Storage local AsyncStorage; meta de último backup persistida.
- expo-document-picker para importar CSV y JSON.
- expo-print para PDFs de reporte individual y evidencias.
- expo-sharing para share nativo.
- Notificaciones e Speech-to-Text nativos requieren dev build (no Expo Go).
