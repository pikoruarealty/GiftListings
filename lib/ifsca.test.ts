import { describe, expect, it } from 'vitest';
import { doubtsAbout, parseHighlights, type IfscaFigure } from './ifsca';

// The shape of IFSCA's page as read on 2026-12-29, trimmed.
const block = (heading: string, caption: string) => `
  <div b-x class="d-grid-item"><div b-x class="border">
    <h3 b-x class="h5">${heading}</h3>
    <p b-x class="text-muted">${caption}</p>
  </div></div>`;
const span = (n: string) => `<span b-x class="h5" data-count="${n}">  ${n} </span>`;

const PAGE = `<section b-x class="statistics">
  <h2 b-x class="sec-title">GIFT IFSC - KEY HIGHLIGHTS</h2>
  ${block(span('1350'), 'IFSCA Registrations/ Authorisations (Final)<br b-x>(As on Sep 2026)')}
  ${block(`USD ${span('196')} Bn+`, 'Total Banking Asset Size<br b-x>(As on Sep 2026)')}
  ${block(`USD ${span('13.4')} Bn+`, 'Debt Listing on IFSC <br b-x>Exchanges<br b-x>(During Q2 2026-27)')}
  ${block(span('494'), 'Total No. of Aviation and Ship <br b-x> Assets Leased<br b-x>(as on Sep 2026)')}
  ${block(`USD ${span('756')} Mn+`, 'Premium Written/Transacted by <br b-x> Insurance Entities <br b-x> (IIOs & IIIOs)<br b-x>(During Q2 2026-27)')}
  ${block(span('133'), 'No. of TechFin and Ancillary Service Providers<br b-x>(As on Sep 2026)')}
  ${block(span('42'), 'Something new that we do not know<br b-x>(As on Sep 2026)')}
  ${block(span('7'), 'No. of Intermediaries on Bullion Exchange')}
</section><section>${block(span('9'), 'Total Banking Asset Size (As on Jan 2020)')}</section>`;

describe('IFSCA highlights', () => {
  const figures = parseHighlights(PAGE);

  it('reads each known figure with its value and period as IFSCA writes them', () => {
    expect(figures.map((f) => [f.key, f.value, f.basis, f.period])).toEqual([
      ['registrations', '1,350', 'as_on', 'Sep 2026'],
      ['banking', 'USD 196 Bn+', 'as_on', 'Sep 2026'],
      ['debt', 'USD 13.4 Bn+', 'during', 'Q2 2026-27'],
      ['leasing', '494', 'as_on', 'Sep 2026'],
      ['insurance', 'USD 756 Mn+', 'during', 'Q2 2026-27'],
      ['techfin', '133', 'as_on', 'Sep 2026'],
    ]);
  });

  it('finds nothing on a page without the section', () => {
    expect(parseHighlights('<html><h3>9</h3><p>Total Banking Asset (As on Sep 2026)</p>')).toEqual(
      [],
    );
  });

  it('doubts a page with too little, a lost figure and a wild jump', () => {
    const changed = (patch: Partial<IfscaFigure>) =>
      figures.map((f) => (f.key === 'banking' ? { ...f, ...patch } : f));
    expect(doubtsAbout([], figures)).toEqual([]);
    expect(doubtsAbout(figures, changed({ amount: 210 }))).toEqual([]);
    expect(doubtsAbout(figures, changed({ amount: 19, value: 'USD 19 Bn+' }))).toEqual([
      '"Total banking asset size" went from USD 196 Bn+ to USD 19 Bn+.',
    ]);
    expect(doubtsAbout([], figures.slice(0, 3))).toHaveLength(1);
    const extra = { ...figures[0]!, key: 'bullion' as const };
    expect(doubtsAbout([...figures, extra], figures)).toEqual([
      '"Members of the bullion exchange" is no longer on the page.',
    ]);
  });
});
