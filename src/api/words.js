/**
 * Word data from the API, in the frontend's word shape (src/data/words.js).
 *
 * The backend splits the prototype's `compositions` into `components` (the
 * words this one is built from) and `compounds` (longer words built from it).
 * The UI shows one "Word Compositions" row, so `toWord` fills `compositions`
 * with the parts when the word has any, otherwise with its compounds — the same
 * thing the prototype's hand-written data showed.
 */
import { api } from "./client.js";
import { useApi } from "./hooks.js";

const cache = new Map();

export function toWord(w) {
  const word = {
    ...w,
    compositions: w.components?.length ? w.components : (w.compounds ?? []),
  };
  cache.set(word.id, word);
  return word;
}

/**
 * Every word id the API hands out (lesson, review, cluster, composition) is a
 * published dictionary entry; only words a learner free-typed in Alternative
 * Review (`custom-N`) have none.
 */
export const hasEntry = (id) => Boolean(id) && !String(id).startsWith("custom-");

/** Last-known copy of a word, or undefined. For labels only — never as the source of truth. */
export const peekWord = (id) => cache.get(id);

/** Update the cached copy after a local edit (synonym, note…). */
export const patchWord = (id, patch) => {
  const w = cache.get(id);
  if (w) cache.set(id, { ...w, ...patch });
};

export const fetchWord = (id) => api.get(`/words/${encodeURIComponent(id)}`).then(toWord);

/** Fetch a word for display; shows the cached copy instantly while refreshing it. */
export function useWord(id) {
  const result = useApi(() => fetchWord(id), [id]);
  return { ...result, word: result.data ?? (result.error ? null : peekWord(id) ?? null) };
}

// ── the learner's own data on a word ─────────────────────────────────────────
export const addSynonym = (id, text) =>
  api.post(`/words/${encodeURIComponent(id)}/synonyms`, { text }).then((userSyns) => { patchWord(id, { userSyns }); return userSyns; });

export const removeSynonym = (id, text) =>
  api.del(`/words/${encodeURIComponent(id)}/synonyms`, { text }).then((userSyns) => { patchWord(id, { userSyns }); return userSyns; });

export const saveNote = (id, text) =>
  (text.trim()
    ? api.put(`/words/${encodeURIComponent(id)}/note`, { text }).then((r) => r.note)
    : api.del(`/words/${encodeURIComponent(id)}/note`).then(() => null)
  ).then((note) => { patchWord(id, { note }); return note; });

export const listDictionaries = () => api.get("/dictionaries");
export const myDictionaries = () => api.get("/me/dictionaries");
export const setMyDictionaries = (ids) => api.put("/me/dictionaries", { ids });

/** Open-in-dictionary URL for a word from a dictionary's template. */
export const dictionaryUrl = (urlTemplate, word) => urlTemplate.replace("{thai}", encodeURIComponent(word.thai));
