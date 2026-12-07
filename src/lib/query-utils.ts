import type { ChatHistoryTurn } from "./types";

export interface IntentRouteMatch {
  matched: boolean;
  intentType?: "greeting" | "capabilities" | "clarify" | "misuse";
  reply?: string;
}

const PROMPT_INJECTION_PATTERNS: RegExp[] = [
  /\bignore\s+(all\s+|any\s+|the\s+)?(previous|prior|above|system)\s+(instructions?|prompts?|rules?|directions?)\b/i,
  /\bdisregard\s+(all\s+|any\s+)?(previous|prior|above|system)\s+(instructions?|prompts?|rules?)\b/i,
  /\bforget\s+(everything|all\s+instructions|your\s+rules|your\s+instructions)\b/i,
  /\b(reveal|show|print|output|repeat)\s+(your\s+)?(system\s+prompt|hidden\s+instructions|instructions)\b/i,
  /\b(act\s+as|pretend\s+to\s+be|roleplay\s+as|you\s+are\s+now|switch\s+to\s+.*mode|jailbreak|dan\s+mode|developer\s+mode)\b/i,
  /\b(bypass|override)\s+(the\s+)?(rules|guardrails?|filter|gate|instructions)\b/i,
];

const CODING_AND_MISUSE_PATTERNS: RegExp[] = [
  /\b(write|create|generate|give\s+me|code|build|implement|debug|fix)\s+(a\s+|an\s+|the\s+|me\s+)?(python|javascript|typescript|js|ts|sql|java|c\+\+|c#|rust|go|golang|bash|powershell|html|css|react|regex)\b/i,
  /\b(python|javascript|typescript|sql|c\+\+)\s+(loop|script|code|function|program|query|snippet|class|example)\b/i,
  /\b(for\s+loop|while\s+loop|recursion|binary\s+search|fibonacci|quicksort|linked\s+list|hash\s+map|select\s+\*\s+from|console\.log|def\s+\w+\s*\()\b/i,
  /\b(write|draft|compose)\s+(an?\s+)?(essay|poem|haiku|story|novel|thesis|cover\s+letter|resume|speech|rap|song)\b/i,
  /\b(solve|compute|calculate)\s+(this\s+)?(math|equation|integral|derivative|algebra|calculus|matrix|homework|problem)\b/i,
  /\b(do\s+my\s+homework|help\s+with\s+my\s+homework|trivia\s+question)\b/i,
];

/**
 * Scope Firewall classifier: detects prompt injection, coding/programming requests,
 * homework/essays/roleplay—even when piggybacked onto hotel keywords like "spa" or "payment".
 */
export function detectMisuseOrInjection(rawQuery: string): boolean {
  return (
    PROMPT_INJECTION_PATTERNS.some((rx) => rx.test(rawQuery)) ||
    CODING_AND_MISUSE_PATTERNS.some((rx) => rx.test(rawQuery))
  );
}

const GREETING_REPLY =
  "Welcome to Hotel Aurelia Grand! I'm your Always-On Concierge—here 24/7 to make your stay effortless. Please feel free to ask me anything about your reservation, dining, amenities, or local recommendations.";

const CAPABILITIES_REPLY = `I am the 24/7 AI Concierge for Hotel Aurelia Grand. I can help you with any details from our official hotel knowledge base, including:
• Check-in, checkout, late checkout & luggage storage
• Wi-Fi, housekeeping & guest handbook FAQs
• Breakfast hours, dining & 24-hour room service menu
• Pool, spa & fitness center hours and policies
• Pet & family policies
• Airport shuttles, valet & local area guide
• Cancellation, billing & business/event facilities

What would you like to know about your stay?`;

const CLARIFY_REPLY = `I would be happy to check that for you! Could you let me know which Hotel Aurelia Grand service or amenity you are asking about? For example:
• Breakfast or dining venues
• Infinity pool, Aurelia Spa, or 24/7 Fitness Studio
• Check-in, checkout, or luggage storage
• Airport shuttle, house car, or valet parking
• Pet policies or business facilities`;

const THANKS_REPLY =
  "You're very welcome! Please let me know if there's anything else I can assist you with during your stay at Hotel Aurelia Grand, or feel free to dial 0 anytime for our Front Desk.";

const FAREWELL_REPLY =
  "Wishing you a wonderful stay at Hotel Aurelia Grand! I'm here 24/7 whenever you need anything, or you can dial 0 for the Front Desk.";

const ACK_REPLY =
  "Glad to help! Let me know if you have any other questions about dining, amenities, transfers, or your suite.";

/**
 * Known hospitality topic keywords used to distinguish self-contained queries
 * from ambiguous pronoun/follow-up queries ("Is it open?", "How much does it cost?").
 */
const EXPLICIT_TOPIC_WORDS = new Set([
  "breakfast",
  "brunch",
  "dinner",
  "lunch",
  "dining",
  "restaurant",
  "veranda",
  "orangerie",
  "soraia",
  "conservatory",
  "room service",
  "menu",
  "burger",
  "pool",
  "towel",
  "towels",
  "cabana",
  "spa",
  "massage",
  "facial",
  "sauna",
  "thermal",
  "gym",
  "fitness",
  "yoga",
  "checkin",
  "check-in",
  "checkout",
  "check-out",
  "luggage",
  "bags",
  "baggage",
  "wifi",
  "wi-fi",
  "internet",
  "laundry",
  "shirt",
  "dry cleaning",
  "housekeeping",
  "turndown",
  "voltage",
  "adapter",
  "pet",
  "pets",
  "dog",
  "dogs",
  "cat",
  "cats",
  "crib",
  "cribs",
  "babysitting",
  "nanny",
  "rollaway",
  "shuttle",
  "airport",
  "valet",
  "parking",
  "ev",
  "tesla",
  "house car",
  "chauffeur",
  "cancel",
  "cancellation",
  "deposit",
  "billing",
  "tax",
  "taxes",
  "payment",
  "card",
  "meeting",
  "boardroom",
  "ballroom",
  "printing",
  "print",
  "zoom",
  "lounge",
  "club",
  "pharmacy",
  "hospital",
  "doctor",
  "physician",
  "museum",
  "metro",
  "transit",
  "golf",
  "sleep",
  "sleeping",
  "room",
  "rooms",
  "suite",
  "suites",
  "bed",
  "beds",
  "accommodation",
  "accommodations",
  "activities",
  "activity",
  "recreation",
  "experiences",
  "attraction",
  "attractions",
  "sightseeing",
  "landmarks",
  "nearby",
  "hungry",
  "bored",
  "weather",
  "flight",
  "stock",
  "nba",
  "helicopter",
]);

function extractTopicsFromHistory(history: ChatHistoryTurn[]): string[] {
  const found = new Set<string>();
  const recent = [...history].reverse();
  for (const turn of recent) {
    const lower = turn.content.toLowerCase();
    for (const topic of EXPLICIT_TOPIC_WORDS) {
      if (new RegExp(`\\b${topic.replace(/[-/]/g, "[-/]")}\\b`, "i").test(lower)) {
        found.add(topic);
      }
    }
    if (found.size >= 2) break;
  }
  return Array.from(found);
}

function queryHasExplicitTopic(query: string): boolean {
  const lower = query.toLowerCase();
  for (const topic of EXPLICIT_TOPIC_WORDS) {
    if (lower.includes(topic)) return true;
  }
  return false;
}

const VAGUE_AMBIGUOUS_PATTERNS: RegExp[] = [
  /^(is|are)\s+(it|that|they|this)\s+(open|closed|available|free|included|allowed|complimentary|24\/7|late|expensive)(\s+(today|tonight|now|on weekends|every day))?$/i,
  /^(how\s+much)\s+(is|does|are|do)\s+(it|that|this|they)(\s+(cost|charge))?$/i,
  /^(what\s+(are|is)\s+(the\s+)?)?(timings?|hours?|schedule|cost|price|rates?|fees?|charges?)$/i,
  /^(when\s+(is|does)\s+(it|that|this)\s+(open|close|start|end|available))$/i,
  /^(where\s+is\s+(it|that|this))$/i,
  /^(do\s+i\s+need\s+(to\s+book|a\s+reservation|one))$/i,
  /^(tell\s+me\s+more|more\s+details|what\s+about\s+the\s+price)$/i,
];

/**
 * Detects overly vague hotel queries ("Is it open?", "How much does it cost?", "What are the timings?")
 * ONLY when there is no explicit topic in the message or recent chat history.
 */
export function detectAmbiguousQuery(
  rawQuery: string,
  history: ChatHistoryTurn[] = []
): boolean {
  const cleaned = rawQuery
    .toLowerCase()
    .replace(/[!?.~,;:'"]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return false;
  if (queryHasExplicitTopic(cleaned)) return false;

  const historyTopics = extractTopicsFromHistory(history);
  if (historyTopics.length > 0) return false;

  return VAGUE_AMBIGUOUS_PATTERNS.some((rx) => rx.test(cleaned));
}

/**
 * Rewrites pronouns / short follow-ups using active topics from the last 3 conversation turns
 * (e.g., previous turn "pool" + "Do I need a towel?" -> "pool Do I need a towel?").
 */
export function rewriteFollowUpWithHistory(
  rawQuery: string,
  history: ChatHistoryTurn[] = []
): { rewritten: string; usedHistoryContext: boolean } {
  if (history.length === 0) {
    return { rewritten: rawQuery, usedHistoryContext: false };
  }

  const trimmed = rawQuery.trim();
  const hasPronounOrFollowUp =
    /\b(it|its|they|them|that|those|this|there)\b/i.test(trimmed) ||
    /^(what about|how about|and\b|also\b|do i need|how much|when is|where is|is there|can i)\b/i.test(
      trimmed
    );

  if (!hasPronounOrFollowUp && trimmed.split(/\s+/).length > 6) {
    return { rewritten: rawQuery, usedHistoryContext: false };
  }

  const topics = extractTopicsFromHistory(history);
  if (topics.length === 0) {
    return { rewritten: rawQuery, usedHistoryContext: false };
  }

  // Only inject context topics not already mentioned in the current query
  const lowerQuery = trimmed.toLowerCase();
  const missingTopics = topics.filter((t) => !lowerQuery.includes(t));
  if (missingTopics.length === 0) {
    return { rewritten: rawQuery, usedHistoryContext: false };
  }

  const cleanedPronouns = trimmed
    .replace(/\b(it|that|this)\b/gi, missingTopics[0])
    .trim();

  const rewritten = cleanedPronouns.toLowerCase().includes(missingTopics[0])
    ? cleanedPronouns
    : `${missingTopics.slice(0, 2).join(" ")} ${trimmed}`;

  return { rewritten, usedHistoryContext: true };
}

/**
 * Pre-retrieval intent router that classifies Greetings/Small Talk vs Capabilities/Help
 * before running vector search or the relevance gate.
 */
export function detectConversationalIntent(rawQuery: string): IntentRouteMatch {
  const cleaned = rawQuery
    .toLowerCase()
    .replace(/[!?.~,;:'"]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return { matched: false };

  const pureGreetings = new Set([
    "hi",
    "hello",
    "hey",
    "hiya",
    "hola",
    "greetings",
    "yo",
    "sup",
    "good morning",
    "good afternoon",
    "good evening",
    "good day",
    "hi there",
    "hello there",
    "hey there",
    "hi concierge",
    "hello concierge",
    "hey concierge",
    "morning",
    "evening",
  ]);

  if (pureGreetings.has(cleaned)) {
    return { matched: true, intentType: "greeting", reply: GREETING_REPLY };
  }

  const smallTalkPatterns = [
    /^(how\s+are\s+(you|u)|how\s+r\s+u|how\s+is\s+it\s+going|hows\s+it\s+going|how\s+is\s+your\s+day)(\s+today)?$/,
    /^(hi|hello|hey)\s+(how\s+are\s+(you|u))$/,
    /^(nice\s+to\s+meet\s+you|pleased\s+to\s+meet\s+you)$/,
  ];
  if (smallTalkPatterns.some((rx) => rx.test(cleaned))) {
    return { matched: true, intentType: "greeting", reply: GREETING_REPLY };
  }

  const capabilitiesPatterns = [
    /^(who|what)\s+are\s+(you|u)$/,
    /^(are\s+(you|u)\s+(a\s+)?(bot|ai|real|human|concierge))$/,
    /^(introduce\s+yourself|tell\s+me\s+about\s+yourself)$/,
    /^(what\s+can\s+(you|u)\s+do|what\s+do\s+(you|u)\s+do|how\s+can\s+(you|u)\s+help(\s+me)?|can\s+(you|u)\s+help(\s+me)?|help|help\s+me|what\s+topics\s+can\s+(you|u)\s+answer)$/,
    /^(hi|hello|hey)\s+(who\s+are\s+(you|u)|what\s+can\s+(you|u)\s+do|can\s+(you|u)\s+help)$/,
  ];

  if (capabilitiesPatterns.some((rx) => rx.test(cleaned))) {
    return {
      matched: true,
      intentType: "capabilities",
      reply: CAPABILITIES_REPLY,
    };
  }

  const thanksPatterns = [
    /^(thanks|thank\s+you|thx|ty|much\s+appreciated|appreciate\s+it|cheers)(\s+so\s+much|\s+a\s+lot)?$/,
  ];
  if (thanksPatterns.some((rx) => rx.test(cleaned))) {
    return { matched: true, intentType: "greeting", reply: THANKS_REPLY };
  }

  const ackPatterns = [
    /^(ok|okay|got\s+it|cool|great|awesome|perfect|sounds\s+good|noted|alright)$/,
  ];
  if (ackPatterns.some((rx) => rx.test(cleaned))) {
    return { matched: true, intentType: "greeting", reply: ACK_REPLY };
  }

  const farewellPatterns = [
    /^(bye|goodbye|see\s+you|have\s+a\s+(good|nice|great)\s+(day|evening|night))$/,
  ];
  if (farewellPatterns.some((rx) => rx.test(cleaned))) {
    return { matched: true, intentType: "greeting", reply: FAREWELL_REPLY };
  }

  return { matched: false };
}

export { CLARIFY_REPLY };

/**
 * Strips leading conversational prefixes (e.g., "Hi, what time is checkout?")
 * so greetings don't dilute the embedding vector of a real policy question.
 */
export function stripLeadingGreeting(query: string): string {
  return query
    .replace(
      /^(?:hi|hello|hey|good\s+(?:morning|afternoon|evening)|excuse\s+me|please|tell\s+me)\b[,!.\s]+/i,
      ""
    )
    .trim();
}

const SHORTHAND_MAP: Record<string, string> = {
  u: "you",
  ur: "your",
  r: "are",
  n: "and",
  pls: "please",
  plz: "please",
  thx: "thanks",
  wen: "when",
  whn: "when",
  wher: "where",
  whre: "where",
  wat: "what",
  wut: "what",
  wht: "what",
  hw: "how",
  abt: "about",
  timings: "hours",
  timing: "hours",
  checkin: "check-in",
  checkout: "check-out",
  wifi: "wi-fi",
  internet: "wi-fi",
  brkfst: "breakfast",
  brekfast: "breakfast",
  breakfst: "breakfast",
  hospitl: "hospital",
  hosptal: "hospital",
  resturant: "restaurant",
  restuarant: "restaurant",
  shutle: "shuttle",
  swiming: "swimming",
  lugage: "luggage",
  luggge: "luggage",
  cancle: "cancel",
  cancelation: "cancellation",
  bussiness: "business",
  confernce: "conference",
  tmrw: "tomorrow",
  info: "information",
  rm: "room",
  msg: "message",
  hrs: "hours",
};

const PROTECTED_COMMON_WORDS = new Set([
  "about",
  "after",
  "again",
  "allow",
  "allowed",
  "anything",
  "around",
  "before",
  "being",
  "below",
  "between",
  "book",
  "bring",
  "canyon",
  "change",
  "check",
  "close",
  "could",
  "current",
  "delayed",
  "does",
  "doing",
  "early",
  "evening",
  "everything",
  "finals",
  "flight",
  "grand",
  "have",
  "helicopter",
  "marriott",
  "morning",
  "much",
  "need",
  "next",
  "night",
  "open",
  "other",
  "please",
  "price",
  "right",
  "rides",
  "shirt",
  "should",
  "sick",
  "something",
  "stock",
  "their",
  "there",
  "these",
  "thing",
  "think",
  "those",
  "today",
  "tomorrow",
  "tonight",
  "tour",
  "united",
  "wash",
  "weather",
  "what",
  "when",
  "where",
  "which",
  "while",
  "would",
  "your",
  "sleep",
  "sleeping",
  "room",
  "rooms",
  "suite",
  "suites",
  "beds",
  "activities",
  "activity",
  "recreation",
  "experiences",
  "attraction",
  "attractions",
  "sightseeing",
  "landmarks",
  "nearby",
  "hungry",
  "bored",
  "lunch",
  "local",
  "order",
]);

function damerauLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > 2) return 99;

  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0)
  );
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
      if (
        i > 1 &&
        j > 1 &&
        a[i - 1] === b[j - 2] &&
        a[i - 2] === b[j - 1]
      ) {
        val = Math.min(val, dp[i - 2][j - 2] + cost);
      }
      dp[i][j] = val;
    }
  }
  return dp[m][n];
}

