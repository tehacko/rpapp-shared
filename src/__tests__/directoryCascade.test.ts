import { describe, expect, it } from '@jest/globals';
import {
  buildOrgDirectoryCandidates,
  buildStoreDirectoryCandidates,
  dropFailedDirectoryCandidate,
} from '../branding/directoryCascade.js';

describe('buildStoreDirectoryCandidates', () => {
  it('orders imageUrl before tenantLogoUrl (SP → logo → empty)', () => {
    expect(
      buildStoreDirectoryCandidates({
        imageUrl: 'https://cdn/sp.webp',
        tenantLogoUrl: 'https://cdn/logo.webp',
      }),
    ).toEqual([
      { profile: 'storePhoto', src: 'https://cdn/sp.webp' },
      { profile: 'brandMark', src: 'https://cdn/logo.webp' },
    ]);
  });

  it('skips excluded / empty URLs', () => {
    expect(
      buildStoreDirectoryCandidates({
        imageUrl: 'https://cdn/sp.webp',
        tenantLogoUrl: 'https://cdn/logo.webp',
        excludeSrcs: ['https://cdn/sp.webp'],
      }),
    ).toEqual([{ profile: 'brandMark', src: 'https://cdn/logo.webp' }]);

    expect(buildStoreDirectoryCandidates({})).toEqual([]);
  });

  it('prefers regime URL then alternate-regime when preferred is excluded', () => {
    expect(
      buildStoreDirectoryCandidates({
        imageUrl: 'https://cdn/sp-light.webp',
        imageUrlDark: 'https://cdn/sp-dark.webp',
        theme: 'light',
      }),
    ).toEqual([{ profile: 'storePhoto', src: 'https://cdn/sp-light.webp' }]);

    expect(
      buildStoreDirectoryCandidates({
        imageUrl: 'https://cdn/sp-light.webp',
        imageUrlDark: 'https://cdn/sp-dark.webp',
        theme: 'dark',
      }),
    ).toEqual([{ profile: 'storePhoto', src: 'https://cdn/sp-dark.webp' }]);

    expect(
      buildStoreDirectoryCandidates({
        imageUrl: 'https://cdn/sp-light.webp',
        imageUrlDark: 'https://cdn/sp-dark.webp',
        theme: 'light',
        excludeSrcs: ['https://cdn/sp-light.webp'],
      }),
    ).toEqual([{ profile: 'storePhoto', src: 'https://cdn/sp-dark.webp' }]);

    expect(
      buildStoreDirectoryCandidates({
        imageUrl: 'https://cdn/sp-light.webp',
        imageUrlDark: 'https://cdn/sp-dark.webp',
        theme: 'dark',
        excludeSrcs: ['https://cdn/sp-dark.webp'],
      }),
    ).toEqual([{ profile: 'storePhoto', src: 'https://cdn/sp-light.webp' }]);
  });
});

describe('buildOrgDirectoryCandidates', () => {
  it('returns logo or empty', () => {
    expect(buildOrgDirectoryCandidates({ logoUrl: 'https://cdn/org.webp' })).toEqual([
      { profile: 'brandMark', src: 'https://cdn/org.webp' },
    ]);
    expect(buildOrgDirectoryCandidates({ logoUrl: null })).toEqual([]);
  });

  it('prefers regime logo then alternate-regime when preferred is excluded', () => {
    expect(
      buildOrgDirectoryCandidates({
        logoUrl: 'https://cdn/org-light.webp',
        logoUrlDark: 'https://cdn/org-dark.webp',
        theme: 'dark',
      }),
    ).toEqual([{ profile: 'brandMark', src: 'https://cdn/org-dark.webp' }]);

    expect(
      buildOrgDirectoryCandidates({
        logoUrl: 'https://cdn/org-light.webp',
        logoUrlDark: 'https://cdn/org-dark.webp',
        theme: 'dark',
        excludeSrcs: ['https://cdn/org-dark.webp'],
      }),
    ).toEqual([{ profile: 'brandMark', src: 'https://cdn/org-light.webp' }]);
  });
});

describe('dropFailedDirectoryCandidate', () => {
  it('removes failed primary and leaves remaining cascade', () => {
    const next = dropFailedDirectoryCandidate(
      [
        { profile: 'storePhoto', src: 'https://cdn/sp.webp' },
        { profile: 'brandMark', src: 'https://cdn/logo.webp' },
      ],
      'https://cdn/sp.webp',
    );
    expect(next).toEqual([{ profile: 'brandMark', src: 'https://cdn/logo.webp' }]);
  });
});
