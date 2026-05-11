# Aula Docente - PRD

## Visión
App móvil React Native Expo para docentes colombianos de básica secundaria. Single-user, datos locales (AsyncStorage), respaldo JSON, integración IA (Gemini 3 Flash vía Emergent LLM Key).

## Módulos implementados (MVP)
1. **Gestión de Clases**: materias, registro de clase (tema, hasta dónde, pendientes, tareas), historial.
2. **Calendario**: vista mensual interactiva, eventos/reuniones/clases con hora.
3. **Reuniones**: apuntes en texto + voz, generación de tareas vinculadas.
4. **Cursos**: crear cursos (701, 802...), agregar/eliminar estudiantes (confirmación obligatoria al eliminar).
5. **Asistencia**: pasar lista por fecha con 6 estados (Presente, Falla, Retardo, Falla Uniforme, Evasión, Falla Disciplina), múltiples estados por estudiante.
6. **Reporte**: resumen total del curso + por estudiante con porcentaje de asistencia.
7. **Tareas**: panel unificado de tareas (manual / clase / reunión), filtros, notificación local.
8. **Evidencias Fotográficas**: cámara trasera (preparada para telefoto en build nativo), captura múltiple, generación de PDF con formato `[Curso] [Tema] [YYYY-MM-DD] [HH:MM].pdf`, share nativo.
9. **Entrada por Voz**: Web Speech API (web) + expo-speech-recognition (nativo build) en todas las pantallas principales.
10. **Notificaciones**: locales con expo-notifications.
11. **Asistente IA**: chat conversacional + sugerencias contextuales por clase con Gemini 3 Flash.
12. **Respaldo JSON**: botón de exportar (descarga / share según plataforma).

## API Backend (FastAPI)
- `POST /api/ai/suggest` - Sugerencias pedagógicas a partir de tema/materia/grado
- `POST /api/ai/chat` - Chat libre con asistente

## Diseño
- Paleta: azul oscuro (#1E3A8A), blanco, verde (#10B981), amarillo (#F59E0B), rojo (#EF4444)
- Navegación inferior: 5 tabs (Clases, Calendario, Cursos, Tareas, IA)
- Botones grandes (≥44pt), gestos táctiles, SafeArea, KeyboardAvoidingView.

## Notas técnicas
- expo-speech-recognition requiere dev build (no funciona en Expo Go nativo, sí en web)
- Cámara con lente telefoto: preparada para builds nativos; en Expo Go usa back camera principal
- Imágenes/PDFs en base64 (uri data:) para evitar problemas de URI en preview
