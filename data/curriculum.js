/**
 * Zvanični kurikulum završnog ispita (male mature) iz matematike u Republici Srbiji
 * Usklađeno prema ZVKOV obrazovnim standardima (5 oblasti × 3 nivoa × 5 tema = 75 tema).
 * Matematički izrazi i simboli koji ne smeju da se preslovljavaju u ćirilicu
 * označeni su sa [[...]].
 */

export const EXAM_INFO = {
  totalTasks: 20,
  durationMinutes: 120,
  maxPoints: 14,
  pointCoefficient: '0,7',
  levelBreakdown: [
    { id: 'basic', countLabel: '8–9 zadataka', shareLabel: '40–45%' },
    { id: 'intermediate', countLabel: '6–7 zadataka', shareLabel: '30–35%' },
    { id: 'advanced', countLabel: '4–5 zadataka', shareLabel: '20–25%' }
  ],
  allowedTools: [
    'Grafitna olovka i gumica',
    'Plava hemijska olovka (za konačne odgovore)',
    'Lenjir i trougao',
    'Šestar'
  ],
  forbiddenTools: 'Digitron (kalkulator), mobilni telefon i pametni sat nisu dozvoljeni na ispitu.',
  examTips: [
    'Prvo reši sve osnovne zadatke koji su ti odmah jasni — tako brzo osiguravaš miran početak i skoro polovinu testa.',
    'U geometriji i merenju uvek napravi urednu skicu grafitnom olovkom i na njoj obeleži date veličine.',
    'Poslednjih 15 minuta odvoji za proveru predznaka, mernih jedinica i uredno prepisivanje konačnih odgovora plavom hemijskom.'
  ]
};

export const LEVELS = [
  {
    id: 'basic',
    order: 1,
    code: 'MA.1',
    name: 'Osnovni nivo',
    shortName: 'Osnovni',
    steps: 1,
    examCount: '~8–9 zadataka',
    examShare: '40–45%',
    methodicDescription:
      'Tvoj siguran temelj. Ovde proveravaš osnovna pravila računanja, formule, merne jedinice i čitanje tabela i grafikona u direktnim situacijama. Kada savladaš ovaj nivo, već držiš skoro polovinu testa u svojim rukama.'
  },
  {
    id: 'intermediate',
    order: 2,
    code: 'MA.2',
    name: 'Srednji nivo',
    shortName: 'Srednji',
    steps: 2,
    examCount: '~6–7 zadataka',
    examShare: '30–35%',
    methodicDescription:
      'Tvoj korak ka visokom skoru. Ovde povezuješ više znanja u jednom zadatku — prevodiš priču u jednačinu, kombinuješ osobine figura i razmišljaš u više koraka.'
  },
  {
    id: 'advanced',
    order: 3,
    code: 'MA.3',
    name: 'Napredni nivo',
    shortName: 'Napredni',
    steps: 3,
    examCount: '~4–5 zadataka',
    examShare: '20–25%',
    methodicDescription:
      'Tvoj prostor za majstorstvo. Ovi zadaci nemaju gotov recept — traže kreativnost, povezivanje različitih oblasti i samostalno građenje strategije.'
  }
];

