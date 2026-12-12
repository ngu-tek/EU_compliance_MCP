import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import Database from '@ansvar/mcp-sqlite';
import { copyFileSync, mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { searchGuidance, listGuidance, getGuidanceSection } from '../../src/tools/guidance.js';
import { getArticle } from '../../src/tools/article.js';
import { searchRegulations } from '../../src/tools/search.js';
import { createSqliteAdapter } from '../../src/database/sqlite-adapter.js';
import type { DatabaseAdapter } from '../../src/database/types.js';

const SOURCE_DB = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'data', 'regulations.db');

describe('AML package (golden contract)', () => {
  let db: DatabaseAdapter;
  let tmpDir: string;

  beforeAll(() => {
    tmpDir = mkdtempSync(join(tmpdir(), 'aml-golden-'));
    const dbCopy = join(tmpDir, 'regulations.db');
    copyFileSync(SOURCE_DB, dbCopy);
    db = createSqliteAdapter(new Database(dbCopy, { readonly: true }));
  });

  afterAll(async () => {
    await db.close();
    rmSync(tmpDir, { recursive: true, force: true });
  });

  it('get_article returns the AMLR CASP self-hosted address article', async () => {
    const result = await getArticle(db, { regulation: 'AMLR', article: '40' });
    expect(result?.text).toContain('self-hosted address');
  });

  it('get_article returns AMLR Annex III higher risk factors', async () => {
    const result = await getArticle(db, { regulation: 'AMLR', article: 'Annex III' });
    expect(result?.text.toLowerCase()).toContain('geographical risk factors');
  });

  it('get_article returns AMLD6 risk-based supervision', async () => {
    const result = await getArticle(db, { regulation: 'AMLD6', article: '40' });
    expect(result?.text).toContain('risk-based approach to supervision');
  });

  it('list_guidance returns every AMLA document', async () => {
    const ids = (await listGuidance(db, { issuing_body: 'AMLA' })).map((r) => r.id);
    expect(ids).toEqual(
      expect.arrayContaining([
        'AMLA_GL_BWRA',
        'AMLA_EXPLAINER_BWRA',
        'AMLA_RTS_RISK_PROFILE',
        'AMLA_GL_ONGOING_MONITORING',
        'AMLA_EXPLAINER_ONGOING_MONITORING',
        'AMLA_RTS_CDD',
        'AMLA_RTS_CDD_19_9',
        'AMLA_ITS_STR_FORMAT',
        'AMLA_CP_GL_OUTSOURCING',
        'AMLA_FACTSHEET_ONGOING_MONITORING',
        'AMLA_RTS_GROUP_POLICIES',
      ]),
    );
  });

  it('list_guidance returns every EBA AML/CFT guideline', async () => {
    const ids = (await listGuidance(db, { issuing_body: 'EBA' })).map((r) => r.id);
    expect(ids).toEqual(
      expect.arrayContaining([
        'EBA_GL_2021_02',
        'EBA_GL_2024_01',
        'EBA_GL_2024_14',
        'EBA_GL_2024_15',
        'EBA_GL_2024_11',
        'EBA_GL_2022_05',
        'EBA_GL_2022_15',
        'EBA_GL_2023_04',
      ]),
    );
  });

  it.each([
    'AMLA_FACTSHEET_ONGOING_MONITORING',
    'AMLA_RTS_GROUP_POLICIES',
    'EC_SNRA_2022',
    'EC_SNRA_2022_SWD',
  ])('list_guidance returns %s with sections', async (id) => {
    const doc = (await listGuidance(db, {})).find((d) => d.id === id);
    expect(doc?.section_count).toBeGreaterThan(0);
  });

  it.each(['AMLA_GL_BWRA', 'AMLA_GL_ONGOING_MONITORING'])(
    'list_guidance gives the date of application of %s',
    async (id) => {
      const doc = (await listGuidance(db, { issuing_body: 'AMLA' })).find((d) => d.id === id);
      expect(doc?.metadata).toMatchObject({ applies_from: '2028-01-01', prepare_from: '2027-07-10' });
    },
  );

  it('list_guidance gives the BWRA alignment deadline', async () => {
    const doc = (await listGuidance(db, { issuing_body: 'AMLA' })).find((d) => d.id === 'AMLA_GL_BWRA');
    expect(doc?.metadata).toMatchObject({ bwra_aligned_by: '2028-12-31' });
  });

  it('search_guidance finds group-wide information sharing in the group policies RTS', async () => {
    const hits = await searchGuidance(db, { query: 'group-wide information sharing', document_id: 'AMLA_RTS_GROUP_POLICIES' });
    expect(hits.length).toBeGreaterThan(0);
  });

  it('search_guidance finds the crypto-asset risk sheet in the SNRA staff working document', async () => {
    const hits = await searchGuidance(db, { query: 'crypto-asset service providers', document_id: 'EC_SNRA_2022_SWD' });
    expect(hits.length).toBeGreaterThan(0);
  });

  it('search_guidance finds the business-wide risk assessment guidelines', async () => {
    const hits = await searchGuidance(db, { query: 'business-wide risk assessment', issuing_body: 'AMLA', limit: 20 });
    expect(hits.some((h) => h.document_id === 'AMLA_GL_BWRA')).toBe(true);
  });

  it('search_guidance finds alert calibration in the ongoing monitoring guidelines', async () => {
    const hits = await searchGuidance(db, { query: 'alerts calibration', document_id: 'AMLA_GL_ONGOING_MONITORING' });
    expect(hits.length).toBeGreaterThan(0);
  });

  it('get_guidance_section returns EBA Guideline 21 for crypto-asset service providers', async () => {
    const section = await getGuidanceSection(db, { document_id: 'EBA_GL_2024_01', section_number: '21.1' });
    expect(section?.content.toLowerCase()).toContain('crypto');
  });

  it('list_guidance returns both FATF virtual asset documents', async () => {
    const ids = (await listGuidance(db, { issuing_body: 'FATF' })).map((r) => r.id);
    expect(ids).toEqual(expect.arrayContaining(['FATF_GUIDANCE_VA_VASP_2021', 'FATF_RED_FLAGS_VA_2020']));
  });

  it('get_guidance_section returns the FATF travel rule paragraph for VASPs', async () => {
    const section = await getGuidanceSection(db, { document_id: 'FATF_GUIDANCE_VA_VASP_2021', section_number: '179' });
    expect(section?.content).toContain('Recommendation 16 apply to VASPs');
  });

  it('search_guidance finds the private wallet red flag in the FATF indicators', async () => {
    const hits = await searchGuidance(db, { query: 'private wallet', document_id: 'FATF_RED_FLAGS_VA_2020' });
    expect(hits.length).toBeGreaterThan(0);
  });

  it('search_guidance finds EBA/GL/2024/15', async () => {
    const hits = await searchGuidance(db, { query: 'EBA/GL/2024/15', issuing_body: 'EBA', limit: 50 });
    expect(hits.some((h) => h.document_id === 'EBA_GL_2024_15')).toBe(true);
  });

  it('get_guidance_section returns EBA/GL/2024/15 paragraph 55 on screening system tests', async () => {
    const section = await getGuidanceSection(db, { document_id: 'EBA_GL_2024_15', section_number: '4.4' });
    expect(section?.content).toContain('55.PSPs and CASPs should regularly test their screening system settings');
  });

  it('EBA/GL/2024/14 holds only its own guidelines', async () => {
    const doc = (await listGuidance(db, { issuing_body: 'EBA' })).find((d) => d.id === 'EBA_GL_2024_14');
    expect(doc?.metadata).toMatchObject({ legal_basis: 'Regulation (EU) No 1093/2010 Art 16' });
    const result = await db.query(
      'SELECT document_id FROM guidance_sections WHERE content LIKE ?',
      ['%55.PSPs and CASPs should regularly test%'],
    );
    expect(result.rows.map((r) => (r as { document_id: string }).document_id)).toEqual(['EBA_GL_2024_15']);
  });

  it('search_regulations finds Regulation 765/2006', async () => {
    const hits = await searchRegulations(db, { query: '765/2006', limit: 50 });
    expect(hits.some((h) => h.regulation === 'BELARUS_SANCTIONS')).toBe(true);
  });

  it('get_article returns the crypto-asset service ban in Regulation 765/2006', async () => {
    const result = await getArticle(db, { regulation: 'BELARUS_SANCTIONS', article: '1u' });
    expect(result?.text).toContain('crypto-asset services, as defined in Regulation (EU) 2023/1114');
    expect(result?.text).toContain('crypto-asset wallet, account or custody services');
  });

  it('get_article returns letter-suffixed annexes of Regulation 765/2006', async () => {
    const va = await getArticle(db, { regulation: 'BELARUS_SANCTIONS', article: 'Annex Va' });
    expect(va?.title).toContain('1f(1) and 1fa(1)');
    const xiva = await getArticle(db, { regulation: 'BELARUS_SANCTIONS', article: 'annex XIVa' });
    expect(xiva?.article_number).toBe('Annex XIVa');
  });
});
