import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export async function buildAcroformPdf(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([612, 1900]);
  const form = doc.getForm();
  let x = 24;
  let y = 1860;
  let column = 0;
  const colWidth = 280;

  const place = () => {
    if (column === 2) {
      column = 0;
      x = 24;
      y -= 52;
    }
  };

  const textField = (name: string, value: string, width = 126, height = 22) => {
    if (x + width > 600) {
      column = 2;
      place();
      column = 0;
      x = 24;
    }
    place();
    const field = form.createTextField(name);
    field.setText(value);
    field.addToPage(page, { x, y, width, height });
    x += width + 10;
  };

  const multilineField = (name: string, value: string, width = 560, height = 62) => {
    if (x !== 24) {
      x = 24;
      y -= 44;
    }
    const field = form.createTextField(name);
    field.enableMultiline();
    field.setText(value);
    field.addToPage(page, { x: 24, y: y - height + 22, width, height });
    x = 24;
    y -= height + 16;
  };

  const checkbox = (name: string, checked: boolean) => {
    place();
    const box = form.createCheckBox(name);
    if (checked) box.check();
    box.addToPage(page, { x, y, width: 14, height: 14 });
    x += 28;
  };

  // Identity
  textField('CharacterName', 'Veyra Stonebrow', 160);
  textField('Gender', 'female', 80);
  textField('Race', 'Half-Orc', 100);
  textField('ClassLevel', 'Fighter 5', 120);
  textField('Level', '5', 60);
  textField('XP', '6500', 80);
  textField('Background', 'Soldier', 120);
  textField('Alignment', 'Lawful Good', 120);
  textField('Origin Feat', 'Savage Attacker', 140);

  // Ability scores
  textField('STR', '18');
  textField('DEX', '14');
  textField('CON', '16');
  textField('INT', '10');
  textField('WIS', '12');
  textField('CHA', '8');

  // Combat
  textField('HPMax', '52');
  textField('HPCurrent', '44');
  textField('HPTemp', '4');
  textField('AC', '18');
  textField('Initiative', '2');
  textField('Speed', '30 ft.');
  textField('Proficiency Bonus', '3');

  // Saves
  checkbox('ST Strength Prof', true);
  checkbox('ST Dexterity Prof', false);
  checkbox('ST Constitution Prof', true);
  checkbox('ST Intelligence Prof', false);
  checkbox('ST Wisdom Prof', false);
  checkbox('ST Charisma Prof', false);

  // Skills
  checkbox('Acrobatics Prof', true);
  checkbox('Athletics Prof', true);
  checkbox('Athletics Expertise', true);
  checkbox('Intimidation Prof', true);

  // Senses and proficiencies
  textField('Passive Perception', '12', 80);
  textField('Senses', 'Darkvision 60 ft.', 140);
  textField('Armor', 'All Armor, Shields', 140);
  textField('Weapons', 'Simple and Martial Weapons', 180);
  textField('Tools', "Smith's Tools", 100);
  textField('Languages', 'Common, Orc', 100);
  textField('Resistances', 'Fire', 100);

  // Sections
  multilineField(
    'Attacks & Spellcasting',
    'Greataxe +8 5 ft 1d12+4 Slashing, Heavy\nHandaxe +8 20/60 ft 1d6+4 Slashing, Light\nEldritch Blast +6 120 ft 1d10 Force, Agonizing Blast',
  );
  multilineField('Cantrips', 'Fire Bolt — ranged spell attack, 120 ft\nPrestidigitation — utility');
  multilineField('Spells', 'Hex — 1st-level enchantment\nShield — 1st-level abjuration');
  multilineField('Equipment', "Greataxe x1 (7 lb, 30 gp)\nExplorer's Pack (55 lb, 10 gp)\nRope x2 (5 lb)");
  multilineField('Features & Traits', 'Second Wind — Bonus Action, 3 uses per Long Rest\nAction Surge — one extra action, resets on a Short Rest');
  multilineField('Backstory', 'Raised in the mountain hold.\nTrained as a shield guard.');
  multilineField('Notes', 'Keep an eye on the pass.\nRemember to rage first.');
  multilineField('Allies & Organizations', 'The Stonebrow clan');

  return doc.save();
}

export async function buildFlattenedPdf(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([612, 1200]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const lines = [
    'Name: Veyra Stonebrow',
    'Gender: female',
    'Species: Half-Orc',
    'Class & Level: Fighter 5',
    'Level: 5',
    'XP: 6500',
    'STR 18   DEX 14   CON 16   INT 10   WIS 12   CHA 8',
    'AC: 18',
    'Initiative: 2',
    'Speed: 30 ft.',
    'Hit Points: 44 / 52',
    'Proficiency Bonus: +3',
    'Passive Perception: 12',
    'Passive Investigation: 10',
    'Senses: Darkvision 60 ft.',
    'Armor: All Armor, Shields',
    'Weapons: Simple and Martial Weapons',
    'Tools: Smiths Tools',
    'Languages: Common, Orc',
    'Resistances: Fire',
    'Attacks:',
    'Greataxe +8 5 ft 1d12+4 Slashing',
    'Handaxe +8 20/60 ft 1d6+4 Slashing',
    'Cantrips:',
    'Fire Bolt',
    'Spells:',
    'Hex',
    'Equipment:',
    "Greataxe x1 (7 lb, 30 gp)",
    'Rope x2 (5 lb)',
    'Features & Traits:',
    'Second Wind — Bonus Action, 3 uses',
    'Background: Soldier',
    'Alignment: Lawful Good',
    'Backstory:',
    'Raised in the mountain hold.',
    'Trained as a shield guard.',
    'Notes:',
    'Keep an eye on the pass.',
  ];
  let y = 1160;
  for (const line of lines) {
    page.drawText(line, { x: 36, y, size: 10, font, color: rgb(0.12, 0.1, 0.09) });
    y -= 26;
  }
  return doc.save();
}

async function writeFixtures() {
  const dir = path.join(__dirname, 'fixtures');
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, 'acroform.pdf'), await buildAcroformPdf());
  writeFileSync(path.join(dir, 'flattened.pdf'), await buildFlattenedPdf());
  console.log('Wrote tests/fixtures/acroform.pdf and tests/fixtures/flattened.pdf');
}

if (process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('tests/pdf-fixture.ts')) {
  void writeFixtures();
}
