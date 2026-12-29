/**
 * Preslovljavanje srpske latinice u srpsku ćirilicu (i obrnuto za pretragu)
 * sa zaštitom matematičkih izraza u [[...]], ZVKOV šifara (MA.1.1) i mernih jedinica.
 * Sve DOM operacije koriste isključivo createTextNode i createElement (bez sirove HTML injekcije).
 */

const DIGRAPH_MAP = {
  DŽ: 'Џ',
  Dž: 'Џ',
  dž: 'џ',
  LJ: 'Љ',
  Lj: 'Љ',
  lj: 'љ',
  NJ: 'Њ',
  Nj: 'Њ',
  nj: 'њ'
};

const CHAR_MAP = {
  A: 'А', a: 'а',
  B: 'Б', b: 'б',
  V: 'В', v: 'в',
  G: 'Г', g: 'г',
  D: 'Д', d: 'д',
  Đ: 'Ђ', đ: 'ђ',
  E: 'Е', e: 'е',
  Ž: 'Ж', ž: 'ж',
  Z: 'З', z: 'з',
  I: 'И', i: 'и',
  J: 'Ј', j: 'ј',
  K: 'К', k: 'к',
  L: 'Л', l: 'л',
  M: 'М', m: 'м',
  N: 'Н', n: 'н',
  O: 'О', o: 'о',
  P: 'П', p: 'п',
  R: 'Р', r: 'р',
  S: 'С', s: 'с',
  T: 'Т', t: 'т',
  Ć: 'Ћ', ć: 'ћ',
  U: 'У', u: 'у',
  F: 'Ф', f: 'ф',
  H: 'Х', h: 'х',
  C: 'Ц', c: 'ц',
  Č: 'Ч', č: 'ч',
  Š: 'Ш', š: 'ш'
};

const CYR_TO_LAT_MAP = {
  А: 'a', а: 'a',
  Б: 'b', б: 'b',
  В: 'v', в: 'v',
  Г: 'g', г: 'g',
  Д: 'd', д: 'd',
  Ђ: 'dj', ђ: 'dj',
  Е: 'e', е: 'e',
  Ж: 'z', ж: 'z',
  З: 'z', з: 'z',
  И: 'i', и: 'i',
  Ј: 'j', ј: 'j',
  К: 'k', к: 'k',
  Л: 'l', л: 'l',
  Љ: 'lj', љ: 'lj',
  М: 'm', м: 'm',
  Н: 'n', н: 'n',
  Њ: 'nj', њ: 'nj',
  О: 'o', о: 'o',
  П: 'p', п: 'p',
  Р: 'r', р: 'r',
  С: 's', с: 's',
  Т: 't', т: 't',
  Ћ: 'c', ћ: 'c',
  У: 'u', у: 'u',
  Ф: 'f', ф: 'f',
  Х: 'h', х: 'h',
  Ц: 'c', ц: 'c',
  Ч: 'c', ч: 'c',
  Џ: 'dz', џ: 'dz',
  Ш: 's', ш: 's'
};

// Reči u kojima se kombinacije nj/lj/dž ne spajaju u jedan glas
const SPLIT_DIGRAPH_REGEX = /\b(injekcij|konjug|nadživ|podžanr|odživ)/i;

// Zaštićeni obrasci koji ostaju na latinici (šifre MA.1.1, MA.x.1, rimski brojevi odeljenja/razreda/tromesečja, °C/°F/°K, SI jedinice uz broj, URL)
const PROTECTED_INLINE_REGEX =
  /(https?:\/\/[^\s]+|\bMA\.(?:\d+|x)(?:\.\d+)?\b|\b(?:VIII|VII|VI|IV|III|II|V|I)(?=-\d|\s+(?:razred|trom\.|kvadrant))|°[CFK]\b|\b\d+(?:,\d+)?\s?(?:(?:mm|cm|dm|m)[²³](?![A-Za-zČčĆćĐđŠšŽž])|(?:mm|cm|dm|km|mg|kg|ml|dl|hl|ha|m|g|l)\b))/g;

