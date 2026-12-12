// Ingest AMLA and EBA AML/CFT guidance into data/seed/guidance/.
// Usage: npx tsx scripts/ingest-aml-guidance.ts [ID ...]
import { ingestGuidanceDocument, sleep, type GuidanceDocConfig } from './ai-act-guidance-common.js';

const AMLA = 'https://www.amla.europa.eu/document/download';
const EBA = 'https://www.eba.europa.eu/sites/default/files';
const CELLAR = 'https://publications.europa.eu/resource/cellar';
const EURLEX = 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:';
const BROWSER_UA = 'Mozilla/5.0 (compatible; EU-Compliance-MCP/1.0)';
// One final report holds both EBA/GL/2024/14 (pages 1-25) and EBA/GL/2024/15 (pages 26-76).
const RESTRICTIVE_MEASURES_REPORT = `${EBA}/2024-11/eaeae49d-81a5-4154-8af9-5014f6ee8881/Final%20Report%20Guidelines%20restrictive%20measures%20.pdf`;

type Doc = Omit<GuidanceDocConfig, 'pageUrl' | 'issuingBody'> & { pageUrl?: string };

function amla(doc: Doc): GuidanceDocConfig {
  return { issuingBody: 'AMLA', pageUrl: doc.pdfUrl, keepRepeatedSections: true, ...doc };
}

function eba(doc: Doc): GuidanceDocConfig {
  return { issuingBody: 'EBA', pageUrl: doc.pdfUrl, userAgent: BROWSER_UA, keepRepeatedSections: true, ...doc };
}

function commission(doc: Doc): GuidanceDocConfig {
  return { issuingBody: 'European Commission', pageUrl: doc.pdfUrl, keepRepeatedSections: true, ...doc };
}

