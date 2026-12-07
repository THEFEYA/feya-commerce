export const ROMANIAN_TERMS_EDITION = '20261207';
export const ROMANIAN_TERMS_URL = '/ro/conditii-' + ROMANIAN_TERMS_EDITION + '.html';

export function romanianProductUrl(slug: string, configuration?: string | null) {
  return '/ro/produse/' + encodeURIComponent(slug) + '.html' + (configuration ? '#v-' + encodeURIComponent(configuration) : '');
}
