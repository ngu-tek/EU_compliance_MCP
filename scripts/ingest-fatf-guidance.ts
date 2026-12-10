// Ingest FATF guidance into data/seed/guidance/.
// fatf-gafi.org refuses scripts, so download each PDF by hand into FATF_DIR
// (default ~/Downloads/fatf) with the file name below.
// Usage: npx tsx scripts/ingest-fatf-guidance.ts [ID ...]
import { homedir } from 'os';
import { join } from 'path';
import { ingestGuidanceDocument, type GuidanceDocConfig } from './ai-act-guidance-common.js';

const FATF = 'https://www.fatf-gafi.org/en';
const FATF_DIR = process.env.FATF_DIR ?? join(homedir(), 'Downloads', 'fatf');

type Doc = Omit<GuidanceDocConfig, 'issuingBody' | 'localPdf'> & { file: string };

function fatf({ file, ...doc }: Doc): GuidanceDocConfig {
  return { issuingBody: 'FATF', localPdf: join(FATF_DIR, file), keepRepeatedSections: true, ...doc };
}

export const FATF_GUIDANCE: GuidanceDocConfig[] = [
  fatf({
    id: 'FATF_GUIDANCE_VA_VASP_2021',
    title: 'Updated Guidance for a Risk-Based Approach to Virtual Assets and Virtual Asset Service Providers',
    reference: 'FATF VA/VASP Guidance 2021',
    datePublished: '2021-10-28',
    file: 'va-guidance-2021.pdf',
    pdfUrl: 'https://www.fatf-gafi.org/content/dam/fatf-gafi/guidance/Updated-Guidance-VA-VASP.pdf.coredownload.pdf',
    pageUrl: `${FATF}/publications/Fatfrecommendations/Guidance-rba-virtual-assets-2021.html`,
    relatedRegulation: 'AMLR',
    status: 'current',
    metadata: { binding: false, fatf_recommendations: ['15', '16'], sector: 'VASP' },
    minSections: 20,
  }),
  fatf({
    id: 'FATF_RED_FLAGS_VA_2020',
    title: 'Virtual Assets Red Flag Indicators of Money Laundering and Terrorist Financing',
    reference: null,
    datePublished: '2020-09-14',
    file: 'va-red-flags-2020.pdf',
    pdfUrl: 'https://www.fatf-gafi.org/content/dam/fatf-gafi/reports/Virtual-Assets-Red-Flag-Indicators.pdf.coredownload.pdf',
    pageUrl: `${FATF}/publications/Methodsandtrends/Virtual-assets-red-flag-indicators.html`,
    relatedRegulation: 'AMLR',
    status: 'current',
    metadata: { binding: false, sector: 'VASP' },
    minSections: 5,
  }),
];

async function main(): Promise<void> {
  const ids = process.argv.slice(2);
  const unknown = ids.filter((id) => !FATF_GUIDANCE.some((d) => d.id === id));
  if (unknown.length) throw new Error(`Unknown guidance ids: ${unknown.join(', ')}`);
  const docs = ids.length ? FATF_GUIDANCE.filter((d) => ids.includes(d.id)) : FATF_GUIDANCE;
  for (const doc of docs) await ingestGuidanceDocument(doc);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error('FAILED:', err);
    process.exit(1);
  });
}
