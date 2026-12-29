/**
 * Print / PDF export helpers. The sheet prints with native @media print rules,
 * so the browser's "Save as PDF" keeps text sharp and adds no bundle weight.
 */

/** File-name friendly title: "Aria Stormwind" becomes "Aria-Stormwind-Character-Sheet". */
export function characterPdfTitle(name: string): string {
  const slug = name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${slug || 'Character'}-Character-Sheet`;
}

/**
 * Set a clean document title, open the print dialog, and restore the title
 * when the dialog closes (afterprint, or focus as a fallback).
 */
export function exportCharacterPdf(name: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const previous = document.title;
  const restore = () => {
    if (document.title !== previous) document.title = previous;
    window.removeEventListener('afterprint', restore);
    window.removeEventListener('focus', restore);
  };
  document.title = characterPdfTitle(name);
  window.addEventListener('afterprint', restore);
  window.addEventListener('focus', restore);
  window.print();
}