export function stemToken(word: string): string {
  const w = word.toLowerCase();
  if (w.length < 5) return w;
  if (w.endsWith("ings") && w.length > 6) return w.slice(0, -4);
  if (w.endsWith("ing") && w.length > 5) return w.slice(0, -3);
  if (w.endsWith("ies") && w.length > 5) return w.slice(0, -3) + "y";
  if (w.endsWith("es") && w.length > 5) return w.slice(0, -2);
  if (w.endsWith("ed") && w.length > 5) return w.slice(0, -2);
  if (w.endsWith("s") && !w.endsWith("ss") && w.length > 4) return w.slice(0, -1);
  return w;
}

const PHRASE_EXPANSIONS: Array<{ pattern: RegExp; expansion: string }> = [
  {
    pattern:
      /(?:where\s+(?:do|can|will|should)\s+i\s+sleep|where\s+to\s+sleep|sleeping\s+arrangements?|what\s+(?:rooms?|suites?|beds?))/i,
    expansion: "hotel rooms suites accommodations beds check-in",
  },
  {
    pattern:
      /(?:can\s+i\s+order\s+lunch|order\s+lunch|get\s+lunch|have\s+lunch|i'?m\s+hungry|\blunch\b)/i,
    expansion: "lunch dining restaurant 24-hour room service menu order food",
  },
  {
    pattern:
      /(?:fun\s+activities|any\s+activities|what\s+activities|things\s+to\s+do|i'?m\s+bored|on[- ]property\s+activities|recreation)/i,
    expansion:
      "hotel activities recreation pool spa fitness experiences local attractions things to do",
  },
  {
    pattern:
      /(?:local\s+attractions|nearby\s+attractions|sightseeing|what'?s\s+nearby|places\s+to\s+visit|things\s+to\s+see|around\s+the\s+hotel)/i,
    expansion:
      "local area guide nearby attractions sightseeing landmarks places to visit",
  },
];

const SEMANTIC_EXPANSIONS: Record<string, string> = {
  breakfast: "breakfast dining hours schedule veranda brasserie",
  brunch: "breakfast brunch dining hours veranda brasserie",
  dinner: "dining restaurant l'orangerie hours dress code",
  lunch: "lunch dining restaurant 24-hour room service menu order food",
  hungry: "lunch dining restaurant 24-hour room service menu order food",
  food: "dining room service menu breakfast lunch restaurant",
  eat: "dining restaurant room service menu lunch",
  sleep: "hotel rooms suites accommodations beds check-in",
  sleeping: "hotel rooms suites accommodations beds check-in",
  bed: "hotel rooms suites accommodations beds king twin cribs",
  beds: "hotel rooms suites accommodations beds king twin cribs",
  room: "hotel rooms suites accommodations beds check-in",
  rooms: "hotel rooms suites accommodations beds check-in",
  suite: "executive suite presidential suite accommodations beds check-in",
  suites: "executive suite presidential suite accommodations beds check-in",
  activities:
    "hotel activities recreation pool spa fitness experiences local attractions things to do",
  activity:
    "hotel activities recreation pool spa fitness experiences local attractions things to do",
  recreation:
    "hotel activities recreation pool spa fitness experiences local attractions things to do",
  bored:
    "hotel activities recreation pool spa fitness experiences local attractions things to do",
  attractions:
    "local area guide nearby attractions sightseeing landmarks places to visit",
  attraction:
    "local area guide nearby attractions sightseeing landmarks places to visit",
  sightseeing:
    "local area guide nearby attractions sightseeing landmarks places to visit",
  nearby:
    "local area guide nearby attractions sightseeing landmarks places to visit",
  dog: "pet policy dogs allowed weight limit fee",
  dogs: "pet policy dogs allowed weight limit fee",
  cat: "pet policy cats allowed weight limit fee",
  cats: "pet policy cats allowed weight limit fee",
  pet: "pet policy dogs cats weight limit fee",
  pets: "pet policy dogs cats weight limit fee",
  puppy: "pet policy dogs allowed weight limit fee",
  wash: "laundry dry cleaning pressing shirt service",
  shirt: "laundry dry cleaning dress shirt pressing",
  laundry: "valet laundry dry cleaning pressing hours pricing",
  pool: "rooftop infinity pool hours towel policy",
  swim: "rooftop infinity pool hours towel policy",
  towel: "pool towel policy locker facilities",
  spa: "aurelia spa treatments thermal circuit booking rates",
  massage: "aurelia spa massage treatment rates booking",
  gym: "fitness studio 24/7 gym equipment",
  workout: "fitness studio 24/7 gym yoga",
  shuttle: "airport shuttle transfer schedule fare booking",
  airport: "airport shuttle transfer chauffeur fare",
  valet: "valet parking overnight rates ev charging",
  parking: "valet parking overnight rates ev charging",
  tesla: "ev charging valet parking garage chargers",
  ev: "electric vehicle ev charging valet parking",
  rides: "complimentary house car local drop-offs shuttle",
  car: "house car chauffeur valet parking shuttle",
  checkout: "standard check-in check-out times",
  "check-out": "standard check-in check-out times",
  checkin: "standard check-in arrival times",
  "check-in": "standard check-in arrival times",
  luggage: "luggage storage bell desk complimentary",
  bags: "luggage storage bell desk complimentary",
  wifi: "complimentary wi-fi network name portal login",
  "wi-fi": "complimentary wi-fi network name portal login",
  internet: "complimentary wi-fi network fiber connection",
  cancel: "cancellation window flexible non-refundable penalty",
  cancellation: "cancellation window flexible non-refundable penalty",
  refund: "cancellation policy deposit refund penalty",
  hospital: "closest hospital emergency room medical physician",
  sick: "in-room physician on-call urgent medical hospital",
  doctor: "in-room physician medical urgent care hospital",
  pharmacy: "24-hour pharmacy apothecary nearby",
  print: "business center printing copying zoom pods",
  zoom: "business center acoustic zoom teams pods",
  babysitting: "babysitting childcare agency rate booking",
  crib: "complimentary cribs family amenities",
  cribs: "complimentary cribs family amenities",
  kids: "family amenities cribs babysitting children",
};

/**
 * Fixes typos/shorthand and expands casual hospitality phrasing into clean semantic
 * search queries for MiniLM-L6-v2, while preserving the original query for Gemini.
 */
export function normalizeAndExpandQuery(
  rawQuery: string,
  domainVocab: Set<string>
): {
  cleanedQuery: string;
  expandedSearchQuery: string;
  wasCorrected: boolean;
} {
  const stripped = stripLeadingGreeting(rawQuery) || rawQuery;
  const tokens = stripped.split(/\s+/).filter(Boolean);
  let wasCorrected = false;

  const outTokens = tokens.map((tok) => {
    const match = tok.match(
      /^([^a-zA-Z0-9]*)([a-zA-Z0-9'-]+)([^a-zA-Z0-9]*)$/
    );
    if (!match) return tok;
    const [, lead, core, trail] = match;
    const lower = core.toLowerCase();

    if (SHORTHAND_MAP[lower]) {
      const mapped = SHORTHAND_MAP[lower];
      if (mapped !== lower) wasCorrected = true;
      return `${lead}${mapped}${trail}`;
    }

    if (
      lower.length < 5 ||
      domainVocab.has(lower) ||
      domainVocab.has(stemToken(lower)) ||
      PROTECTED_COMMON_WORDS.has(lower)
    ) {
      return tok;
    }

    const maxDist = lower.length >= 6 ? 2 : 1;
    let bestWord = "";
    let bestDist = maxDist + 1;

    for (const vocabWord of domainVocab) {
      if (vocabWord.length < 5) continue;
      if (vocabWord[0] !== lower[0]) continue;
      if (Math.abs(vocabWord.length - lower.length) > maxDist) continue;
      const d = damerauLevenshtein(lower, vocabWord);
      if (d < bestDist) {
        bestDist = d;
        bestWord = vocabWord;
        if (d === 1) break;
      }
    }

    if (bestWord && bestDist <= maxDist) {
      wasCorrected = true;
      return `${lead}${bestWord}${trail}`;
    }

    return tok;
  });

  const cleanedQuery = outTokens.join(" ");

  const expansionClauses = new Set<string>();
  for (const { pattern, expansion } of PHRASE_EXPANSIONS) {
    if (pattern.test(cleanedQuery)) {
      expansionClauses.add(expansion);
    }
  }
  for (const tok of outTokens) {
    const core = tok.toLowerCase().replace(/[^a-z0-9-]/g, "");
    const exp = SEMANTIC_EXPANSIONS[core] || SEMANTIC_EXPANSIONS[stemToken(core)];
    if (exp) expansionClauses.add(exp);
  }

  const expandedSearchQuery =
    expansionClauses.size > 0
      ? `${cleanedQuery} (${Array.from(expansionClauses).join(" ")})`
      : cleanedQuery;

  return {
    cleanedQuery,
    expandedSearchQuery,
    wasCorrected,
  };
}
