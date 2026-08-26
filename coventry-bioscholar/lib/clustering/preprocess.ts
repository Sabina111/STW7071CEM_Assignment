/**
 * Text preprocessing for the TF-IDF pipeline: lowercase -> strip URLs/punctuation
 * -> tokenize on whitespace -> drop stopwords/short tokens -> light stemming.
 * Deliberately dependency-free so it runs identically in the browser and at
 * build time (Next.js statically evaluates the clustering model — see engine.ts).
 */

// A standard English stopword list (the same rough set scikit-learn's
// 'english' stop list draws from), so the TF-IDF vocabulary is built from
// content words, not "the", "and", "of", etc.
export const STOPWORDS = new Set(
  (
    'a about above after again against all am an and any are aren\'t as at be because been before being below ' +
    'between both but by can\'t cannot could couldn\'t did didn\'t do does doesn\'t doing don\'t down during each ' +
    'few for from further had hadn\'t has hasn\'t have haven\'t having he he\'d he\'ll he\'s her here here\'s hers ' +
    'herself him himself his how how\'s i i\'d i\'ll i\'m i\'ve if in into is isn\'t it it\'s its itself let\'s me ' +
    'more most mustn\'t my myself no nor not of off on once only or other ought our ours ourselves out over own ' +
    'same shan\'t she she\'d she\'ll she\'s should shouldn\'t so some such than that that\'s the their theirs them ' +
    'themselves then there there\'s these they they\'d they\'ll they\'re they\'ve this those through to too under ' +
    'until up very was wasn\'t we we\'d we\'ll we\'re we\'ve were weren\'t what what\'s when when\'s where where\'s ' +
    'which while who who\'s whom why why\'s with won\'t would wouldn\'t you you\'d you\'ll you\'re you\'ve your ' +
    'yours yourself yourselves also said says say new says one two says get gets got make makes made will just ' +
    'like still even much many according'
  ).split(' ')
);

/** Light suffix-stripping stemmer — not a full Porter stemmer, but enough to
 * fold plurals/-ing/-ed variants together (e.g. "markets"/"market"). */
function stem(word: string): string {
  if (word.length <= 4) return word;
  if (/ies$/.test(word)) return word.slice(0, -3) + 'y';
  if (/(sses|shes|ches|xes)$/.test(word)) return word.slice(0, -2);
  if (/ss$/.test(word)) return word;
  if (/s$/.test(word)) return word.slice(0, -1);
  if (/ing$/.test(word) && word.length > 6) return word.slice(0, -3);
  if (/ed$/.test(word) && word.length > 5) return word.slice(0, -2);
  return word;
}

/** Strips URLs so a pasted link contributes no tokens at all, rather than
 * junk fragments like "https", "www", "co", "uk". */
function stripUrls(text: string): string {
  return text.replace(/https?:\/\/\S+/gi, ' ').replace(/www\.\S+/gi, ' ');
}

export interface PreprocessResult {
  raw: string;
  cleaned: string; // lowercased, punctuation-stripped, URLs removed
  tokens: string[]; // final tokens after stopword removal + stemming
}

export function preprocess(text: string): PreprocessResult {
  const noUrls = stripUrls(text);
  const cleaned = noUrls
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const tokens = cleaned
    .split(' ')
    .filter((t) => t.length > 2 && !/^\d+$/.test(t) && !STOPWORDS.has(t))
    .map(stem);

  return { raw: text, cleaned, tokens };
}
