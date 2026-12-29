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

Los registros viven en el almacenamiento local del navegador. En HTTPS o localhost, la primera carga en línea permite guardar la app y las 120 secuencias de siluetas para abrirlas sin conexión. El temporizador conserva su estado al volver a la app. Los avisos del sistema en pantalla bloqueada del diseño V2 requieren una implementación adicional.

## Archivos principales

- `index.html` y `app.css` contienen la interfaz web.
- `plan.js` define las preguntas y reglas de personalización.
- `app.js` conecta el perfil, los ejercicios, las sesiones y los registros.
- `media/` contiene un archivo WebP por ejercicio con 50 fotogramas. Cada fila corresponde a un tema y un acento y contiene las cinco poses en orden. Las primeras cinco filas son del modo claro y las siguientes cinco del oscuro. En ambos modos se usa el orden azul, violeta, menta, terracota y rosa.
- `sw.js` y `manifest.webmanifest` habilitan la experiencia instalable.

## Flujos del rediseño web

- **Rutinas** permite crear, duplicar y editar plantillas, ordenar ejercicios, ajustar series, repeticiones y descanso, y definir superseries de dos ejercicios consecutivos del mismo bloque. Las plantillas se pueden exportar e importar como JSON.
- **Calendario** guarda una copia de cada rutina programada y permite moverla o iniciarla.
- **Series** permite precargar cargas previas, usar controles rápidos, agregar o duplicar filas, registrar tipo y RIR, y reabrir una serie para corregirla. La sesión admite ejercicios y notas añadidos durante el entrenamiento.
- **Progreso** enlaza al historial editable. El panel resume volumen por fecha, series por músculo y tendencias de peso o cintura. Cada ficha muestra carga por rango de repeticiones y sesiones recientes. InBody permite comparar los dos últimos registros.
- **Ejercicios** admite favoritos, movimientos propios y algunos sinónimos bilingües. Las demostraciones incluidas se reproducen automáticamente en bucles de dos segundos.
- **Ajustes → Respaldo y exportación** permite descargar un respaldo JSON de rutinas, calendario, biblioteca, historial y medidas seleccionadas, y combinarlo con registros existentes. También exporta series y medidas a CSV por separado. El respaldo no incluye el borrador de entrenamiento en curso ni ajustes del dispositivo.

La planificación es local y el calendario no genera notificaciones del sistema. Las integraciones de Apple Salud, Apple Watch, Live Activities, sincronización y demás propuestas del PDF requieren trabajo adicional.
