import { describe, expect, it } from 'vitest';
import { missingLinkCount } from './utils';

describe('missingLinkCount', () => {
  it('counts missing review and Maps links', () => {
    expect(missingLinkCount([
      { googleReviewUrl: 'https://g.page/r/a/review', googleMapsUrl: null },
      { googleReviewUrl: null, googleMapsUrl: null },
      { googleReviewUrl: 'https://g.page/r/b/review', googleMapsUrl: 'https://maps.app.goo.gl/b' },
    ])).toBe(3);
    expect(missingLinkCount([])).toBe(0);
  });
});
