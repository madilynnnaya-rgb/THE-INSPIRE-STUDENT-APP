function escapePdfText(input: string): string {
  return input
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

export function buildPdfDocument(params: {
  title: string;
  subtitle: string;
  lines: string[];
  footer: string;
}): Buffer {
  const safeLines = params.lines.slice(0, 36);
  const ops: string[] = [];
  ops.push('BT');
  ops.push('/F1 16 Tf');
  ops.push('48 756 Td');
  ops.push(`(${escapePdfText(params.title)}) Tj`);
  ops.push('/F1 10 Tf');
  ops.push('0 -20 Td');
  ops.push(`(${escapePdfText(params.subtitle)}) Tj`);
  ops.push('0 -18 Td');
  ops.push(`(--------------------------------------------------------------------------) Tj`);

  for (const line of safeLines) {
    ops.push('0 -16 Td');
    ops.push(`(${escapePdfText(line)}) Tj`);
  }

  ops.push('0 -24 Td');
  ops.push('/F1 9 Tf');
  ops.push(`(${escapePdfText(params.footer)}) Tj`);
  ops.push('ET');

  const streamContent = ops.join('\n');
  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    `5 0 obj\n<< /Length ${Buffer.byteLength(streamContent, 'utf8')} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }
  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, 'utf8');
}
