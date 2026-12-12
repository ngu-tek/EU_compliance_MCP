/**
 * Shared PDF-fetch / text-parse / seed-file helper for AI Act guidance
 * ingestion scripts. Each per-document script provides a GuidanceDocConfig
 * and calls ingestGuidanceDocument(config), which writes a seed file to
 * data/seed/guidance/<id>.json. build-db.ts is the single writer to the
 * SQLite DB and picks up every seed file on rebuild.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const SEED_DIR = join(__dirname, '..', 'data', 'seed', 'guidance');
const RATE_LIMIT_MS = 2000;

export interface GuidanceDocConfig {
  id: string;
  title: string;
  issuingBody: string;
  reference: string | null;
  datePublished: string; // ISO
  /**
   * Primary PDF URL. Stored in guidance_documents.pdf_url as provenance.
   * If pdfUrls is set, pdfUrl should be the first entry for display purposes.
   */
  pdfUrl: string;
  /**
   * Optional: multiple PDFs for multi-chapter documents (e.g. GPAI CoP has
   * separate PDFs per chapter). All URLs are fetched, text is concatenated,
   * then section parsing runs over the combined text. Section numbers from
   * each PDF may collide (each chapter has its own 1/1.1/1.2 scheme); a
   * per-chapter prefix is applied when `pdfUrls` has more than one entry.
   */
  pdfUrls?: Array<{ url: string; sectionPrefix?: string }>;
  pageUrl: string;
  relatedRegulation: string; // e.g. 'AI_ACT'
  status: string; // 'published', 'draft', etc.
  metadata?: Record<string, unknown>;
  /**
   * Minimum number of parsed sections before the script accepts the result.
   * Default behaviour: fewer than minSections causes the script to throw, so
   * the dataset does not ship with a single 100-page blob hiding behind one
   * FTS row. For documents whose formatting defeats the section parser but
   * that we still want to expose (e.g. GPAI CoP, which uses Commitment/Measure
   * headings rather than dotted numbers), set allowFullDocFallback:true so
   * the helper emits one section per PDF containing the full chapter text.
   */
  minSections: number;
  allowFullDocFallback?: boolean;
  /**
   * Read the PDF from this local path instead of pdfUrl. pdfUrl stays the
   * provenance. For hosts behind a JS challenge (FATF) that refuse scripts.
   */
  localPdf?: string;
  /** User-Agent for the PDF fetch. Some hosts (EBA) refuse the default. */
  userAgent?: string;
  /** Read only these PDF pages (1-based, inclusive). For one PDF that holds several documents. */
  pages?: { first: number; last: number };
  /**
   * Keep every parsed section. A repeated number gets a '#2', '#3' suffix
   * instead of overwriting the earlier section.
   */
  keepRepeatedSections?: boolean;
}

export interface ParsedSection {
  sectionNumber: string;
  title: string;
  content: string;
  parentSection: string | null;
}

const DEFAULT_USER_AGENT = 'Ansvar-MCP-Ingestion/1.0 (compliance research)';

export async function fetchPdf(
  url: string,
  retries = 3,
  userAgent = DEFAULT_USER_AGENT,
): Promise<Buffer> {
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': userAgent },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (err) {
      console.error(`  fetchPdf attempt ${i + 1}/${retries}: ${err}`);
      if (i === retries - 1) throw err;
      await sleep(RATE_LIMIT_MS * (i + 1));
    }
  }
  throw new Error('unreachable');
}

export function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

export async function extractPdfText(
  pdfBuffer: Buffer,
  pages?: { first: number; last: number },
): Promise<string> {
  const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const uint8 = new Uint8Array(pdfBuffer);
  const pdfDoc = await pdfjsLib.getDocument({ data: uint8 }).promise;
  const first = pages?.first ?? 1;
  const last = pages?.last ?? pdfDoc.numPages;
  if (first < 1 || last > pdfDoc.numPages || first > last) {
    throw new Error(`Page range ${first}-${last} is outside the PDF (${pdfDoc.numPages} pages)`);
  }
  const parts: string[] = [];
  for (let i = first; i <= last; i++) {
    const page = await pdfDoc.getPage(i);
    const content = await page.getTextContent();
    let lastY: number | null = null;
    const lineItems: string[] = [];
    for (const item of content.items as Array<{ str?: string; transform?: number[] }>) {
      if (!item.str) continue;
      const y = item.transform?.[5];
      if (lastY !== null && y !== undefined && Math.abs(y - lastY) > 2) {
        lineItems.push('\n');
      }
      lineItems.push(item.str);
      if (y !== undefined) lastY = y;
    }
    parts.push(lineItems.join(''));
  }
  return parts.join('\n');
}

/**
 * Parse numbered sections from plain PDF text. Multi-level dotted numbers
 * ('1.1', '3.2.1') are preferred; single numbers with period/paren
 * ('1.', '2)') are accepted as section boundaries when followed by a
 * capitalised title.
 */
const TOC_LINE = /(?:_{4,}|\.{6,})\s*\d+\s*$/;

export function parseSections(text: string): ParsedSection[] {
  const sections: ParsedSection[] = [];
  const lines = text.split('\n');
  let current: ParsedSection | null = null;
  let contentLines: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (TOC_LINE.test(trimmed)) continue;
    const sectionMatch =
      trimmed.match(/^(\d+(?:\.\d+)+)\.?\s+(.{3,})/) ||
      trimmed.match(/^(\d+)[\.\)]\s+([A-Z].{2,})/);
    if (sectionMatch) {
      if (current) {
        current.content = contentLines.join('\n').trim();
        if (current.content.length > 20) sections.push(current);
      }
      const sectionNumber = sectionMatch[1];
      const parts = sectionNumber.split('.');
      current = {
        sectionNumber,
        title: sectionMatch[2].trim().substring(0, 200),
        content: '',
        parentSection: parts.length > 1 ? parts.slice(0, -1).join('.') : null,
      };
      contentLines = [trimmed];
    } else if (current) {
      contentLines.push(trimmed);
    }
  }
  if (current) {
    current.content = contentLines.join('\n').trim();
    if (current.content.length > 20) sections.push(current);
  }
  return sections;
}

