import { PDFArray, PDFDict, PDFDocument, PDFHexString, PDFName, PDFRawStream, PDFString } from 'pdf-lib';
import { extractText, getDocumentProxy } from 'unpdf';
import { mapAcroFields, mapDiceCloudLayout, mapPdfText, mapRoll20Text, mapShardLayout, mapShardText, type AcroField, type PositionedText } from './pdf';
import { enrichImportedSpells, normalizeLibraryList } from './spell-library';
import phbSpellsJson from '../data/phb-spells.json';
import xgeSpellsJson from '../data/xge-spells.json';
import type { ImportResult, SpellLibraryEntry } from './types';

/** PHB 2024 and Xanathar's Guide spell lists bundled with the app, so PDF imports work before the database is seeded. */
const BUILTIN_SPELLS: SpellLibraryEntry[] = normalizeLibraryList([...phbSpellsJson, ...xgeSpellsJson]);

/** Fill empty spell fields from the library. Parsed PDF values always win. */
function withLibrarySpells(result: ImportResult, library: SpellLibraryEntry[]): ImportResult {
  const full = [...library, ...BUILTIN_SPELLS];
  if (!result.draft.spells.items.length || full.length === 0) return result;
  const { spells, matched } = enrichImportedSpells(result.draft.spells.items, full);
  if (matched > 0) result.draft.spells.items = spells;
  return result;
}

export const MAX_PDF_BYTES = 10 * 1024 * 1024;

/** Decode a PDF text string. pdf-lib's PDFHexString decoder can garble long UTF-16 values. */
function decodePdfString(value: unknown): string {
  if (value instanceof PDFHexString) {
    const bytes = value.asBytes();
    if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
      return new TextDecoder('utf-16be').decode(bytes.subarray(2));
    }
    if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
      return new TextDecoder('utf-16le').decode(bytes.subarray(2));
    }
    return value.decodeText();
  }
  if (value instanceof PDFString) return value.decodeText();
  return '';
}

function appearanceChar(code: number): string {
  if (code === 0x80 || code === 0x95) return '•';
  if (code === 0x91) return '‘';
  if (code === 0x92) return '’';
  if (code === 0x93) return '“';
  if (code === 0x94) return '”';
  if (code === 0x96) return '–';
  if (code === 0x97) return '—';
  return String.fromCharCode(code);
}

