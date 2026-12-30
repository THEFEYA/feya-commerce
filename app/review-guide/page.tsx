import { notFound } from 'next/navigation';
import { AtelierGuide } from '@/components/AtelierGuide';

export const instant = false;
export const metadata = {
  title: 'TheFEYA · Проверка отзывов',
  robots: { index: false, follow: false, nocache: true, noarchive: true },
};

export default function ReviewGuidePage() {
  if (process.env.VERCEL_ENV !== 'preview' ||
      process.env.VERCEL_GIT_COMMIT_REF !== 'preview/atelier-customer-stories-20261230') notFound();
  return <AtelierGuide />;
}
