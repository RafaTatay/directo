# directo

**Automatiza los DMs de tu Instagram sin pagar por contacto.** Alguien comenta una palabra en tu reel y le llega tu mensaje con el enlace en un segundo. También responde a stories y a palabras clave por DM, tiene un editor visual de flujos, una bandeja de entrada en directo y tus métricas.

Funciona como ManyChat, pero la instalas en tu propia cuenta de Cloudflare y usa la API oficial de Instagram. Tus contactos y conversaciones se guardan en tu propia base de datos.

**No hace falta saber programar.** Un comando lo instala y te dice qué tienes que pulsar.

> [!NOTE]
> **Usarlo de verdad cuesta 5 $ al mes** (el plan Workers Paid de Cloudflare). Instalarlo y probarlo es gratis. Más abajo tienes [lo que cuesta](#lo-que-cuesta).

![La página de inicio: mensajes, alcance, tasa de respuesta y tus mejores automatizaciones](assets/screenshots/home.png)

<sub>Las capturas usan datos de ejemplo. Puedes abrir la misma consola en tu ordenador con `npm run preview`.</sub>

## Qué hace

- **Comentario → DM.** Alguien comenta tu palabra clave en un post o reel y recibe tu DM, y si quieres también una respuesta pública a su comentario. Sirve para un post, para todos o para el próximo que publiques.
- **Stories y DMs.** Se activa cuando alguien responde a tu story, te menciona, escribe una palabra clave o te escribe por primera vez.
- **Editor visual.** Mensajes con botones, esperas, condiciones, tests A/B y etiquetas, como tarjetas en un lienzo. Los borradores se guardan solos y **Publicar** los pone en marcha.
- **Bandeja de entrada.** Todas las conversaciones en directo, con fotos, notas de voz y reacciones. Puedes responder a mano cuando quieras.
- **Contactos y etiquetas.** Todo el que te ha escrito o comentado, con buscador.
- **Métricas.** Mensajes, personas alcanzadas, tasa de respuesta, clics y tus mejores automatizaciones.
- **Envíos fiables.** Los mensajes hacen cola respetando el límite por hora de Instagram y se reintentan solos. Si algo falla varias veces, te avisa al móvil.
- **Respuestas con IA (beta, opcional).** Un asistente que contesta DMs con tu tono. Viene apagado y todo lo demás funciona sin él.

| Tus automatizaciones | Una automatización con sus números |
| --- | --- |
| ![Lista de automatizaciones con ejecuciones y clics](assets/screenshots/automations.png) | ![Una automatización publicada: el disparador, el mensaje y sus métricas](assets/screenshots/automation.png) |

![La bandeja de entrada](assets/screenshots/inbox.png)

## Qué necesitas

| | Coste | Notas |
| --- | --- | --- |
| Una cuenta **profesional** de Instagram | Gratis | De empresa o de creador. Se cambia en la app: Configuración → Tipo de cuenta y herramientas. |
| Una cuenta de Facebook | Gratis | Solo para registrar tu propia app en Meta una vez. Instagram lo exige a cualquier herramienta de DMs. |
| Una cuenta de Cloudflare | 5 $/mes | Aquí es donde funciona directo. La instalación te la crea si no la tienes. |
| Un ordenador con Node.js 22 o superior | Gratis | Mac, Windows o Linux. Descárgalo en [nodejs.org](https://nodejs.org) (el botón grande "LTS"). |

Reserva unos 45 minutos. Casi todo es ir pulsando en la web de desarrolladores de Meta, y la instalación te genera una guía con cada paso y tus datos ya rellenados.

## Lo que cuesta

directo es gratis. Para usarlo con tráfico real necesitas el **plan Workers Paid de Cloudflare, 5 $ al mes**. Instagram y Meta no cobran nada. Las respuestas con IA, si las activas, cuestan unos céntimos por conversación y se pagan a Anthropic.

**¿Por qué no basta el plan gratis?** Cloudflare corta cada ejecución a los 10 milisegundos. La tarea que corre cada minuto (esperas largas, seguimientos, reintentos, difusiones, avisos y recuperar mensajes perdidos) necesita más en cuanto la cuenta tiene uso real, así que esas partes dejan de funcionar sin avisar. Además, el plan gratis limita la base de datos a 5 millones de lecturas y 100.000 escrituras al día.

**Comparado con ManyChat:** ManyChat cobra según tus contactos activos (de unos 15 $ al mes con 250 contactos a cientos de dólares con decenas de miles). Cloudflare no cobra por contacto: el plan de 5 $ incluye 10 millones de peticiones al mes y lo que pase de ahí se cobra por uso.

Para cambiar de plan: [dash.cloudflare.com](https://dash.cloudflare.com) → Workers & Pages → Plans → Workers Paid.

## Instalación

### 1. Descarga el código

Abre una terminal (en Mac, la app **Terminal**; en Windows, **PowerShell**) y pega:

```bash
git clone https://github.com/RafaTatay/directo.git
cd directo
```

¿No tienes `git`? Instálalo desde [git-scm.com](https://git-scm.com) y vuelve a pegar las dos líneas.

### 2. Lanza la instalación

**Lo más fácil** es con [Claude Code](https://claude.com/claude-code). Ábrelo en la carpeta:

```bash
claude
```

y escribe **instálalo**. Claude lo hace todo, te explica cada paso con palabras normales y te guía en lo que tengas que hacer tú.

**O hazlo tú.** Te hace tres preguntas y hace el resto:

```bash
npm run setup
```

Puedes parar cuando quieras. Si lo vuelves a lanzar, sigue donde lo dejaste.

| La instalación hace esto | Tú haces esto |
| --- | --- |
| Instala lo que necesita | Respondes tres preguntas: tu usuario de Instagram, tu nombre o empresa y un email de contacto |
| Crea tu base de datos y tu cola de mensajes en Cloudflare | Pulsas **Allow** cuando Cloudflare se abra en el navegador |
| Genera tus contraseñas y las guarda de forma segura | |
| Pone directo en marcha en tu propia dirección | |
| Escribe **MY-SETUP.md**: la dirección de tu consola, tu contraseña y cada paso de Meta con tus datos | Sigues esos pasos en Meta (unos 15 minutos) y pegas el App secret |
| Comprueba que Instagram llega a tu directo | Pulsas **Log in with Instagram** en tu consola |
| Espera a tu primer mensaje de prueba | Te mandas un DM desde otra cuenta |

### 3. Compruébalo

```bash
npm run check
```

Revisa tu instalación y te dice, en claro, qué funciona y qué hay que arreglar.

## Tu primera automatización

1. Abre tu consola (la dirección está en `MY-SETUP.md`) y entra en **Automation** → **New Automation**.
2. Elige la plantilla **Comment keyword → DM link**. Escoge el post y escribe una palabra clave, por ejemplo `GUIA`.
3. Pulsa la tarjeta del mensaje, escribe el DM y pon tu enlace en el botón.
4. Pulsa **Test**. Te da un código de 3 cifras: mándalo por DM a tu cuenta desde otra cuenta y verás el flujo entero, todas las veces que quieras.
5. Pulsa **Publish**. A partir de ahí, todo el que comente la palabra recibe el DM.

## Cómo funciona

```mermaid
flowchart LR
  A["Alguien comenta o escribe<br/>en Instagram"] -->|"Instagram avisa<br/>a tu directo"| B["Tu directo<br/>(en Cloudflare)"]
  B -->|"envía tu respuesta"| A
  B <--> C[("Tu base de datos")]
  D["Tú, en la consola"] <--> B
```

- **Instagram avisa a tu directo** en cuanto alguien comenta o escribe (ese aviso se llama *webhook*).
- **Tu directo** es un pequeño programa que vive en Cloudflare y siempre está encendido. Tu ordenador puede estar apagado.
- Busca una automatización que encaje y **envía tu respuesta** por la API oficial de Instagram.
- Todo se guarda en **tu base de datos**, también en tu cuenta de Cloudflare.
- **La consola** es la web donde creas automatizaciones, lees la bandeja de entrada y ves tus números.

Más detalle (en inglés): [docs/HOW-IT-WORKS.md](docs/HOW-IT-WORKS.md).

## Comandos del día a día

Ejecútalos dentro de la carpeta `directo`.

| Comando | Qué hace |
| --- | --- |
| `npm run check` | ¿Funciona todo? Te dice qué falla y cómo arreglarlo. |
| `npm run update` | Descarga la última versión y la pone en marcha. Tus ajustes no se tocan. |
| `npm run setup` | Vuelve a lanzarlo si cambias un ajuste o añades una clave. Siempre es seguro. |
| `npm run preview` | Abre una consola de práctica en tu ordenador con datos de ejemplo. No envía nada. |

## Dónde están tus cosas

Estos archivos son tuyos. Git los ignora, así que las actualizaciones nunca los pisan ni se suben por error.

| Archivo | Qué contiene |
| --- | --- |
| `directo.config.json` | Tus respuestas: usuario de Instagram, nombre, tu enlace |
| `.env` | Tus contraseñas y claves. No lo compartas nunca. |
| `MY-SETUP.md` | La dirección de tu consola, tu contraseña y tus pasos de Meta. No lo compartas nunca. |
| `src/prompt.ts`, `src/knowledge.ts` | El guion de la IA, si la activas |

## Preguntas

**¿Tengo que saber programar?** No. La instalación es un comando y las automatizaciones se crean pulsando en la consola.

**¿Lo permite Instagram?** Usa solo la API oficial de Instagram, la misma que el resto de herramientas de DMs, y respeta sus normas. Aun así, cumplirlas es responsabilidad tuya.

**¿Dónde están mis datos?** En una base de datos en tu propia cuenta de Cloudflare. Nadie más puede verlos.

**¿Puedo usarlo con varias cuentas?** Una cuenta por instalación. Para otra, instálalo de nuevo en otra carpeta con `npm run setup -- --name=directo-2`.

**¿Puede escribir a mis nuevos seguidores?** No. Instagram no avisa a las apps externas cuando alguien te sigue.

**Algo no funciona.** Ejecuta `npm run check` y mira [docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md).

## Las normas de Instagram

- Los mensajes automáticos solo salen dentro de las 24 horas siguientes al último mensaje, comentario o toque de botón de esa persona. A mano, desde la app, puedes responder siempre.
- Para una cuenta tuya basta con el acceso estándar de Meta. No necesitas App Review, pero tu app de Meta tiene que estar en modo **Live**.
- Los botones solo se ven en la app del móvil, no en el ordenador.
- En algunos sitios hay que avisar de que responde un bot. Si activas la IA, pon `DISCLOSE` en `src/autonomy.ts` si te aplica.
- Las fotos, notas de voz y vídeos se cargan al verlos y nunca se guardan, como piden los términos de Meta.

## Para desarrolladores

```bash
npm test            # todos los tests, con SQL real sobre un D1 local
npm run typecheck
npm run deploy      # no deja desplegar si la instalación no está terminada
npx wrangler tail   # logs en directo
node scripts/dt.mjs # gestiona automatizaciones desde la terminal
```

`wrangler.jsonc` y `src/brand.ts` se generan desde `templates/` y `directo.config.json` al hacer `npm run setup` (y `npm install`). [CLAUDE.md](CLAUDE.md) explica cómo está organizado el código.

## Licencia

[MIT](LICENSE).

directo es un proyecto independiente, sin relación con ManyChat, Meta, Instagram, Cloudflare ni Anthropic. Sus nombres son marcas de sus dueños y aquí solo se usan para decir con qué funciona directo.
