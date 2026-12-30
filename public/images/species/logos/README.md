# Species logos (emblems)

Target: **128 × 128 px**, **1:1**, **.webp** (or **.svg**) with a **transparent** background.

File name = slug. Drop the file here, then set `logo` in
`src/data/dnd/assets.ts` (`SPECIES_ASSETS[slug].logo`) to `/images/species/logos/<slug>.webp`
(or `.svg`). Until then the wizard shows the built-in placeholder and makes **no** request
for these files.

Slugs: `aasimar`, `dragonborn`, `dwarf`, `elf`, `gnome`, `goliath`, `halfling`, `human`,
`half-elf`, `half-orc`, `orc`, `tiefling`.

The emblem is drawn over the portrait corner and in the Species detail header, so keep the
mark inside a safe circle (about 8 px padding) and avoid small text.
