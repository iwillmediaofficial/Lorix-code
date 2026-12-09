'use client';

import { useActionState, useState } from 'react';
import { saveFaq, deleteFaq, type FaqState } from '@/app/admin/actions';
import { DeleteButton } from './DeleteButton';

export type EditableFaq = { id: string; topic: string; question: string; answer: string; sort_order: number; active: boolean };

function Field({ name, label, hint, error, children }: { name: string; label: string; hint?: React.ReactNode; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block text-sm font-bold">{label}</label>
      {children}
      {error ? <p className="mt-1 text-xs font-semibold text-red-700">{error}</p> : hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}

export function FaqForm({ faq, topics, isAdmin, defaultTopic }: { faq?: EditableFaq; topics: string[]; isAdmin: boolean; defaultTopic?: string }) {
  const [state, action, pending] = useActionState<FaqState, FormData>(saveFaq, {});
  const [answerLen, setAnswerLen] = useState(faq?.answer.length ?? 0);
  const fe = state.fieldErrors ?? {};
  const inv = (k: string) => (fe[k] ? { 'aria-invalid': true as const } : {});
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
      <form action={action} className="card space-y-5 p-5 sm:p-7">
        <input type="hidden" name="id" value={faq?.id ?? ''} />
        <Field name="topic" label="Topic" hint="Pick an existing topic or type a new one. Questions are grouped by topic on the FAQ page." error={fe.topic}>
          <input id="topic" name="topic" required maxLength={60} list="faq-topics" defaultValue={faq?.topic ?? defaultTopic ?? ''} autoComplete="off" className="field" {...inv('topic')} />
          <datalist id="faq-topics">{topics.map((t) => <option key={t} value={t} />)}</datalist>
        </Field>
        <Field name="question" label="Question" hint="Write it the way a customer would ask it." error={fe.question}>
          <input id="question" name="question" required maxLength={200} defaultValue={faq?.question} className="field" {...inv('question')} />
        </Field>
        <Field
          name="answer"
          label="Answer"
          hint={<>Plain text, no formatting. Lead with the direct answer in the first sentence: Google and AI assistants quote it. {answerLen}/1500</>}
          error={fe.answer}
        >
          <textarea id="answer" name="answer" required rows={6} maxLength={1500} defaultValue={faq?.answer} onChange={(e) => setAnswerLen(e.target.value.length)} className="field" {...inv('answer')} />
        </Field>
        <label className="flex items-center gap-3 text-sm font-semibold">
          <input type="checkbox" name="active" defaultChecked={faq?.active ?? true} className="h-5 w-5 accent-blue-500" />
          Show on the website
        </label>
        <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
          <button disabled={pending} className="btn btn-primary disabled:opacity-60">{pending ? 'Saving…' : faq ? 'Save changes' : 'Add question'}</button>
          <p role="status" className={`text-sm font-semibold ${state.error ? 'text-red-700' : 'text-green-700'}`}>
            {state.error ?? (state.ok ? 'Saved. The FAQ page updates within a minute.' : '')}
          </p>
        </div>
      </form>
      {faq && isAdmin && (
        <aside className="space-y-3">
          <DeleteButton action={deleteFaq} id={faq.id} label="Delete question" confirmText="Delete this question? This cannot be undone. To hide it instead, untick “Show on the website”." />
        </aside>
      )}
    </div>
  );
}
