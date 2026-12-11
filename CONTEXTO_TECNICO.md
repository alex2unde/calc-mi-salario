# Documento de Contexto Técnico — Sueldo Bodega

**Repositorio inspeccionado:** `C:\calc-mi-salario`
**Fecha de inspección:** 10/12/2026.
**Alcance:** revisión estática del código y los archivos del repositorio. Describe las fórmulas implementadas, pero no certifica su vigencia ni su corrección jurídica.

## 1\. Proyecto y dominio de negocio

Sueldo Bodega es una aplicación web estática dirigida a trabajadores y liquidadores del sector vitivinícola. El `README.md` la sitúa en Mendoza y la landing presenta cálculos para Bodega, Viña y Contratistas. También menciona CCT 85/89, CCT 154/91 y Ley 23.154; esas referencias describen el alcance declarado del producto, pero el repositorio no incluye una biblioteca de fuentes legales que permita verificar su aplicación a cada cálculo. La landing concentra la propuesta y los accesos a las calculadoras (\[index.html (line 348)\](C:/calc-mi-salario/index.html:348)).

| Área                          | Páginas y flujo actual                                                                                                                                                                                                                                                                                                                           |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Bodega                        | \[calculadora.html\](C:/calc-mi-salario/calculadora.html) calcula haberes para modalidades efectivo/mensual y temporario/jornalero. Ofrece categorías, antigüedad, título, presentismo, horas extra, suspensiones, anticipo y dinero ingresado en un campo separado. Incluye una simulación de aumento hipotético para los valores BGA cargados. |
| Viña                          | \[calculadora-viña.html\](C:/calc-mi-salario/calculadora-viña.html) tiene su controlador y valores propios, además de modos de trabajo, antigüedad, horas y conceptos de salario. Comparte funciones del modelo con Bodega.                                                                                                                      |
| Contratistas                  | \[calculadora-contrato.html\](C:/calc-mi-salario/calculadora-contrato.html) calcula importes remunerativos, no remunerativos y deducciones a partir de cultivo, hectáreas, intercaladas y cantidades de tareas.                                                                                                                                  |
| Indemnizaciones Bodega y Viña | \[indemnizacion.html\](C:/calc-mi-salario/indemnizacion.html) y \[indemnizacion-viña.html\](C:/calc-mi-salario/indemnizacion-viña.html) comparten el controlador y el modelo. Además, las calculadoras salariales de Bodega y Viña muestran una estimación rápida basada en el último haber calculado.                                           |
| Indemnización Contratistas    | También existe \[indemnizacion-contrato.html\](C:/calc-mi-salario/indemnizacion-contrato.html), con controlador y modelo dedicados. La página está enlazada desde la landing y la calculadora de contratistas. Su modelo declara explícitamente que no incluye porcentaje de cosecha.                                                            |
| Funciones compartidas         | La aplicación muestra un feriado próximo y un calendario anual con vistas de calendario y lista; ofrece sugerencias por Formspree, conversiones de moneda y descarga PDF o impresión. Hay enlaces de WhatsApp en varias páginas.                                                                                                                 |

Los importes y resultados son estimaciones generadas por el código. En particular, la simulación BGA documenta que el aumento hipotético se aplica una vez a los valores base cargados, no representa una escala oficial y vuelve a calcular los conceptos derivados; los importes personales ingresados no se aumentan (\[README.md (line 55)\](C:/calc-mi-salario/README.md:55)).

## 2\. Stack, dependencias e integraciones