/**
 * Preslovljava običan srpski latinični segment u ćirilicu (bez obrade [[...]]).
 */
function convertSegmentToCyrillic(segment) {
  if (!segment) return '';

  // Sačuvaj šifre MA.1.1, URL-ove i SI jedinice
  const parts = segment.split(PROTECTED_INLINE_REGEX);
  return parts
    .map((part, idx) => {
      if (idx % 2 === 1) {
        return part;
      }
      return convertWordStream(part);
    })
    .join('');
}

function convertWordStream(text) {
  // Obradi reč po reč radi eventualnih izuzetaka za dvoznake
  return text.replace(/[A-Za-zČčĆćĐđŠšŽž]+/g, (word) => {
    const skipDigraphs = SPLIT_DIGRAPH_REGEX.test(word);
    let out = '';
    for (let i = 0; i < word.length; i += 1) {
      if (!skipDigraphs && i + 1 < word.length) {
        const pair = word[i] + word[i + 1];
        if (DIGRAPH_MAP[pair]) {
          out += DIGRAPH_MAP[pair];
          i += 1;
          continue;
        }
      }
      const ch = word[i];
      out += CHAR_MAP[ch] ?? ch;
    }
    return out;
  });
}

/**
 * Deli tekst na niz segmenata { type: 'text' | 'math', value: string }.
 * Uklanja [[ i ]] omotače.
 */
export function parseRichSegments(text) {
  if (typeof text !== 'string') return [];
  const segments = [];
  const regex = /\[\[([\s\S]+?)\]\]/g;
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: 'text', value: text.slice(lastIndex, match.index) });
    }
    segments.push({ type: 'math', value: match[1] });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    segments.push({ type: 'text', value: text.slice(lastIndex) });
  }

  return segments;
}

/**
 * Vraća čist string na zadatom pismu ('latn' ili 'cyrl'),
 * sa uklonjenim [[ ]] omotačima i sačuvanim matematičkim zapisima.
 */
export function t(text, script = 'latn') {
  if (typeof text !== 'string') return '';
  const segments = parseRichSegments(text);
  return segments
    .map((seg) => {
      if (seg.type === 'math') return seg.value;
      return script === 'cyrl' ? convertSegmentToCyrillic(seg.value) : seg.value;
    })
    .join('');
}

/**
 * Bezbedno upisuje tekst sa [[...]] matematičkim tokenima u DOM kontejner
 * koristeći isključivo textNode i <span class="math-token" translate="no">.
 */
export function renderRichText(container, text, script = 'latn') {
  container.replaceChildren();
  const segments = parseRichSegments(text);

  for (const seg of segments) {
    if (seg.type === 'math') {
      const span = document.createElement('span');
      span.className = 'math-token';
      span.setAttribute('translate', 'no');
      span.textContent = seg.value;
      container.appendChild(span);
    } else {
      const converted = script === 'cyrl' ? convertSegmentToCyrillic(seg.value) : seg.value;
      container.appendChild(document.createTextNode(converted));
    }
  }
}

/**
 * Normalizuje string za pretragu tako da rade i latinica, i ćirilica, i „ošišana“ latinica.
 */
export function normalizeForSearch(str) {
  if (typeof str !== 'string') return '';
  const stripped = str.replace(/\[\[|\]\]/g, '');
  let out = '';

  for (const ch of stripped) {
    if (CYR_TO_LAT_MAP[ch]) {
      out += CYR_TO_LAT_MAP[ch];
    } else {
      out += ch.toLowerCase();
    }
  }

  return out
    .replace(/đ/g, 'dj')
    .replace(/[čć]/g, 'c')
    .replace(/š/g, 's')
    .replace(/ž/g, 'z')
    .replace(/\s+/g, ' ')
    .trim();
}
