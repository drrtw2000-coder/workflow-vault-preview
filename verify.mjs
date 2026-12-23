#!/usr/bin/env node
/**
 * Offline self-check for the Workflow Vault public preview page.
 * Usage (from this folder): node verify.mjs
 * Exits 0 when every check passes, 1 otherwise. No dependencies, no network.
 */
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = dirname(fileURLToPath(import.meta.url));
const read = (name) => readFileSync(join(root, name), 'utf8');

let passCount = 0;
let failCount = 0;
const pass = (msg) => { passCount += 1; console.log(`PASS  ${msg}`); };
const fail = (msg) => { failCount += 1; console.log(`FAIL  ${msg}`); };
const check = (cond, ok, bad) => (cond ? pass(ok) : fail(bad));

const CANONICAL_URL = 'https://drrtw2000-coder.github.io/workflow-vault-preview/';
const CANONICAL_SITEMAP_URL = CANONICAL_URL + 'sitemap.xml';
const STOREFRONT_URL = 'https://drrtw2000-coder.github.io/nonpagebench-store/';
const ISSUES_URL = 'https://github.com/drrtw2000-coder/nonpagebench-store/issues';
const RECEIPT_URL = CANONICAL_URL + 'n8n-prove-receipts.json';
const POLAR_HOST = 'polar' + '.sh';
const POLAR_CLIENT_MARK = 'polar' + '_cl_';
const CHECKOUT_URL = 'https:' + '//' + 'buy.' + POLAR_HOST + '/' + POLAR_CLIENT_MARK + 'afw6ItouIQ6AsVPd6JznJ77lMExwsmYxOFGum1QXEJ6';
const CHECKOUT_CLIENT_ID = CHECKOUT_URL.slice(CHECKOUT_URL.indexOf(POLAR_CLIENT_MARK) + POLAR_CLIENT_MARK.length);
const POLAR_OR_BUY_RE = new RegExp(POLAR_CLIENT_MARK + '|' + 'buy\\.' + POLAR_HOST.replace('.', '\\.'), 'i');
const SCHEMA_CONTEXT = 'https://schema.org';
const PRODUCT_ID = CANONICAL_URL + '#product';

const HYPE_TERMS = [
  'guaranteed', 'guarantee', '10x', 'testimonial', 'testimonials', 'trusted by', 'best-seller',
  'best seller', 'bestseller', 'risk-free', 'money-back', 'limited time', 'act now', 'hurry',
  'only today', 'passive income', 'get rich', 'proven results', '100% safe', 'must-have',
  'no-brainer', 'selling fast', 'almost gone', 'join thousands', 'loved by', '5-star', 'five-star'
];
const INVISIBLE = /[\u200b-\u200f\u202a-\u202e\u2060\ufeff]/;
const EMAIL_RE = new RegExp('[A-Za-z0-9._%+-]+' + String.fromCharCode(64) + '[A-Za-z0-9.-]+\\.[A-Za-z]{2,}', 'g');
const PRIVATE_PRICE_RE = new RegExp('\\' + '$' + '(?:249|299|499)\\b');
const POLAR_CLIENT_RE = new RegExp(POLAR_CLIENT_MARK + '([A-Za-z0-9]+)', 'g');
const POLAR_HOST_RE = new RegExp(POLAR_HOST.replace('.', '\\.'), 'i');
const LEAK_PATTERNS = [
  ['absolute local repo path', new RegExp('D:' + '\\\\' + 'repos', 'i')],
  ['temp path marker', new RegExp('\\.' + 'tmp' + '(?:[\\\\/]|$)', 'i')],
  ['owner env prefix', new RegExp('OWNER' + '_', 'i')],
  ['state file name', new RegExp('STATE' + '\\.' + 'json', 'i')],
  ['journal file name', new RegExp('JOURNAL' + '\\.' + 'md', 'i')]
];

function isAllowedEmail(email) {
  const lower = String(email).toLowerCase();
  const at = lower.lastIndexOf('@');
  if (at < 0) return false;
  const domain = lower.slice(at + 1);
  return domain === 'example.com' || domain.endsWith('.example') || domain.endsWith('.example.com');
}