| Elemento             | Presencia y uso                                                                                                                                                                                                                                                                     |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| HTML y CSS           | Siete páginas HTML; una hoja global grande, \[css/Estylos.css\](C:/calc-mi-salario/css/Estylos.css). Hay numerosos SVG inline, especialmente en navegación e iconografía.                                                                                                           |
| JavaScript           | JavaScript Vanilla, cargado como módulos ES por página. No hay framework, bundler ni backend dentro del repositorio.                                                                                                                                                                |
| Desarrollo           | `package.json` contiene ESLint y sus paquetes de configuración como dependencias de desarrollo. El script `test` es solo un placeholder que termina con error; no hay suite de pruebas configurada.                                                                                 |
| Recursos             | PNG para logos e íconos de PWA, imágenes WebP para tarjetas y SVG para banderas. El CSS utiliza familias de sistema como Verdana y Franklin Gothic con fallbacks; no hay archivos de fuentes propios.                                                                               |
| PWA                  | \[manifest.json\](C:/calc-mi-salario/manifest.json) define instalación, iconos y `start_url: "/"`. \[sw.js (line 1)\](C:/calc-mi-salario/sw.js:1) precachea páginas y recursos locales, maneja caché de red y elimina versiones anteriores.                                         |
| PDF                  | `html2pdf.js` 0.10.1 se carga desde cdnjs en páginas de cálculo. El módulo compartido puede recurrir a impresión y “Guardar como PDF” si la librería no está disponible. El controlador de indemnización Bodega/Viña mantiene una implementación separada y sin ese mismo fallback. |
| Feriados             | \[js/feriados.js (line 1)\](C:/calc-mi-salario/js/feriados.js:1) consulta ArgentinaDatos. Limita la solicitud a 8 segundos, valida los registros, conserva una copia local y entrega primero datos locales cuando los hay.                                                          |
| Cotizaciones         | \[js/modelo.js (line 926)\](C:/calc-mi-salario/js/modelo.js:926) consulta DolarAPI para dólar blue, real y peso chileno. Verifica que `venta` sea positivo; si falla la consulta, busca una cotización en `localStorage`.                                                           |
| Sugerencias          | Los formularios apuntan a Formspree. Algunos controladores envían con `fetch` y `FormData`; en otros casos el formulario conserva su envío HTML convencional.                                                                                                                       |
| Analítica y fórmulas | Las páginas incluyen Google Analytics. La landing carga KaTeX 0.16.9 desde jsDelivr para representar expresiones.                                                                                                                                                                   |

Las peticiones de cotización se hacen en serie en los controladores que las muestran y no tienen timeout explícito. El resultado del cálculo espera esas respuestas; un fallo puede resolverse con caché local, pero no necesariamente con rapidez. La caché local de cotizaciones valida el formato y la fecha de almacenamiento, pero no descarta cotizaciones por antigüedad.

La hoja CSS pesa aproximadamente 88 KB, los scripts locales unos 174 KB y las imágenes unos 204 KB. Las páginas HTML individuales pesan entre aproximadamente 56 y 71 KB. El Service Worker precachea los recursos del proyecto, pero las dependencias de CDN y las APIs externas no forman parte de esa caché. La disponibilidad offline cubre los archivos locales; los servicios externos dependen de la conexión, con los fallbacks descritos arriba.

## 3\. Arquitectura y aplicación práctica de MVC

La organización es una arquitectura estática por página, con módulos compartidos introducidos gradualmente:

| Archivo o grupo                                | Responsabilidad observada                                                                                             |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `index.html`                                   | Landing, tarjetas y enlaces de categorías, contenido informativo y accesos a feriados.                                |
| Páginas HTML de calculadora e indemnización    | Vistas y formularios. También contienen valores de opciones, etiquetas, navegación y abundante SVG inline.            |
| `controlador-*.js`                             | Lee elementos del DOM, escucha eventos, decide qué modelo llamar y genera resultados dinámicos.                       |
| `modelo.js`                                    | Reúne funciones y constantes de Contratistas, Viña y Bodega; incluye reglas de indemnización y acceso a cotizaciones. |
| `modelo-indemnizacion-contrato.js`             | Modelo específico para la estimación de indemnización de Contratistas.                                                |
| `navegacion-compartida.js`                     | Genera la navegación inferior y el calendario de feriados; usa eventos delegados en `document`.                       |
| `pdf-compartido.js`                            | Maneja PDF e impresión como alternativa para las páginas que lo importan.                                             |
| `componentes/indemnizacion-rapida.js`          | Monta la tarjeta de estimación rápida reutilizada por Bodega y Viña.                                                  |
| `feriados.js`, `actualizacion-pwa.js`, `sw.js` | Gestión de datos de feriados, coordinación de actualizaciones y caché PWA.                                            |