/** Pull readable lines out of a simple text appearance stream (Tj / TJ / Td). */
function extractAppearanceText(bytes: Uint8Array): string {
  let source = '';
  for (const byte of bytes) source += String.fromCharCode(byte);
  const lines: string[] = [];
  let current = '';
  let operands: (string | number | string[])[] = [];
  let textY = 0;
  let i = 0;

  const flush = () => {
    const line = current.replace(/[ \t]+/g, ' ').trim();
    if (line) lines.push(line);
    current = '';
  };
  const readLiteral = (): string => {
    i += 1;
    let depth = 1;
    let out = '';
    while (i < source.length && depth > 0) {
      const ch = source[i];
      if (ch === '\\') {
        i += 1;
        const next = source[i] ?? '';
        const simple: Record<string, string> = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', '(': '(', ')': ')', '\\': '\\' };
        if (next in simple) {
          out += simple[next];
          i += 1;
        } else if (/[0-7]/.test(next)) {
          let oct = '';
          while (oct.length < 3 && /[0-7]/.test(source[i] ?? '')) {
            oct += source[i];
            i += 1;
          }
          out += appearanceChar(parseInt(oct, 8));
        } else if (next === '\r' || next === '\n') {
          i += next === '\r' && source[i + 1] === '\n' ? 2 : 1;
        } else {
          out += next;
          i += 1;
        }
        continue;
      }
      if (ch === '(') depth += 1;
      if (ch === ')') {
        depth -= 1;
        if (depth === 0) {
          i += 1;
          break;
        }
      }
      out += ch;
      i += 1;
    }
    return out;
  };
  const readHex = (): string => {
    i += 1;
    let hex = '';
    while (i < source.length && source[i] !== '>') {
      hex += source[i];
      i += 1;
    }
    i += 1;
    hex = hex.replace(/[^0-9A-Fa-f]/g, '');
    let out = '';
    for (let j = 0; j + 1 < hex.length; j += 2) out += appearanceChar(parseInt(hex.slice(j, j + 2), 16));
    return out;
  };

  while (i < source.length) {
    const ch = source[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (ch === '%') {
      while (i < source.length && source[i] !== '\n' && source[i] !== '\r') i += 1;
      continue;
    }
    if (ch === '(') {
      operands.push(readLiteral());
      continue;
    }
    if (ch === '<' && source[i + 1] !== '<') {
      operands.push(readHex());
      continue;
    }
    if (ch === '[') {
      i += 1;
      const array: string[] = [];
      while (i < source.length && source[i] !== ']') {
        if (source[i] === '(') array.push(readLiteral());
        else if (source[i] === '<') array.push(readHex());
        else i += 1;
      }
      i += 1;
      operands.push(array);
      continue;
    }
    const number = source.slice(i).match(/^[+-]?(?:\d+\.?\d*|\.\d+)/);
    if (number) {
      operands.push(Number(number[0]));
      i += number[0].length;
      continue;
    }
    if (ch === '/') {
      i += 1;
      while (i < source.length && !/[\s/[\]<>()]/.test(source[i])) i += 1;
      continue;
    }
    const operator = source.slice(i).match(/^[A-Za-z*'"]+/)?.[0] ?? '';
    if (!operator) {
      i += 1;
      continue;
    }
    i += operator.length;
    const lastString = () => [...operands].reverse().find((value): value is string => typeof value === 'string') ?? '';
    if (operator === 'BT') {
      textY = 0;
    } else if (operator === 'Td' || operator === 'TD') {
      const dy = Number(operands[operands.length - 1] ?? 0);
      if (Math.abs(dy) > 0.01) flush();
      textY += dy;
    } else if (operator === 'Tm') {
      const f = Number(operands[operands.length - 1] ?? 0);
      if (Math.abs(f - textY) > 0.01) flush();
      textY = f;
    } else if (operator === 'T*') {
      flush();
    } else if (operator === 'Tj') {
      current += lastString();
    } else if (operator === 'TJ') {
      const array = operands[operands.length - 1];
      if (Array.isArray(array)) current += array.join('');
    } else if (operator === "'" || operator === '"') {
      flush();
      current += lastString();
    } else if (operator === 'ET') {
      flush();
    }
    operands = [];
  }
  flush();
  return lines.join('\n');
}

function annotationAppearanceText(annot: PDFDict): string {
  const appearance = annot.get(PDFName.of('AP'));
  if (!(appearance instanceof PDFDict)) return '';
  const normal = appearance.lookup(PDFName.of('N'));
  if (normal instanceof PDFRawStream) return extractAppearanceText(normal.contents);
  return '';
}

/**
 * Some exported forms (for example D&D Beyond sheets) keep widget annotations
 * on the pages without an /AcroForm dictionary. Read those widgets directly.
 */
function readWidgetFields(pdf: PDFDocument): AcroField[] {
  const fields: AcroField[] = [];
  for (const page of pdf.getPages()) {
    const annots = page.node.lookup(PDFName.of('Annots'));
    if (!(annots instanceof PDFArray)) continue;
    for (let i = 0; i < annots.size(); i += 1) {
      const annot = annots.lookup(i);
      if (!(annot instanceof PDFDict)) continue;
      if (annot.get(PDFName.of('Subtype'))?.toString() !== '/Widget') continue;
      const name = decodePdfString(annot.get(PDFName.of('T'))).trim();
      if (!name) continue;
      let value = decodePdfString(annot.get(PDFName.of('V')));
      // Long D&D Beyond values can have damaged UTF-16 bytes in /V. The
      // appearance stream still holds clean, readable text.
      if (!value.trim() || /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(value)) {
        const readable = annotationAppearanceText(annot);
        if (readable.trim()) value = readable;
      }
      fields.push({ name, value });
    }
  }
  return fields;
}

function readAcroFields(form: ReturnType<PDFDocument['getForm']>): AcroField[] {
  const fields: AcroField[] = [];
  for (const field of form.getFields()) {
    const name = field.getName();
    try {
      const kind = field.constructor.name;
      if (kind === 'PDFCheckBox') {
        const box = field as unknown as { isChecked: () => boolean };
        fields.push({ name, value: box.isChecked() ? 'true' : 'false', checked: box.isChecked() });
      } else if (kind === 'PDFDropdown' || kind === 'PDFOptionList') {
        const list = field as unknown as { getSelected: () => string[] };
        fields.push({ name, value: list.getSelected().join(', ') });
      } else if (kind === 'PDFRadioGroup') {
        const radio = field as unknown as { getSelected: () => string | undefined };
        fields.push({ name, value: radio.getSelected() ?? '' });
      } else if (typeof (field as unknown as { getText?: () => string }).getText === 'function') {
        fields.push({ name, value: (field as unknown as { getText: () => string }).getText() ?? '' });
      }
    } catch {
      // One unreadable field should not stop the rest of the import.
    }
  }
  return fields;
}

/** Read text together with page, x, and y position. Layout-based exports need the positions. */
async function extractPositionedText(proxy: Awaited<ReturnType<typeof getDocumentProxy>>): Promise<PositionedText[]> {
  const tokens: PositionedText[] = [];
  for (let pageNumber = 1; pageNumber <= proxy.numPages; pageNumber += 1) {
    const page = await proxy.getPage(pageNumber);
    const viewport = page.getViewport({ scale: 1 });
    const content = await page.getTextContent();
    for (const item of content.items) {
      if (!('str' in item)) continue;
      const text = String(item.str).replace(/\s+/g, ' ').trim();
      if (!text) continue;
      tokens.push({
        page: pageNumber,
        x: item.transform[4],
        y: viewport.height - item.transform[5],
        text,
        width: item.width,
        height: Math.abs(item.transform[3]) || item.height || 10,
      });
    }
  }
  return tokens;
}

/**
 * Parse a PDF buffer. Interactive AcroForm fields win; if none are filled,
 * fall back to raw text extraction for flattened sheets.
 */
export async function parsePdfBytes(bytes: Uint8Array, library: SpellLibraryEntry[] = []): Promise<ImportResult> {
  if (bytes.byteLength === 0) throw new Error('The PDF file is empty.');
  if (bytes.byteLength > MAX_PDF_BYTES) throw new Error('PDF is larger than 10 MB.');

  let pdf: PDFDocument;
  try {
    pdf = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
  } catch {
    throw new Error('Could not read this PDF. It may be damaged or password-protected.');
  }

  let fields: AcroField[] = [];
  try {
    fields = [...readWidgetFields(pdf), ...readAcroFields(pdf.getForm())];
  } catch {
    fields = [];
  }
  // The same widget can show up in both the page annotations and the form.
  const unique = new Map<string, AcroField>();
  for (const field of fields) unique.set(field.name.trim().toLowerCase(), field);
  fields = [...unique.values()];

  const filled = fields.filter((f) => f.value.trim() !== '');
  if (filled.length > 0) {
    // Keep blank widgets too: empty proficiency checkboxes mean "not proficient".
    return withLibrarySpells(mapAcroFields(fields), library);
  }

  let text = '';
  let proxy: Awaited<ReturnType<typeof getDocumentProxy>> | null = null;
  try {
    proxy = await getDocumentProxy(bytes);
    // Keep per-page text and its line breaks. `mergePages: true` collapses all
    // whitespace (including newlines), which hides section headings from the
    // line-based parser below.
    const extracted = await extractText(proxy);
    text = extracted.text.join('\n');
  } catch {
    text = '';
  }

  if (!text.trim()) {
    throw new Error('No AcroForm fields or readable text were found. This looks like a scanned or image-only PDF. Try an interactive sheet, or enter the character manually.');
  }

  if (/dicecloud\.com\/character\//i.test(text) && proxy) {
    return withLibrarySpells(mapDiceCloudLayout(await extractPositionedText(proxy), text), library);
  }

  if (/WEAPONS\s*&\s*DAMAGE\s*CANTRIPS/i.test(text) && /COMBAT REFERENCE/i.test(text)) {
    return withLibrarySpells(mapRoll20Text(text), library);
  }

  if (/Shard\s+Tabletop/i.test(text) && /WEAPONS,\s*ARMOR\s*&\s*TOOLS/i.test(text)) {
    if (proxy && /(?:^|\n)\s*action\s+range\s+hit\/dc\s+effect\s+notes/i.test(text)) {
      return withLibrarySpells(mapShardLayout(await extractPositionedText(proxy), text), library);
    }
    return withLibrarySpells(mapShardText(text), library);
  }

  return withLibrarySpells(mapPdfText(text), library);
}
