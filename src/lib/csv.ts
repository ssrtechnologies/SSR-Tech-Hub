/** Downloads rows as a spreadsheet file that Excel and Google Sheets can open. */
export function downloadCsv(fileName: string, header: string[], rows: (string | number)[][]): void {
  const cell = (value: string | number) => {
    let text = String(value);
    // A leading = + - or @ would run as a formula in Excel, and visitors can type anything.
    if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return `"${text.replaceAll('"', '""')}"`;
  };
  const body = [header, ...rows].map((row) => row.map(cell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([`\uFEFF${body}`], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}