**MVC es una intención visible, no una separación estricta.** La vista está en HTML/CSS y los controladores gestionan DOM y eventos, pero el límite entre capas varía:

- `modelo.js` mezcla cálculos de varias categorías con `fetch` y `localStorage` para cotizaciones. No es un módulo exclusivamente de lógica pura.
- Los valores de algunas escalas están en los `value` de los `<option>` HTML; otros importes y reglas están en constantes de JavaScript. Actualizar una escala exige conocer ambos lugares.
- El controlador de Bodega relaciona el nombre visible de la categoría con `asignacionNoRem`, que resuelve por texto exacto. Cambiar la etiqueta puede romper esa asociación.
- Bodega y Viña tienen controladores salariales separados, pero comparten el modelo; sus indemnizaciones detalladas reutilizan el mismo controlador y modelo. Parte de la separación de categoría depende del HTML que carga cada página.
- Se generan resultados mediante plantillas de `innerHTML` en varios controladores y componentes, mientras que otros módulos crean nodos y asignan `textContent`. El patrón no es uniforme.

## 4\. Datos, persistencia y rendimiento

No hay cuentas, backend propio ni persistencia central de liquidaciones. La mayoría del estado vive en formularios y variables de la página durante la sesión.

| Dato                     | Manejo actual                                                                                                                                                                                                         |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Escalas y reglas         | Constantes en JavaScript y valores en HTML. No hay panel de administración ni fuente dinámica de escalas.                                                                                                             |
| Feriados                 | JSON inicial en `datos/feriados-iniciales.json`, datos por año en `localStorage` y actualización desde ArgentinaDatos. La caché se considera vigente por 12 horas; los datos iniciales del repo incluyen 2026 y 2027. |
| Cotizaciones             | `localStorage`, con claves versionadas para dólar, real y peso chileno; se usa la última guardada si falla la consulta de red.                                                                                        |
| Formularios y resultados | Estado en memoria. `actualizacion-pwa.js` detecta formularios usados o modificados para evitar que una actualización descarte datos. No persiste liquidaciones entre visitas.                                         |
| Tema                     | El botón alterna la clase `modo-claro` en el `body`. No se guarda la preferencia para la próxima página o sesión.                                                                                                     |
| Navegación               | Archivos HTML y enlaces/fragmentos estáticos; no hay enrutador ni estado de cálculo en la URL.                                                                                                                        |

El Service Worker intercepta solicitudes GET del mismo origen, aplica caché local y usa `index.html` como fallback offline para navegación. Las llamadas a APIs y las librerías externas no son recursos locales precacheados. La exportación depende de `html2pdf.js` cuando está disponible; el fallback de impresión existe en el módulo compartido, aunque no en todos los controladores.

## 5\. Convenciones, puntos frágiles y extensión

El código usa nombres JavaScript en camelCase, IDs mayormente camelCase o descriptivos y clases CSS en kebab-case, con excepciones heredadas como `.resultado1`, `.btnCalc` y `active`. Los controladores suelen adjuntar eventos directamente a IDs que esperan encontrar en la página. La navegación compartida usa delegación de eventos. Los estilos están centralizados en una única hoja, con variables CSS bajo `:root` y una variante `body.modo-claro`, además de media queries para móvil, impresión y movimiento reducido.

Hallazgos que conviene tener presentes antes de cambiar funcionalidades:

