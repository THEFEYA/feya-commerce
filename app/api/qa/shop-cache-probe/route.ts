import { randomUUID } from 'node:crypto';
import { cacheLife, cacheTag, revalidateTag } from 'next/cache';
import { connection } from 'next/server';

const previewBranch = 'perf/shop-v4-remote-cache-lab-20261203';
const tag = 'feya-shop-remote-probe-20261203';
const headers = { 'Cache-Control': 'private, no-store', 'Vercel-CDN-Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' };

function isProbePreview() {
  return process.env.VERCEL_ENV === 'preview'
    && process.env.VERCEL_PROJECT_ID === 'prj_ePIymo4sUG33wrRjHBxWrSlaxPID'
    && process.env.VERCEL_GIT_COMMIT_REF === previewBranch;
}

async function generation() {
  'use cache: remote';
  cacheLife('max');
  cacheTag(tag);
  return randomUUID();
}

export async function GET() {
  await connection();
  if (!isProbePreview()) return new Response(null, { status: 404, headers });
  return Response.json({ generation: await generation() }, { headers });
}

export async function POST(request: Request) {
  if (!isProbePreview()) return new Response(null, { status: 404, headers });
  if (request.headers.get('origin') !== new URL(request.url).origin) {
    return new Response(null, { status: 403, headers });
  }
  // One fixed diagnostic tag, on this protected Preview branch only.
  revalidateTag(tag, 'max');
  return Response.json({ accepted: true }, { status: 202, headers });
}
