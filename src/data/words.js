/**
 * ─────────────────────────────────────────────────────────────────────────────
 * THE WORD BANK — single source of truth for every Thai word in the app.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * All placeholder data. Replace with API fetches keyed by word id, e.g.
 *   GET /api/words           → the learner's queue
 *   GET /api/words/:id       → one full entry (dictionary subpage)
 *
 * Every screen — reading lessons, meaning review, alternative review, dictionary —
 * reads from this one record so a word is described exactly once. Screens use the
 * subset of fields they need; they never invent their own shape.
 *
 * ── WORD SCHEMA ──────────────────────────────────────────────────────────────
 * Identity
 *   id              stable slug, the key used everywhere to reference this word
 *   thai            the word in Thai script                      e.g. "ตู้เย็น"
 *   roman           romanized pronunciation                      e.g. "dtûu-yen"
 *   tone            "mid" | "low" | "falling" | "high" | "rising"
 *                   (of the leading syllable — what the tone quiz asks about)
 *
 * Meaning
 *   en              display gloss, may list senses          e.g. "fridge, refrigerator"
 *   definition      the single short primary meaning        e.g. "fridge"
 *   accepted        [string] other answers a quiz accepts   e.g. ["refrigerator"]
 *                   (`definition` is always accepted too — no need to repeat it)
 *   explanation     prose note on usage/nuance, shown after answering
 *
 * Related words
 *   thaiAlt         [{ thai, en? }] Thai synonyms / alternatives
 *   engAlt          [string] other English renderings
 *   userSyns        [string] synonyms the learner added themselves
 *   compositions    [{ id, thai, en }] longer words built from this one
 *
 * Classification
 *   clusterTags     [{ cluster, label }] topic groups — `cluster` keys the color
 *   typeTags        [string] part of speech / register  e.g. ["Noun", "Common Use"]
 *   finalConsonant  the word's ตัวสะกด, or null for an open syllable
 *
 * Learning content
 *   examples        [{ thai, en }] example sentences
 *
 * Per-learner state  (placeholder now; comes from the user's account later)
 *   pct             mastery 0–100, drives the tier badge
 *   stats           { meaningCorrect, altReviewCorrect } — percentages
 *   note            the learner's own note on this word, or null
 *   dictionaries    [{ id, name, kind }] external dictionaries they've linked
 * ─────────────────────────────────────────────────────────────────────────────
 */

// Defaults for every optional field, so a screen can read any field on any word
// without guarding for undefined. Spread first, then the word's own values.
const BLANK = {
  tone: "mid",
  en: "",
  definition: "",
  accepted: [],
  explanation: "",
  thaiAlt: [],
  engAlt: [],
  userSyns: [],
  compositions: [],
  clusterTags: [],
  typeTags: [],
  finalConsonant: null,
  examples: [],
  pct: 0,
  stats: { meaningCorrect: 0, altReviewCorrect: 0 },
  note: null,
  dictionaries: [],
};

const GOOGLE_TRANSLATE = { id: "gt", name: "Google Translate", kind: "google" };
const LONGDO = { id: "longdo", name: "Longdo", kind: "generic" };

