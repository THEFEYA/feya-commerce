import Link from 'next/link';
import {ChevronDown} from 'lucide-react';

const questions = [
  {
    question: 'Can the fit be adjusted?',
    answer: 'Send the studio your measurements and the name of the piece. We’ll confirm which adjustments are possible for that design.',
    href: '/size-guide', link: 'Measurement guide',
  },
  {
    question: 'How long does an order take?',
    answer: 'Most pieces take 3–5 days to make. Delivery time then depends on your destination and shipping method.',
    href: '/shipping', link: 'Delivery estimates',
  },
  {
    question: 'How should I pack my costume?',
    answer: 'Pack structured pieces in their natural shape. Give rigid panels and decorative details their own space so heavier items can’t press on them.',
    href: '/care', link: 'Care and storage',
  },
];

export function ProductFaq() {
  return <section aria-labelledby="product-faq-title" className="container-feya border-t border-white/10 py-6 lg:py-10">
    <h2 id="product-faq-title" className="font-tall mb-3 text-3xl text-[#f7f3ec]">Frequently asked questions</h2>
    <div className="max-w-3xl">
      {questions.map(({question, answer, href, link}) => (
        <details key={question} className="group border-b border-white/10">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-5 py-3 text-sm text-[#f7f3ec] [&::-webkit-details-marker]:hidden">
            {question}<ChevronDown size={16} aria-hidden="true" className="shrink-0 text-[var(--gold-warm)] group-open:rotate-180"/>
          </summary>
          <p className="pb-4 text-sm leading-6 text-[var(--bone-dim)]">{answer}{' '}
            <Link href={href} className="text-[var(--gold-warm)] underline underline-offset-4">{link}</Link>
          </p>
        </details>
      ))}
    </div>
  </section>;
}