function bannedHype(text) {
  const scrubbed = text.toLowerCase()
    .replace(/\bno guarantees?\b/g, '')
    .replace(/\bnot a guarantee\b/g, '')
    .replace(/\bnot guaranteed\b/g, '')
    .replace(/\b(?:not|no)\b[^.<]{0,60}\bguarantee\b/g, '');
  return HYPE_TERMS.filter((term) => scrubbed.includes(term));
}

function brandOnlyInIssueRepo(text) {
  if (/\bpage\s+bench\b/i.test(text)) return false;
  const re = new RegExp('page' + 'bench', 'gi');
  let m;
  while ((m = re.exec(text)) !== null) {
    const before = text.slice(Math.max(0, m.index - 3), m.index).toLowerCase();
    const after = text[m.index + m[0].length] || '';
    if (before !== 'non' || after !== '-') return false;
  }
  return true;
}

function parseAttrs(attrText) {
  const attrs = {};
  const cleaned = attrText.replace(/\/\s*$/, ' ');
  const re = /([^\s"'=<>`/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m;
  while ((m = re.exec(cleaned)) !== null) {
    const key = m[1].toLowerCase();
    const val = m[2] !== undefined ? m[2] : (m[3] !== undefined ? m[3] : (m[4] !== undefined ? m[4] : ''));
    attrs[key] = val;
  }
  return attrs;
}

function decodeAttr(text) {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function normalizeUrl(raw) {
  return raw.replace(/&amp;/g, '&').replace(/[.,;]+$/, '');
}

console.log('Workflow Vault preview - self-check\n');

const isStaging = existsSync(join(root, '.nojekyll'));
const requiredFiles = ['index.html', 'style.css', 'README.md', 'robots.txt', 'sitemap.xml', 'llms.txt', 'verify.mjs'];
if (isStaging) requiredFiles.push('.nojekyll', 'n8n-prove-receipts.json');
for (const f of requiredFiles) {
  check(existsSync(join(root, f)), `file exists: ${f}`, `missing required file: ${f}`);
}
let html = '';
let css = '';
let readme = '';
let robots = '';
let sitemap = '';
let llms = '';
let verifySource = '';
let receiptText = '';
try {
  html = read('index.html');
  css = read('style.css');
  readme = read('README.md');
  robots = read('robots.txt');
  sitemap = read('sitemap.xml');
  llms = read('llms.txt');
  verifySource = read('verify.mjs');
  receiptText = isStaging ? read('n8n-prove-receipts.json') : '';
} catch (err) {
  fail(`could not read public files: ${err.message}`);
  process.exit(1);
}
const textFiles = {
  'index.html': html, 'style.css': css, 'robots.txt': robots,
  'sitemap.xml': sitemap, 'llms.txt': llms, 'verify.mjs': verifySource
};
if (isStaging) {
  textFiles['README.md'] = readme;
  textFiles['n8n-prove-receipts.json'] = receiptText;
}
const contentFiles = Object.fromEntries(Object.entries(textFiles).filter(([name]) => name !== 'verify.mjs'));

// --- Invisible / control characters ---------------------------------------
for (const [name, text] of Object.entries(textFiles)) {
  check(!INVISIBLE.test(text), `${name} contains no invisible formatting characters`, `${name} contains invisible formatting characters`);
}

// --- Leaks, private data, fake claims -------------------------------------
for (const [label, re] of LEAK_PATTERNS) {
  const hits = Object.entries(textFiles).filter(([, text]) => re.test(text)).map(([name]) => name);
  check(hits.length === 0, `no ${label} in public files`, `${label} found in: ${hits.join(', ')}`);
}
for (const [name, text] of Object.entries(contentFiles)) {
  check(!PRIVATE_PRICE_RE.test(text), `${name} contains no private unlock price text`, `${name} contains private unlock price text`);
  const emails = (text.match(EMAIL_RE) || []).filter((e) => !isAllowedEmail(e));
  check(emails.length === 0, `${name} contains no non-example email addresses`, `${name} contains non-example email(s): ${emails.join(', ')}`);
  check(brandOnlyInIssueRepo(text), `${name} has no shelved brand reference`, `${name} contains the shelved brand`);
}
for (const [name, text] of Object.entries(contentFiles)) {
  const ids = [...text.matchAll(POLAR_CLIENT_RE)].map((m) => m[1]);
  check(ids.every((id) => id === CHECKOUT_CLIENT_ID), `${name} uses only the published Workflow Vault checkout ID`, `${name} contains an unexpected Polar checkout ID`);
}
const checkoutHosts = Object.entries(contentFiles).flatMap(([name, text]) =>
  [...text.matchAll(new RegExp('https?://[^\\s"\'<>`)]*' + 'polar' + '\\.sh[^\\s"\'<>`)]*', 'g'))].map((m) => [name, normalizeUrl(m[0])])
);
check(checkoutHosts.every(([, u]) => u === CHECKOUT_URL), 'all Polar URLs in public files are the published Workflow Vault checkout URL', `unexpected Polar URL(s): ${checkoutHosts.filter(([, u]) => u !== CHECKOUT_URL).map(([n, u]) => `${n}: ${u}`).join(', ')}`);
for (const [name, text] of Object.entries(contentFiles)) {
  const found = bannedHype(text);
  check(found.length === 0, `${name} has no banned sales-hype terms`, `${name} contains banned hype: ${found.join(', ')}`);
}

// --- Head metadata ---------------------------------------------------------
const headHtml = (html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i) || ['', ''])[1];
check(/^<!DOCTYPE html>/i.test(html.trim()), 'index.html starts with <!DOCTYPE html>', 'missing <!DOCTYPE html>');
check(/<html\b[^>]*\blang="en"/i.test(html), '<html lang="en"> present', 'missing lang="en"');
check(/<meta\b[^>]*name="viewport"[^>]*content="width=device-width, initial-scale=1"/i.test(html), 'responsive viewport meta present', 'missing viewport meta');
check(/<meta\b[^>]*name="description"[^>]*content="[^"]{40,}"/i.test(html), 'meta description present', 'missing meta description');
check(/<meta\b[^>]*property="og:title"[^>]*content="[^"]{5,}"/i.test(html), 'og:title present', 'missing og:title');
check(/<meta\b[^>]*property="og:description"[^>]*content="[^"]{40,}"/i.test(html), 'og:description present', 'missing og:description');
check(/<meta\b[^>]*property="og:type"[^>]*content="website"/i.test(html), 'og:type=website present', 'missing og:type=website');
check(html.includes(`<meta property="og:url" content="${CANONICAL_URL}">`), 'og:url equals the canonical preview URL', 'og:url missing or wrong');
check(/<meta\b[^>]*property="og:site_name"[^>]*content="Seed Tools"/i.test(html), 'og:site_name=Seed Tools present', 'missing og:site_name');
check(/<meta\b[^>]*name="twitter:card"[^>]*content="summary"/i.test(html), 'twitter:card=summary present', 'missing twitter:card');
check(/<meta\b[^>]*name="twitter:title"[^>]*content="[^"]{5,}"/i.test(html), 'twitter:title present', 'missing twitter:title');
check(/<meta\b[^>]*name="twitter:description"[^>]*content="[^"]{40,}"/i.test(html), 'twitter:description present', 'missing twitter:description');
check(html.includes(`<link rel="canonical" href="${CANONICAL_URL}">`), 'canonical link equals the live preview URL', 'canonical link missing or wrong');
check(/<link\b[^>]*rel="sitemap"[^>]*type="application\/xml"[^>]*href="sitemap\.xml"/i.test(headHtml), 'sitemap link present in head', 'missing head sitemap link');
check(!/<meta\b[^>]*property="og:image"/i.test(html) && !/<meta\b[^>]*name="twitter:image"/i.test(html), 'no og:image or twitter:image (no hosted image exists)', 'hosted-image meta present without a hosted image');
check(/<title>Workflow Vault[^<]*<\/title>/i.test(headHtml), 'title names Workflow Vault', 'title missing or wrong');
check(/<link\b[^>]*rel="stylesheet"[^>]*href="style\.css"[^>]*>/i.test(headHtml), 'index.html links local style.css', 'missing local stylesheet link');

const metaDesc = decodeAttr((/<meta\b[^>]*name="description"[^>]*content="([^"]*)"/i.exec(headHtml) || ['', ''])[1]);
const ogDesc = decodeAttr((/<meta\b[^>]*property="og:description"[^>]*content="([^"]*)"/i.exec(headHtml) || ['', ''])[1]);
const twDesc = decodeAttr((/<meta\b[^>]*name="twitter:description"[^>]*content="([^"]*)"/i.exec(headHtml) || ['', ''])[1]);
const truthNeedles = ['$25', '12 n8n', '4 Make', '3.7.4', '12/12', 'Polar File Download', 'not live-executed'];
for (const [label, value] of [['meta description', metaDesc], ['og:description', ogDesc], ['twitter:description', twDesc]]) {
  const missing = truthNeedles.filter((n) => !value.toLowerCase().includes(n.toLowerCase()));
  check(missing.length === 0, `${label} states price, contents, Docker n8n 3.7.4 12/12 import, instant Polar File Download and not-live-executed limits`, `${label} missing truthful facts: ${missing.join(' | ')}`);
}

// --- Scripts and structured data -------------------------------------------
const scriptTags = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
check(scriptTags.length === 1, 'exactly one script element (inert JSON-LD metadata)', `expected 1 script element, found ${scriptTags.length}`);
const ldMatch = scriptTags.find((m) => (parseAttrs(m[1]).type || '') === 'application/ld+json');
check(Boolean(ldMatch), 'JSON-LD application/ld+json block present', 'missing JSON-LD block');
if (ldMatch) {
  const attrs = parseAttrs(ldMatch[1]);
  check(Object.keys(attrs).length === 1 && attrs.type === 'application/ld+json', 'JSON-LD script has only a type attribute (inert, no src)', `unexpected JSON-LD attributes: ${Object.keys(attrs).join(', ')}`);
  check(headHtml.includes(ldMatch[0]), 'JSON-LD metadata block is inside <head>', 'JSON-LD block is not inside <head>');
  check(scriptTags.filter((m) => (parseAttrs(m[1]).type || '') !== 'application/ld+json').length === 0, 'no executable scripts on the page', 'executable script present');
  let ld = null;
  try {
    ld = JSON.parse(ldMatch[2]);
    pass('JSON-LD parses as valid JSON');
  } catch (err) {
    fail(`JSON-LD is not valid JSON: ${err.message}`);
  }
  if (ld) {
    check(ld['@context'] === SCHEMA_CONTEXT, 'JSON-LD @context is https://schema.org', 'JSON-LD @context wrong');
    check(ld['@type'] === 'Product', 'JSON-LD @type is Product', `JSON-LD @type wrong: ${ld['@type']}`);
    check(ld['@id'] === PRODUCT_ID, 'JSON-LD @id is the canonical product fragment', 'JSON-LD @id wrong');
    check(ld.url === CANONICAL_URL, 'JSON-LD url is the canonical preview URL', 'JSON-LD url wrong');
    check(ld.name === 'Workflow Vault', 'JSON-LD name is Workflow Vault', `JSON-LD name wrong: ${ld.name}`);
    check(typeof ld.description === 'string' && ld.description.length >= 40, 'JSON-LD description present', 'JSON-LD description missing');
    const ldDesc = String(ld.description || '').toLowerCase();
    const ldNeedles = ['$25', '12 n8n', '4 make', '3.7.4', '12/12', 'polar file download', 'not executed live'];
    const ldMissing = ldNeedles.filter((n) => !ldDesc.includes(n));
    check(ldMissing.length === 0, 'JSON-LD description states truthful price, contents, proof and delivery limits', `JSON-LD description missing: ${ldMissing.join(' | ')}`);
    check(Boolean(ld.brand) && ld.brand['@type'] === 'Brand' && ld.brand.name === 'Seed Tools', 'JSON-LD brand is Seed Tools', 'JSON-LD brand wrong');
    check(Boolean(ld.offers) && ld.offers['@type'] === 'Offer', 'JSON-LD includes an Offer node', 'JSON-LD Offer missing');
    if (ld.offers) {
      check(ld.offers.price === '25' && ld.offers.priceCurrency === 'USD', 'JSON-LD Offer is 25 USD', `JSON-LD Offer price wrong: ${JSON.stringify(ld.offers)}`);
      check(ld.offers.url === CHECKOUT_URL, 'JSON-LD Offer url is the exact live Polar checkout URL', 'JSON-LD Offer url wrong');
      const offerKeys = Object.keys(ld.offers).sort().join(',');
      check(offerKeys === '@type,price,priceCurrency,url', 'JSON-LD Offer contains only truthful purchase fields', `unexpected JSON-LD Offer fields: ${offerKeys}`);
    }
    const rootKeys = Object.keys(ld).sort().join(',');
    check(rootKeys === '@context,@id,@type,brand,description,name,offers,url', 'JSON-LD top-level fields are limited to honest product metadata', `unexpected JSON-LD fields: ${rootKeys}`);
    const ldText = JSON.stringify(ld);
    check(!/aggregateRating|"review"|"reviews"|award|rating|income|customer/i.test(ldText), 'JSON-LD has no reviews, ratings, awards, income or customer claims', 'JSON-LD contains invented review/rating/award/income content');
    const ldUrls = [...new Set((ldText.match(/https?:\/\/[^"\s]+/g) || []).map(normalizeUrl))];
    const badLdUrls = ldUrls.filter((u) => ![SCHEMA_CONTEXT, CANONICAL_URL, PRODUCT_ID, CHECKOUT_URL].includes(u));
    check(badLdUrls.length === 0, 'JSON-LD URLs are limited to schema.org, the canonical preview and the live checkout', `JSON-LD has unapproved URLs: ${badLdUrls.join(', ')}`);
    check(bannedHype(ldText).length === 0, 'JSON-LD has no banned sales-hype terms', `JSON-LD hype: ${bannedHype(ldText).join(', ')}`);
  }
}

// --- Links, assets and external safety -------------------------------------
const allowedHtmlUrls = new Set([SCHEMA_CONTEXT, CANONICAL_URL, PRODUCT_ID, CHECKOUT_URL, ISSUES_URL]);
const htmlUrls = [...new Set((html.match(/https?:\/\/[^\s"'<>`)]+/g) || []).map(normalizeUrl))];
const badHtmlUrls = htmlUrls.filter((u) => !allowedHtmlUrls.has(u));
check(badHtmlUrls.length === 0, 'index.html URLs are limited to approved metadata, checkout and support links', `unapproved URL(s) in index.html: ${badHtmlUrls.join(', ')}`);
const anchors = [...html.matchAll(/<a\b([^>]*)>/gi)].map((m) => parseAttrs(m[1]));
const externalAnchors = anchors.filter((a) => a.href && /^https?:\/\//i.test(a.href));
const badExternalAnchors = externalAnchors.filter((a) => !((a.href === CHECKOUT_URL || a.href === ISSUES_URL) && a.target === '_blank' && /\bnoopener\b/.test(a.rel || '') && /\bnoreferrer\b/.test(a.rel || '')));
check(badExternalAnchors.length === 0, `all ${externalAnchors.length} external anchor links are approved and opened safely`, `unsafe or unapproved external anchors: ${badExternalAnchors.map((a) => a.href).join(', ')}`);
check(externalAnchors.some((a) => a.href === CHECKOUT_URL) && externalAnchors.some((a) => a.href === ISSUES_URL), 'page links the live checkout and the public issue tracker', 'missing live checkout or issue tracker anchor');
const ids = new Set([...html.matchAll(/\bid="([^"]+)"/gi)].map((m) => m[1]));
const badAnchors = anchors
  .filter((a) => a.href && a.href.startsWith('#') && a.href.length > 1)
  .map((a) => a.href.slice(1))
  .filter((id) => !ids.has(id));
check(badAnchors.length === 0, 'all in-page #anchor links resolve', `unresolved anchors: ${[...new Set(badAnchors)].join(', ')}`);
const imgs = [...html.matchAll(/<img\b([^>]*)>/gi)].map((m) => parseAttrs(m[1]));
check(imgs.length === 0, 'page loads no images or external image requests', `unexpected <img> elements: ${imgs.length}`);
const localCss = [...html.matchAll(/<link\b([^>]*)>/gi)].map((m) => parseAttrs(m[1])).filter((a) => (a.rel || '') === 'stylesheet');
check(localCss.length === 1 && localCss[0].href === 'style.css' && existsSync(join(root, 'style.css')), 'only local stylesheet is style.css and it exists', 'unexpected or missing stylesheet');
check(!/<link\b[^>]*href="https?:/i.test(headHtml.split(`<link rel="canonical" href="${CANONICAL_URL}">`).join('')), 'no external <link> resources beyond the canonical/sitemap metadata', 'external <link> resource found');

// --- Discoverability files -------------------------------------------------
check(/^User-agent:\s*\*\s*$/m.test(robots), 'robots.txt allows all crawlers', 'robots.txt missing User-agent: *');
check(/^Allow:\s*\/\s*$/m.test(robots), 'robots.txt allows crawling the site', 'robots.txt missing Allow: /');
const robotsSitemap = /^Sitemap:\s*(\S+)\s*$/m.exec(robots);
check(Boolean(robotsSitemap) && robotsSitemap[1] === CANONICAL_SITEMAP_URL, 'robots.txt references the canonical sitemap URL', 'robots.txt missing or wrong Sitemap URL');
check(!/Disallow:\s*\//m.test(robots), 'robots.txt does not block crawling', 'robots.txt blocks crawling');
check(!POLAR_OR_BUY_RE.test(robots), 'robots.txt contains no checkout links', 'robots.txt contains a checkout link');
check(!POLAR_OR_BUY_RE.test(sitemap), 'sitemap.xml contains no checkout links', 'sitemap.xml contains a checkout link');

check(/^<\?xml\b[^>]*\?>/i.test(sitemap.trim()), 'sitemap.xml has an XML declaration', 'sitemap.xml missing XML declaration');
check(/<urlset\b[^>]*xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9"/.test(sitemap), 'sitemap.xml uses the sitemap 0.9 namespace', 'sitemap.xml missing sitemap namespace');
check(/<\/urlset>\s*$/i.test(sitemap.trim()), 'sitemap.xml closes </urlset>', 'sitemap.xml missing closing </urlset>');
const sitemapLocs = [...sitemap.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((m) => m[1]);
check(sitemapLocs.length === 1 && sitemapLocs[0] === CANONICAL_URL, 'sitemap.xml lists only the canonical preview URL', `sitemap.xml locations wrong: ${sitemapLocs.join(', ')}`);
check(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/.test(sitemap), 'sitemap.xml includes an ISO date lastmod', 'sitemap.xml missing ISO lastmod');
const sitemapUrls = [...new Set((sitemap.match(/https?:\/\/[^"\s<]+/g) || []).map(normalizeUrl))];
check(sitemapUrls.length === 2 && sitemapUrls.includes('http://www.sitemaps.org/schemas/sitemap/0.9') && sitemapUrls.includes(CANONICAL_URL) && !/<(?:image|video|news):/i.test(sitemap),
  'sitemap.xml contains only the sitemap namespace and the canonical URL', `sitemap.xml URLs unexpected: ${sitemapUrls.join(', ')}`);

const llmsLc = llms.toLowerCase();
const llmsNeedles = [
  '# workflow vault', '$25', '12 n8n', '4 make', 'polar file download', 'instant delivery',
  'n8n-prove-receipts.json', '12/12', 'not executed', 'refund policy has not been published yet',
  'no customers, reviews, ratings, income claims', ISSUES_URL, STOREFRONT_URL, CANONICAL_URL, RECEIPT_URL
];
const missingLlms = llmsNeedles.filter((needle) => !llmsLc.includes(needle.toLowerCase()));
check(missingLlms.length === 0, 'llms.txt summarizes price, contents, instant Polar File Download delivery, receipt, support and honest limits', `llms.txt missing: ${missingLlms.join(' | ')}`);
check(!POLAR_OR_BUY_RE.test(llms), 'llms.txt contains no raw checkout links', 'llms.txt contains a checkout link');
check(!PRIVATE_PRICE_RE.test(llms), 'llms.txt contains no private unlock offers', 'llms.txt contains private unlock price text');
const llmsUrls = [...new Set((llms.match(/https:\/\/[^\s]+/g) || []).map(normalizeUrl))];
const allowedLlmsUrls = new Set([CANONICAL_URL, STOREFRONT_URL, ISSUES_URL, RECEIPT_URL]);
const badLlmsUrls = llmsUrls.filter((u) => !allowedLlmsUrls.has(u));
check(llmsUrls.length >= 4 && badLlmsUrls.length === 0, 'llms.txt links only the preview, receipt, storefront and public issue tracker', `llms.txt has unapproved URLs: ${badLlmsUrls.join(', ')}`);

// --- README coverage ------------------------------------------------------
for (const needle of ['index.html', 'style.css', 'robots.txt', 'sitemap.xml', 'llms.txt', 'verify.mjs', 'n8n-prove-receipts.json', 'node verify.mjs']) {
  check(readme.includes(needle), `README covers: ${needle}`, `README is missing: ${needle}`);
}
const readmeUrls = [...new Set((readme.match(/https?:\/\/[^\s"'<>`)]+/g) || []).map(normalizeUrl))];
const allowedReadmeUrls = new Set([CANONICAL_URL, CHECKOUT_URL, ISSUES_URL, 'https://github.com/drrtw2000-coder/' + ['workflow', 'vault', 'preview'].join('-')]);
const badReadmeUrls = readmeUrls.filter((u) => !allowedReadmeUrls.has(u));
if (isStaging) {
  check(readmeUrls.length >= 3 && badReadmeUrls.length === 0, 'README links only the preview, published checkout and issue tracker', `README has unapproved URLs: ${badReadmeUrls.join(', ')}`);
} else {
  check(readmeUrls.includes(CANONICAL_URL) && readmeUrls.includes(CHECKOUT_URL) && readmeUrls.includes(ISSUES_URL), 'source preview README documents canonical preview, live checkout and support links', 'source preview README missing key links');
}
check(readme.includes(CANONICAL_URL) && readme.includes(CHECKOUT_URL) && readme.includes(ISSUES_URL), 'README documents canonical preview, live checkout and support links', 'README missing key public links');

// --- Import receipt sanity ------------------------------------------------
if (isStaging) {
  let receipt = null;
  try {
    receipt = JSON.parse(receiptText);
    pass('n8n-prove-receipts.json parses as valid JSON');
  } catch (err) {
    fail(`n8n-prove-receipts.json invalid: ${err.message}`);
  }
  if (receipt) {
    check(receipt.schema === 'n8n-prove-receipt/v1', 'receipt schema is n8n-prove-receipt/v1', 'receipt schema wrong');
    check(receipt.n8n_version === '3.7.4' && receipt.status === 'PASS', 'receipt records n8n 3.7.4 PASS import', 'receipt n8n version or status wrong');
    check(receipt.template_count === 12 && receipt.imported_count === 12 && receipt.listed_count === 12, 'receipt records 12/12 imported and listed', 'receipt import counts wrong');
    check(Array.isArray(receipt.templates) && receipt.templates.length === 12, 'receipt lists 12 templates', 'receipt template list wrong');
  }
}

// --- Summary --------------------------------------------------------------
console.log(`\nSummary: ${passCount} passed, ${failCount} failed, ${passCount + failCount} total`);
if (failCount === 0) {
  console.log('RESULT: PASS');
} else {
  console.log('RESULT: FAIL');
  process.exitCode = 1;
}