export const AML_GUIDANCE: GuidanceDocConfig[] = [
  amla({
    id: 'AMLA_GL_BWRA',
    title: 'Guidelines on the business-wide risk assessment under Article 10(4) AMLR',
    reference: 'AMLR Art 10(4)',
    datePublished: '2026-11-27',
    pdfUrl: `${AMLA}/7d7a7071-aa17-4a5d-a726-108047df1a81_en?filename=Final%20Report%20-%20Guidelines%20under%2010%284%29%20AMLR.pdf`,
    relatedRegulation: 'AMLR',
    status: 'published',
    metadata: {
      applies_from: '2028-01-01',
      applies_from_football: '2029-07-10',
      bwra_aligned_by: '2028-12-31',
      prepare_from: '2027-07-10',
      replaces: 'EBA guidelines on the same subject (AMLAR Art 54(5)); AMLA and EBA publish the list before 2027-07-10',
      press_release: '2026-12-02',
      target_articles: ['10'],
    },
    minSections: 10,
  }),
  amla({
    id: 'AMLA_EXPLAINER_BWRA',
    title: 'Explainer: Guidelines on the business-wide risk assessment',
    reference: null,
    datePublished: '2026-12-02',
    pdfUrl: `${AMLA}/c9f4296a-703d-4f6e-8bca-234b3f7a65e0_en?filename=Explainer%20-%20GLs%20on%20business-wide%20risk%20assessment.pdf`,
    relatedRegulation: 'AMLR',
    status: 'published',
    metadata: { binding: false, target_articles: ['10'] },
    minSections: 5,
  }),
  amla({
    id: 'AMLA_RTS_RISK_PROFILE',
    title: 'Draft RTS on the assessment of the inherent and residual risk profile of obliged entities under Article 40(2) AMLD6',
    reference: 'AMLD6 Art 40(2)',
    datePublished: '2025-12-16',
    pdfUrl: `${AMLA}/c8782141-45bf-4ef9-9d66-33e2f90e607e_en?filename=1.1_20251216_FINAL%20REPORT%20RTS%2040%282%29%20AMLD%20financial%20only_Final.pdf`,
    relatedRegulation: 'AMLD6',
    status: 'draft',
    metadata: { stage: 'final report, pending Commission adoption', scope: 'financial sector', target_articles: ['40'] },
    minSections: 10,
  }),
  amla({
    id: 'AMLA_GL_ONGOING_MONITORING',
    title: 'Guidelines on ongoing monitoring of a business relationship under Article 26(5) AMLR',
    reference: 'AMLR Art 26(5)',
    datePublished: '2026-11-27',
    pdfUrl: `${AMLA}/566dc3b5-6b3c-433b-80c2-e55d1380fa80_en?filename=Final%20Report%20-%20Guidelines%20under%2026%285%29%20AMLR.pdf`,
    relatedRegulation: 'AMLR',
    status: 'published',
    metadata: {
      applies_from: '2028-01-01',
      applies_from_football: '2029-07-10',
      prepare_from: '2027-07-10',
      replaces: 'EBA guidelines on the same subject (AMLAR Art 54(5)); AMLA and EBA publish the list before 2027-07-10',
      press_release: '2026-12-02',
      target_articles: ['26'],
    },
    minSections: 10,
  }),
  amla({
    id: 'AMLA_EXPLAINER_ONGOING_MONITORING',
    title: 'Explainer: Guidelines on ongoing monitoring of a business relationship',
    reference: null,
    datePublished: '2026-12-02',
    pdfUrl: `${AMLA}/aa9e71e9-3b53-4c5a-9473-ba8943c8e38e_en?filename=Explainer%20-%20GLs%20on%20ongoing%20monitoring.pdf`,
    relatedRegulation: 'AMLR',
    status: 'published',
    metadata: { binding: false, target_articles: ['26'] },
    minSections: 3,
  }),
  amla({
    id: 'AMLA_FACTSHEET_ONGOING_MONITORING',
    title: 'Factsheet: Guidelines on ongoing monitoring of a business relationship',
    reference: null,
    datePublished: '2026-12-02',
    pdfUrl: `${AMLA}/32d3b20f-bff9-4e86-81d0-b062a8aff2e0_en?filename=Factsheet%20-%20GLs%20on%20ongoing%20monitoring.pdf`,
    relatedRegulation: 'AMLR',
    status: 'published',
    metadata: { binding: false, target_articles: ['26'] },
    minSections: 3,
    allowFullDocFallback: true,
  }),
  amla({
    id: 'AMLA_RTS_GROUP_POLICIES',
    title: 'Draft RTS on group-wide minimum requirements and additional measures for branches and subsidiaries in third countries under Articles 16(4) and 17(3) AMLR',
    reference: 'AMLR Art 16(4), 17(3)',
    datePublished: '2026-09-30',
    pdfUrl: `${AMLA}/ffcb26fd-0a0e-4f4f-9c3d-9f3ce0a283b5_en?filename=Final%20Report%20-%20draft%20RTS%2016%284%29%20and%2017%283%29%20AMLR.pdf`,
    relatedRegulation: 'AMLR',
    status: 'draft',
    metadata: { stage: 'final report, pending Commission adoption', target_articles: ['16', '17'] },
    minSections: 10,
  }),
  amla({
    id: 'AMLA_RTS_CDD',
    title: 'Draft RTS on customer due diligence under Article 28(1) AMLR',
    reference: 'AMLR Art 28(1)',
    datePublished: '2026-09-30',
    pdfUrl: `${AMLA}/e15ab2e5-4074-4de8-bb9d-613dd8b7fdd1_en?filename=Final%20Report%20-%20draft%20RTS%2028%281%29%20AMLR.pdf`,
    relatedRegulation: 'AMLR',
    status: 'draft',
    metadata: { stage: 'final report, pending Commission adoption', target_articles: ['19', '20', '22', '28', '33', '34'] },
    minSections: 10,
  }),
  amla({
    id: 'AMLA_RTS_CDD_19_9',
    title: 'Draft RTS on criteria for identifying business relationships, occasional and linked transactions and lower thresholds under Article 19(9) AMLR',
    reference: 'AMLR Art 19(9)',
    datePublished: '2026-09-30',
    pdfUrl: `${AMLA}/32e5aea0-52dc-4b0c-b93a-b0dd373fcd0f_en?filename=Final%20Report%20-%20draft%20RTS%20under%20Article%2019%289%29%20AMLR.pdf`,
    relatedRegulation: 'AMLR',
    status: 'draft',
    metadata: { stage: 'final report, pending Commission adoption', target_articles: ['19'] },
    minSections: 5,
  }),
  amla({
    id: 'AMLA_ITS_STR_FORMAT',
    title: 'Draft ITS on the format for suspicious transaction reports and transaction records under Article 69(3) AMLR',
    reference: 'AMLR Art 69(3)',
    datePublished: '2026-11-30',
    pdfUrl: `${AMLA}/2fdcdea1-1a17-4668-849c-d5bc762fb391_en?filename=Final%20Report%20-%20draft%20ITS%2069%283%29%20AMLR.pdf`,
    pdfUrls: [
      { url: `${AMLA}/2fdcdea1-1a17-4668-849c-d5bc762fb391_en?filename=Final%20Report%20-%20draft%20ITS%2069%283%29%20AMLR.pdf`, sectionPrefix: 'report' },
      { url: `${AMLA}/745d97b0-f616-4ff2-90d5-f91713b610bc_en?filename=Annexes%20to%20Draft%20ITS%20Art%2069%283%29%20AMLR.pdf`, sectionPrefix: 'annexes' },
    ],
    relatedRegulation: 'AMLR',
    status: 'draft',
    metadata: { stage: 'final report, pending Commission adoption', target_articles: ['69'] },
    minSections: 5,
    allowFullDocFallback: true,
  }),
  amla({
    id: 'AMLA_CP_GL_OUTSOURCING',
    title: 'Consultation paper: draft Guidelines on outsourcing, reliance and other third-party arrangements under AMLR and TFR',
    reference: 'AMLR Art 18(8)',
    datePublished: '2026-11-26',
    pdfUrl: `${AMLA}/38dbab1f-5ffe-41ac-a646-dded75ddbb57_en?filename=Consultation%20Paper_GL%20outsourcing.pdf`,
    relatedRegulation: 'AMLR',
    status: 'draft',
    metadata: { stage: 'public consultation', consultation_deadline: '2027-02-26', target_articles: ['18'] },
    minSections: 10,
  }),
  eba({
    id: 'EBA_GL_2021_02',
    title: 'Guidelines on customer due diligence and ML/TF risk factors (consolidated, amended by EBA/GL/2023/03)',
    reference: 'EBA/GL/2021/02',
    datePublished: '2021-03-01',
    pdfUrl: `${EBA}/2023-11/EBA%20GL%202021%2002%20-%20consolidated%20%28amended%20by%20EBA%20GL%202023%2003%29_EN.pdf`,
    relatedRegulation: 'AMLR',
    status: 'current',
    metadata: { legal_basis: 'Directive (EU) 2015/849 Art 17, 18(4)', amended_by: ['EBA/GL/2023/03', 'EBA/GL/2024/01'] },
    minSections: 20,
  }),
  eba({
    id: 'EBA_GL_2024_01',
    title: 'Guidelines amending EBA/GL/2021/02 on ML/TF risk factors (crypto-asset service providers, Guideline 21)',
    reference: 'EBA/GL/2024/01',
    datePublished: '2024-01-16',
    pdfUrl: `${EBA}/2024-01/a3e89f4f-fbf3-4bd6-9e07-35f3243555b3/Final%20Amending%20%20Guidelines%20on%20MLTF%20Risk%20Factors.pdf`,
    relatedRegulation: 'AMLR',
    status: 'current',
    metadata: { legal_basis: 'Directive (EU) 2015/849 Art 17, 18(4)', amends: 'EBA/GL/2021/02', sector: 'CASP' },
    minSections: 10,
  }),
  eba({
    id: 'EBA_GL_2024_14',
    title: 'Guidelines on internal policies, procedures and controls to ensure the implementation of Union and national restrictive measures',
    reference: 'EBA/GL/2024/14',
    datePublished: '2024-11-14',
    pdfUrl: RESTRICTIVE_MEASURES_REPORT,
    pages: { first: 1, last: 25 },
    relatedRegulation: 'CRD',
    status: 'current',
    metadata: {
      legal_basis: 'Regulation (EU) No 1093/2010 Art 16',
      addressees: 'Institutions under Directive 2013/36/EU, Directive (EU) 2015/2366 and Directive 2009/110/EC',
      applies_from: '2025-12-30',
      report_pages: '1-25',
    },
    minSections: 10,
  }),
  eba({
    id: 'EBA_GL_2024_15',
    title: 'Guidelines on internal policies, procedures and controls to ensure the implementation of Union and national restrictive measures under Regulation (EU) 2023/1113',
    reference: 'EBA/GL/2024/15',
    datePublished: '2024-11-14',
    pdfUrl: RESTRICTIVE_MEASURES_REPORT,
    pages: { first: 26, last: 76 },
    relatedRegulation: 'TFR',
    status: 'current',
    metadata: {
      legal_basis: 'Regulation (EU) 2023/1113 Art 23',
      addressees: 'PSPs and CASPs under Regulation (EU) 2023/1113',
      applies_from: '2025-12-30',
      report_pages: '26-76',
    },
    minSections: 10,
  }),
  eba({
    id: 'EBA_GL_2024_11',
    title: 'Travel Rule Guidelines on information accompanying transfers of funds and certain crypto-assets',
    reference: 'EBA/GL/2024/11',
    datePublished: '2024-07-04',
    pdfUrl: `${EBA}/2024-07/6de6e9b9-0ed9-49cd-985d-c0834b5b4356/Travel%20Rule%20Guidelines.pdf`,
    relatedRegulation: 'TFR',
    status: 'current',
    metadata: { legal_basis: 'Regulation (EU) 2023/1113 Art 19(4), 36' },
    minSections: 10,
  }),
  eba({
    id: 'EBA_GL_2022_05',
    title: 'Guidelines on policies and procedures in relation to compliance management and the role of the AML/CFT compliance officer',
    reference: 'EBA/GL/2022/05',
    datePublished: '2022-06-14',
    pdfUrl: `${EBA}/document_library/Publications/Guidelines/2022/EBA-GL-2022-05%20GLs%20on%20AML%20compliance%20officers/1035126/Guidelines%20on%20AMLCFT%20compliance%20officers.pdf`,
    relatedRegulation: 'AMLR',
    status: 'current',
    metadata: { legal_basis: 'Directive (EU) 2015/849 Art 8, 46' },
    minSections: 10,
  }),
  eba({
    id: 'EBA_GL_2022_15',
    title: 'Guidelines on the use of remote customer onboarding solutions',
    reference: 'EBA/GL/2022/15',
    datePublished: '2022-11-22',
    pdfUrl: `${EBA}/document_library/Publications/Guidelines/2022/EBA-GL-2022-15%20GL%20on%20remote%20customer%20onboarding/1043884/Guidelines%20on%20the%20use%20of%20Remote%20Customer%20Onboarding%20Solutions.pdf`,
    relatedRegulation: 'AMLR',
    status: 'current',
    metadata: { legal_basis: 'Directive (EU) 2015/849 Art 13(1)' },
    minSections: 10,
  }),
  eba({
    id: 'EBA_GL_2023_04',
    title: 'Guidelines on policies and controls for the effective management of ML/TF risks when providing access to financial services',
    reference: 'EBA/GL/2023/04',
    datePublished: '2023-03-31',
    pdfUrl: `${EBA}/document_library/Publications/Guidelines/2023/1054144/Guidelines%20on%20MLTF%20risk%20management%20and%20access%20to%20financial%20services.pdf`,
    relatedRegulation: 'AMLR',
    status: 'current',
    metadata: { legal_basis: 'Directive (EU) 2015/849 Art 8, 45' },
    minSections: 5,
  }),
  commission({
    id: 'EC_SNRA_2022',
    title: 'Supranational risk assessment report 2022: risk of money laundering and terrorist financing affecting the internal market and relating to cross-border activities',
    reference: 'COM(2022) 554',
    datePublished: '2022-10-27',
    pdfUrl: `${CELLAR}/5469f20f-55ee-11ed-92ed-01aa75ed71a1.0024.02/DOC_1`,
    pageUrl: `${EURLEX}52022DC0554`,
    relatedRegulation: 'AMLD6',
    status: 'published',
    metadata: { celex: '52022DC0554', legal_basis: 'Directive (EU) 2015/849 Art 6', annex: 'EC_SNRA_2022_SWD' },
    minSections: 10,
  }),
  commission({
    id: 'EC_SNRA_2022_SWD',
    title: 'Staff working document accompanying the supranational risk assessment report 2022 (risk analysis by product and sector, incl. crypto-assets)',
    reference: 'SWD(2022) 344',
    datePublished: '2022-10-27',
    pdfUrl: `${CELLAR}/f1c4e282-55ef-11ed-92ed-01aa75ed71a1.0001.02/DOC_1`,
    pageUrl: `${EURLEX}52022SC0344`,
    relatedRegulation: 'AMLD6',
    status: 'published',
    metadata: { celex: '52022SC0344', accompanies: 'EC_SNRA_2022' },
    minSections: 50,
  }),
];

async function main(): Promise<void> {
  const ids = process.argv.slice(2);
  const docs = ids.length ? AML_GUIDANCE.filter((d) => ids.includes(d.id)) : AML_GUIDANCE;
  const unknown = ids.filter((id) => !AML_GUIDANCE.some((d) => d.id === id));
  if (unknown.length) throw new Error(`Unknown guidance ids: ${unknown.join(', ')}`);
  for (const doc of docs) {
    await ingestGuidanceDocument(doc);
    await sleep(2000);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error('FAILED:', err);
    process.exit(1);
  });
}