export const DOMAINS = [
  {
    id: 'brojevi-operacije',
    number: '01',
    codePattern: 'MA.x.1',
    colorKey: 'd1',
    icon: 'numbers',
    title: 'Brojevi i operacije sa njima',
    shortTitle: 'Brojevi i operacije',
    description:
      'Ova oblast je temelj cele matematike — tu su svi brojevi od petog do osmog razreda, od celih brojeva i razlomaka do kvadratnog korena i procenata. Ovde najbrže osvajaš sigurne poene ako računaš mirno i pratiš redosled koraka.',
    levels: {
      basic: {
        code: 'MA.1.1',
        tip: 'Najviše poena se gubi na minusu ispred zagrade i zaboravljanju da množenje i deljenje imaju prednost nad sabiranjem i oduzimanjem. Uvek još jednom proveri predznak!',
        topics: [
          {
            id: 'brojevi-operacije:basic:1',
            title: 'Čitanje, zapisivanje, upoređivanje i predstavljanje brojeva na brojevnoj pravoj',
            grade: '5–6. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'brojevi-operacije:basic:2',
            title: 'Osnovne računske operacije sa celim brojevima, razlomcima i decimalnim brojevima i redosled operacija',
            grade: '5–6. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'brojevi-operacije:basic:3',
            title: 'Deljivost prirodnih brojeva, prosti i složeni brojevi, NZD i NZS',
            grade: '5. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'brojevi-operacije:basic:4',
            title: 'Suprotan broj, apsolutna vrednost i zaokrugljivanje decimalnih brojeva',
            grade: '5–6. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'brojevi-operacije:basic:5',
            title: 'Osnovno izračunavanje procenta od datog broja u svakodnevnim situacijama (popust, deo celine)',
            grade: '6–7. razred',
            taskStatus: 'coming_soon'
          }
        ]
      },
      intermediate: {
        code: 'MA.2.1',
        tip: 'Kod procenata uvek prvo odredi kojoj vrednosti odgovara [[100%]]. Ako izraz sadrži trećine, šestine ili sedmine, sve pretvori u razlomke.',
        topics: [
          {
            id: 'brojevi-operacije:intermediate:1',
            title: 'Složeni brojevni izrazi sa razlomcima, decimalnim brojevima, zagradama i stepenima',
            grade: '6–7. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'brojevi-operacije:intermediate:2',
            title: 'Pretvaranje razlomaka u decimalne brojeve i obrnuto u višestepenom računanju',
            grade: '6–7. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'brojevi-operacije:intermediate:3',
            title: 'Kvadriranje, kvadratni koren i procena vrednosti korena između dva uzastopna cela broja',
            grade: '7. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'brojevi-operacije:intermediate:4',
            title: 'Razmera, proporcija i podela u datom odnosu u realnim situacijama',
            grade: '7. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'brojevi-operacije:intermediate:5',
            title: 'Procentni račun: povećanje i smanjenje za procenat i određivanje celine na osnovu procenta',
            grade: '7. razred',
            taskStatus: 'coming_soon'
          }
        ]
      },
      advanced: {
        code: 'MA.3.1',
        tip: 'Poskupljenje i pojeftinjenje za isti procenat NE vraćaju cenu na staru — svaka promena računa se od nove osnovice! I zapamti: zbir korena nije koren zbira.',
        topics: [
          {
            id: 'brojevi-operacije:advanced:1',
            title: 'Operacije sa realnim i iracionalnim brojevima, delimično korenovanje i racionalisanje imenioca',
            grade: '7–8. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'brojevi-operacije:advanced:2',
            title: 'Uzastopne procentne promene (višestruki popusti, poskupljenja, smese i kamate)',
            grade: '7–8. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'brojevi-operacije:advanced:3',
            title: 'Složeni tekstualni problemi sa razmerama i složenom proporcionalnošću',
            grade: '7–8. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'brojevi-operacije:advanced:4',
            title: 'Svojstva deljivosti, ostaci pri deljenju i logički problemi sa ciframa i zapisom brojeva',
            grade: '5–8. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'brojevi-operacije:advanced:5',
            title: 'Procena i upoređivanje vrednosti složenih izraza sa korenima i stepenima bez kalkulatora',
            grade: '7–8. razred',
            taskStatus: 'coming_soon'
          }
        ]
      }
    }
  },
  {
    id: 'algebra-funkcije',
    number: '02',
    codePattern: 'MA.x.2',
    colorKey: 'd2',
    icon: 'algebra',
    title: 'Algebra i funkcije',
    shortTitle: 'Algebra i funkcije',
    description:
      'Ovde slova zamenjuju nepoznate brojeve, a jednačine i grafikoni prevode životne priče na jezik matematike. Kada savladaš polinome, jednačine i linearnu funkciju, ova oblast postaje najpredvidivija na ispitu.',
    levels: {
      basic: {
        code: 'MA.1.2',
        tip: 'Kada prebacuješ član na drugu stranu jednačine, obavezno mu promeni znak. U koordinatnom sistemu prva koordinata je [[x]] (levo–desno), a druga [[y]] (gore–dole).',
        topics: [
          {
            id: 'algebra-funkcije:basic:1',
            title: 'Izračunavanje brojne vrednosti jednostavnih algebarskih izraza',
            grade: '6–7. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'algebra-funkcije:basic:2',
            title: 'Sređivanje monoma i sabiranje i oduzimanje polinoma',
            grade: '7. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'algebra-funkcije:basic:3',
            title: 'Rešavanje osnovnih linearnih jednačina sa jednom nepoznatom',
            grade: '5–6. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'algebra-funkcije:basic:4',
            title: 'Očitavanje i ucrtavanje tačaka u pravouglom koordinatnom sistemu',
            grade: '6–7. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'algebra-funkcije:basic:5',
            title: 'Čitanje osnovnih informacija sa grafika funkcije (vrednost funkcije, rast i opadanje)',
            grade: '7–8. razred',
            taskStatus: 'coming_soon'
          }
        ]
      },
      intermediate: {
        code: 'MA.2.2',
        tip: 'Kod kvadrata binoma ne zaboravi dvostruki proizvod u sredini! Kod nejednačina okreni znak nejednakosti kada množiš ili deliš negativnim brojem.',
        topics: [
          {
            id: 'algebra-funkcije:intermediate:1',
            title: 'Množenje polinoma, kvadrat binoma i razlika kvadrata',
            grade: '7. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'algebra-funkcije:intermediate:2',
            title: 'Rastavljanje polinoma na činioce (izvlačenje zajedničkog činioca i primena formula)',
            grade: '7. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'algebra-funkcije:intermediate:3',
            title: 'Linearne jednačine i nejednačine sa zagradama i razlomcima i prikaz rešenja na brojevnoj pravoj',
            grade: '6–8. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'algebra-funkcije:intermediate:4',
            title: 'Sistemi dve linearne jednačine sa dve nepoznate (metoda zamene i suprotnih koeficijenata)',
            grade: '8. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'algebra-funkcije:intermediate:5',
            title: 'Linearna funkcija ([[y = kx + n]]): crtanje grafika, nula, znak, preseci sa osama i tok funkcije',
            grade: '8. razred',
            taskStatus: 'coming_soon'
          }
        ]
      },
      advanced: {
        code: 'MA.3.2',
        tip: 'Uvek zapiši šta predstavlja nepoznata, a na kraju ponovo pročitaj pitanje — često se ne traži samo [[x]], nego zbir ili cena posle popusta.',
        topics: [
          {
            id: 'algebra-funkcije:advanced:1',
            title: 'Uprošćavanje složenih algebarskih izraza kombinovanjem formula i rastavljanja na činioce',
            grade: '7–8. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'algebra-funkcije:advanced:2',
            title: 'Postavljanje i rešavanje složenih tekstualnih zadataka pomoću jednačina i sistema (kretanje, rad, godine, cene, smese)',
            grade: '7–8. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'algebra-funkcije:advanced:3',
            title: 'Primena linearne funkcije i direktne/obrnute proporcionalnosti u realnim situacijama (tarife, troškovi, presek dva grafika)',
            grade: '8. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'algebra-funkcije:advanced:4',
            title: 'Određivanje nepoznatih parametara u linearnoj funkciji i sistemima (paralelne prave, prolazak kroz zadate tačke)',
            grade: '8. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'algebra-funkcije:advanced:5',
            title: 'Složene nejednačine i sistemi uslova povezani sa celobrojnim rešenjima',
            grade: '7–8. razred',
            taskStatus: 'coming_soon'
          }
        ]
      }
    }
  },
  {
    id: 'geometrija',
    number: '03',
    codePattern: 'MA.x.3',
    colorKey: 'd3',
    icon: 'geometry',
    title: 'Geometrija',
    shortTitle: 'Geometrija',
    description:
      'Geometrija razvija tvoj osećaj za oblike, svojstva figura, prostor i logičko zaključivanje — od uglova i trouglova na papiru do preseka tela u prostoru. Dobra skica olovkom ovde rešava više od pola zadatka.',
    levels: {
      basic: {
        code: 'MA.1.3',
        tip: 'Na skici odmah obeleži jednake stranice, paralelne prave i prave uglove. Ne mešaj visinu, težišnu duž i simetralu ugla!',
        topics: [
          {
            id: 'geometrija:basic:1',
            title: 'Vrste uglova, uporedni, unakrsni i uglovi sa paralelnim i normalnim kracima',
            grade: '5–6. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'geometrija:basic:2',
            title: 'Osnovne osobine trougla i četvorougla (zbir uglova, vrste trouglova i četvorouglova)',
            grade: '6. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'geometrija:basic:3',
            title: 'Osna i centralna simetrija, translacija i prepoznavanje simetričnih figura',
            grade: '5–6. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'geometrija:basic:4',
            title: 'Elementi kruga i kružnice i uzajamni položaj prave i kružnice',
            grade: '5. i 7. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'geometrija:basic:5',
            title: 'Prepoznavanje geometrijskih tela (prizma, piramida, valjak, kupa, lopta), njihovih elemenata i mreža',
            grade: '5. i 8. razred',
            taskStatus: 'coming_soon'
          }
        ]
      },
      intermediate: {
        code: 'MA.2.3',
        tip: 'Kod Pitagorine teoreme prvo pronađi hipotenuzu (stranicu naspram ugla od [[90°]]). Kod centralnog i periferijskog ugla proveri da li stoje nad istim lukom.',
        topics: [
          {
            id: 'geometrija:intermediate:1',
            title: 'Podudarnost trouglova i primena osobina jednakokrakog i jednakostraničnog trougla',
            grade: '6. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'geometrija:intermediate:2',
            title: 'Primena Pitagorine teoreme na pravougli, jednakokraki, jednakostranični trougao i četvorouglove',
            grade: '7. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'geometrija:intermediate:3',
            title: 'Mnogougao: zbir uglova, broj dijagonala i svojstva pravilnog mnogougla',
            grade: '7. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'geometrija:intermediate:4',
            title: 'Centralni i periferijski ugao nad kružnim lukom i svojstva tangente kružnice',
            grade: '7. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'geometrija:intermediate:5',
            title: 'Sličnost trouglova, koeficijent sličnosti i Talesova teorema',
            grade: '8. razred',
            taskStatus: 'coming_soon'
          }
        ]
      },
      advanced: {
        code: 'MA.3.3',
        tip: 'Stereometriju ne rešavaj „u glavi“ — sa strane nacrtaj poseban pravougli trougao iz preseka tela i razlikuj visinu piramide ([[H]]) od apoteme ([[h]]).',
        topics: [
          {
            id: 'geometrija:advanced:1',
            title: 'Višestepena primena Pitagorine teoreme u složenim ravanskim figurama i koordinatnom sistemu',
            grade: '7–8. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'geometrija:advanced:2',
            title: 'Kombinovanje sličnosti trouglova, podudarnosti i osobina četvorouglova i kružnice u zaključivanju i dokazima',
            grade: '7–8. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'geometrija:advanced:3',
            title: 'Karakteristični preseci geometrijskih tela (dijagonalni, osni i poprečni presek prizme, piramide, valjka i kupe)',
            grade: '8. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'geometrija:advanced:4',
            title: 'Primena Pitagorine teoreme u prostoru (prostorna dijagonala, bočna ivica, apotema, izvodnica)',
            grade: '8. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'geometrija:advanced:5',
            title: 'Prostorne relacije pravih i ravni i povezivanje ravanskih mreža sa izgledom i dimenzijama tela',
            grade: '6–8. razred',
            taskStatus: 'coming_soon'
          }
        ]
      }
    }
  },
  {
    id: 'merenje',
    number: '04',
    codePattern: 'MA.x.4',
    colorKey: 'd4',
    icon: 'measurement',
    title: 'Merenje',
    shortTitle: 'Merenje',
    description:
      'Merenje povezuje matematiku sa stvarnim svetom: koliko boje treba za zidove, koliko litara staje u posudu ili kolika je površina placa. Sve se svodi na tačan izbor formule i oprez sa mernim jedinicama.',
    levels: {
      basic: {
        code: 'MA.1.4',
        tip: 'Pre ubacivanja brojeva u formulu svedi SVE veličine na istu mernu jedinicu i pazi na kvadratne ([[×100]]) i kubne ([[×1000]]) prelaze.',
        topics: [
          {
            id: 'merenje:basic:1',
            title: 'Pretvaranje osnovnih mernih jedinica za dužinu, masu, vreme i novac',
            grade: '5–6. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'merenje:basic:2',
            title: 'Merenje uglova i računanje sa stepenima, minutima i sekundama',
            grade: '5. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'merenje:basic:3',
            title: 'Obim i površina kvadrata, pravougaonika i trougla',
            grade: '5–6. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'merenje:basic:4',
            title: 'Pretvaranje jedinica za površinu (ar, hektar) i zapreminu ([[1 dm³ = 1 l]])',
            grade: '5–6. i 8. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'merenje:basic:5',
            title: 'Razmera na geografskoj karti i planu u osnovnim situacijama',
            grade: '7. razred',
            taskStatus: 'coming_soon'
          }
        ]
      },
      intermediate: {
        code: 'MA.2.4',
        tip: 'Uvek proveri da li je dat poluprečnik ([[r]]) ili prečnik ([[2r]]), i da li ostavljaš [[π]] ili koristiš [[3,14]]. Kod piramide i kupe zapreminu deli sa 3!',
        topics: [
          {
            id: 'merenje:intermediate:1',
            title: 'Obim i površina paralelograma, romba, trapeza i deltoida',
            grade: '6–7. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'merenje:intermediate:2',
            title: 'Obim i površina kruga, dužina kružnog luka i površina kružnog isečka i prstena',
            grade: '7. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'merenje:intermediate:3',
            title: 'Površina i zapremina prave prizme (kocka, kvadar, trostrana i pravilna šestostrana) i valjka',
            grade: '8. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'merenje:intermediate:4',
            title: 'Površina i zapremina pravilne piramide, kupe i lopte',
            grade: '8. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'merenje:intermediate:5',
            title: 'Obim i površina složenih ravanskih figura rastavljanjem ili dopunjavanjem',
            grade: '6–7. razred',
            taskStatus: 'coming_soon'
          }
        ]
      },
      advanced: {
        code: 'MA.3.4',
        tip: 'Kod bazena bez poklopca ili otvorene kutije ne prepisuj napamet celu formulu za površinu — prvo prebroj koje strane zaista postoje!',
        topics: [
          {
            id: 'merenje:advanced:1',
            title: 'Složeni problemi sa površinom i zapreminom geometrijskih tela uz primenu Pitagorine teoreme',
            grade: '8. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'merenje:advanced:2',
            title: 'Promena površine i zapremine pri proporcionalnoj promeni dimenzija (faktor [[k]], [[k²]], [[k³]])',
            grade: '7–8. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'merenje:advanced:3',
            title: 'Kombinovana i izdubljena tela, prelivanje tečnosti i praktični problemi (pakovanje, krečenje, kapacitet)',
            grade: '8. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'merenje:advanced:4',
            title: 'Obrtanje ravanskih figura oko ose i izračunavanje površine i zapremine nastalih obrtnih tela',
            grade: '8. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'merenje:advanced:5',
            title: 'Određivanje nepoznatih dimenzija tela na osnovu date površine, zapremine ili mreže',
            grade: '8. razred',
            taskStatus: 'coming_soon'
          }
        ]
      }
    }
  },
  {
    id: 'obrada-podataka',
    number: '05',
    codePattern: 'MA.x.5',
    colorKey: 'd5',
    icon: 'data',
    title: 'Obrada podataka',
    shortTitle: 'Obrada podataka',
    description:
      'Tabele, dijagrami, ankete i proseci ocena su svuda oko tebe — ova oblast uči kako da iz podataka brzo i tačno izvučeš zaključak. Traži bistru glavu i pažljivo čitanje, uz manje složenog računa.',
    levels: {
      basic: {
        code: 'MA.1.5',
        tip: 'Uvek prvo pogledaj naslov dijagrama, nazive osa i koliko vredi jedan podeok na skali — najčešće greške nastaju zbog brzopletog čitanja skale.',
        topics: [
          {
            id: 'obrada-podataka:basic:1',
            title: 'Čitanje i dopunjavanje jednostavnih tabela podataka',
            grade: '5–6. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'obrada-podataka:basic:2',
            title: 'Očitavanje vrednosti sa stubičastih, linijskih i kružnih dijagrama',
            grade: '5–7. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'obrada-podataka:basic:3',
            title: 'Upoređivanje podataka, pronalaženje najmanje i najveće vrednosti i njihove razlike',
            grade: '5–6. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'obrada-podataka:basic:4',
            title: 'Izračunavanje aritmetičke sredine (proseka) malog skupa brojeva',
            grade: '6–8. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'obrada-podataka:basic:5',
            title: 'Povezivanje podataka iz tabele sa odgovarajućim grafičkim prikazom',
            grade: '5–7. razred',
            taskStatus: 'coming_soon'
          }
        ]
      },
      intermediate: {
        code: 'MA.2.5',
        tip: 'Pre traženja medijane OBAVEZNO poređaj brojeve od najmanjeg ka najvećem! Kod tabele učestalosti deli ukupnim brojem ispitanika, ne brojem redova.',
        topics: [
          {
            id: 'obrada-podataka:intermediate:1',
            title: 'Izračunavanje aritmetičke sredine iz tabele učestalosti (težinski prosek)',
            grade: '7–8. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'obrada-podataka:intermediate:2',
            title: 'Određivanje medijane i moda skupa podataka',
            grade: '8. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'obrada-podataka:intermediate:3',
            title: 'Povezivanje kružnog dijagrama sa procentima i uglovima kružnih isečaka',
            grade: '7–8. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'obrada-podataka:intermediate:4',
            title: 'Čitanje i poređenje podataka sa uporednih stubičastih i višestrukih linijskih dijagrama',
            grade: '7–8. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'obrada-podataka:intermediate:5',
            title: 'Određivanje nedostajućeg podatka kada je poznata aritmetička sredina skupa',
            grade: '7–8. razred',
            taskStatus: 'coming_soon'
          }
        ]
      },
      advanced: {
        code: 'MA.3.5',
        tip: 'Svaku ponuđenu tvrdnju o grafikonu proveri računom, nikad „od oka“. Veći procenat u manjoj grupi ne znači nužno veći broj ljudi!',
        topics: [
          {
            id: 'obrada-podataka:advanced:1',
            title: 'Kombinovano tumačenje više izvora podataka (tabela, dijagram i tekstualni uslovi)',
            grade: '7–8. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'obrada-podataka:advanced:2',
            title: 'Promena aritmetičke sredine, medijane i moda pri dodavanju ili uklanjanju podataka',
            grade: '8. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'obrada-podataka:advanced:3',
            title: 'Primena procenata, razmera i jednačina u zadacima sa statističkim podacima i kružnim dijagramima',
            grade: '7–8. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'obrada-podataka:advanced:4',
            title: 'Kritička analiza grafikona, uočavanje trendova, procena verovatnoće iz podataka i provera tvrdnji',
            grade: '7–8. razred',
            taskStatus: 'coming_soon'
          },
          {
            id: 'obrada-podataka:advanced:5',
            title: 'Rešavanje složenijih problema sa grupisanim podacima i nepoznatim učestalostima',
            grade: '8. razred',
            taskStatus: 'coming_soon'
          }
        ]
      }
    }
  }
];

export const ALL_TOPICS = DOMAINS.flatMap((domain) =>
  LEVELS.flatMap((level) =>
    domain.levels[level.id].topics.map((topic, idx) => ({
      ...topic,
      index: idx + 1,
      domainId: domain.id,
      domainNumber: domain.number,
      domainTitle: domain.title,
      levelId: level.id,
      levelCode: domain.levels[level.id].code
    }))
  )
);
