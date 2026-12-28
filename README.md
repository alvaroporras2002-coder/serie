# SERIE

App web para planificar y registrar entrenamiento de fuerza en iPhone. Incluye un cuestionario de 12 preguntas, cuatro pasos y un resumen de la semana antes de guardar.

## Probar en local

Desde la raíz del repositorio:

```sh
python3 -m http.server 8080
```

Abrí http://localhost:8080 en el navegador. Para instalarla en iPhone, sirve estos archivos mediante HTTPS y usá **Compartir → Añadir a pantalla de inicio** en Safari.

## Personalización

- Objetivo, foco, experiencia e intensidad orientan la selección de ejercicios, el número de series y las repeticiones sugeridas.
- Días, duración y equipo cambian las sesiones de la semana. Podés escoger cuerpo completo o dividir tren superior e inferior.
- Los movimientos omitidos también se excluyen de las sugerencias para sustituir un ejercicio.
- Expectativa, descanso y apariencia ajustan el destino al completar por primera vez, el temporizador y el tema visual.
- Desde **Ajustes → Editar mis respuestas** podés generar un plan diferente. Los entrenamientos guardados y las sesiones en curso siguen disponibles.

Los registros viven en el almacenamiento local del navegador. En HTTPS o localhost, la primera carga en línea permite guardar la app y las 120 secuencias de cinco fotos para abrirlas sin conexión. El temporizador conserva su estado al volver a la app. Los avisos del sistema en pantalla bloqueada del diseño V2 requieren una implementación adicional.

## Archivos principales

- `index.html` y `app.css` contienen la interfaz web.
- `plan.js` define las preguntas y reglas de personalización.
- `app.js` conecta el perfil, los ejercicios, las sesiones y los registros.
- `media/` contiene fotografías sintéticas de demostración y secuencias del catálogo.
- `sw.js` y `manifest.webmanifest` habilitan la experiencia instalable.