const RAW = {
  /* ── lesson words (read in VocabularyReadingSession, quizzed in BatchReview) ── */
  mai: {
    id: "mai",
    thai: "ไม่",
    roman: "mâi",
    tone: "falling",
    en: "No, Refusal",
    definition: "no",
    accepted: ["not", "refusal", "negation"],
    explanation: "Used right before a verb or adjective to negate it — the single most common way to say “no” or “not” in Thai.",
    thaiAlt: [{ thai: "ไม่ใช่" }, { thai: "เปล่า" }],
    typeTags: ["Common Use"],
    clusterTags: [{ cluster: "general", label: "General" }],
    examples: [
      { thai: "ฉันไม่ชอบกาแฟ", en: "I don't like coffee" },
      { thai: "เขาไม่มาวันนี้", en: "He isn't coming today" },
      { thai: "ไม่เป็นไร", en: "It's okay / Never mind" },
    ],
  },
  muu: {
    id: "muu",
    thai: "หมู",
    roman: "mǔu",
    tone: "rising",
    en: "Pig, Pork",
    definition: "pig",
    accepted: ["pork"],
    explanation: "Refers to the animal or its meat — “หมูทอด” is fried pork, one of the most common dishes on a Thai menu.",
    thaiAlt: [{ thai: "สุกร" }],
    typeTags: ["Noun"],
    clusterTags: [{ cluster: "food", label: "Food" }],
    examples: [
      { thai: "ฉันสั่งข้าวหมูทอด", en: "I ordered fried pork with rice" },
      { thai: "หมูตัวนี้อ้วนมาก", en: "This pig is very fat" },
      { thai: "แกงหมูอร่อยไหม", en: "Is the pork curry good?" },
    ],
  },
  nam: {
    id: "nam",
    thai: "น้ำ",
    roman: "náam",
    tone: "high",
    en: "Water",
    definition: "water",
    accepted: [],
    explanation: "The everyday word for water — also the root of countless compounds like “น้ำแข็ง” (ice) and “น้ำตา” (tears).",
    thaiAlt: [{ thai: "ชล" }],
    typeTags: ["Noun", "Common Use"],
    clusterTags: [{ cluster: "general", label: "General" }],
    examples: [
      { thai: "ขอน้ำหนึ่งแก้ว", en: "May I have a glass of water" },
      { thai: "น้ำเย็นไหม", en: "Is the water cold?" },
      { thai: "ฉันหิวน้ำ", en: "I'm thirsty" },
    ],
  },
  kin: {
    id: "kin",
    thai: "กิน",
    roman: "kin",
    tone: "mid",
    en: "Eat",
    definition: "eat",
    accepted: ["to eat"],
    explanation: "The casual verb for eating or drinking. In polite settings, swap it for “ทาน” or the formal “รับประทาน”.",
    thaiAlt: [{ thai: "ทาน" }, { thai: "รับประทาน" }],
    typeTags: ["Verb", "Common Use"],
    clusterTags: [{ cluster: "food", label: "Food" }],
    finalConsonant: "น",
    examples: [
      { thai: "กินข้าวหรือยัง", en: "Have you eaten yet?" },
      { thai: "ฉันกินผลไม้ทุกวัน", en: "I eat fruit every day" },
      { thai: "อยากกินอะไร", en: "What do you want to eat?" },
    ],
  },
  paa: {
    id: "paa",
    thai: "ป่า",
    roman: "pàa",
    tone: "low",
    en: "Forest",
    definition: "forest",
    accepted: ["jungle", "woods"],
    explanation: "Wild, forested land — “ป่าไม้” means woodland and “สัตว์ป่า” means wild animals.",
    thaiAlt: [{ thai: "พง" }, { thai: "ไพร" }],
    typeTags: ["Noun"],
    clusterTags: [{ cluster: "travel", label: "Travel" }],
    examples: [
      { thai: "ในป่ามีต้นไม้เยอะ", en: "There are many trees in the forest" },
      { thai: "เราเดินเข้าไปในป่า", en: "We walked into the forest" },
      { thai: "สัตว์ป่าน่ากลัว", en: "Wild animals are scary" },
    ],
  },

  /* ── review words (meaning review + dictionary entries) ── */
  tuyen: {
    id: "tuyen",
    thai: "ตู้เย็น",
    roman: "dtûu-yen",
    tone: "falling",
    en: "fridge, refrigerator",
    definition: "fridge",
    accepted: ["refrigerator", "the fridge"],
    explanation: "Built from ตู้ (cabinet) + เย็น (cold) — literally a “cold cabinet”, and the everyday word for the kitchen appliance that keeps food cool.",
    thaiAlt: [{ thai: "ตู้แช่", en: "chiller" }],
    engAlt: ["refrigerator", "icebox"],
    userSyns: ["cooler"],
    typeTags: ["Noun", "Common Use"],
    clusterTags: [{ cluster: "general", label: "General" }],
    finalConsonant: "น",
    examples: [
      { thai: "ฉันหาไอศกรีมในตู้เย็นไม่เจอ", en: "I couldn't find the ice cream in the fridge" },
      { thai: "ตู้เย็นเสียตั้งแต่เมื่อวาน", en: "The fridge has been broken since yesterday" },
      { thai: "ช่วยปิดตู้เย็นด้วย", en: "Please close the fridge" },
    ],
    compositions: [
      { id: "tu", thai: "ตู้", en: "Cabinet" },
      { id: "yen", thai: "เย็น", en: "Cold" },
    ],
    dictionaries: [GOOGLE_TRANSLATE, LONGDO],
  },
  maa: {
    id: "maa",
    thai: "หมา",
    roman: "mǎa",
    tone: "rising",
    en: "dog",
    definition: "dog",
    accepted: ["a dog"],
    explanation: "The everyday word for a dog. “สุนัข” is the formal equivalent, used in writing and official signage.",
    thaiAlt: [{ thai: "สุนัข", en: "dog (formal)" }],
    engAlt: ["hound", "pup"],
    typeTags: ["Noun"],
    clusterTags: [{ cluster: "general", label: "General" }],
    examples: [{ thai: "หมาตัวนี้น่ารักมาก", en: "This dog is very cute" }],
    dictionaries: [GOOGLE_TRANSLATE],
    note: "Barks at the mail carrier every morning 🐶",
  },

  /* ── dictionary entries reachable from word-composition tiles ── */
  yen: {
    id: "yen",
    thai: "เย็น",
    roman: "yen",
    tone: "mid",
    en: "cool / cold",
    definition: "cold",
    accepted: ["cool"],
    explanation: "Describes a low temperature — of weather, an object, or a drink. “น้ำเย็น” is cold water, and a fridge is literally a “ตู้เย็น” (cold cabinet).",
    thaiAlt: [{ thai: "หนาว" }],
    engAlt: ["chilly", "cool"],
    userSyns: ["chilled"],
    typeTags: ["Adjective", "Common Use"],
    clusterTags: [
      { cluster: "general", label: "General" },
      { cluster: "travel", label: "Travel" },
    ],
    finalConsonant: "น",
    pct: 100,
    stats: { meaningCorrect: 82, altReviewCorrect: 64 },
    examples: [
      { thai: "วันนี้อากาศเย็นมาก", en: "The weather is very cold today" },
      { thai: "ขอน้ำเย็นแก้วนึงครับ", en: "Can I get a glass of cold water, please" },
      { thai: "ห้องนี้แอร์เย็นเกินไป", en: "The AC in this room is too cold" },
    ],
    // 5 words built from this one — picked at random each day (placeholder: static for now).
    compositions: [
      { id: "tuyen", thai: "ตู้เย็น", en: "Fridge" },
      { id: "namyen", thai: "น้ำเย็น", en: "Cold water" },
      { id: "hongyen", thai: "ห้องเย็น", en: "Cold room" },
      { id: "jaiyen", thai: "ใจเย็น", en: "Calm, cool-hearted" },
      { id: "akatyen", thai: "อากาศเย็น", en: "Cool weather" },
    ],
  },
  tu: {
    id: "tu",
    thai: "ตู้",
    roman: "dtûu",
    tone: "falling",
    en: "cabinet / cupboard",
    definition: "cabinet",
    accepted: ["cupboard"],
    explanation: "A boxy piece of furniture with doors or drawers for storing things. Combined with เย็น (cold) it forms “ตู้เย็น”, a fridge.",
    thaiAlt: [{ thai: "ตู้เก็บของ" }],
    engAlt: ["cupboard", "locker"],
    typeTags: ["Noun"],
    clusterTags: [
      { cluster: "work", label: "Work" },
      { cluster: "school", label: "School" },
    ],
    finalConsonant: null,
    pct: 45,
    stats: { meaningCorrect: 55, altReviewCorrect: 40 },
    examples: [
      { thai: "ช่วยเก็บจานเข้าตู้ด้วย", en: "Please put the plates back in the cabinet" },
      { thai: "กุญแจตู้อยู่ไหน", en: "Where's the key to the cabinet" },
      { thai: "ตู้ใบนี้ใหญ่เกินไปสำหรับห้อง", en: "This cabinet is too big for the room" },
    ],
    compositions: [
      { id: "tuyen", thai: "ตู้เย็น", en: "Fridge" },
      { id: "tuseuapha", thai: "ตู้เสื้อผ้า", en: "Wardrobe" },
      { id: "tueakasan", thai: "ตู้เอกสาร", en: "Filing cabinet" },
      { id: "tunirapai", thai: "ตู้นิรภัย", en: "Safe, vault" },
      { id: "tupraisanee", thai: "ตู้ไปรษณีย์", en: "Mailbox" },
    ],
  },

  /* ── alternative-review vocabulary (describing the turtle image) ── */
  khiao: {
    id: "khiao",
    thai: "เขียว",
    roman: "khǐao",
    tone: "rising",
    en: "Green",
    definition: "green",
    accepted: [],
    explanation: "The color green — of leaves, unripe fruit, or a traffic light. Usually paired with สี (color) as “สีเขียว” when naming the color itself.",
    thaiAlt: [{ thai: "สีเขียว" }],
    engAlt: ["green-colored"],
    typeTags: ["Adjective", "Common Use"],
    clusterTags: [{ cluster: "general", label: "General" }],
    finalConsonant: "ว",
    pct: 40,
    stats: { meaningCorrect: 48, altReviewCorrect: 35 },
    examples: [
      { thai: "ใบไม้สีเขียว", en: "The leaves are green" },
      { thai: "ไฟเขียวแล้ว ไปได้เลย", en: "The light is green — you can go" },
      { thai: "เต่าตัวนี้สีเขียวเข้ม", en: "This turtle is dark green" },
    ],
  },
  tao: {
    id: "tao",
    thai: "เต่า",
    roman: "dtàu",
    tone: "low",
    en: "Turtle",
    definition: "turtle",
    accepted: ["tortoise"],
    typeTags: ["Noun"],
    clusterTags: [{ cluster: "general", label: "General" }],
  },
  yai: {
    id: "yai",
    thai: "ใหญ่",
    roman: "yài",
    tone: "low",
    en: "Big",
    definition: "big",
    accepted: ["large"],
    typeTags: ["Adjective"],
    clusterTags: [{ cluster: "general", label: "General" }],
  },
  kord: {
    id: "kord",
    thai: "โคตร",
    roman: "khôot",
    tone: "falling",
    en: "Extremely (slang)",
    definition: "extremely",
    typeTags: ["Slang"],
    clusterTags: [{ cluster: "general", label: "General" }],
  },
  maak: {
    id: "maak",
    thai: "มาก",
    roman: "mâak",
    tone: "falling",
    en: "Very",
    definition: "very",
    typeTags: ["Adverb", "Common Use"],
    clusterTags: [{ cluster: "general", label: "General" }],
  },
};

/** Every word, keyed by id, with defaults filled in. */
export const WORDS = Object.fromEntries(
  Object.entries(RAW).map(([id, w]) => [id, { ...BLANK, ...w }]),
);

/** Look several words up by id, in the order given. Unknown ids are skipped. */
export const wordsByIds = (ids) => ids.map((id) => WORDS[id]).filter(Boolean);

/**
 * Everything a quiz will accept as the English meaning, lowercased —
 * the primary definition plus any listed alternatives.
 */
export const acceptedMeanings = (word) =>
  [word.definition, ...word.accepted].filter(Boolean).map((s) => s.trim().toLowerCase());

/** Flat tag labels for compact chip rows (cluster names + part-of-speech tags). */
export const tagLabels = (word) => [...word.clusterTags.map((t) => t.label), ...word.typeTags];
