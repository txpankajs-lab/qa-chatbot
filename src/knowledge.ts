import fs from "fs";
import path from "path";

export interface KnowledgeEntry {
  id: string;
  topic: string;
  keywords: string[];
  answer: string;
}

let cachedEntries: KnowledgeEntry[] | null = null;

/**
 * Loads knowledge entries from data/knowledge.json.
 * Cached after first load; call loadKnowledgeBase(true) to force a reload
 * (handy if you edit knowledge.json while the server is running).
 */
export function loadKnowledgeBase(forceReload = false): KnowledgeEntry[] {
  if (cachedEntries && !forceReload) {
    return cachedEntries;
  }

  const filePath = path.join(__dirname, "..", "data", "knowledge.json");
  const raw = fs.readFileSync(filePath, "utf-8");
  cachedEntries = JSON.parse(raw) as KnowledgeEntry[];
  return cachedEntries;
}

/**
 * Very simple keyword-overlap scoring: counts how many of an entry's
 * keywords appear as whole words/phrases in the user's message. A single
 * matched keyword is enough to consider an entry a candidate (real messages
 * rarely contain more than one or two of an entry's keywords at once), but
 * when several entries match, we prefer whichever matched the most keywords,
 * and break remaining ties by preferring the more specific (shorter
 * keyword-list) entry.
 * Good enough for a small FAQ-style knowledge base; swap for embeddings/
 * vector search if the KB grows large.
 */
function countHits(message: string, entry: KnowledgeEntry): number {
  const lower = message.toLowerCase();
  let hits = 0;

  for (const keyword of entry.keywords) {
    const kw = keyword.toLowerCase();
    // Whole-word/phrase match (works for multi-word keywords like "battle royale" too)
    const pattern = new RegExp(`\\b${kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
    if (pattern.test(lower)) {
      hits += 1;
    }
  }

  return hits;
}

export function findKnowledgeAnswer(message: string): string | null {
  const entries = loadKnowledgeBase();

  let best: { entry: KnowledgeEntry; hits: number } | null = null;

  for (const entry of entries) {
    const hits = countHits(message, entry);
    if (hits === 0) continue;

    if (
      !best ||
      hits > best.hits ||
      (hits === best.hits && entry.keywords.length < best.entry.keywords.length)
    ) {
      best = { entry, hits };
    }
  }

  return best ? best.entry.answer : null;
}
