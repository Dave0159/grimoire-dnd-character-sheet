import type { ReactNode } from 'react';
import {
  ABILITIES,
  SKILLS,
  abilityModifier,
  actionHit,
  encumbrance,
  formatMod,
  initiativeTotal,
  passiveScore,
  saveTotal,
  skillTotal,
  spellStats,
  ordinal,
} from '@/lib/dnd';
import { conditionDisplayName, conditionSummary } from '@/lib/conditions';
import { ACTION_CATEGORY_LABELS, CREATURE_CATEGORY_LABELS, FEATURE_CATEGORY_LABELS, INVENTORY_CATEGORY_LABELS } from '@/lib/items';
import type { Character } from '@/lib/types';

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return (parts[0][0] + (parts[1]?.[0] ?? '')).toUpperCase();
}

function None() {
  return <span className="italic text-stone-400">None.</span>;
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="break-inside-avoid rounded border border-stone-300 bg-white">
      <h2 className="border-b border-stone-300 bg-stone-100 px-2 py-1 text-[8pt] font-extrabold uppercase tracking-[0.14em] text-crimson-dark">
        {title}
      </h2>
      <div className="px-2 py-1.5">{children}</div>
    </section>
  );
}

const BACKGROUND_SHORT: { key: keyof Character['background']; label: string }[] = [
  { key: 'background', label: 'Background' },
  { key: 'species', label: 'Species' },
  { key: 'originFeat', label: 'Origin Feat' },
  { key: 'alignment', label: 'Alignment' },
  { key: 'size', label: 'Size' },
  { key: 'age', label: 'Age' },
  { key: 'height', label: 'Height' },
  { key: 'weight', label: 'Weight' },
  { key: 'faith', label: 'Faith' },
];

const BACKGROUND_LONG: { key: keyof Character['background']; label: string }[] = [
  { key: 'appearance', label: 'Appearance' },
  { key: 'personality', label: 'Personality Traits' },
  { key: 'ideals', label: 'Ideals' },
  { key: 'bonds', label: 'Bonds' },
  { key: 'flaws', label: 'Flaws' },
  { key: 'backstory', label: 'Backstory' },
];

const NOTE_DETAIL_FIELDS: { key: 'allies' | 'organizations' | 'contacts' | 'enemies' | 'other'; label: string }[] = [
  { key: 'allies', label: 'Allies' },
  { key: 'organizations', label: 'Organizations' },
  { key: 'contacts', label: 'Contacts' },
  { key: 'enemies', label: 'Enemies' },
  { key: 'other', label: 'Other Details' },
];

/**
 * Full-sheet print layout for Export PDF. Hidden on screen; @media print in
 * globals.css shows it in A4 portrait with all sections, not only the open tab.
 */
