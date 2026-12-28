import { PDFDocument } from 'pdf-lib';
import { extractText, getDocumentProxy } from 'unpdf';
import { mapAcroFields, mapPdfText, type AcroField } from './pdf';
import type { ImportResult } from './types';

export const MAX_PDF_BYTES = 10 * 1024 * 1024;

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

/**
 * Parse a PDF buffer. Interactive AcroForm fields win; if none are filled,
 * fall back to raw text extraction for flattened sheets.
 */
export async function parsePdfBytes(bytes: Uint8Array): Promise<ImportResult> {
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
    fields = readAcroFields(pdf.getForm());
  } catch {
    fields = [];
  }

  const filled = fields.filter((f) => f.value.trim() !== '');
  if (filled.length > 0) {
    return mapAcroFields(filled);
  }

  let text = '';
  try {
    const proxy = await getDocumentProxy(bytes);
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

  return mapPdfText(text);
}
