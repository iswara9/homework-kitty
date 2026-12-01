# Homework Kitty

A gentle offline pet game for 1st–2nd graders: look after a cat by doing homework.
Answer questions (math, counting, telling time, sentences, spelling, opposites, rhymes)
to earn coins, then buy food and medicine. The cat grows from kitten to adult over
days of good care.

Built to support learning without encouraging long play sessions:
- Up to 2 coin rounds a day by default (grown-ups can change this); extra rounds are practice only.
- The cat sleeps at bedtime (8 pm to 6 am by default) and homework closes.
- Each skill has 3 levels that adapt to how the child is doing.
- Wrong answers get a hint and a second try, and come back for practice 2 days later.
- Questions can be read aloud.
- A sticker book rewards skills mastered, not time spent.
- Grown-ups (behind a small multiplication gate) see a weekly report and settings.

Play: https://iswara9.github.io/homework-kitty/

On iPad (Safari) or Android (Chrome), open the link and choose "Add to Home Screen".
After the first visit it works offline. Progress is saved on each device.

## Working on the game

Needs [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install        # once
npm run dev        # play locally at http://localhost:5173/homework-kitty/ (reloads as you edit)
npm test           # run the tests
npm run typecheck  # check the TypeScript
npm run build      # build the site into dist/
```

Pushing to `main` runs the checks and tests, builds the site and publishes it to GitHub Pages
(see `.github/workflows/deploy.yml`). Installed copies update themselves the next time they are online.

## Where things are

| Path | What it is |
|---|---|
| `src/quiz/questions.json` | Words, sentences, opposites and rhymes. Edit here to add questions. |
| `src/config.ts` | Game balance: prices, coins, hunger speed, start values |
| `src/state.ts` | The saved game, time, bedtime, hunger and growing up |
| `src/skills.ts` | Skills, levels and stickers |
| `src/quiz/generators/` | One file per question type (math, clock, counting…) |
| `src/quiz/flow.ts` | A homework round: hints, second tries, results |
| `src/ui/scene.svg` | The room and the cat drawing |
| `src/ui/scene.ts` | The cat's moods, feeding, playing, patting and tickling |
| `src/ui/` | Shop, sticker book, grown-ups area, rename |
| `src/styles.css` | Colours, layout and animations |
| `tests/` | Vitest tests |

The game is saved in the browser under the key `homework-kitty-v1`. Keep that key and the field
names in `src/types.ts` unchanged so players keep their cat after updates.

