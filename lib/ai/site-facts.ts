/** What the assistant is told about this site itself: its stamps and what a visitor can do here. */
import { CALCULATORS } from '@/lib/calc';
import { bannedWord } from '@/lib/rules/wording';
import { CERTIFIED_MEANING, CERTIFIED_NAME, CRITERIA } from '@/lib/rules/certified';

export const siteFacts =
  () => `${CERTIFIED_NAME} is this site's own stamp. ${CERTIFIED_MEANING} It is worked out from the listing by the same rule for every project, lapses when something goes out of date, and developers cannot buy it. A listing needs all of these:
${CRITERIA.map((c) => `- ${c.title}: ${c.text}`).join('\n')}
"RERA registered" is this site's own mark: the project has a RERA registration number and its details are read from GujRERA on the date shown on its page. RERA does not check or endorse this site.
On a project's page a visitor can call or message the advisor, book a site visit, and read the brochure where there is one after confirming their number. "Price on request" means no price is published.
The site also has a city map of blocks, a list of developers, a guide, saved projects, a page for large offices and custom needs, and calculators, among them: ${
    // A name with a word the assistant may not say would get its whole answer thrown away.
    CALCULATORS.map((c) => c.title)
      .filter((title) => !bannedWord(title))
      .join(', ')
  }.`;
