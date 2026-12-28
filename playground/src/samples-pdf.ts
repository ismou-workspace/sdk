/** A two-page A4 PDF written here, so the catalogue needs no file. */
function pdf(pages: string[][]): Uint8Array {
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${4 + i * 2} 0 R`).join(' ')}] >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  pages.forEach(([title, ...lines], index) => {
    const text = [
      `BT /F1 28 Tf 56 760 Td (${title}) Tj ET`,
      ...lines.map((line, row) => `BT /F1 14 Tf 56 ${712 - row * 24} Td (${line}) Tj ET`),
    ].join('\n');
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + index * 2} 0 R >>`,
      `<< /Length ${text.length} >>\nstream\n${text}\nendstream`,
    );
  });
  let file = '%PDF-1.4\n';
  const offsets = objects.map((body, index) => {
    const at = file.length;
    file += `${index + 1} 0 obj\n${body}\nendobj\n`;
    return at;
  });
  const table = file.length;
  file += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  file += offsets.map((at) => `${String(at).padStart(10, '0')} 00000 n \n`).join('');
  file += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${table}\n%%EOF`;
  return new TextEncoder().encode(file);
}

export const LEASE = pdf([
  [
    'Tenancy agreement',
    'The parties agree to the following terms.',
    'Three rooms, a cellar and half the garden.',
  ],
  ['Term', 'Three years, renewable.', 'Deposit: 300 euros.'],
]);
