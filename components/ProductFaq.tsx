import Link from 'next/link';
import styles from './ShoulderArmorLooks.module.css';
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
  {
    question: 'What comes with my order?',
    answer: 'The configuration you choose determines which pieces you receive. Check the included pieces for that option before adding it to your bag.',
  },
];

export function ProductFaq() {
  return <section aria-labelledby="product-faq-title" className={`container-feya ${styles.faqSection}`}>
    <div className={styles.headingRow}><h2 id="product-faq-title" className={styles.eyebrow}>Questions</h2><span aria-hidden="true"/></div>
    <div className={styles.faqGrid}>
      {[questions.slice(0, 2), questions.slice(2)].map(column => <div key={column[0].question} className={styles.faqColumn}>
        {column.map(({question, answer, href, link}) => (
          <details key={question} className={styles.question}>
            <summary><span>{question}</span><ChevronDown size={16} aria-hidden="true"/></summary>
            <p>{answer}{href && <> <Link href={href} className="text-[var(--gold-warm)] underline underline-offset-4">{link}</Link></>}</p>
          </details>
        ))}
      </div>)}
    </div>
  </section>;
}
