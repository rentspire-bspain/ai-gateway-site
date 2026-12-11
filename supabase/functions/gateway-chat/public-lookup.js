// public-lookup.js — v435 PUBLIC-LOOKUP GUARD (owner incident 2026-12-08 3:31pm: "who is aaron fuller" returned
// "That search returned no hits in your imported threads or memories ..." while ten web sources (Wikipedia, NFL.com,
// ...) were displayed under the answer). A who/what-is question about a named person, company or topic is a PUBLIC
// lookup: the web sources answer it. The user's imported history may only answer it when the question points at it.
// Pure functions, unit-tested in qa/public-lookup.test.mjs.

// "who is X", "who was X", "what is X", "tell me about X", "bio of X" ... a bare lookup, not a task
const LOOKUP_RE = /^\s*(?:who(?:['\u2019]s| is| was| are| were)|what(?:['\u2019]s| is| are| was)|tell me about|tell me more about|give me (?:a )?(?:bio|summary|overview) of|bio(?:graphy)? of|info(?:rmation)? (?:on|about)|explain|define|definition of|meaning of)\s+((?:the |a |an )?[^?\n]{2,90}?)\??\s*$/i;

// anything that points at the user's own data / conversation keeps the personal lane open (checked on the SUBJECT only,
// so the lookup phrase itself — "tell ME about" — never trips it)
const PERSONAL_RE = /\b(?:my|mine|our|ours|we|us|i|me|imported|import|history|threads?|memor(?:y|ies)|previous(?:ly)?|earlier|last time|conversations?|discuss(?:ed)?|context|remember|session|saved|uploaded|files?|documents?|emails?|inbox|calendar|account|workspace|project)\b/i;

export function isPublicLookup(q) {
  const s = String(q || "").trim();
  if (s.length < 6 || s.length > 120) return false;
  const m = s.match(LOOKUP_RE);
  if (!m || PERSONAL_RE.test(m[1])) return false;
  const subj = m[1];
  // arithmetic and unit math ("what is 2+2", "what is 15% of 80", "what is the square root of 144") need no web lookup
  if (!/[A-Za-z]{3,}/.test(subj.replace(/\b(?:the|of|is)\b/gi, ""))) return false;
  if (/\b(?:square root|cube root|squared|cubed|plus|minus|times|divided by|percent of|factorial|modulo)\b/i.test(subj)) return false;
  return true;
}

