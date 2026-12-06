# Club Mosquitos Laguna — Sistema de Diseño (`DESIGN.md`)

Guía visual y técnica de referencia para mantener coherencia absoluta en la arquitectura de **Monolito Modular** (Next.js App Router + TypeScript + Tailwind CSS).

**Referencias visuales:**
- Vista pública de aficionados (`src/app/(public)/`): `aficionado.png`
- Modal de cuenta y membresía (`src/modules/account/`): `cuenta.png`
- Panel exclusivo del administrador (`src/app/admin/`): `admin.png`
*(Ubicadas localmente en la carpeta de diseños `docs/designs/` — `docs:designs:` en el sistema de archivos).*

---

## 1. Paleta de Colores y Superficies

| Token / Uso | Valor Hex / Alpha | Aplicación |
| :--- | :--- | :--- |
| **Fondo Principal** | `#040B07` | Fondo base del `body`, secciones principales y contraste profundo. |
| **Fondo Secundario / Ambiental** | `#07130C` | Paneles laterales (sidebar admin), gradientes radiales sutiles y fondos de contenedores. |
| **Superficie de Tarjetas** | `#0C1D14` | Cards de partidos, tabla, jugadores, abonos, boletos, KPIs y modal de cuenta. |
| **Borde de Tarjetas** | `#1E5631/30` (`rgba(30, 86, 49, 0.3)`) | Bordes estándar de tarjetas, inputs, separadores y pill navbar. |
| **Verde Primario (CTA)** | `#00A84F` / `#16A34A` | Botones principales (`Comprar Boletos`, `Adquirir Abono`, `Guardar cambios`, `Agregar Próximo Partido`). |
| **Acento / Highlight** | `#4ADE80` | Etiquetas de sección, indicadores de estado activo, dorsales (`#10`), fila resaltada del club, posición `#2`. |
| **Texto Primario** | `#FFFFFF` | Títulos principales, métricas numéricas, nombres destacados y texto sobre verde oscuro. |
| **Texto Secundario** | `#A3B8AC` | Subtítulos, descripciones, fechas, metadatos y etiquetas auxiliares. |
| **Acento Gold / Pendientes** | `#EAB308` / `#FACC15` | Card recomendada (`ABONO GOLD`), badge `RECOMENDADO`, métricas y filtros de premios pendientes. |
| **Estado Destructivo** | `#EF4444` (borde/texto sutil) | Botón `Eliminar cuenta definitivamente` y acciones de borrado en administración. |

### Reglas de Superficie y Glassmorphism
- **Navbar flotante y modales:** fondo semitransparente oscuro (`#07130C/80` o `#0C1D14/85`) con `backdrop-blur-md` y borde `#1E5631/30`.
- **Glow ambiental:** resplandores radiales verde esmeralda muy sutiles (`#00A84F` a baja opacidad) detrás del Hero, del modal de cuenta y de tarjetas activas/seleccionadas.
- **Radios consistentes:** `rounded-full` para la barra de navegación flotante, badges y botones tipo píldora; `rounded-2xl` para tarjetas principales y modales; `rounded-xl` para subtarjetas, inputs y bloques de cuenta regresiva.

---

## 2. Regla Estricta de Tipografía

El sistema tipográfico divide claramente la identidad histórica/heráldica del club de la legibilidad deportiva moderna:

### A. Fuente Blackletter / Gótica (`Engravers Old English` / Blackletter)
- **Carga:** Archivo local desde `public/fonts/` o Google Font **`UnifrakturMaguntia`** como fallback temporal.
- **USO ESTRICTO Y EXCLUSIVO** — **NO** usar en ningún otro elemento fuera de estos 3 casos:
  1. **Frase completa del Hero:** `"POR TI TODO SIN TI NADA CLUB MOSQUITOS LAGUNA"`.
  2. **Título de sección de partidos:** `"Partidos - Próximos Partidos"`.
  3. **Nombres de los jugadores** dentro de la sección de plantilla (ej. `Montoya`, `Mosqueda`, `Encina`, `Leo`, `Diego Salinas`, etc.).

### B. Fuente Sans-Serif Deportiva (`Plus Jakarta Sans` u `Outfit`)
- **Uso obligatorio para todo el resto de la aplicación:**
  - Enlaces de navegación, badges y botones.
  - Títulos de secciones restantes (`POSICIÓN EN LA TABLA`, `JUGADORES`, `ABONOS OFICIALES`, `BOLETOS`, `Cuenta y Perfil`, `Administración del Club`).
  - Números de cuenta regresiva, tabla general, estadísticas `V/E/D`, dorsales (`#90`, `#69`, `#10`), precios y datos de boletos QR.
  - Todo el modal de cuenta (`cuenta.png`) y todo el panel administrativo (`admin.png`).

