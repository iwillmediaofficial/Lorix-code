import 'server-only';
import { select, dbConfigured } from './db';
import { faqGroups as fallbackGroups, type FaqGroup } from '@/content/faq';
import { groupFaqs } from './faq-format';

type FaqRow = { topic: string; question: string; answer: string };

/** FAQs for the public page. Falls back to the launch set if the database is unreachable or empty. */
export async function getFaqGroups(): Promise<FaqGroup[]> {
  if (!dbConfigured) return fallbackGroups;
  try {
    // Re-read every 5 minutes, so edits made straight in the database (not via /admin) still show up soon.
    const rows = await select<FaqRow[]>('faqs?select=topic,question,answer&active=eq.true&order=sort_order.asc,created_at.asc', ['faqs'], 300);
    return rows.length ? groupFaqs(rows) : fallbackGroups;
  } catch (e) {
    console.error('getFaqGroups failed', e);
    return fallbackGroups;
  }
}
