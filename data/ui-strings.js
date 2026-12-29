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
    practiceBtn: 'Vežbaj',
    practiceTopicAriaPrefix: 'Vežbaj temu:',
    bestScorePrefix: 'Najbolje:',
    practiceLevelLabels: {
      basic: 'Vežbaj ceo osnovni nivo (10 zadataka)',
      intermediate: 'Vežbaj ceo srednji nivo (10 zadataka)',
      advanced: 'Vežbaj ceo napredni nivo (10 zadataka)'
    },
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

  practice: {
    dialogLabel: 'Studio za vežbanje zadataka',
    mixedTitlePrefix: 'Mešovito vežbanje',
    closeBtn: 'Zatvori',
    closeAria: 'Zatvori vežbanje',
    taskCounterWord: 'Zadatak',
    correctCounterPrefix: 'Tačno:',
    hintShowBtn: 'Nagoveštaj',
    hintHideBtn: 'Sakrij nagoveštaj',
    hintCardTitle: 'Mali nagoveštaj',
    checkBtn: 'Proveri odgovor',
    nextBtn: 'Sledeći zadatak',
    finishBtn: 'Pogledaj rezultat',
    inputLabel: 'Tvoj odgovor',
    inputPlaceholderFallback: 'Upiši broj...',
    toggleSignLabel: '+/−',
    toggleSignAria: 'Dodaj ili ukloni znak minus',
    commaBtnAria: 'Ubaci decimalni zarez',
    quickInputHint: 'Brzi tasteri za znak i zarez',
    mcGroupLabel: 'Ponuđeni odgovori',
    keyboardTipMc: 'Prečice: tasteri 1–4 biraju opciju, Enter proverava ili ide dalje.',
    keyboardTipNum: 'Savet: Enter proverava odgovor, a sledeći Enter vodi na naredni zadatak.',
    correctPraises: [
      'Tačno! Bravo.',
      'Odlično! Potpuno tačno.',
      'Bravo! Sve je na svom mestu.',
      'Sjajno! Siguran korak.'
    ],
    correctAnswerLabel: 'Tačan odgovor:',
    wrongTitlePrefix: 'Skoro! Tačan odgovor je',
    stepsTitle: 'Postupak korak po korak',
    summaryTitle: 'Runda je završena!',
    summarySubtitleTopic: 'Svaka nova runda donosi sveže brojeve za ovu temu.',
    summarySubtitleLevel: 'Prošao si mešovitu vežbu kroz svih 5 tema ovog nivoa.',
    accuracyLabel: 'tačnosti',
    summaryMessages: {
      perfect: 'Bez greške! Ovu oblast držiš potpuno sigurno u rukama.',
      great: 'Odličan rezultat! Još malo rutine i biće bez greške.',
      good: 'Dobar rad! Pogledaj korake kod zadataka gde je bilo dileme pa probaj novu rundu.',
      keepGoing: 'Svaki pokušaj gradi sigurnost. Obrati pažnju na postupak korak po korak i kreni u novu rundu!'
    },
    markMasteredBtn: 'Označi ovu temu kao Znam ✓',
    markMasteredDone: 'Tema je označena kao Znam ✓',
    markPracticingBtn: 'Označi ovu temu kao Vežbam',
    markPracticingDone: 'Tema je označena kao Vežbam',
    newRoundBtn: 'Nova runda (novi brojevi)',
    backToMapBtn: 'Nazad na mapu oblasti',
    numberLineAriaPrefix: 'Brojevna prava od',
    numberLineAriaTo: 'do',
    numberLineAriaPoint: 'sa označenom tačkom',
    coordinatePlaneAria: 'Pravougli koordinatni sistem',
    lineChartAria: 'Linijski grafikon',
    geometryVisualAria: 'Geometrijska skica za zadatak',
    measurementVisualAria: 'Skica merenja za zadatak',
    dataVisualAria: 'Tabela ili dijagram za zadatak',
    topicTagPrefix: 'Tema'
  },

  exam: {
    dialogLabel: 'Test za osnovni nivo (20 zadataka)',
    codeBadge: 'MA.1 · Test za osnovni nivo',
    title: 'Test za osnovni nivo',
    closeBtn: 'Zatvori',
    closeAria: 'Zatvori test za osnovni nivo',
    bannerNewStamp: 'Novo · 5 oblasti × 4 zadatka',
    bannerBestPrefix: 'Najbolji test:',
    bannerTitle: 'Test za osnovni nivo (20 zadataka)',
    bannerDesc: 'Kompletna provera kroz svih 5 oblasti (po 4 zadatka). Rešavaj slobodnim redosledom, obeleži zadatke za proveru i na kraju pregledaj bodove i korake.',
    bannerCta: 'Otvori test (20 zadataka)',
    bannerCtaRetry: 'Ponovi test (20 zadataka)',
    roadmapCta: 'Otvori test (20 zadataka)',
    roadmapPassedPrefix: 'Odličan rezultat · Najbolji test:',
    roadmapBestPrefix: 'Najbolji test:',
    introStructure: '20 zadataka · 5 oblasti × 4 zadatka',
    introBestLabel: 'Dosadašnji najbolji rezultat:',
    introAttemptsLabel: 'Završenih testova:',
    timerChoiceLabel: 'Izaberi režim tajmera',
    timer60Title: '60 min',
    timer60Desc: 'Preporučeno vreme za ceo osnovni nivo (3 min po zadatku).',
    timerNoneTitle: 'Bez tajmera',
    timerNoneDesc: 'Mirna štoperica bez ograničenja vremena.',
    introNote: 'Možeš slobodno da preskačeš zadatke, obeležiš ih za proveru i vraćaš se. Rezultat, bodove i objašnjenja vidiš kada predaš test.',
    startBtn: 'Započni test',
    backBtn: 'Nazad',
    pauseBtn: 'Pauza',
    resumeBtn: 'Nastavi',
    pausedNotice: 'Tajmer je pauziran. Klikni na Nastavi kada želiš da nastaviš sa merenjem vremena.',
    timeUpNotice: 'Vreme od 60 minuta je isteklo. Dosadašnji odgovori su sačuvani — možeš da ih pregledaš ili predaš test.',
    timerAriaCountdown: 'Preostalo vreme',
    timerAriaStopwatch: 'Proteklo vreme',
    exitConfirmText: 'Prekidaš test? Dosadašnji odgovori neće biti sačuvani.',
    exitConfirmYes: 'Da, prekini test',
    exitConfirmCancel: 'Ostani na testu',
    answeredPrefix: 'Odgovoreno:',
    flaggedPrefix: 'Za proveru:',
    navGridAria: 'Navigacija kroz 20 zadataka testa',
    navItemTaskWord: 'Zadatak',
    navItemAnswered: 'odgovoreno',
    navItemUnanswered: 'neodgovoreno',
    navItemFlagged: 'obeleženo za proveru',
    taskCounterWord: 'Zadatak',
    numPlaceholder: 'Upiši broj...',
    numFormatWarning: 'Proveri zapis broja (npr. −5 ili 3,5).',
    keyboardTipMc: 'Prečice: tasteri 1–4 biraju opciju.',
    prevBtn: 'Prethodni',
    nextBtn: 'Sledeći',
    flagBtn: 'Za proveru',
    flaggedBtn: 'Za proveru ✓',
    submitBtn: 'Predaj test',
    submitConfirmTitle: 'Predaješ test za osnovni nivo?',
    submitAnsweredLabel: 'Odgovoreno:',
    submitUnansweredLabel: 'Neodgovoreno:',
    submitFlaggedLabel: 'Za proveru:',
    submitUnansweredHint: 'Imaš neodgovorenih zadataka — možeš da se vratiš i dopuniš ih pre predaje.',
    submitConfirmYes: 'Da, predaj test',
    submitConfirmCancel: 'Nastavi rad',
    resultsTitle: 'Rezultat testa za osnovni nivo',
    accuracyLabel: 'tačnosti',
    pointsUnit: 'bodova (×0,7)',
    elapsedLabel: 'Utrošeno vreme:',
    scalingNote: 'Orijentacioni preračun za osnovni nivo; završni ispit obuhvata i srednji i napredni nivo.',
    readinessMessages: {
      mastered: 'Odlično! Osnovni nivo držiš potpuno sigurno u rukama i spreman si za zahtevnije zadatke.',
      good: 'Vrlo dobar rezultat! Osnova je čvrsta — pregledaj zadatke gde je bilo grešaka i brzo ćeš biti na maksimumu.',
      partial: 'Dobar temelj! Obrati pažnju na slabije oblasti ispod i provežbaj ih kroz pojedinačne teme.',
      needs_work: 'Dobar početak da tačno vidiš gde trenutno stojiš. Kreni od najslabije oblasti i pažljivo prođi postupke korak po korak.'
    },
    domainAnalysisTitle: 'Analiza po 5 oblasti',
    practiceWeakestBtn: 'Vežbaj najslabiju oblast',
    reviewTitle: 'Pregled svih 20 zadataka',
    filterAllLabel: 'Svi',
    filterWrongLabel: 'Netačni',
    allCorrectNote: 'Svih 20 zadataka je tačno rešeno! Izaberi bilo koji broj iznad da pogledaš postupak.',
    yourAnswerLabel: 'Tvoj odgovor:',
    unansweredValue: 'Nije odgovoreno',
    correctAnswerLabel: 'Tačan odgovor:',
    statusCorrect: 'Tačno',
    statusWrong: 'Netačno',
    statusUnanswered: 'Neodgovoreno',
    newExamBtn: 'Novi test (novih 20 zadataka)',
    backToMapBtn: 'Nazad na mapu oblasti',
    byLevel: {
      basic: {
        dialogLabel: 'Test za osnovni nivo (20 zadataka)',
        codeBadge: 'MA.1 · Test za osnovni nivo',
        title: 'Test za osnovni nivo',
        closeAria: 'Zatvori test za osnovni nivo',
        bannerNewStamp: '5 oblasti × 4 zadatka · 60 min',
        bannerTitle: 'Test za osnovni nivo (20 zadataka)',
        bannerDesc: 'Kompletna provera svih 5 oblasti osnovnog nivoa (po 4 zadatka iz MA.1.1–MA.1.5). Rešavaj slobodnim redosledom, obeleži zadatke za proveru i na kraju pregledaj bodove i korake.',
        roadmapCta: 'Test za osnovni nivo (20)',
        countdownMinutes: 60,
        timerTitle: '60 min',
        timerDesc: 'Preporučeno vreme za ceo osnovni nivo (3 min po zadatku).',
        timeUpNotice: 'Vreme od 60 minuta je isteklo. Dosadašnji odgovori su sačuvani — možeš da ih pregledaš ili predaš test.',
        submitConfirmTitle: 'Predaješ test za osnovni nivo?',
        resultsTitle: 'Rezultat testa za osnovni nivo',
        scalingNote: 'Orijentacioni preračun za osnovni nivo; završni ispit obuhvata i srednji i napredni nivo.',
        readinessMessages: {
          mastered: 'Odlično! Osnovni nivo držiš potpuno sigurno u rukama i spreman si za zahtevnije zadatke.',
          good: 'Vrlo dobar rezultat! Osnova je čvrsta — pregledaj zadatke gde je bilo grešaka i brzo ćeš biti na maksimumu.',
          partial: 'Dobar temelj! Obrati pažnju na slabije oblasti ispod i provežbaj ih kroz pojedinačne teme.',
          needs_work: 'Dobar početak da tačno vidiš gde trenutno stojiš. Kreni od najslabije oblasti i pažljivo prođi postupke korak po korak.'
        }
      },
      intermediate: {
        dialogLabel: 'Test za srednji nivo (20 zadataka)',
        codeBadge: 'MA.2 · Test za srednji nivo',
        title: 'Test za srednji nivo',
        closeAria: 'Zatvori test za srednji nivo',
        bannerNewStamp: 'Novo · 5 oblasti × 4 zadatka · 90 min',
        bannerTitle: 'Test za srednji nivo (20 zadataka)',
        bannerDesc: 'Kompletna provera svih 5 oblasti srednjeg nivoa (po 4 zadatka iz MA.2.1–MA.2.5) sa SVG skicama, graficima i tabelama. Rešavaj slobodnim redosledom, obeleži zadatke i proveri bodove.',
        roadmapCta: 'Test za srednji nivo (20)',
        countdownMinutes: 90,
        timerTitle: '90 min',
        timerDesc: 'Preporučeno vreme za ceo srednji nivo (4,5 min po zadatku).',
        timeUpNotice: 'Vreme od 90 minuta je isteklo. Dosadašnji odgovori su sačuvani — možeš da ih pregledaš ili predaš test.',
        submitConfirmTitle: 'Predaješ test za srednji nivo?',
        resultsTitle: 'Rezultat testa za srednji nivo',
        scalingNote: 'Orijentacioni preračun za srednji nivo; pravi završni ispit kombinuje osnovni, srednji i napredni nivo.',
        readinessMessages: {
          mastered: 'Odlično! Srednji nivo držiš potpuno sigurno u rukama i spreman si za visoke bodove na završnom ispitu.',
          good: 'Vrlo dobar rezultat na srednjem nivou! Pregledaj zadatke gde je bilo grešaka i brzo ćeš biti na maksimumu.',
          partial: 'Dobar napredak na srednjem nivou! Obrati pažnju na najslabiju oblast ispod i provežbaj je kroz pojedinačne teme.',
          needs_work: 'Srednji nivo donosi zahtevnije zadatke — kreni od najslabije oblasti ispod i pažljivo prođi postupke korak po korak.'
        }
      }
    }
  },

  roadmap: {
    eyebrow: 'PLAN RAZVOJA APLIKACIJE',
    title: 'Gde su zadaci?',
    intro: 'Aktivan je ceo Osnovni nivo (MA.1.1–MA.1.5 + Test od 20 zadataka) i ceo Srednji nivo (MA.2.1–MA.2.5 + Test od 20 zadataka) — svih 5 oblasti na oba nivoa, ukupno 50 aktivnih tema i 180 tipova dinamičkih zadataka!',
    phases: [
      {
        code: 'FAZA 1',
        state: 'active',
        badge: 'Aktivno',
        title: 'Mapa oblasti, nivoa i lična ček-lista',
        text: 'Svih 5 ZVKOV oblasti, 3 nivoa težine, 75 konkretnih tema, saveti za najčešće greške i praćenje lične spremnosti.'
      },
      {
        code: 'FAZA 2',
        state: 'active',
        badge: 'Aktivno sada',
        title: 'Interaktivni zadaci po svakoj temi i nivou',
        text: 'Ceo Osnovni nivo (MA.1.1–MA.1.5, 25 tema) i ceo Srednji nivo (MA.2.1–MA.2.5, 25 tema) su potpuno aktivni — ukupno 50 tema i 180 tipova dinamičkih zadataka sa SVG skicama, graficima, tabelama i mešovitim vežbanjem od 10 zadataka! Sledeći korak je Napredni nivo.'
      },
      {
        code: 'FAZA 3',
        state: 'active',
        badge: 'Aktivno (Osnovni + Srednji)',
        title: 'Simulacija završnog ispita',
        text: 'Aktivni su puni testovi od 20 zadataka (po 4 iz svake od 5 oblasti) i za Osnovni nivo (60 min) i za Srednji nivo (90 min), sa tajmerom, obeležavanjem za proveru, analizom po oblastima i pregledom postupka za svaki zadatak.'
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
