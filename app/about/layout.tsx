import type {ReactNode} from 'react';
import {isApprovedV13Presentation, PUBLIC_V13_PROJECT} from '@/lib/approvedV13Presentation';
import AboutStudio from './AboutStudio';
import {OrganizationJsonLd} from '@/components/OrganizationJsonLd';

export const instant = false;

export default function AboutLayout({children}: {children: ReactNode}) {
  const env = process.env;
  const studioPreview = env.VERCEL === '1' && env.VERCEL_ENV === 'preview'
    && env.VERCEL_PROJECT_ID === PUBLIC_V13_PROJECT
    && ['release/about-studio-owner-20261205', 'release/about-atelier-refinements-20261205', 'release/about-story-hero-20261205'].includes(env.VERCEL_GIT_COMMIT_REF ?? '')
    && env.FEYA_OWNER_PREVIEW_DISABLED !== 'true';

  // Brand entity markup lives on the page that describes the organization (Google: home or About page),
  // so PDP/collection schema contracts (Product + BreadcrumbList only) stay unchanged.
  return <>
    <OrganizationJsonLd/>
    {isApprovedV13Presentation(process.env) || studioPreview ? <AboutStudio/> : children}
  </>;
}
