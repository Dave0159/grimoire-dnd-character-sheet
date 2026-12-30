# Species portraits

Target: **512 × 512 px**, **1:1**, **.webp** (cropped square, quality ~80).

File name = slug. Drop the file here, then set `portrait` in
`src/data/dnd/assets.ts` (`SPECIES_ASSETS[slug].portrait`) to `/images/species/<slug>.webp`.
Until then the wizard shows the built-in placeholder and makes **no** request for these files.

| Slug | Expected file |
| --- | --- |
| aasimar | `aasimar.webp` |
| dragonborn | `dragonborn.webp` |
| dwarf | `dwarf.webp` |
| elf | `elf.webp` |
| gnome | `gnome.webp` |
| goliath | `goliath.webp` |
| halfling | `halfling.webp` |
| human | `human.webp` |
| half-elf | `half-elf.webp` |
| half-orc | `half-orc.webp` |
| orc | `orc.webp` |
| tiefling | `tiefling.webp` |

Logos live in `logos/`. Class emblems live in `../classes/`.
