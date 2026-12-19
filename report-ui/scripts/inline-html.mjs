import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const reportUiDir = path.resolve(__dirname, '..');
const browserDir = path.join(reportUiDir, 'dist', 'report-ui', 'browser');
const outputPath = path.resolve(reportUiDir, '..', 'dist', 'report-template', 'index.html');

const PLACEHOLDER = '__MONKEY_STORY_REPORT_DATA__';
const LINK_TAG_RE = /<link\b[^>]*>/gi;
const NOSCRIPT_LINK_RE = /<noscript>\s*<link\b[^>]*rel=["']stylesheet["'][^>]*>\s*<\/noscript>/gi;
const SCRIPT_SRC_RE = /<script\b([^>]*?)\bsrc=["']([^"']+)["']([^>]*)>\s*<\/script>/gi;

const getAttr = (tag, name) => {
  const match = new RegExp(`\\b${name}=["']([^"']+)["']`, 'i').exec(tag);
  return match?.[1];
};

const isExternalUrl = (ref) => /^(?:https?:)?\/\//i.test(ref) || ref.startsWith('data:');

const readAsset = (ref) => {
  const cleanRef = ref.replace(/^\.?\//, '').split(/[?#]/)[0];
  const fullPath = path.join(browserDir, cleanRef);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`[report-ui] Asset not found for inlining: "${fullPath}"`);
  }
  return fs.readFileSync(fullPath, 'utf-8');
};

const main = () => {
  const indexPath = path.join(browserDir, 'index.html');
  if (!fs.existsSync(indexPath)) {
    throw new Error(`[report-ui] Build output not found at "${indexPath}". Run "ng build" first.`);
  }

  let html = fs.readFileSync(indexPath, 'utf-8');

  if (!html.includes(PLACEHOLDER)) {
    throw new Error(`[report-ui] Placeholder "${PLACEHOLDER}" is missing in "${indexPath}".`);
  }

  html = html.replace(NOSCRIPT_LINK_RE, '');

  html = html.replace(LINK_TAG_RE, (tag) => {
    const rel = getAttr(tag, 'rel')?.toLowerCase();
    const href = getAttr(tag, 'href');
    if (!href || isExternalUrl(href)) return tag;

    if (rel === 'stylesheet') {
      const css = readAsset(href).replace(/<\/style/gi, '<\\/style');
      return `<style>${css}</style>`;
    }
    if (rel === 'modulepreload' || rel === 'preload') {
      return '';
    }
    return tag;
  });

  const inlinedScripts = new Set();
  html = html.replace(SCRIPT_SRC_RE, (tag, before, src, after) => {
    if (isExternalUrl(src)) return tag;

    const cleanRef = src.replace(/^\.?\//, '').split(/[?#]/)[0];
    inlinedScripts.add(cleanRef);

    const js = readAsset(src).replace(/<\/script/gi, '<\\/script');
    const attrs = `${before} ${after}`.replace(/\s+/g, ' ').trim();
    return attrs ? `<script ${attrs}>${js}</script>` : `<script>${js}</script>`;
  });

  const leftoverJs = fs
    .readdirSync(browserDir)
    .filter((name) => name.endsWith('.js') && !inlinedScripts.has(name));
  if (leftoverJs.length > 0) {
    throw new Error(
      `[report-ui] Uninlined JS chunk(s) detected (${leftoverJs.join(', ')}). ` +
        `Avoid dynamic imports / lazy chunks so the report works over file://.`,
    );
  }

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, html, 'utf-8');

  const sizeKb = (Buffer.byteLength(html, 'utf-8') / 1024).toFixed(1);
  console.log(`[report-ui] Inlined single-file template (${sizeKb} KB) -> ${outputPath}`);
};

main();
