# What good looks like, and how a mistake is not made twice

Nobody working on these pages remembers yesterday. What lasts is this file and the tests. So a fault that is only said out loud will come back; a fault is handled when it is written here, and better when a test holds it.

## The loop

1. **See it.** Look at the page itself, at 390 and 1280 px wide, not at the code or a width number.
2. **Name it** in one line under "Faults found", with the date and who saw it.
3. **Keep it away**, the strongest way that fits: a test in `scripts/press.test.mjs`, else a fix in the template or style, else a line under "Judged by eye".
4. **Look again the next day.** A daily review reads this file, opens the newest pages and takes one pull request with what it found.

A fault the owner names counts twice as much as one found by the writer. The writer is a weak judge of its own work, so numbers (indexed, clicked, left at once) overrule an opinion about what is good.

## Held by a test

- No page from fewer than five repos.
- A daily issue that barely changed is not shown to search.
- No adult, hacking or face swap project is listed.
- A repo's words never become markup.
- A description is English, cut at a word, with no comma before the dots.
- No face swap, deepfake or autonomous hacking tool is put forward.

## Judged by eye

- A name never breaks inside a word.
- Nothing scrolls sideways on a phone.
- Words are easy to read on their ground, the footer too.
- The headline says what is on the page, in words a person would say.
- The same number is not said twice in one screen.
- No tile is mostly empty.
- A release note says what changes for the reader, not the name of a setting.

## Faults found

| Date | Fault | Seen by | Kept away by |
| --- | --- | --- | --- |
| 2026-12-30 | "anomalyco/blood" broke into "b" and "lood" on a phone. A width check passed it | writer, when the owner asked about taste | a name may break only after - _ . or before a capital; test |
| 2026-12-30 | Empty-looking Chinese descriptions on an English page | writer | test |
| 2026-12-30 | A face swap tool and hacking agents on a company blog | writer | test |
| 2026-12-30 | The footer could not be read on the dark | writer | style |
| 2026-12-30 | The daily headline repeated the number in the first tile | writer | the headline names repos |
| 2026-12-30 | The release sample shows raw changelog lines full of setting names | writer | open: the release page is not built yet |
| 2026-12-30 | "Where the stars went" counted only the ten repos shown, so a topic page added up to more than its total | a bot reviewer, after the merge | test |
| 2026-12-30 | The daily list left some repos out without saying so | a bot reviewer, after the merge | test |
| 2026-12-30 | A topic page taken out of search stayed linked from the blog | a bot reviewer, after the merge | test |
| 2026-12-30 | Merged before a review that was still being written had arrived | writer | merge a few minutes after the last check, then read the reviews again |
| 2026-12-30 | The whole look: flat colour bands and heavy bars, "like a 2001 design" | the owner | the owner picks a look from pictures; a change of look is never merged without that |
| 2026-12-30 | The blog's class names met the site's own, and the headline sat on a white box | writer, in a picture before merging | every class of the blog starts with p- |
| 2026-12-31 | The blog was "almost empty": two dated pages and five topics, no pictures | the owner | trend pages and topic shelves from all of Ranker, a drawing on every page |
| 2026-12-31 | The site build failed after a merge: the local Jekyll is newer than GitHub Pages' | writer, after the merge | test; look at the live pages right after each merge |
| 2026-12-31 | A fifth header link wrapped under the name on a phone | daily review | the header stacks on a phone; test |
| 2026-12-31 | An address in a website's description ran out of its card | daily review | descriptions may break anywhere; test |
