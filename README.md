# MalaMatura — Matematika

Besplatna, offline-ready interaktivna web aplikacija za pripremu završnog ispita (male mature) iz matematike u Republici Srbiji, usklađena sa zvaničnim ZVKOV obrazovnim standardima (5–8. razred).

- **Aplikacija uživo:** https://milosprofessor.github.io/MalaMatura/
- **Portal projekata:** https://milosprofessor.github.io/

## Šta aplikacija sadrži

- **5 zvaničnih ZVKOV oblasti × 3 nivoa težine = 75 tema** (`MA.1.1`–`MA.3.5`): Brojevi i operacije sa njima, Algebra i funkcije, Geometrija, Merenje i Obrada podataka — svaka tema sa savetom nastavnice za najčešće greške.
- **Vežbaonica sa 270 dinamičkih tipova zadataka** (svih 15 modula aktivno): beskonačne varijacije zadataka sa pravim vertikalnim razlomcima, potkorenim veličinama, 3D presecima, obrtnim telima, mrežama, koordinatnim sistemima, tabelama, dijagramima, nagoveštajem i postupkom korak po korak.
- **5 režima testova**:
  - **Probna mala matura** (20 zadataka: 8 osnovnih + 7 srednjih + 5 naprednih, 120 min, bodovanje `× 0,7` do 14 bodova),
  - **Brzi mini-test** (10 zadataka: 4O + 4S + 2N, 30 min, do 7 bodova),
  - **Testovi po nivoima** (Osnovni 60 min, Srednji 90 min, Napredni 120 min — po 20 zadataka).
- **Alati za nastavu i učionicu**: deterministički **odeljenski kod (seed)** i link za deljenje identičnog testa celom odeljenju, kao i **A4 štampa radnog lista** sa posebnim **ključem za nastavnike**.
- **Ilustrovani Podsetnik formula**: 5 preglednih tabova sa geometrijskim crtežima i Pitagorinim teoremama (prizma i piramida preko `B` i `M`; kocka, kvadar i pravilni tetraedar konačnim formulama; obrtna tela, ravanske figure, algebra i jedinice) — dostupan pri vežbanju, isključen na probnim testovima.
- **Kalendar vežbanja („Dnevnik rada“)**: dnevno praćenje broja zadataka, tačnosti, raspodele po oblastima i aktivnog vremena (automatski se pauzira kad učenik napusti karticu), izbor dnevnog cilja (`5 / 10 / 20`), serije dana, 7-dnevni grafikon ritma i 6 školskih pečata (bedževa).
- **Latinica i Ћирилица (`Lat | Ћир`)**: potpuno preslovljavanje cele aplikacije uz zaštitu matematičkih oznaka, rimskih brojeva, odeljenja i mernih jedinica.
- **Privatnost i offline rad (PWA)**: sav napredak se čuva isključivo u pregledaču (`localStorage`), bez registracije i bez spoljnih zavisnosti.

## Lokalno pokretanje

```bash
python3 -m http.server 8000
```

Zatim otvori `http://localhost:8000/` u pregledaču.

## Automatska QA verifikacija

```bash
node scripts/qa_verify_all.mjs
```
