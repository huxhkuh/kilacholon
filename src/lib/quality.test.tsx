import { describe, expect, it } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import WikiText from '@/components/wiki/WikiText';
import { appUrl, isSafeExternalUrl } from './urls';
import { revisionDiff } from './revisionDiff';
import { mergeApprovedRevisions, entries } from '@/data/content';

describe('base-path URLs and editorial content', () => {
  it('keeps GitHub Pages prefix in canonical and sharing URLs', () => {
    expect(appUrl('/entry/mania', 'https://example.org', '/kilacholon/')).toBe('https://example.org/kilacholon/entry/mania/');
    expect(appUrl('/', 'https://example.org', '/kilacholon/')).toBe('https://example.org/kilacholon/');
    expect(appUrl('/entry/mania', 'https://example.org', '/')).toBe('https://example.org/entry/mania/');
    expect(isSafeExternalUrl('javascript:alert(1)')).toBe(false);
  });
  it('renders headings and safe links without executing submitted markup', () => {
    const { container } = render(<MemoryRouter><WikiText text={'## הגדרה\n\n[מקור](https://example.org) [מסוכן](javascript:alert)\n\n<script>alert(1)</script>\n\n[[mania|מניה]]'} /></MemoryRouter>);
    expect(screen.getByRole('heading', { name: 'הגדרה', level: 2 }).getAttribute('id')).toBe('הגדרה');
    expect(screen.getByRole('link', { name: 'מקור' }).getAttribute('href')).toBe('https://example.org');
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('[href^="javascript:"]')).toBeNull();
    expect(screen.getByRole('link', { name: 'מניה' }).getAttribute('href')).toBe('/entry/mania');
    cleanup();
  });
  it('keeps old templates readable and only links to known concepts', () => {
    const fund = { ...entries[0], slug: 'keren-hishtalmut', title: 'קרן השתלמות' };
    const { container } = render(<MemoryRouter><WikiText knownEntries={[fund]}
      text={'[[קרן־השתלמות]] [[missing-term|מושג חסר]] {{קצרמר}} {{דרוש מקור}} {{ערך מורחב|keren-hishtalmut}}'} /></MemoryRouter>);
    expect(container.textContent).toContain('הערך בקצרה');
    expect(container.textContent).toContain('חסר מקור');
    expect(container.textContent).toContain('להעמקה');
    expect(container.textContent).toContain('מושג חסר');
    expect(container.textContent).not.toMatch(/קצרמר|דרוש מקור|ערך מורחב/);
    expect(screen.queryByRole('link', { name: 'מושג חסר' })).toBeNull();
    expect(container.querySelectorAll('a[href="/entry/keren-hishtalmut"]')).toHaveLength(2);
    cleanup();
  });
  it('keeps sources and correct stub status when a community expansion is approved', () => {
    const base = { ...entries[0], sources: [{ title: 'source', url: 'https://example.org' }], tags: ['קצרמר'], contentStatus: 'stub' as const };
    const [result] = mergeApprovedRevisions([base], [{ entry_slug: base.slug, title: base.title, category: base.category, summary: 'תקציר', content: 'ערך מורחב', tags: [], created_at: '2026-09-01', reviewed_at: '2026-09-02' }]);
    expect(result.contentStatus).toBe('article');
    expect(result.sources).toEqual(base.sources);
  });
  it('shows removed and added lines in the editorial comparison', () => {
    const result = revisionDiff('כותרת\nטעות\nסוף', 'כותרת\nתיקון\nסוף');
    expect(result).toContainEqual({ type: 'removed', text: 'טעות' });
    expect(result).toContainEqual({ type: 'added', text: 'תיקון' });
    expect(result.filter(line => line.type === 'same')).toHaveLength(2);
  });
  it('removes unsubstantiated Einstein attribution and simplistic global-index claim', () => {
    expect(entries.find(entry => entry.slug === 'ribit-deribit')?.fullDescription).not.toContain('איינשטיין');
    expect(entries.find(entry => entry.slug === 'mehu-madad')?.faq[0].a).toContain('מפותחים');
  });
  it('dates the December editorial pass without re-dating unchanged full articles', () => {
    const unchanged = new Set(['keren-hishtalmut', 'machpil-revach']);
    for (const entry of entries.filter(item => !item.tags.includes('קצרמר'))) {
      expect(entry.updatedAt, entry.slug).toBe(unchanged.has(entry.slug) ? '2026-09-16' : '2026-12-29');
    }
  });
});
