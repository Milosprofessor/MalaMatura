# MalaMatura — Matematika

Pregledna mapa gradiva, nivoa težine i lična ček-lista spremnosti za završni ispit (malu maturu) iz matematike u Republici Srbiji.

- **Aplikacija uživo:** https://milosprofessor.github.io/MalaMatura/
- **Portal projekata:** https://milosprofessor.github.io/

## Šta sadrži Faza 1

- Svih **5 zvaničnih ZVKOV oblasti**: Brojevi i operacije sa njima, Algebra i funkcije, Geometrija, Merenje i Obrada podataka.
- Svaka oblast je podeljena na **3 nivoa postignuća** (Osnovni, Srednji, Napredni) sa po 5 tema — ukupno **75 tema** sa savetima za najčešće greške.
- Dva načina istraživanja: **Po oblastima** i **Po nivoima**, uz filter spremnosti i brzu pretragu na latinici i ćirilici.
- Prekidač **Lat | Ћир** sa zaštitom matematičkih zapisa i mernih jedinica.
- Lokalno čuvanje napretka u `localStorage` i čist prikaz za štampanje ček-liste.

> U Fazi 1 namerno nema zadataka za rešavanje — cilj je kristalno jasna mapa oblasti i nivoa. Interaktivni zadaci po temama i nivoima stižu u Fazi 2.

## Lokalno pokretanje

```bash
python3 -m http.server 8000
```

Zatim otvori `http://localhost:8000/` u pregledaču.

## QA provera

```bash
node scripts/qa_verify_all.mjs
```
