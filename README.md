# Kottens hotell

Hjälp gästerna till rätt rum – rumsnumret är en adress. För förskoleklass–åk 3. Del av
[skolappar.org](https://www.skolappar.org/app/lilla-hotellet).

**Lgr22:** MA.1-3.1.1 (tal för antal och ordning), MA.1-3.1.2 (positionssystemet),
MA.1-3.1.5 (tal i elevnära situationer).

Rum 34 ligger på våning 3 och är den fjärde dörren från hissen: tiotalet är våningen, entalet dörren.

## Fyra nivåer
1. **Våningen** – gästen säger sitt rumsnummer; barnet trycker på rätt hissknapp.
2. **Dörren** – åk hiss och knacka på rätt dörr. Dörrarna har nummer.
3. **Räkna dörrarna** – samma sak utan nummer på dörrarna: räkna från hissen.
4. **Vilket rum?** – en gäst vinkar från sitt rum; välj numret (42 och 24 står bredvid varandra).

## Filer
- `index.html`, `style.css`, `app.js` – appen, inga beroenden
- `hotell.js` – våningar, rum, gäster, nivåer och repliker (talen läses upp i ord)
- `bilder/` – gästerna, ritade med Shipholms `draw`; `kotten/` – Kottens officiella figurer
- `ljud/` – repliker inspelade med OmniVoice (CC BY-NC); `ljud/lines.json` id → text
- `sw.js` – tar bort den tidigare versionens offline-cache
- `verify.cjs` – spelar alla nivåer i Playwright (`node verify.cjs`, server på port 8767)

Statisk sajt, byggs av Shipholm från `Dockerfile` (nginx).
