# Class logos (emblems)

Target: **256 × 256 px**, **1:1**, **.webp** (or **.svg**) with a **transparent** background.

File name = slug. Drop the file here, then set `logo` in
`src/data/dnd/assets.ts` (`CLASS_ASSETS[slug].logo`) to `/images/classes/<slug>.webp`
(or `.svg`). Until then the wizard shows the built-in placeholder and makes **no** request
for these files.

| Slug | Expected file |
| --- | --- |
| barbarian | `barbarian.webp` |
| bard | `bard.webp` |
| cleric | `cleric.webp` |
| druid | `druid.webp` |
| fighter | `fighter.webp` |
| monk | `monk.webp` |
| paladin | `paladin.webp` |
| ranger | `ranger.webp` |
| rogue | `rogue.webp` |
| sorcerer | `sorcerer.webp` |
| warlock | `warlock.webp` |
| wizard | `wizard.webp` |

Class logos appear in the class list (`w-12 h-12`), the Add Class modal (`w-24 h-24`), and
the active class header (`w-10 h-10`). Use `object-contain`-friendly artwork: leave about
10% padding and avoid words.