- La estructura real contradice una instrucción local que decía que Contratistas todavía no tenía indemnización separada: hoy están la página, el modelo, el controlador y los enlaces desde la landing. Conviene corregir esa documentación para futuros trabajos.
- El `README.md` describe una estructura anterior y usa nombres que no coinciden con los actuales, por ejemplo `css/estilos.css` y `controladorIndex.js`. También existe una posible deriva de contenido: el `<title>` de `calculadora-contrato.html` dice “Calculadora Obreros de Viña”.
- En `calculadora-contrato.html` existe `selectFrutalesIntercalados`, pero `controlador-calculadora-contrato.js` lee `selectIntercaladas`; el selector de frutales no participa en el cálculo que implementa ese controlador.
- Viña contiene bloques comentados para trabajo insalubre y otras modalidades. En el modelo activo, la hora de Viña se calcula con divisor 8.
- La indemnización de Contratistas tiene base paritaria fija de octubre de 2026 y una nota que indica que no hay escalas publicadas para noviembre y diciembre de 2026. El resultado es un MVP: el objeto devuelto informa que no incluye porcentaje de cosecha. El repositorio no aporta la fuente normativa ni valida los hechos seleccionados por el usuario.
- Bodega, Viña y Contratistas comparten parte de `modelo.js`, pero no todas las reglas son intercambiables. Antes de cambiar cálculos legales o salariales hay que identificar la categoría y consultar fuentes aplicables a ella.
- La landing enlaza KaTeX desde CDN, mientras que las demás dependencias externas también quedan fuera del Service Worker. La carga inicial y las acciones que esperan APIs son los puntos más sensibles en redes móviles inestables.
- El ícono `apple-touch-icon` de `index.html` apunta a una ruta de ejemplo (`/ruta-a-tus-imagenes/icono-192.png`); el manifiesto y las demás páginas usan rutas a los logos del proyecto.
- `eslint.config.mjs` declara archivos `.js` como `sourceType: "script"` aunque los módulos del proyecto usan `import`/\`export\`. El `package.json` no define un script de lint ni una suite de pruebas.

Para nuevas calculadoras o convenios, conviene mantener vista, controlador y reglas identificables por categoría; documentar dónde se origina cada valor; y evitar trasladar fórmulas por similitud visual. Si se agrega, elimina o renombra un recurso local, revisar `sw.js`, sus rutas y la versión de caché. Una evolución arquitectónica debería empezar por separar las escalas y reglas por categoría sin cambiar cálculos de las otras páginas. No se ejecutaron pruebas durante esta inspección.

## 6\. Plantilla de Contexto Rápido para nuevos chats

```plaintext
Proyecto: Sueldo Bodega, PWA estática en C:\calc-mi-salario.
Stack: HTML, CSS y JavaScript Vanilla con módulos ES; sin framework, bundler ni backend propio.
Las vistas son páginas HTML independientes; CSS global en css/Estylos.css.
Categorías: Bodega, Viña y Contratistas; no mezclar sus reglas sin fuente aplicable.
Bodega: calculadora.html y indemnizacion.html.
Viña: calculadora-viña.html y indemnizacion-viña.html.
Contratistas: calculadora-contrato.html e indemnizacion-contrato.html.
La indemnización de Contratistas sí existe, aunque una instrucción local diga lo contrario.
Controladores por flujo en js/controlador-*.js.
modelo.js mezcla reglas de Bodega, Viña, Contratistas, indemnización y cotizaciones.
modelo-indemnizacion-contrato.js contiene la estimación de indemnización de Contratistas.
Los importes de escalas están hardcodeados en HTML y JavaScript.
Bodega incluye simulación de aumento hipotético sobre la escala base cargada; no es oficial.
Contratistas tiene una base de indemnización fechada en octubre de 2026 y alcance MVP.
Antes de cambiar cálculos legales, identificar categoría y revisar fuentes documentales aplicables.
No hay persistencia de liquidaciones; feriados y cotizaciones usan localStorage.
Integraciones: ArgentinaDatos, DolarAPI, Formspree, Google Analytics y CDN para html2pdf.
La PWA está en manifest.json y sw.js; conservar el funcionamiento offline al cambiar recursos.
La navegación inferior, calendario, PDF y tarjeta rápida tienen módulos compartidos.
El tema claro/oscuro se alterna en memoria y no persiste entre páginas.
La página de contratistas tiene un selector de intercaladas de frutales que el controlador no lee.
No hay suite de pruebas configurada; el script npm test es un placeholder.
Mantener los cambios pequeños y aislados; no refactorizar ni agregar dependencias sin autorización.
No hacer commit ni push sin autorización explícita.
```
