/**
 * Svi korisnički tekstovi aplikacije MalaMatura (latinica kao izvor;
 * ćirilica se generiše dinamički preko assets/js/transliterate.js).
 */

export const UI_STRINGS = {
  skipToContent: 'Preskoči na glavni sadržaj',
  brandName: 'MalaMatura',
  brandSub: 'Matematika',
  portalLink: 'Svi projekti',
  scriptSwitchLabel: 'Izbor pisma',
  progressCounterSuffix: 'Znam',

  hero: {
    eyebrow: 'ZVKOV PLAN · ZAVRŠNI ISPIT IZ MATEMATIKE',
    titleStart: 'Spremi malu maturu bez panike — ',
    titleHighlight: 'oblast po oblast.',
    lead: 'Ovde je ceo plan gradiva za 8. razred podeljen na 5 zvaničnih oblasti i 3 nivoa težine. Označi svaku temu prema tome koliko si siguran i odmah vidi na čemu treba da poradiš.',
    factTasksLabel: 'zadataka na testu',
    factTimeLabel: 'minuta za rad',
    factPointsLabel: 'maksimalno bodova',
    ctaExplore: 'Kreni u oblasti',
    ctaReminder: 'Podsetnik za ispit'
  },

  readiness: {
    handwrittenTag: 'tvoja sveska za praćenje',
    title: 'Kartica tvoje spremnosti',
    masteredLabel: 'savladano',
    practicingLabel: 'u toku',
    todoLabel: 'još čeka',
    clickHint: 'Klikni na bilo koju oblast da je odmah otvoriš.',
    notes: {
      empty: 'Kreni od osnovnog nivoa — klikni na status pored prve teme koju već znaš!',
      early: 'Odličan početak! Svaka označena tema čini plan pred tobom sve jasnijim.',
      mid: 'Već si na sjajnom putu. Pogledaj oblasti sa kraćom trakom da ujednačiš znanje.',
      high: 'Ozbiljna priprema! Ostale su još finese iz srednjeg i naprednog nivoa.',
      complete: 'Svaka čast — svih 75 tema je označeno kao savladano! Spreman si za ispit.'
    }
  },

  explorer: {
    sectionTitle: 'Mapa oblasti i nivoa',
    viewModeLabel: 'Način pregleda gradiva',
    modeDomains: 'Po oblastima',
    modeDomainsSub: '1 oblast · sva 3 nivoa',
    modeLevels: 'Po nivoima',
    modeLevelsSub: '1 nivo · svih 5 oblasti',
    filterGroupLabel: 'Filter spremnosti',
    filterAll: 'Sve',
    filterTodo: 'Još nisam',
    filterPracticing: 'Vežbam',
    filterMastered: 'Znam',
    searchLabel: 'Pretraži teme',
    searchPlaceholder: 'Traži temu (npr. Pitagora, procenat, medijana...)',
    clearSearch: 'Obriši pretragu',
    showAllDomains: 'Prikaži svih 5 oblasti odjednom',
    showSingleDomain: 'Vrati na jednu oblast',
    domainSelectLabel: 'Izbor matematičke oblasti',
    levelSelectLabel: 'Izbor nivoa postignuća',
    teacherTipTitle: 'Savet nastavnice',
    phase2Badge: 'Zadaci uskoro (Faza 2)',
    topicsUnit: 'tema',
    shownCountPrefix: 'Prikazano tema:',
    emptyTitle: 'Nema tema za ovaj filter',
    emptyText: 'Promeni filter spremnosti ili obriši tekst u pretrazi da ponovo vidiš sve teme.',
    resetFilters: 'Poništi filtere'
  },

  status: {
    todo: 'Još nisam',
    practicing: 'Vežbam',
    mastered: 'Znam',
    cycleHintPrefix: 'Status teme:',
    cycleHintAction: 'klikni za sledeći status'
  },

  roadmap: {
    eyebrow: 'PLAN RAZVOJA APLIKACIJE',
    title: 'Gde su zadaci?',
    intro: 'U ovoj prvoj verziji namerno nema zadataka za rešavanje. Pre nego što krenemo sa vežbanjem, najvažnije je da imaš čistu, preglednu mapu celog gradiva po oblastima i nivoima i da tačno vidiš šta već umeš.',
    phases: [
      {
        code: 'FAZA 1',
        state: 'active',
        badge: 'Aktivno sada',
        title: 'Mapa oblasti, nivoa i lična ček-lista',
        text: 'Svih 5 ZVKOV oblasti, 3 nivoa težine, 75 konkretnih tema, saveti za najčešće greške i praćenje lične spremnosti.'
      },
      {
        code: 'FAZA 2',
        state: 'next',
        badge: 'Uskoro',
        title: 'Interaktivni zadaci po svakoj temi i nivou',
        text: 'Vežbanje bez pogađanja — svaka od 75 tema dobija svoje zadatke sa jasnim koracima rešenja i proverom odmah.'
      },
      {
        code: 'FAZA 3',
        state: 'planned',
        badge: 'U planu',
        title: 'Simulacija završnog ispita',
        text: 'Kompletan probni test od 20 zadataka za 120 minuta sa detaljnim pregledom uspeha po oblastima i nivoima.'
      }
    ]
  },

  reminder: {
    eyebrow: 'KORISNO ZA JUN',
    title: 'Podsetnik za dan ispita',
    structureTitle: 'Kako izgleda test',
    structureItems: [
      'Ukupno 20 zadataka različite težine.',
      'Vreme za rad je tačno 120 minuta (2 sata).',
      'Maksimalno se osvaja 14 bodova (broj tačnih zadataka množi se koeficijentom 0,7).'
    ],
    levelsTitle: 'Raspodela po nivoima',
    toolsTitle: 'Šta nosiš na ispit',
    tacticsTitle: 'Taktika za mirnu glavu'
  },

  actions: {
    printBtn: 'Odštampaj ček-listu',
    resetBtn: 'Resetuj napredak',
    resetConfirmText: 'Sigurno brišeš sve oznake?',
    resetConfirmYes: 'Da, obriši sve',
    resetConfirmCancel: 'Otkaži',
    resetDoneLive: 'Napredak je resetovan na početak.'
  },

  footer: {
    note: 'Tvoj napredak se čuva isključivo u tvom pregledaču — bez registracije, bez reklama i bez praćenja.',
    madeFor: 'Napravljeno za učenike osnovnih škola u Republici Srbiji.',
    portalCta: 'Pogledaj ostale matematičke projekte'
  },

  print: {
    title: 'MalaMatura — Lična ček-lista za završni ispit iz matematike',
    subtitle: 'Zvanični raspored: 5 oblasti · 3 nivoa · 75 tema',
    legend: 'Legenda: [ ] Još nisam   [~] Vežbam   [✓] Znam'
  }
};
