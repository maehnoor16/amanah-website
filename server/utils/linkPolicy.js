// server/utils/linkPolicy.js — canonical allowlist for site navigation targets
const ALLOWED_SECTIONS = new Set([
  'main',
  'hero',
  'about',
  'standards',
  'services',
  'retail',
  'deliverables',
  'faq',
  'contact',
  'careers',
]);

const LINKEDIN_URL = 'https://www.linkedin.com/company/amanah-integrated-engineering/';
const MAILTO_PREFIX = 'mailto:info@amanaheng.com';
const WHATSAPP_URL = 'https://wa.me/971501433509';

const BLOCKED_SCHEMES = /^(javascript|data|vbscript):/i;

function isAllowedHref(href) {
  if (typeof href !== 'string') return false;
  const value = href.trim();
  if (!value || BLOCKED_SCHEMES.test(value)) return false;

  if (value.startsWith('#')) {
    const id = value.slice(1);
    return id.length > 0 && /^[a-z][\w-]*$/i.test(id) && ALLOWED_SECTIONS.has(id);
  }

  if (value === LINKEDIN_URL) return true;
  if (value.startsWith(MAILTO_PREFIX)) return true;
  if (value === WHATSAPP_URL) return true;

  return false;
}

/** Safe same-origin paths only (admin redirects, etc.). */
function isSafeInternalPath(path) {
  if (typeof path !== 'string') return false;
  const value = path.trim();
  if (!value.startsWith('/') || value.startsWith('//')) return false;
  if (BLOCKED_SCHEMES.test(value)) return false;
  return /^\/[\w./-]*$/.test(value);
}

module.exports = {
  ALLOWED_SECTIONS,
  LINKEDIN_URL,
  MAILTO_PREFIX,
  WHATSAPP_URL,
  isAllowedHref,
  isSafeInternalPath,
};
