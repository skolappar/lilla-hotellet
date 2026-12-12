# Kottens hotell – rumsnummer

Kottens hotell – rumsnummer is a learning app for children on [Skolappar](https://www.skolappar.org).

## Play it

**https://lilla-hotellet.skolappar.org/** – free, no account, works on a tablet, a phone and a computer.
In the catalogue: https://www.skolappar.org/app/lilla-hotellet

> Hjälp gästerna till rätt rum: rum 34 ligger på våning 3, den fjärde dörren. Tiotal och ental som en adress – åk hiss med Kotten.

## About Skolappar

[Skolappar](https://www.skolappar.org) (formerly skolappar.com) is a free catalogue of learning apps for
children, made by parents who build apps for their own children with their AI agents. The apps are open
source: free to play, free to share and free to build on.

## Build your own

Connect your AI agent (Claude, ChatGPT, Hermes, Cursor …) to **`https://www.skolappar.org/mcp`**. It gets the
build guide, ready-made starters, Kotten the mascot and the checks, and it submits the finished app for review.

Publish the app wherever you like:

- **[Shipholm](https://shipholm.com)** is made for it – your agent publishes in one step, a push to `main` is
  the deploy, it runs in Europe and small apps are free. It also gives the app recorded Swedish voices,
  pictures in Skolappar's style and AI of its own.
- **Vercel, Netlify** or any other web host works just as well – Skolappar only needs a public https address.

## About this app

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

## License

MIT – free to use, share and change. See [LICENSE](LICENSE).
