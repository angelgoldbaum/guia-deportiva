# Guía Deportiva TV

Guía de TV deportiva para México: a qué hora (horario de **Tijuana**) y **dónde ver** cada partido.
Web instalable (PWA), sin cuentas: todo se guarda en el dispositivo.

## Qué hace
- **Guía del día**: Liga MX, NFL, NBA, MLB, MLS, LaLiga, Premier, F1 (por sesión), torneos FIFA, UEFA y Concacaf.
- **Dónde ver en México** en cada partido, con aviso de «Verificar» cuando las fuentes no coinciden, y las transmisiones de EE. UU. como referencia.
- **Mis plataformas**: marca las que tienes; la guía te dice «✓ Lo tienes» y puede filtrar solo lo que puedes ver.
- **Mi agenda**: guarda partidos con ☆, avisa si se empalman y los exporta a tu calendario (.ics) con recordatorio 15 min antes.
- **Corregir** (✎): si un partido sale en otro canal, lo corriges y se queda guardado.

## Datos
Un workflow de GitHub Actions (`.github/workflows/deploy.yml`) corre cada 15 min, descarga los datos
y vuelve a publicar la página (ESPN bloquea las llamadas directas desde el navegador del celular).

Para saber dónde ver cada partido, en este orden de prioridad:
1. Correcciones del usuario (✎ en la app, guardadas en el dispositivo).
2. `src/data/matches-mx.ts`: canal por partido cargado a mano.
3. JustWatch Deportes México (`scripts/justwatch.ts`): plataformas de streaming por partido.
4. `src/data/rights.ts`: reglas por liga/equipo (temporada 2026-27).

- Horarios y resultados: API pública de ESPN (`site.api.espn.com`).
- Plataformas: `src/data/platforms.ts`. Ligas: `src/data/leagues.ts`.

## Desarrollo
```bash
npm install
npm run dev      # servidor local
npm run build    # genera dist/ (lista para subir a cualquier hosting estático)
```