// v441 (verify loop 2026-12-10): the intent analyst is a model call and answered "Give me a numbered list of the main differences
// between LIHTC and Section 8" with no search and zero sources about 1 time in 15. A comparison ask is research-grade by shape; the
// decision is made in code. Excluded: arithmetic / LaTeX / number-heavy asks (benchmark math, "the difference between 5 and 7"; "Section 8" is fine)
// and anything that refers to the member's own material.
const COMPARE_RE = /\b(?:differences?\s+(?:between|among)|distinctions?\s+between|compare|comparison\s+(?:of|between)|compared\s+(?:to|with)|versus|vs\.?|pros\s+and\s+cons|advantages\s+and\s+disadvantages|similarities\s+and\s+differences)\b/i;
export function isCompareShape(q) {
  const s = String(q || "").trim();
  if (s.length < 12 || s.length > 200 || (s.match(/[.?!](?:\s|$)/g) || []).length > 1) return false;   // one short question, not a multi-step task
  if (/\d\s*[-+*\/^×÷=]\s*\d|\bbetween\s+\$?\d|\$|\\\(|\\begin\{|\d(?:\.\d+)?\s*(?:%|percent\b)/i.test(s) || (s.match(/\b\d+(?:\.\d+)?\b/g) || []).length > 2) return false;
  if (/\b(?:my|mine|our|ours|imported|history|threads?|memor(?:y|ies)|uploaded|conversations?|emails?|inbox|calendar|documents?|files?|attached|attachment)\b/i.test(s)) return false;
  if (/\b(?:your (?:answer|response|reply|output)|you (?:must|should not|shouldn't)|must (?:contain|include|have|end|start)|poem|story|song|haiku|limerick|lyrics|riddle|joke|rap|essay|letter)\b/i.test(s)) return false;   // creative or constraint-bearing asks are not research asks
  return COMPARE_RE.test(s);
}


// v442 (verify loop 2026-12-10, multi-turn): a follow-up was searched as "<previous user message> <this message>". When the previous
// message was itself a pronoun follow-up ("How long has he been in that role?") the topic (Airbnb) lived two turns back, so
// "What is the company's market cap?" was searched without it and returned another company (HubSpot). 6 of 6 runs failed.
// The anchor is the nearest earlier user message that names its own subject.
const ANAPHORA_RE = /\b(?:he|she|it|its|they|them|their|theirs|his|hers|him|her|that|this|those|these|there|the (?:company|firm|team|group|city|state|country|person|one|ones|former|latter|same))\b/i;
export function selfContained(msg) {
  const t = String(msg || "").trim();
  if (t.length < 8) return false;
  const words = t.split(/\s+/);
  const proper = words.slice(1).some((w) => /^[A-Z][A-Za-z.&'-]{1,}/.test(w.replace(/^[("'\u201c]+/, "")) && !/^(?:I|I'm|I'll|I've|I'd|A|An|The|And|But|Or|If|Is|Are|What|Who|How|Why|When|Where|Which)$/.test(w.replace(/[^A-Za-z']/g, "")));
  if (proper) return true;
  return !ANAPHORA_RE.test(t) && words.length >= 4;
}
export function followUpAnchor(userMsgs) {
  const prior = (Array.isArray(userMsgs) ? userMsgs : []).slice(0, -1).map((m) => String(m || ""));
  for (let i = prior.length - 1; i >= 0; i--) if (selfContained(prior[i])) return prior[i].slice(0, 160);
  return prior.length ? prior[prior.length - 1].slice(0, 160) : "";
}

// an answer that reports "nothing in your history" as THE answer (the defect text)
const NO_RECORD_RE = /\b(?:no hits|no results|no matches|nothing)\b[^.\n]{0,80}\b(?:imported|your (?:saved |stored )?(?:threads?|memories|history|context|conversations?))\b|\bI (?:don'?t|do not) have (?:a |any )?(?:record|information|details)\b[^.\n]{0,60}\b(?:in your|of anyone|about anyone)|\bno record of\b[^.\n]{0,60}\b(?:in your|your)\b|\bnot (?:in|appear in) your (?:imported|saved|memories|history)|\bthat search returned no\b/i;

export function isNoRecordRefusal(answer) {
  return NO_RECORD_RE.test(String(answer || ""));
}

export const PUBLIC_LOOKUP_RULE =
  "PUBLIC LOOKUP RULE (platform-wide): this question names a person, company or topic that anyone can look up. Answer it FROM THE WEB SOURCES and live search text in this conversation, with their [N] markers. " +
  "Do NOT search or consult the user's imported history, memories or saved context for it, and NEVER answer with \"no hits in your imported threads\", \"I don't have a record of...\" or any statement about what the user's history does or does not contain. " +
  "If the name is shared by several people, lead with the most prominent match, then list the other matches the sources support (one line each, cited). A single short clarifying question may come at the very END, never instead of the answer.";

export const PUBLIC_LOOKUP_REWRITE_SYSTEM =
  "You rewrite a faulty draft. The draft wrongly reported that nothing was found in the user's own history instead of answering a public who/what-is question. " +
  "Write the correct answer using ONLY the SOURCES and LIVE SEARCH TEXT provided: lead with the most prominent match, then the other matches the sources support, each with its [N] marker. " +
  "Never mention the user's imported history, memories or context. No preface, no explanation of the change. Do not invent facts, dates or URLs that are not in the sources.";

// "SECTION 1" as an instruction-following FORMAT marker (IFEval: "Mark the beginning of each section with Section X, such as: Section 1").
// A bare statute name ("HUD Section 8", "Section 42 credits", "Section 504") is NOT a format cue: it needs instruction wording nearby.
export function sectionFormatCue(q) {
  const s = String(q || "");
  return /\bsection \d/i.test(s) && /\b(?:mark|label|beginning of each|start of each|each section|every section|sections? (?:with|using|labeled|titled|marked)|your (?:response|answer|reply) (?:must|should)|divide|split|(?:two|three|four|five|six|seven|eight|nine|ten|\d+) sections?)\b/i.test(s);
}

// v438: SOFT format cues — user-style list/paragraph shapes ("in 5 bullet points", "a numbered list", "in 3 paragraphs") — in an INFORMATIONAL
// question ("Explain how Section 8 works in 5 bullet points", "Summarize the Fair Housing Act in 3 paragraphs") shape the answer but must not switch
// off research and citations (audit 2026-12-10: 5 of 12 realistic asks lost all sources). HARD cues (no commas, all lowercase, quotation-mark wrapping,
// P.S., JSON, asterisks, exact end phrases, "exactly/at least/less than N sentences|words", ...) and writing tasks keep the strict verbatim mode that the
// instruction-following benchmark needs. Decided in ONE place, tested against the shipped regex and the stored benchmark prompts.
export const SOFT_FORMAT_RE = /\b(?:bullet points|numbered (?:list|sections)|in (?:\d+|one|two|three|four|five|six) (?:paragraphs?|sentences?|bullets?|bullet points))\b/gi;
const INFO_START_RE = /^\s*(?:please\s+)?(?:explain|what|who|how|why|when|where|which|summari[sz]e|compare|describe|list|give me|tell me|outline|walk me through|is|are|does|do|can|define)\b/i;
const WRITE_START_RE = /^\s*(?:please\s+)?(?:write|compose|draft|create|generate|rewrite|rephrase|translate|make|craft|come up with|produce)\b/i;
export function isInformationalAsk(q) {
  const s = String(q || "");
  return INFO_START_RE.test(s) && !WRITE_START_RE.test(s);
}
// A bare count noun ("the 4 sections of a lease", "the 3 paragraphs of the statute") names a THING; with constraint wording
// ("exactly", "at least", "less than", "must", "your response", "separated" ...) it is an instruction and stays a hard cue.
const COUNT_NOUN_RE = /\b\d+ (?:paragraphs|sections|sentences|bullets|placeholders|sections that)\b/gi;
const CONSTRAINT_WORD_RE = /\b(?:exactly|at least|at most|no more than|no fewer than|less than|fewer than|more than|must|should|separated|separate|your (?:response|answer|reply)|in your (?:response|answer)|containing|contain)\b/i;
export function stripSoftFormat(q) {
  let s = String(q || "").replace(SOFT_FORMAT_RE, " ");
  if (!CONSTRAINT_WORD_RE.test(s)) s = s.replace(COUNT_NOUN_RE, " ");
  return s;
}

// The single verbatim-mode decision. strictRe = the gateway's strict-format regex; analystFlag = intent.format_constrained.
export function isVerbatimFormat(q, strictRe, analystFlag = false, faDelimiterOnly = false) {
  const s = String(q || "");
  const hard = strictRe.test(stripSoftFormat(s)) || sectionFormatCue(s);        // a cue that is never "just shape"
  const anyCue = strictRe.test(s) || sectionFormatCue(s);
  const softOnly = anyCue && !hard;
  if (s.length < 3000) {
    if (hard) return true;                                                          // hard cues always win (a lookup-shaped opening cannot hide "do not use commas")
    if (softOnly && !isInformationalAsk(s) && !isPublicLookup(s)) return true;   // e.g. "Write a poem with 3 bullet points"
  }
  if (analystFlag && !faDelimiterOnly && (hard || !isPublicLookup(s))) return true;   // analyst-only constraints (language, tone ...) stay strict except for bare lookups
  return false;
}