export function PrintSheet({ character }: { character: Character }) {
  const portrait = character.avatar_base64 ?? character.portrait_url;
  const initiative = initiativeTotal(character);
  const spellInfo = spellStats(character);
  const carry = encumbrance(character);
  const { slots, pact, items: spells } = character.spells;
  const spellLevels = [...new Set(spells.map((spell) => spell.level))].sort((a, b) => a - b);
  const coinEntries: [string, number][] = [
    ['CP', character.inventory.coins.cp],
    ['SP', character.inventory.coins.sp],
    ['EP', character.inventory.coins.ep],
    ['GP', character.inventory.coins.gp],
    ['PP', character.inventory.coins.pp],
  ];
  const coinsText = coinEntries
    .filter(([, value]) => value > 0)
    .map(([label, value]) => `${value} ${label}`)
    .join(' · ');

  const statCells: [string, string][] = [
    ['AC', String(character.ac)],
    ['HP', `${character.current_hp}/${character.max_hp}${character.temp_hp > 0 ? ` +${character.temp_hp}` : ''}`],
    ['Initiative', formatMod(initiative)],
    ['Speed', `${character.speed} ft.`],
    ['Prof.', `+${character.proficiency_bonus}`],
  ];

  return (
    <div className="print-sheet hidden bg-white font-sans text-ink print:block">
      <header className="break-inside-avoid border-b-2 border-crimson pb-2">
        <div className="flex items-start gap-3">
          {portrait ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={portrait} alt="" className="h-[24mm] w-[24mm] shrink-0 rounded border border-crimson/50 object-cover" />
          ) : (
            <span className="flex h-[24mm] w-[24mm] shrink-0 items-center justify-center rounded bg-crimson font-display text-[18pt] font-bold text-white">
              {initials(character.name)}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-[20pt] font-bold leading-tight text-ink">{character.name}</h1>
            <p className="mt-0.5 text-[9.5pt] font-semibold text-ink/80">
              {[
                character.class_line,
                `Level ${character.level}`,
                character.background.species || character.species,
                character.background.background,
                character.background.alignment,
              ]
                .filter((value) => value && value.trim())
                .join(' · ')}
            </p>
            {character.subtitle ? (
              <p className="text-[8pt] text-ink/55">
                {character.subtitle} · Ruleset {character.ruleset}
              </p>
            ) : null}
          </div>
          <dl className="grid shrink-0 grid-cols-5 gap-1 text-center">
            {statCells.map(([label, value]) => (
              <div key={label} className="min-w-[15mm] rounded border border-crimson/35 bg-[#fbf6ec] px-1 py-1">
                <dt className="text-[6.5pt] font-bold uppercase tracking-[0.12em] text-ink/55">{label}</dt>
                <dd className="whitespace-nowrap text-[10pt] font-extrabold leading-tight text-ink">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </header>

      <div className="mt-2 space-y-2">
        <Block title="Ability Scores & Saving Throws">
          <div className="grid grid-cols-6 gap-1">
            {ABILITIES.map((ability) => (
              <div key={ability.key} className="rounded border border-stone-300 px-1 py-1 text-center">
                <p className="text-[6.5pt] font-bold uppercase tracking-[0.12em] text-ink/55">{ability.key.toUpperCase()}</p>
                <p className="text-[13pt] font-extrabold leading-tight text-ink">
                  {formatMod(abilityModifier(character.ability_scores[ability.key]))}
                </p>
                <p className="text-[7pt] font-bold text-ink/60">{character.ability_scores[ability.key]}</p>
              </div>
            ))}
            {ABILITIES.map((ability) => {
              const entry = character.saving_throws[ability.key];
              return (
                <div
                  key={`save-${ability.key}`}
                  className="flex items-center justify-between rounded border border-stone-200 px-1.5 py-0.5 text-[8pt]"
                >
                  <span className="font-bold text-ink/70">
                    {ability.key.toUpperCase()}
                    {entry.proficient ? ' ●' : ''}
                  </span>
                  <span className="font-extrabold text-ink">{formatMod(saveTotal(character, ability.key))}</span>
                </div>
              );
            })}
          </div>
          <p className="mt-1 text-[7pt] text-ink/45">Saving throws: ● proficient. Unmarked saves use the ability modifier only.</p>
        </Block>

        <Block title="Skills">
          <div className="grid grid-cols-3 gap-x-3">
            {SKILLS.map((skill) => {
              const entry = character.skills[skill.id];
              const marker = entry.expertise ? '◉' : entry.proficient ? '●' : '○';
              return (
                <div
                  key={skill.id}
                  className="flex items-center justify-between border-b border-stone-200 py-[1.5px] text-[8pt]"
                >
                  <span className="truncate text-ink/80">
                    {marker} {skill.name}{' '}
                    <span className="text-[6.5pt] font-bold uppercase text-ink/40">({skill.ability.toUpperCase()})</span>
                  </span>
                  <span className="font-extrabold text-ink">{formatMod(skillTotal(character, skill.id))}</span>
                </div>
              );
            })}
          </div>
          <p className="mt-1 text-[7pt] text-ink/45">
            ● proficient · ◉ expertise · ○ not proficient · Passive Perception {passiveScore(character, 'perception')} ·
            Investigation {passiveScore(character, 'investigation')} · Insight {passiveScore(character, 'insight')}
          </p>
        </Block>

        <Block title="Senses, Proficiencies & Training">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-[8pt]">
            {(
              [
                ['Armor', character.proficiencies.armor],
                ['Weapons', character.proficiencies.weapons],
                ['Tools', character.proficiencies.tools],
                ['Languages', character.proficiencies.languages],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="break-inside-avoid">
                <dt className="text-[6.5pt] font-bold uppercase tracking-[0.1em] text-ink/50">{label}</dt>
                <dd className="text-ink/80">{value.trim() || '—'}</dd>
              </div>
            ))}
          </dl>
          {character.senses.extras.trim() ? (
            <p className="mt-1 text-[8pt] text-ink/80">
              <strong>Additional senses:</strong> {character.senses.extras}
            </p>
          ) : null}
        </Block>

        <Block title="Defenses & Active Conditions">
          <dl className="grid grid-cols-3 gap-2 text-[8pt]">
            {(
              [
                ['Resistances', character.defenses.resistances],
                ['Immunities', character.defenses.immunities],
                ['Vulnerabilities', character.defenses.vulnerabilities],
              ] as const
            ).map(([label, value]) => (
              <div key={label}>
                <dt className="text-[6.5pt] font-bold uppercase tracking-[0.1em] text-ink/50">{label}</dt>
                <dd className="text-ink/80">{value.trim() || '—'}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-1.5 border-t border-stone-200 pt-1.5 text-[8pt]">
            <p className="text-[6.5pt] font-bold uppercase tracking-[0.1em] text-ink/50">Active conditions</p>
            {character.conditions.length === 0 ? (
              <None />
            ) : (
              <ul className="mt-0.5 space-y-0.5">
                {character.conditions.map((condition) => (
                  <li key={condition.id} className="break-inside-avoid">
                    <strong>{conditionDisplayName(condition)}</strong>
                    {condition.ruleset ? ` [${condition.ruleset}]` : ''}: {conditionSummary(condition)}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Block>

        <Block title="Actions & Attacks">
          {character.actions.length === 0 ? (
            <None />
          ) : (
            <ul className="space-y-1.5">
              {character.actions.map((action) => (
                <li key={action.id} className="break-inside-avoid rounded border border-stone-200 px-2 py-1">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="text-[9pt] font-bold text-ink">{action.name}</span>
                    <span className="text-[7pt] font-semibold uppercase tracking-[0.08em] text-crimson-dark">
                      {ACTION_CATEGORY_LABELS[action.category]}
                      {action.type ? ` · ${action.type}` : ''}
                    </span>
                    {!action.equipped ? <span className="text-[7pt] text-ink/45">(not equipped)</span> : null}
                  </div>
                  {action.attackBonus != null || action.bonusOverride != null || action.hitDc != null || action.damage || action.range || action.uses ? (
                    <p className="text-[8pt] text-ink/75">
                      {[
                        action.attackBonus != null || action.bonusOverride != null || action.hitDc != null ? `Hit ${actionHit(action)}` : null,
                        action.damage ? `Damage ${action.damage}${action.damageType ? ` ${action.damageType}` : ''}` : null,
                        action.range ? `Range ${action.range}` : null,
                        action.uses ? `Uses ${Math.max(0, action.uses.max - action.uses.used)}/${action.uses.max} (${action.uses.recharge} rest)` : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  ) : null}
                  {action.properties.length ? (
                    <p className="text-[7.5pt] text-ink/60">Properties: {action.properties.join(', ')}</p>
                  ) : null}
                  {action.mastery?.name ? (
                    <p className="text-[7.5pt] text-ink/60">
                      Mastery — {action.mastery.name}
                      {action.mastery.description ? `: ${action.mastery.description}` : ''}
                    </p>
                  ) : null}
                  {action.description ? (
                    <p className="mt-0.5 whitespace-pre-line text-[8pt] leading-snug text-ink/75">{action.description}</p>
                  ) : null}
                  {action.notes ? (
                    <p className="mt-0.5 whitespace-pre-line text-[8pt] italic leading-snug text-ink/60">{action.notes}</p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </Block>

        <Block title="Spells">
          <p className="text-[8pt] text-ink/75">
            Spellcasting ability <strong>{character.spells.ability.toUpperCase()}</strong> · Spell attack{' '}
            <strong>{formatMod(spellInfo.attack)}</strong> · Save DC <strong>{spellInfo.dc}</strong>
            {character.spells.className ? ` · Class ${character.spells.className}` : ''}
          </p>
          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[8pt] text-ink/75">
            {slots.map((slot) => (
              <span key={slot.level}>
                <strong>{ordinal(slot.level)}</strong>: {Math.max(0, slot.max - slot.used)}/{slot.max} slots left
              </span>
            ))}
            {pact.enabled || pact.max > 0 ? (
              <span>
                <strong>Pact Magic (level {pact.level})</strong>: {Math.max(0, pact.max - pact.used)}/{pact.max} slots left
              </span>
            ) : null}
            {slots.length === 0 && !(pact.enabled || pact.max > 0) ? <span className="italic text-ink/45">No spell slots.</span> : null}
          </div>
          {spells.length === 0 ? (
            <div className="mt-1.5">
              <None />
            </div>
          ) : (
            spellLevels.map((level) => {
              const group = spells.filter((spell) => spell.level === level).sort((a, b) => a.name.localeCompare(b.name));
              return (
                <div key={level} className="mt-1.5">
                  <p className="break-after-avoid text-[7.5pt] font-extrabold uppercase tracking-[0.12em] text-crimson-dark">
                    {level === 0 ? 'Cantrips' : `${ordinal(level)} Level`}
                  </p>
                  <ul className="mt-0.5 space-y-1">
                    {group.map((spell) => (
                      <li key={spell.id} className="break-inside-avoid rounded border border-stone-200 px-2 py-1">
                        <div className="flex flex-wrap items-baseline gap-x-2">
                          <span className="text-[9pt] font-bold text-ink">{spell.name}</span>
                          <span className="text-[7.5pt] text-ink/60">
                            {[spell.school, spell.level === 0 ? 'Cantrip' : `${ordinal(spell.level)} level`, spell.ruleset]
                              .filter(Boolean)
                              .join(' · ')}
                          </span>
                          {spell.concentration ? (
                            <span className="text-[7pt] font-bold uppercase tracking-[0.06em] text-crimson-dark">Concentration</span>
                          ) : null}
                          {spell.ritual ? (
                            <span className="text-[7pt] font-bold uppercase tracking-[0.06em] text-ink/50">Ritual</span>
                          ) : null}
                        </div>
                        <p className="text-[7.5pt] text-ink/70">
                          {[
                            spell.castingTime ? `Casting Time ${spell.castingTime}` : null,
                            spell.range ? `Range ${spell.range}` : null,
                            spell.components ? `Components ${spell.components}` : null,
                            spell.duration ? `Duration ${spell.duration}` : null,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                        {spell.damage || spell.damageType || spell.attackBonus != null || spell.saveDc != null ? (
                          <p className="text-[7.5pt] text-ink/70">
                            {[
                              spell.damage ? `${spell.damage}${spell.damageType ? ` ${spell.damageType}` : ''}` : null,
                              spell.attackBonus != null ? `Attack ${formatMod(spell.attackBonus)}` : null,
                              spell.saveDc != null ? `Save DC ${spell.saveDc}` : null,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        ) : null}
                        {spell.description ? (
                          <p className="mt-0.5 whitespace-pre-line text-[8pt] leading-snug text-ink/75">{spell.description}</p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })
          )}
        </Block>

        <Block title="Inventory & Currency">
          <p className="text-[8pt] text-ink/75">
            Weight carried <strong>{carry.carried} lb.</strong> / {carry.capacity} lb. ({carry.status}) · Coins:{' '}
            {coinsText || 'none'}
          </p>
          {character.inventory.items.length === 0 ? (
            <div className="mt-1">
              <None />
            </div>
          ) : (
            <ul className="mt-1 space-y-1">
              {character.inventory.items.map((item) => (
                <li key={item.id} className="break-inside-avoid rounded border border-stone-200 px-2 py-1">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="text-[9pt] font-bold text-ink">
                      {item.name}
                      {item.quantity !== 1 ? ` ×${item.quantity}` : ''}
                    </span>
                    <span className="text-[7pt] font-semibold uppercase tracking-[0.08em] text-crimson-dark">
                      {INVENTORY_CATEGORY_LABELS[item.category]}
                      {item.equipped ? ' · Equipped' : ''}
                      {item.attuned ? ' · Attuned' : ''}
                    </span>
                  </div>
                  <p className="text-[7.5pt] text-ink/70">
                    {[
                      item.cost,
                      item.weight ? `${item.weight} lb.${item.quantity !== 1 ? ` each (${Math.round(item.weight * item.quantity * 10) / 10} lb. total)` : ''}` : null,
                      item.damage ? `${item.damage}${item.damageType ? ` ${item.damageType}` : ''}` : null,
                      item.range ? `Range ${item.range}` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                  {item.properties.length ? (
                    <p className="text-[7.5pt] text-ink/60">Properties: {item.properties.join(', ')}</p>
                  ) : null}
                  {item.mastery?.name ? (
                    <p className="text-[7.5pt] text-ink/60">
                      Mastery — {item.mastery.name}
                      {item.mastery.description ? `: ${item.mastery.description}` : ''}
                    </p>
                  ) : null}
                  {item.description ? (
                    <p className="mt-0.5 whitespace-pre-line text-[8pt] leading-snug text-ink/75">{item.description}</p>
                  ) : null}
                  {item.notes ? (
                    <p className="mt-0.5 whitespace-pre-line text-[8pt] italic leading-snug text-ink/60">{item.notes}</p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </Block>

        <Block title="Features & Traits">
          {character.features.length === 0 ? (
            <None />
          ) : (
            <ul className="space-y-1">
              {character.features.map((feature) => (
                <li key={feature.id} className="break-inside-avoid rounded border border-stone-200 px-2 py-1">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="text-[9pt] font-bold text-ink">{feature.name}</span>
                    <span className="text-[7pt] font-semibold uppercase tracking-[0.08em] text-crimson-dark">
                      {FEATURE_CATEGORY_LABELS[feature.category]}
                      {feature.source ? ` · ${feature.source}` : ''}
                    </span>
                    {feature.uses ? (
                      <span className="text-[7.5pt] text-ink/60">
                        {Math.max(0, feature.uses.max - feature.uses.used)}/{feature.uses.max} uses ({feature.uses.recharge} rest)
                      </span>
                    ) : null}
                  </div>
                  {feature.description ? (
                    <p className="mt-0.5 whitespace-pre-line text-[8pt] leading-snug text-ink/75">{feature.description}</p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </Block>

        <Block title="Background">
          <dl className="grid grid-cols-3 gap-x-3 gap-y-1 text-[8pt]">
            {BACKGROUND_SHORT.map((field) => (
              <div key={field.key} className="break-inside-avoid">
                <dt className="text-[6.5pt] font-bold uppercase tracking-[0.1em] text-ink/50">{field.label}</dt>
                <dd className="whitespace-pre-line text-ink/80">{character.background[field.key].trim() || '—'}</dd>
              </div>
            ))}
          </dl>
          {BACKGROUND_LONG.map((field) =>
            character.background[field.key].trim() ? (
              <div key={field.key} className="mt-1.5 break-inside-avoid">
                <p className="text-[7pt] font-bold uppercase tracking-[0.1em] text-crimson-dark">{field.label}</p>
                <p className="whitespace-pre-line text-[8.5pt] leading-snug text-ink/80">{character.background[field.key]}</p>
              </div>
            ) : null,
          )}
        </Block>

        <Block title="Notes">
          {NOTE_DETAIL_FIELDS.every((field) => !character.extras[field.key].trim()) && character.notes.length === 0 ? (
            <None />
          ) : (
            <div className="space-y-2">
              {NOTE_DETAIL_FIELDS.some((field) => character.extras[field.key].trim()) ? (
                <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-[8pt]">
                  {NOTE_DETAIL_FIELDS.map((field) =>
                    character.extras[field.key].trim() ? (
                      <div key={field.key} className={`break-inside-avoid ${field.key === 'other' ? 'col-span-2' : ''}`}>
                        <dt className="text-[6.5pt] font-bold uppercase tracking-[0.1em] text-ink/50">{field.label}</dt>
                        <dd className="whitespace-pre-line text-ink/80">{character.extras[field.key]}</dd>
                      </div>
                    ) : null,
                  )}
                </dl>
              ) : null}
              {character.notes.length > 0 ? (
                <div className="space-y-1.5">
                  {character.notes.map((note) => (
                    <article key={note.id} className="break-inside-avoid rounded border border-stone-200 px-2 py-1">
                      <h3 className="text-[9pt] font-bold text-ink">{note.title || 'Untitled note'}</h3>
                      {note.body ? (
                        <p className="mt-0.5 whitespace-pre-line text-[8pt] leading-snug text-ink/75">{note.body}</p>
                      ) : null}
                    </article>
                  ))}
                </div>
              ) : null}
            </div>
          )}
        </Block>

        <Block title="Extras">
          {character.extras.creatures.length === 0 ? (
            <None />
          ) : (
            <div className="space-y-1.5">
              {character.extras.creatures.map((creature) => {
                const stats = [
                  creature.sizeType,
                  creature.ac ? `AC ${creature.ac}` : '',
                  creature.hp ? `HP ${creature.hp}` : '',
                  creature.speed ? `Speed ${creature.speed}` : '',
                  creature.cr ? `CR ${creature.cr}` : '',
                ].filter(Boolean);
                return (
                  <article key={creature.id} className="break-inside-avoid rounded border border-stone-200 px-2 py-1">
                    <h3 className="text-[9pt] font-bold text-ink">
                      {creature.name}
                      <span className="ml-1 font-normal text-ink/50">· {CREATURE_CATEGORY_LABELS[creature.category]}</span>
                    </h3>
                    {stats.length > 0 ? <p className="text-[8pt] text-ink/70">{stats.join(' · ')}</p> : null}
                    {creature.notes ? (
                      <p className="mt-0.5 whitespace-pre-line text-[8pt] leading-snug text-ink/75">{creature.notes}</p>
                    ) : null}
                  </article>
                );
              })}
            </div>
          )}
        </Block>
      </div>

      <footer className="mt-2 flex items-center justify-between border-t border-stone-300 pt-1 text-[6.5pt] text-ink/45">
        <span>Grimoire — D&amp;D 5e Character Sheet</span>
        <span>
          {character.name} · Level {character.level} · Ruleset {character.ruleset}
        </span>
      </footer>
    </div>
  );
}