export async function ingestGuidanceDocument(config: GuidanceDocConfig): Promise<void> {
  console.log(`=== Ingesting ${config.id}: ${config.title} ===`);

  let sections: ParsedSection[] = [];
  // Retain raw per-chapter (or whole-doc) text for fallback use.
  const rawChunks: Array<{ prefix: string; text: string }> = [];

  if (config.pdfUrls && config.pdfUrls.length > 0) {
    // Multi-chapter document: fetch each PDF, parse sections, apply prefix.
    for (const entry of config.pdfUrls) {
      console.log(`Fetching PDF: ${entry.url}${entry.sectionPrefix ? ` (prefix: ${entry.sectionPrefix})` : ''}`);
      const pdfBuffer = await fetchPdf(entry.url, 3, config.userAgent);
      console.log(`  ${(pdfBuffer.length / 1024).toFixed(0)} KB`);
      const text = await extractPdfText(pdfBuffer);
      console.log(`  Extracted ${text.length} chars of text`);
      rawChunks.push({ prefix: entry.sectionPrefix || 'chapter', text });
      const chapterSections = parseSections(text);
      console.log(`  Parsed ${chapterSections.length} sections`);
      for (const sec of chapterSections) {
        sections.push({
          ...sec,
          sectionNumber: entry.sectionPrefix
            ? `${entry.sectionPrefix}.${sec.sectionNumber}`
            : sec.sectionNumber,
          parentSection: entry.sectionPrefix
            ? (sec.parentSection
              ? `${entry.sectionPrefix}.${sec.parentSection}`
              : entry.sectionPrefix)
            : sec.parentSection,
        });
      }
      await sleep(RATE_LIMIT_MS);
    }
    console.log(`  Total: ${sections.length} sections across ${config.pdfUrls.length} PDFs`);
  } else {
    console.log(`Reading PDF: ${config.localPdf ?? config.pdfUrl}`);
    const pdfBuffer = config.localPdf
      ? readFileSync(config.localPdf)
      : await fetchPdf(config.pdfUrl, 3, config.userAgent);
    console.log(`  ${(pdfBuffer.length / 1024).toFixed(0)} KB`);

    const text = await extractPdfText(pdfBuffer, config.pages);
    console.log(`  Extracted ${text.length} chars of text`);
    rawChunks.push({ prefix: 'full', text });

    sections = parseSections(text);
    console.log(`  Parsed ${sections.length} sections`);
  }

  if (sections.length < config.minSections) {
    if (config.allowFullDocFallback) {
      console.log(
        `  Section parser yielded ${sections.length} < ${config.minSections}; ` +
          `falling back to one section per chunk (allowFullDocFallback).`,
      );
      sections = rawChunks
        .filter((chunk) => chunk.text.trim().length > 100)
        .map((chunk) => ({
          sectionNumber: chunk.prefix,
          title: `${chunk.prefix} (full text)`,
          content: chunk.text.trim(),
          parentSection: null,
        }));
      console.log(`  Emitting ${sections.length} full-doc fallback sections.`);
    } else {
      throw new Error(
        `Parsed ${sections.length} sections for ${config.id}; expected at least ${config.minSections}. ` +
          `Section parser may need adjustment for this document's numbering scheme.`,
      );
    }
  }

  if (config.keepRepeatedSections) sections = suffixRepeatedNumbers(sections);
  writeGuidanceSeed(config, sections);
}

export function suffixRepeatedNumbers(sections: ParsedSection[]): ParsedSection[] {
  const seen = new Map<string, number>();
  return sections.map((sec) => {
    const count = (seen.get(sec.sectionNumber) ?? 0) + 1;
    seen.set(sec.sectionNumber, count);
    return count === 1 ? sec : { ...sec, sectionNumber: `${sec.sectionNumber}#${count}` };
  });
}

/**
 * Write a guidance seed file. Last-write-wins on duplicate section_number
 * within a document, matching the historical INSERT OR REPLACE + UNIQUE
 * constraint behaviour from the direct-DB writer.
 */
export function writeGuidanceSeed(
  config: GuidanceDocConfig,
  sections: ParsedSection[],
): void {
  mkdirSync(SEED_DIR, { recursive: true });

  const byNumber = new Map<string, ParsedSection>();
  for (const sec of sections) byNumber.set(sec.sectionNumber, sec);
  const deduped = Array.from(byNumber.values());

  const seed = {
    id: config.id,
    title: config.title,
    issuing_body: config.issuingBody,
    document_reference: config.reference,
    date_published: config.datePublished,
    related_regulation: config.relatedRegulation,
    url: config.pageUrl,
    pdf_url: config.pdfUrl,
    status: config.status,
    metadata: config.metadata ?? null,
    sections: deduped.map((sec) => ({
      section_number: sec.sectionNumber,
      title: sec.title,
      content: sec.content,
      parent_section: sec.parentSection,
    })),
  };

  const path = join(SEED_DIR, `${config.id}.json`);
  writeFileSync(path, JSON.stringify(seed, null, 2) + '\n', 'utf-8');
  console.log(`  Wrote ${deduped.length} sections to ${path}`);
}
