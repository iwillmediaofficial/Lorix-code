import type { FaqGroup } from '@/content/faq';

/** URL-safe anchor for a topic, e.g. "Subsidy and net metering" → "subsidy-and-net-metering". */
export function topicId(topic: string) {
  return topic.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'general';
}

/** Group rows (already sorted by sort_order) by topic; a topic sits where its first question does. */
export function groupFaqs(rows: { topic: string; question: string; answer: string }[]): FaqGroup[] {
  const groups = new Map<string, FaqGroup>();
  for (const r of rows) {
    const key = r.topic.trim();
    if (!groups.has(key)) groups.set(key, { id: topicId(key), title: key, items: [] });
    groups.get(key)!.items.push({ q: r.question, a: r.answer });
  }
  return [...groups.values()];
}