---

## 3. Regla de Movimiento y Scroll

- **Transiciones con Framer Motion (`framer-motion`):**
  - Todas las secciones principales deben animar su entrada suavemente (fade + desplazamiento vertical contenido, `whileInView` con `viewport={{ once: true }}` y curvas `easeOut`).
  - Las tarjetas interactivas (jugadores, abonos, boletos, partidos anteriores) deben tener microinteracciones suaves en `hover`/`tap` e iluminación sutil del borde.
  - Modales y pop-ups (resumen de partidos anteriores, cuenta y perfil) deben entrar y salir con `AnimatePresence`.
- **Scroll fluido con Lenis (`lenis`):**
  - Envolver la experiencia pública con un wrapper de Lenis (`src/components/layout/`) para asegurar desplazamiento suave y navegación fluida hacia los anclajes (`#partidos`, `#tabla`, `#jugadores`, `#abono`, `#boletos`).
  - Respetar `prefers-reduced-motion` cuando esté habilitado en el navegador del usuario.

---

## 4. Arquitectura Visual por Vista

### Vista Pública de Aficionados (`aficionado.png`)
1. **Navbar Flotante:** Escudo + `MOSQUITOS` a la izquierda; enlaces centrados (`PARTIDOS`, `POSICIÓN EN LA TABLA`, `JUGADORES`, `ABONO`, `BOLETOS`); acceso a cuenta a la derecha.
2. **Hero:** Badge de temporada y estadio, frase Blackletter con glow verde sutil y doble CTA (`Comprar Boletos →` primario, `Ver Próximo Partido` secundario).
3. **Partidos:** Grid 2 columnas: próximo partido con escudos Local/Visitante y contador (`DÍAS`, `HORAS`, `MIN`, `SEG`) + panel lateral `Partidos Anteriores` interactivo (`Clic = Pop-up`).
4. **Posición en la Tabla:** Tarjeta izquierda con posición actual (`#2`) y bloques `VICTORIAS (V)`, `EMPATES (E)`, `DERROTAS (D)`; tabla derecha con `POSICIÓN`, `EQUIPO`, `GOLES ANOTADOS (GF)` y `PUNTOS (PTS)` (**sin diferencia de goles**).
5. **Jugadores y Galería:** Header con pill de `DIRECCIÓN TÉCNICA • DT: Eric Mera`, grid de tarjetas de jugadores (camiseta con dorsal + nombre en Blackletter + `#dorsal` en `#4ADE80`) y grid asimétrico `Galería del Equipo`.
6. **Abonos Oficiales:** 3 planes (`ABONO GOLD` $699 MXN / Semestral destacado, `ABONO SILVER` $15 MXN / Mes o $80 MXN / Semestral, `ABONO ESTÁNDAR` $9 MXN / Mes o $45 MXN / Semestral) + cintillo de pago encriptado SSL (`VISA`, `Mastercard`).
7. **Boletos:** Carrusel de próximos partidos en casa (`$5 MXN` / gratis para abonados) y bloque inferior `Tu Boleto Digital Oficial` con vista previa del ticket QR (`PNG`/`JPG`) y botón `Descargar Boleto`.
8. **Footer:** Derechos reservados, `Aviso de Políticas de Privacidad` y enlace `@clubmosquitos`.

### Modal de Cuenta y Perfil (`cuenta.png`)
- **Editar Perfil:** Avatar circular (`<= 5 MB`, `JPG/PNG`), campo `NOMBRE DE USUARIO` y botón `Guardar cambios`.
- **Información de Cuenta:** Tarjeta de estado del abono (`ACTIVO`), acciones de renovación/reactivación y enlace a `Aviso y Políticas de Privacidad`.
- **Acciones de Sesión:** `Cerrar sesión` (neutro) y `Eliminar cuenta definitivamente` (destructivo).

### Panel de Administración (`admin.png`)
- **Sidebar fijo izquierdo:** Marca `Mosquitos ADMIN`, navegación modular (`Partidos`, `Tabla General`, `Jugadores y Galería`, `Abonos`, `Boletos`) y pie con sesión exclusiva (`ADMIN_EMAIL`).
- **Cabecera y KPIs:** Título `Administración del Club`, botón `Ver Sitio Público` y 4 métricas (`Total Abonados`, `Premios Pendientes de Entrega`, `Boletos Vendidos`, `Boletos Reclamados por Abonados`).
- **Módulos de Gestión:** Alta/cierre de partidos (`Control de Cuenta Regresiva`), editor inline de tabla y V/E/D, gestión de plantilla/dorsales y galería, checklist de premios por nivel (`GOLD`, `SILVER`, `ESTÁNDAR`, `PENDIENTES DE ENTREGA`) y tabla de compradores de boletos.
