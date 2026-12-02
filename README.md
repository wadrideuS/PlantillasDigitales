# Repositorio de plantillas ULEAM

Primer boceto interactivo del frontend del proyecto de titulación. Está construido con React, TypeScript, Tailwind CSS y Vite.

## Ejecutar en local

Con Node.js 22.12 o superior y pnpm 11, desde la carpeta del proyecto:

```powershell
pnpm install
pnpm dev
```

Abre la dirección que muestra Vite. Para verificar TypeScript y generar la compilación de producción, ejecuta `pnpm build`.

## API de plantillas

El backend usa Node.js, NestJS 11 y TypeScript. Desde la raíz del proyecto:

```powershell
pnpm build:api
pnpm start:api
```

La API de demostración escucha en `http://127.0.0.1:3000/api`.

| Método y ruta | Resultado |
| --- | --- |
| `GET /plantillas` | Catálogo con la versión actual. Admite `q` para búsqueda y `estado` para filtrar. |
| `GET /plantillas/ACA-001` | Metadatos e historial de la plantilla de ejemplo. |
| `GET /plantillas/ACA-001/versiones` | Historial de versiones de esa plantilla. |

La API consulta los registros de demostración. El frontend todavía guarda sus cambios en el navegador. La conexión entre ambos, PostgreSQL y los permisos quedan para la integración de las siguientes iteraciones.

## Recorrido de demostración

1. Busca «sílabo» en el repositorio o aplica filtros de unidad, categoría, estado, formato, versión y fecha.
2. Abre el detalle para consultar los metadatos y seleccionar una versión del historial.
3. Crea una plantilla. Desde el detalle, envíala a revisión, apruébala, publícala y archívala. El archivo histórico conserva el registro.
4. Desde el detalle de una plantilla activa, registra una nueva versión con su justificación. La versión nueva empieza en borrador y las anteriores quedan en el historial.

Los registros del catálogo, las notificaciones y la preferencia de sonido se guardan en el navegador. Abre la campana después de crear un borrador o cambiar el estado de una plantilla para ver el aviso. La vista previa y el flujo de aprobación usan datos de demostración. La autenticación, los permisos, los archivos, la auditoría y los reportes exportables quedan pendientes de integración.
