# Entrena tu feedback

App para que jefaturas preparen, practiquen y mejoren sus conversaciones de feedback (modelo STARPA) y sus planes de acción.

| Etapa | Qué pasa |
| --- | --- |
| 1. Prepara tu feedback | Persona, actitud esperada y las seis partes de STARPA |
| 2. Practica la conversación | Chat con la persona del equipo, que cede o se cierra según los méritos |
| 3. Retroalimentación | % y argumento por punto, promedio y dos recomendaciones |
| 4. Construye el plan de acción | Los seis puntos del modelo de plan |
| 5. Retroalimentación del plan | Los seis puntos, más realismo, coherencia y claridad |
| 6. Conversa el plan | Chat para acordar el plan |
| 7. Retroalimentación final | Lo anterior, más indagación y co-construcción |

Se puede entrar directo a la etapa 4 desde el inicio o desde la etapa 1.

## Publicarla

### 1. Consigue una clave de Claude

En https://platform.claude.com crea una cuenta, carga saldo y genera una clave en **API keys**. La API se paga por uso y es independiente de una suscripción a Claude. Define también un límite de gasto mensual.

### 2. Súbela a GitHub

1. Descomprime el archivo.
2. En GitHub, crea un repositorio nuevo, **privado** y vacío.
3. Elige **uploading an existing file** y arrastra el *contenido* de la carpeta `entrena-feedback` (no la carpeta), de modo que `package.json` quede en la raíz.
4. Confirma con **Commit changes**.

Con la terminal, desde la carpeta del proyecto:

```bash
git init -b main
git add .
git commit -m "Primera versión"
git remote add origin https://github.com/TU-USUARIO/TU-REPO.git
git push -u origin main
```

### 3. Publícala en Vercel

1. En https://vercel.com/new importa el repositorio. Vercel reconoce Next.js solo.
2. En **Environment Variables** agrega:

| Variable | Valor |
| --- | --- |
| `ANTHROPIC_API_KEY` | Tu clave de Claude (obligatoria) |
| `CODIGO_ACCESO` | Un código que les darás a los participantes (muy recomendado) |
| `CLAUDE_MODEL` | Opcional. Por defecto, `claude-sonnet-5-6` |

3. Presiona **Deploy**.

Si cambias una variable después, vuelve a desplegar para que se aplique. Sin `CODIGO_ACCESO`, cualquiera que tenga el enlace puede usar la app con cargo a tu clave.

**Nunca subas la clave a GitHub.** Va solo en Vercel o en tu archivo local `.env.local`, que Git ignora.

## Probarla en tu computador

Necesitas Node.js 22 o superior.

```bash
npm install
cp .env.example .env.local   # y completa la clave
npm run dev
```

Abre http://localhost:3000.

## Qué cambiar y dónde

| Quiero cambiar… | Archivo |
| --- | --- |
| Definiciones de STARPA, criterios del plan, actitudes y saludos | `lib/modelo.ts` |
| Cómo se comporta el chatbot y qué tan exigente es la evaluación | `lib/prompts.ts` |
| Colores | Primeras líneas de `app/globals.css` |
| Textos de las pantallas | `components/App.tsx` |

## Cómo funciona

- **Actitud del chatbot.** Parte en 78, 50 o 14 de 100 según la actitud elegida. Cada mensaje la sube hasta 15 puntos o la baja hasta 20. El participante no ve el número: al final ve cómo empezó y cómo terminó la persona.
- **Promedio.** Lo calcula el código como promedio simple de los puntos evaluados.
- **Evidencias en una oportunidad.** Si se dejan vacías, el punto aparece como «No aplica» y no afecta el promedio.
- **Privacidad.** No hay base de datos. Lo escrito queda en el navegador de cada participante y se envía a la API de Claude para generar las respuestas. En un computador compartido, conviene terminar con **Empezar con otro caso** y luego **Borrar todo**.
