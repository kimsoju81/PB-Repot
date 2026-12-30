import {
  AlignmentType,
  BorderStyle,
  convertMillimetersToTwip,
  Document,
  HeightRule,
  Packer,
  PageBreak,
  PageOrientation,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from 'docx';
import {
  AppSettings,
  DiaryRenderLine,
  PolimaRenderLine,
  SavedFormalItem,
  SavedPoliceItem,
  SavedPolimaItem,
  SavedStationDiaryItem,
} from '../types';
import { getLinesFromText } from '../utils/textUtils';

export const DOCX_MIME =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

export interface DocxPreparedResult {
  filename: string;
  blob: Blob;
  base64: string;
  serverDownloadUrl: string | null;
  blobUrl: string;
  methodUsed: 'native-bridge' | 'http-relay' | 'blob-download' | 'web-share';
}

interface AndroidBridgeWindow extends Window {
  Android?: {
    downloadBase64?: (base64: string, filename: string, mimeType: string) => void;
    downloadFile?: (url: string, filename: string) => void;
    saveFile?: (base64: string, filename: string, mimeType: string) => void;
  };
  AndroidInterface?: {
    downloadBase64?: (base64: string, filename: string, mimeType: string) => void;
    saveFile?: (base64: string, filename: string, mimeType: string) => void;
  };
  ReactNativeWebView?: {
    postMessage?: (msg: string) => void;
  };
  flutter_inappwebview?: {
    callHandler?: (handlerName: string, ...args: unknown[]) => Promise<unknown>;
  };
  webkit?: {
    messageHandlers?: {
      downloadHandler?: { postMessage: (msg: unknown) => void };
    };
  };
}

function sanitizeFileSegment(raw: string): string {
  return (raw || 'Dokumen')
    .replace(/[^a-zA-Z0-9._\-\s]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 60);
}

const SOLID_BLACK_BORDER = {
  style: BorderStyle.SINGLE,
  size: 6,
  color: '000000',
};

const ALL_SOLID_BORDERS = {
  top: SOLID_BLACK_BORDER,
  bottom: SOLID_BLACK_BORDER,
  left: SOLID_BLACK_BORDER,
  right: SOLID_BLACK_BORDER,
};

const NO_BORDER = {
  style: BorderStyle.NONE,
  size: 0,
  color: 'FFFFFF',
};

const ALL_NO_BORDERS = {
  top: NO_BORDER,
  bottom: NO_BORDER,
  left: NO_BORDER,
  right: NO_BORDER,
};

const CELL_MARGINS = {
  top: 60,
  bottom: 60,
  left: 100,
  right: 100,
};

function makeParagraphsFromMultiline(
  text: string,
  options?: {
    size?: number;
    bold?: boolean;
    color?: string;
    alignment?: (typeof AlignmentType)[keyof typeof AlignmentType];
    spacingAfter?: number;
  }
): Paragraph[] {
  const lines = (text || '-').split(/\r?\n/);
  return lines.map(
    (line, idx) =>
      new Paragraph({
        alignment: options?.alignment ?? AlignmentType.LEFT,
        spacing: {
          after: idx === lines.length - 1 ? (options?.spacingAfter ?? 120) : 60,
          line: 276,
        },
        children: [
          new TextRun({
            text: line || ' ',
            font: 'Arial',
            size: options?.size ?? 20, // 10pt
            bold: options?.bold ?? false,
            color: options?.color ?? '000000',
          }),
        ],
      })
  );
}

function buildPolimaPagesForDocx(
  item: SavedPolimaItem
): { pageNum: number; displayRows: PolimaRenderLine[] }[] {
  if (item.displayRows && item.displayRows.length > 0) {
    return [{ pageNum: item.pageNumber, displayRows: item.displayRows }];
  }

  const allTableRows: PolimaRenderLine[] = [];
  item.rows.forEach((row, rIdx) => {
    const lines = getLinesFromText(row.catatan || '', 'bold 13px Arial', 330);
    allTableRows.push({
      rowKey: `${row.id}-line-0`,
      bill: (row.bill || rIdx + 1).toString(),
      masa: row.masa || '-',
      catatanLine: lines[0] || '',
      isContinuation: false,
    });
    for (let i = 1; i < lines.length; i++) {
      allTableRows.push({
        rowKey: `${row.id}-line-${i}`,
        bill: '',
        masa: '',
        catatanLine: lines[i],
        isContinuation: true,
      });
    }
  });

  const ROWS_PER_PAGE = 9;
  const total = Math.max(1, Math.ceil(allTableRows.length / ROWS_PER_PAGE));
  const pages: { pageNum: number; displayRows: PolimaRenderLine[] }[] = [];
  for (let p = 0; p < total; p++) {
    const pageRows: PolimaRenderLine[] = [];
    for (let i = 0; i < ROWS_PER_PAGE; i++) {
      const existing = allTableRows[p * ROWS_PER_PAGE + i];
      pageRows.push(
        existing || {
          rowKey: `empty-${p}-${i}`,
          bill: '',
          masa: '',
          catatanLine: '',
          isContinuation: false,
        }
      );
    }
    pages.push({ pageNum: total === 1 ? item.pageNumber : p + 1, displayRows: pageRows });
  }
  return pages;
}

function buildDiaryPagesForDocx(
  item: SavedStationDiaryItem
): { pageNum: number; displayRows: DiaryRenderLine[] }[] {
  if (item.displayRows && item.displayRows.length > 0) {
    return [{ pageNum: item.pageNumber, displayRows: item.displayRows }];
  }

  const allLedgerRows: DiaryRenderLine[] = [];
  item.rows.forEach((row, rowIdx) => {
    const words = (row.catatan || '').split(' ');
    const lines: string[] = [];
    let currentLine = '';
    for (const word of words) {
      if (currentLine.length + word.length + 1 <= 55) {
        currentLine = currentLine ? `${currentLine} ${word}` : word;
      } else {
        if (currentLine) lines.push(currentLine);
        currentLine = word;
      }
    }
    if (currentLine) lines.push(currentLine);

    allLedgerRows.push({
      key: `${row.id}-line-0`,
      noSiri: row.noSiri || (rowIdx + 1).toString(),
      tarikhMasa: row.tarikhMasa,
      namaNo: row.namaNo,
      noBuku: row.noBuku,
      tajuk: row.tajuk,
      catatanLine: lines[0] || '',
      isContinuation: false,
    });
    for (let i = 1; i < lines.length; i++) {
      allLedgerRows.push({
        key: `${row.id}-line-${i}`,
        noSiri: '',
        tarikhMasa: '',
        namaNo: '',
        noBuku: '',
        tajuk: '',
        catatanLine: lines[i],
        isContinuation: true,
      });
    }
  });

  const ROWS_PER_PAGE = 11;
  const pages: { pageNum: number; displayRows: DiaryRenderLine[] }[] = [];
  if (allLedgerRows.length === 0) {
    pages.push({
      pageNum: item.pageNumber,
      displayRows: Array.from({ length: ROWS_PER_PAGE }, (_, idx) => ({
        key: `empty-${idx}`,
        noSiri: '',
        tarikhMasa: '',
        namaNo: '',
        noBuku: '',
        tajuk: '',
        catatanLine: '',
        isContinuation: false,
      })),
    });
    return pages;
  }

  for (let i = 0; i < allLedgerRows.length; i += ROWS_PER_PAGE) {
    const chunk = allLedgerRows.slice(i, i + ROWS_PER_PAGE);
    while (chunk.length < ROWS_PER_PAGE) {
      chunk.push({
        key: `pad-${i}-${chunk.length}`,
        noSiri: '',
        tarikhMasa: '',
        namaNo: '',
        noBuku: '',
        tajuk: '',
        catatanLine: '',
        isContinuation: false,
      });
    }
    pages.push({
      pageNum:
        allLedgerRows.length <= ROWS_PER_PAGE
          ? item.pageNumber
          : Math.floor(i / ROWS_PER_PAGE) + 1,
      displayRows: chunk,
    });
  }
  return pages;
}

/**
 * 1. Generate DOCX for Buku Poket Polima (A6 Landscape)
 */
export function buildPolimaDocxDocument(
  item: SavedPolimaItem,
  settings: AppSettings
): { doc: Document; filename: string } {
  const pages = buildPolimaPagesForDocx(item);
  const children: (Paragraph | Table)[] = [];

  pages.forEach((page, pIdx) => {
    if (pIdx > 0) {
      children.push(new Paragraph({ children: [new PageBreak()] }));
    }

    children.push(
      new Paragraph({
        spacing: { after: 80 },
        children: [
          new TextRun({
            text: `BUKU POKET POLIMA · POLIS BANTUAN${settings.agencyName ? ` ${settings.agencyName.toUpperCase()}` : ''} · TARIKH: ${item.tarikh}`,
            font: 'Arial',
            size: 16,
            bold: true,
            color: '333333',
          }),
        ],
      })
    );

    const headerRow = new TableRow({
      tableHeader: true,
      height: { value: 360, rule: HeightRule.ATLEAST },
      children: [
        new TableCell({
          width: { size: 12, type: WidthType.PERCENTAGE },
          borders: ALL_SOLID_BORDERS,
          margins: CELL_MARGINS,
          verticalAlign: VerticalAlign.CENTER,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [new TextRun({ text: 'Bil.', font: 'Arial', size: 18, bold: true })],
            }),
          ],
        }),
        new TableCell({
          width: { size: 20, type: WidthType.PERCENTAGE },
          borders: ALL_SOLID_BORDERS,
          margins: CELL_MARGINS,
          verticalAlign: VerticalAlign.CENTER,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [new TextRun({ text: 'Masa', font: 'Arial', size: 18, bold: true })],
            }),
          ],
        }),
        new TableCell({
          width: { size: 68, type: WidthType.PERCENTAGE },
          borders: ALL_SOLID_BORDERS,
          margins: CELL_MARGINS,
          verticalAlign: VerticalAlign.CENTER,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [new TextRun({ text: 'Catatan', font: 'Arial', size: 18, bold: true })],
            }),
          ],
        }),
      ],
    });

    const bodyRows = page.displayRows.map(
      (row) =>
        new TableRow({
          height: { value: 360, rule: HeightRule.ATLEAST },
          children: [
            new TableCell({
              width: { size: 12, type: WidthType.PERCENTAGE },
              borders: ALL_SOLID_BORDERS,
              margins: CELL_MARGINS,
              verticalAlign: VerticalAlign.CENTER,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [new TextRun({ text: row.bill || '', font: 'Arial', size: 18, bold: true })],
                }),
              ],
            }),
            new TableCell({
              width: { size: 20, type: WidthType.PERCENTAGE },
              borders: ALL_SOLID_BORDERS,
              margins: CELL_MARGINS,
              verticalAlign: VerticalAlign.CENTER,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: row.masa || '',
                      font: 'Arial',
                      size: 18,
                      bold: true,
                      color: '800000',
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 68, type: WidthType.PERCENTAGE },
              borders: ALL_SOLID_BORDERS,
              margins: CELL_MARGINS,
              verticalAlign: VerticalAlign.CENTER,
              children: [
                new Paragraph({
                  indent: row.isContinuation ? { left: 180 } : undefined,
                  children: [
                    new TextRun({
                      text: row.catatanLine || '',
                      font: 'Arial',
                      size: 18,
                      bold: true,
                    }),
                  ],
                }),
              ],
            }),
          ],
        })
    );

    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [headerRow, ...bodyRows],
      })
    );

    // Footer row: CEPAT DAN BETUL + Page Number
    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 20, type: WidthType.PERCENTAGE },
                borders: ALL_NO_BORDERS,
                children: [new Paragraph({ text: '' })],
              }),
              new TableCell({
                width: { size: 60, type: WidthType.PERCENTAGE },
                borders: ALL_NO_BORDERS,
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: { before: 100 },
                    children: [
                      new TextRun({
                        text: 'CEPAT DAN BETUL',
                        font: 'Arial',
                        size: 20,
                        bold: true,
                      }),
                    ],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 20, type: WidthType.PERCENTAGE },
                borders: ALL_NO_BORDERS,
                children: [
                  new Paragraph({
                    alignment: AlignmentType.RIGHT,
                    spacing: { before: 100 },
                    children: [
                      new TextRun({
                        text: String(page.pageNum),
                        font: 'Arial',
                        size: 20,
                        bold: true,
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      })
    );
  });

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              width: convertMillimetersToTwip(148),
              height: convertMillimetersToTwip(105),
              orientation: PageOrientation.LANDSCAPE,
            },
            margin: {
              top: convertMillimetersToTwip(6),
              bottom: convertMillimetersToTwip(6),
              left: convertMillimetersToTwip(7),
              right: convertMillimetersToTwip(7),
            },
          },
        },
        children,
      },
    ],
  });

  const safeDate = sanitizeFileSegment(item.tarikh || 'Tarikh');
  return {
    doc,
    filename: `Buku_Poket_Polima_MS${item.pageNumber}_${safeDate}.docx`,
  };
}

/**
 * 2. Generate DOCX for Laporan Formal (A4 Portrait)
 */
export function buildFormalDocxDocument(
  item: SavedFormalItem,
  settings: AppSettings
): { doc: Document; filename: string } {
  const d = item.data;
  const agencyFull = (settings.agencyFullName || '').trim();
  const children: (Paragraph | Table)[] = [];

  if (d.manualReportContent) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 180 },
        children: [
          new TextRun({
            text: agencyFull ? `POLIS BANTUAN ${agencyFull.toUpperCase()}` : 'POLIS BANTUAN',
            font: 'Arial',
            size: 24,
            bold: true,
            color: '001B3A',
          }),
        ],
      })
    );
    children.push(
      ...makeParagraphsFromMultiline(d.manualReportContent, {
        size: 21,
        spacingAfter: 120,
      })
    );
  } else {
    // Official Header Table
    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 68, type: WidthType.PERCENTAGE },
                borders: {
                  top: NO_BORDER,
                  left: NO_BORDER,
                  right: NO_BORDER,
                  bottom: { style: BorderStyle.SINGLE, size: 12, color: '000000' },
                },
                margins: { bottom: 120, top: 40, left: 0, right: 80 },
                children: [
                  new Paragraph({
                    children: [
                      new TextRun({
                        text: (d.tajuk || 'LAPORAN AWAL KESELAMATAN').toUpperCase(),
                        font: 'Arial',
                        size: 26,
                        bold: true,
                      }),
                    ],
                  }),
                  new Paragraph({
                    spacing: { before: 60 },
                    children: [
                      new TextRun({
                        text: `Tarikh: ${d.tarikh || '-'}  |  Masa: ${d.masa || '-'}`,
                        font: 'Arial',
                        size: 19,
                        color: '444444',
                      }),
                    ],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 32, type: WidthType.PERCENTAGE },
                borders: {
                  top: NO_BORDER,
                  left: NO_BORDER,
                  right: NO_BORDER,
                  bottom: { style: BorderStyle.SINGLE, size: 12, color: '000000' },
                },
                margins: { bottom: 120, top: 40, left: 80, right: 0 },
                children: [
                  new Paragraph({
                    alignment: AlignmentType.RIGHT,
                    children: [
                      new TextRun({
                        text: 'Pegawai Bertugas:',
                        font: 'Arial',
                        size: 19,
                        bold: true,
                      }),
                    ],
                  }),
                  new Paragraph({
                    alignment: AlignmentType.RIGHT,
                    spacing: { before: 40 },
                    children: [
                      new TextRun({
                        text: d.namaPembantuKeselamatan || '-',
                        font: 'Arial',
                        size: 19,
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      })
    );

    children.push(new Paragraph({ spacing: { after: 120 }, text: '' }));

    // Maklumat Ringkas (shaded box)
    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 100, type: WidthType.PERCENTAGE },
                shading: { type: ShadingType.SOLID, fill: 'F5F6F8', color: 'F5F6F8' },
                borders: {
                  top: { style: BorderStyle.SINGLE, size: 4, color: 'CCCCCC' },
                  bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CCCCCC' },
                  left: { style: BorderStyle.SINGLE, size: 4, color: 'CCCCCC' },
                  right: { style: BorderStyle.SINGLE, size: 4, color: 'CCCCCC' },
                },
                margins: { top: 100, bottom: 100, left: 140, right: 140 },
                children: [
                  new Paragraph({
                    spacing: { after: 60 },
                    children: [
                      new TextRun({
                        text: 'MAKLUMAT RINGKAS:',
                        font: 'Arial',
                        size: 20,
                        bold: true,
                        color: '001B3A',
                      }),
                    ],
                  }),
                  ...makeParagraphsFromMultiline(d.maklumatRingkas || '-', {
                    size: 20,
                    spacingAfter: 40,
                  }),
                ],
              }),
            ],
          }),
        ],
      })
    );

    const addSection = (heading: string, content: string, shaded = false) => {
      children.push(
        new Paragraph({
          spacing: { before: 180, after: 60 },
          children: [
            new TextRun({
              text: heading.toUpperCase(),
              font: 'Arial',
              size: 20,
              bold: true,
              color: '001B3A',
            }),
          ],
        })
      );
      if (shaded) {
        children.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 100, type: WidthType.PERCENTAGE },
                    shading: { type: ShadingType.SOLID, fill: 'F5F6F8', color: 'F5F6F8' },
                    borders: {
                      top: { style: BorderStyle.SINGLE, size: 4, color: 'CCCCCC' },
                      bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CCCCCC' },
                      left: { style: BorderStyle.SINGLE, size: 4, color: 'CCCCCC' },
                      right: { style: BorderStyle.SINGLE, size: 4, color: 'CCCCCC' },
                    },
                    margins: { top: 80, bottom: 80, left: 120, right: 120 },
                    children: makeParagraphsFromMultiline(content, {
                      size: 20,
                      spacingAfter: 40,
                    }),
                  }),
                ],
              }),
            ],
          })
        );
      } else {
        children.push(
          ...makeParagraphsFromMultiline(content, {
            size: 20,
            alignment: AlignmentType.JUSTIFIED,
            spacingAfter: 100,
          })
        );
      }
    };

    addSection('Latar Belakang / Butiran Kejadian:', d.latarBelakang || d.butiranMentah || '-');
    if (d.pihakTerlibat) {
      addSection('Butiran Pihak Terlibat:', d.pihakTerlibat, true);
    }
    addSection('Tindakan Awal:', d.tindakanAwal || '-');
    addSection('Status / Tindakan Susulan:', d.statusSusulan || '-');
    addSection('Penutup:', d.penutup || '-');

    // Footer Sign-off
    children.push(new Paragraph({ spacing: { before: 280 }, text: '' }));
    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 55, type: WidthType.PERCENTAGE },
                borders: {
                  top: { style: BorderStyle.SINGLE, size: 6, color: '999999' },
                  bottom: NO_BORDER,
                  left: NO_BORDER,
                  right: NO_BORDER,
                },
                margins: { top: 120, bottom: 40, left: 0, right: 80 },
                children: [
                  new Paragraph({
                    children: [
                      new TextRun({
                        text: '"BERKHIDMAT UNTUK NEGARA"',
                        font: 'Arial',
                        size: 20,
                        bold: true,
                      }),
                    ],
                  }),
                  new Paragraph({
                    spacing: { before: 40 },
                    children: [
                      new TextRun({
                        text: `Polis Bantuan ${agencyFull}`,
                        font: 'Arial',
                        size: 18,
                        color: '555555',
                      }),
                    ],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 45, type: WidthType.PERCENTAGE },
                borders: {
                  top: { style: BorderStyle.SINGLE, size: 6, color: '999999' },
                  bottom: NO_BORDER,
                  left: NO_BORDER,
                  right: NO_BORDER,
                },
                margins: { top: 120, bottom: 40, left: 80, right: 0 },
                children: [
                  new Paragraph({
                    alignment: AlignmentType.RIGHT,
                    children: [
                      new TextRun({
                        text: `(${(d.namaPelapor || '-').toUpperCase()})`,
                        font: 'Arial',
                        size: 20,
                        bold: true,
                      }),
                    ],
                  }),
                  new Paragraph({
                    alignment: AlignmentType.RIGHT,
                    spacing: { before: 40 },
                    children: [
                      new TextRun({
                        text: `${d.pangkat || ''} ${d.noPersonel || ''}`.trim() || '-',
                        font: 'Arial',
                        size: 18,
                        color: '444444',
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      })
    );
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              width: convertMillimetersToTwip(210),
              height: convertMillimetersToTwip(297),
              orientation: PageOrientation.PORTRAIT,
            },
            margin: {
              top: convertMillimetersToTwip(18),
              bottom: convertMillimetersToTwip(18),
              left: convertMillimetersToTwip(18),
              right: convertMillimetersToTwip(18),
            },
          },
        },
        children,
      },
    ],
  });

  const safeTitle = sanitizeFileSegment(d.tajuk || d.jenisKes || 'Laporan_Formal');
  const safeDate = sanitizeFileSegment(item.tarikh || '');
  return {
    doc,
    filename: `Laporan_Formal_${safeTitle}_${safeDate}.docx`,
  };
}

/**
 * 3. Generate DOCX for Repot Polis Bantuan (A4 Portrait)
 */
export function buildPoliceDocxDocument(
  item: SavedPoliceItem,
  _settings: AppSettings
): { doc: Document; filename: string } {
  const d = item.data;

  const makeKeyValRow = (label: string, value: string, boldVal = false) =>
    new TableRow({
      children: [
        new TableCell({
          width: { size: 26, type: WidthType.PERCENTAGE },
          borders: ALL_NO_BORDERS,
          margins: { top: 25, bottom: 25, left: 0, right: 40 },
          children: [
            new Paragraph({
              children: [new TextRun({ text: label, font: 'Arial', size: 20, bold: true })],
            }),
          ],
        }),
        new TableCell({
          width: { size: 4, type: WidthType.PERCENTAGE },
          borders: ALL_NO_BORDERS,
          margins: { top: 25, bottom: 25, left: 0, right: 0 },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [new TextRun({ text: ':', font: 'Arial', size: 20, bold: true })],
            }),
          ],
        }),
        new TableCell({
          width: { size: 70, type: WidthType.PERCENTAGE },
          borders: ALL_NO_BORDERS,
          margins: { top: 25, bottom: 25, left: 40, right: 0 },
          children: [
            new Paragraph({
              children: [
                new TextRun({
                  text: value || '---',
                  font: 'Arial',
                  size: 20,
                  bold: boldVal,
                }),
              ],
            }),
          ],
        }),
      ],
    });

  const children: (Paragraph | Table)[] = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 40 },
      children: [
        new TextRun({
          text: 'POLIS DIRAJA MALAYSIA',
          font: 'Arial',
          size: 26,
          bold: true,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 240 },
      children: [
        new TextRun({
          text: 'REPOT POLIS BANTUAN',
          font: 'Arial',
          size: 23,
          bold: true,
        }),
      ],
    }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        makeKeyValRow('Balai', d.balai),
        makeKeyValRow('Daerah', d.daerah),
        makeKeyValRow('Kontinjen', d.kontinjen),
        makeKeyValRow('No Repot', d.noRepot, true),
        makeKeyValRow('Tarikh', d.tarikh),
        makeKeyValRow('Waktu', d.waktu),
        makeKeyValRow('Bahasa Diterima', d.bahasaDiterima),
      ],
    }),
    new Paragraph({
      spacing: { before: 220, after: 80 },
      children: [
        new TextRun({
          text: 'Butir-butir Penerima Repot',
          font: 'Arial',
          size: 21,
          bold: true,
        }),
      ],
    }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        makeKeyValRow('Nama', d.penerimaNama),
        makeKeyValRow('No Personel', d.penerimaNoPersonel),
        makeKeyValRow('Pangkat', d.penerimaPangkat),
      ],
    }),
    new Paragraph({
      spacing: { before: 220, after: 80 },
      children: [
        new TextRun({
          text: 'Butir-butir Pengadu',
          font: 'Arial',
          size: 21,
          bold: true,
        }),
      ],
    }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        makeKeyValRow('Nama', d.pengaduNama, true),
        makeKeyValRow('No. K/P (Baru)', d.pengaduNoKp),
        makeKeyValRow('Jantina', d.pengaduJantina),
        makeKeyValRow('Umur', d.pengaduUmur),
        makeKeyValRow('Pekerjaan', d.pengaduPekerjaan),
        makeKeyValRow('Alamat Tinggal', d.pengaduAlamatTinggal),
        makeKeyValRow('No Tel (Bimbit)', d.pengaduNoTelBimbit, true),
        makeKeyValRow('Emel', d.pengaduEmel),
      ],
    }),
    new Paragraph({
      spacing: { before: 260, after: 100 },
      children: [
        new TextRun({
          text: 'Pengadu Menyatakan :-',
          font: 'Arial',
          size: 21,
          bold: true,
        }),
      ],
    }),
    ...makeParagraphsFromMultiline(d.keterangan || '-', {
      size: 20,
      alignment: AlignmentType.JUSTIFIED,
      spacingAfter: 120,
    }),
    new Paragraph({
      spacing: { before: 400 },
      border: {
        top: { style: BorderStyle.SINGLE, size: 6, color: '999999' },
      },
      children: [
        new TextRun({
          text: 'Nota : Repot Polis ini adalah hasil janaan komputer. Tandatangan tidak diperlukan.',
          font: 'Arial',
          size: 18,
          bold: true,
        }),
      ],
    }),
  ];

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              width: convertMillimetersToTwip(210),
              height: convertMillimetersToTwip(297),
              orientation: PageOrientation.PORTRAIT,
            },
            margin: {
              top: convertMillimetersToTwip(18),
              bottom: convertMillimetersToTwip(18),
              left: convertMillimetersToTwip(18),
              right: convertMillimetersToTwip(18),
            },
          },
        },
        children,
      },
    ],
  });

  const safeNo = sanitizeFileSegment(item.noRepot || d.noRepot || 'Repot');
  return {
    doc,
    filename: `Repot_Polis_Bantuan_${safeNo}.docx`,
  };
}

/**
 * 4. Generate DOCX for Buku Station Diary (POL. 40, A4 Landscape)
 */
export function buildStationDiaryDocxDocument(
  item: SavedStationDiaryItem,
  _settings: AppSettings
): { doc: Document; filename: string } {
  const pages = buildDiaryPagesForDocx(item);
  const children: (Paragraph | Table)[] = [];

  pages.forEach((page, pIdx) => {
    if (pIdx > 0) {
      children.push(new Paragraph({ children: [new PageBreak()] }));
    }

    // Header banner table
    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 60, type: WidthType.PERCENTAGE },
                borders: ALL_NO_BORDERS,
                children: [
                  new Paragraph({
                    children: [
                      new TextRun({
                        text: 'PERHARIAN BALAI',
                        font: 'Arial',
                        size: 26,
                        bold: true,
                      }),
                    ],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 40, type: WidthType.PERCENTAGE },
                borders: ALL_NO_BORDERS,
                children: [
                  new Paragraph({
                    alignment: AlignmentType.RIGHT,
                    children: [
                      new TextRun({
                        text: 'PTKPN BHG. A 115',
                        font: 'Arial',
                        size: 19,
                        bold: true,
                      }),
                    ],
                  }),
                  new Paragraph({
                    alignment: AlignmentType.RIGHT,
                    children: [
                      new TextRun({
                        text: `(POL. 40) · Muka Surat #${page.pageNum}`,
                        font: 'Arial',
                        size: 19,
                        bold: true,
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      })
    );

    children.push(new Paragraph({ spacing: { after: 80 }, text: '' }));

    const headerCells: { text: string; width: number; align: (typeof AlignmentType)[keyof typeof AlignmentType] }[] = [
      { text: 'No. Siri', width: 6, align: AlignmentType.CENTER },
      { text: 'Tarikh & masa', width: 10, align: AlignmentType.CENTER },
      { text: 'Nama & No.', width: 11, align: AlignmentType.CENTER },
      { text: 'No. Buku Ruj', width: 11, align: AlignmentType.CENTER },
      { text: 'Tajuk', width: 14, align: AlignmentType.CENTER },
      { text: 'Cttn ringkas berkenaan dgn aktiviti atau kejadian', width: 48, align: AlignmentType.LEFT },
    ];

    const headerRow = new TableRow({
      tableHeader: true,
      height: { value: 420, rule: HeightRule.ATLEAST },
      children: headerCells.map(
        (col) =>
          new TableCell({
            width: { size: col.width, type: WidthType.PERCENTAGE },
            borders: ALL_SOLID_BORDERS,
            margins: CELL_MARGINS,
            verticalAlign: VerticalAlign.CENTER,
            children: [
              new Paragraph({
                alignment: col.align,
                children: [
                  new TextRun({
                    text: col.text,
                    font: 'Arial',
                    size: 18,
                    bold: true,
                  }),
                ],
              }),
            ],
          })
      ),
    });

    const bodyRows = page.displayRows.map(
      (row) =>
        new TableRow({
          height: { value: 520, rule: HeightRule.ATLEAST },
          children: [
            new TableCell({
              width: { size: 6, type: WidthType.PERCENTAGE },
              borders: ALL_SOLID_BORDERS,
              margins: CELL_MARGINS,
              verticalAlign: VerticalAlign.TOP,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [new TextRun({ text: row.noSiri || '', font: 'Arial', size: 18, bold: true })],
                }),
              ],
            }),
            new TableCell({
              width: { size: 10, type: WidthType.PERCENTAGE },
              borders: ALL_SOLID_BORDERS,
              margins: CELL_MARGINS,
              verticalAlign: VerticalAlign.TOP,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: row.tarikhMasa || '',
                      font: 'Arial',
                      size: 18,
                      bold: true,
                      color: '800000',
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 11, type: WidthType.PERCENTAGE },
              borders: ALL_SOLID_BORDERS,
              margins: CELL_MARGINS,
              verticalAlign: VerticalAlign.TOP,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [new TextRun({ text: row.namaNo || '', font: 'Arial', size: 18 })],
                }),
              ],
            }),
            new TableCell({
              width: { size: 11, type: WidthType.PERCENTAGE },
              borders: ALL_SOLID_BORDERS,
              margins: CELL_MARGINS,
              verticalAlign: VerticalAlign.TOP,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [new TextRun({ text: row.noBuku || '', font: 'Arial', size: 18 })],
                }),
              ],
            }),
            new TableCell({
              width: { size: 14, type: WidthType.PERCENTAGE },
              borders: ALL_SOLID_BORDERS,
              margins: CELL_MARGINS,
              verticalAlign: VerticalAlign.TOP,
              children: [
                new Paragraph({
                  alignment: AlignmentType.LEFT,
                  children: [new TextRun({ text: row.tajuk || '', font: 'Arial', size: 18, bold: true })],
                }),
              ],
            }),
            new TableCell({
              width: { size: 48, type: WidthType.PERCENTAGE },
              borders: ALL_SOLID_BORDERS,
              margins: CELL_MARGINS,
              verticalAlign: VerticalAlign.TOP,
              children: [
                new Paragraph({
                  alignment: AlignmentType.LEFT,
                  indent: row.isContinuation ? { left: 220 } : undefined,
                  children: [
                    new TextRun({
                      text: row.catatanLine || '',
                      font: 'Arial',
                      size: 18,
                      bold: true,
                    }),
                  ],
                }),
              ],
            }),
          ],
        })
    );

    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [headerRow, ...bodyRows],
      })
    );
  });

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              width: convertMillimetersToTwip(297),
              height: convertMillimetersToTwip(210),
              orientation: PageOrientation.LANDSCAPE,
            },
            margin: {
              top: convertMillimetersToTwip(10),
              bottom: convertMillimetersToTwip(10),
              left: convertMillimetersToTwip(10),
              right: convertMillimetersToTwip(10),
            },
          },
        },
        children,
      },
    ],
  });

  const safeDate = sanitizeFileSegment(item.tarikh || 'Tarikh');
  return {
    doc,
    filename: `Station_Diary_POL40_MS${item.pageNumber}_${safeDate}.docx`,
  };
}

/**
 * Detects Android WebView / APK wrapper / in-app browser environments where blob: downloads often fail.
 */
export function isWebViewOrApkEnvironment(): boolean {
  if (typeof navigator === 'undefined' || typeof window === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const win = window as AndroidBridgeWindow;
  const hasNativeBridge = Boolean(
    win.Android ||
      win.AndroidInterface ||
      win.ReactNativeWebView ||
      win.flutter_inappwebview ||
      (window as unknown as Record<string, unknown>).Capacitor ||
      (window as unknown as Record<string, unknown>).cordova
  );
  const isAndroidWV = /; wv\)/i.test(ua) || (/Android/i.test(ua) && /Version\/\d+\.\d+/i.test(ua));
  const isIOSWebView =
    /(iPhone|iPod|iPad).*AppleWebKit(?!.*Safari)/i.test(ua);
  return hasNativeBridge || isAndroidWV || isIOSWebView;
}

/**
 * Check if native Web Share API supports sharing .docx files (Android Chrome, iOS Safari, TWA/PWA/APK)
 */
export function canShareDocxFiles(): boolean {
  if (typeof navigator === 'undefined' || typeof File === 'undefined') return false;
  if (typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') {
    return false;
  }
  try {
    const testFile = new File(['test'], 'test.docx', { type: DOCX_MIME });
    return navigator.canShare({ files: [testFile] });
  } catch {
    return false;
  }
}

export async function shareDocxBlob(blob: Blob, filename: string): Promise<boolean> {
  if (!canShareDocxFiles()) return false;
  try {
    const file = new File([blob], filename, { type: DOCX_MIME });
    await navigator.share({
      title: filename,
      text: `Dokumen rasmi PBreport (${filename})`,
      files: [file],
    });
    return true;
  } catch (err) {
    // User cancelled or share failed
    console.warn('Web Share dibatalkan atau gagal:', err);
    return false;
  }
}

/**
 * Universal DOCX downloader supporting:
 * 1. Android WebView / APK JS bridges (if present)
 * 2. Server HTTP Content-Disposition: attachment relay (/api/export-docx) -> works natively in Android APK WebView DownloadManager, iOS Safari, Chrome, Edge, Firefox, Samsung Internet, and iframes
 * 3. Offline Blob URL + <a download> fallback
 * 4. Optional Web Share API fallback
 */
export async function exportAndDownloadDocx(
  doc: Document,
  filename: string
): Promise<DocxPreparedResult> {
  const rawBlob = await Packer.toBlob(doc);
  const blob = new Blob([rawBlob], { type: DOCX_MIME });
  const base64 = await Packer.toBase64String(doc);
  const blobUrl = URL.createObjectURL(blob);
  const win = window as AndroidBridgeWindow;

  // 1. Check custom Android APK JS bridges first
  try {
    if (win.Android?.downloadBase64) {
      win.Android.downloadBase64(base64, filename, DOCX_MIME);
      return { filename, blob, base64, serverDownloadUrl: null, blobUrl, methodUsed: 'native-bridge' };
    }
    if (win.Android?.saveFile) {
      win.Android.saveFile(base64, filename, DOCX_MIME);
      return { filename, blob, base64, serverDownloadUrl: null, blobUrl, methodUsed: 'native-bridge' };
    }
    if (win.AndroidInterface?.downloadBase64) {
      win.AndroidInterface.downloadBase64(base64, filename, DOCX_MIME);
      return { filename, blob, base64, serverDownloadUrl: null, blobUrl, methodUsed: 'native-bridge' };
    }
    if (win.AndroidInterface?.saveFile) {
      win.AndroidInterface.saveFile(base64, filename, DOCX_MIME);
      return { filename, blob, base64, serverDownloadUrl: null, blobUrl, methodUsed: 'native-bridge' };
    }
    if (win.flutter_inappwebview?.callHandler) {
      await win.flutter_inappwebview.callHandler('downloadFile', {
        filename,
        mimeType: DOCX_MIME,
        base64,
      });
      return { filename, blob, base64, serverDownloadUrl: null, blobUrl, methodUsed: 'native-bridge' };
    }
  } catch (bridgeErr) {
    console.warn('Native bridge fallback ke HTTP relay:', bridgeErr);
  }

  // 2. Try Server HTTP Download Relay (100% compatible with Android WebView APK DownloadManager, iOS, and all desktop/mobile browsers)
  let serverDownloadUrl: string | null = null;
  if (typeof navigator === 'undefined' || navigator.onLine !== false) {
    try {
      const resp = await fetch('/api/export-docx', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename, base64 }),
      });
      if (resp.ok) {
        const json = (await resp.json()) as { downloadUrl?: string };
        if (json?.downloadUrl) {
          serverDownloadUrl = new URL(json.downloadUrl, window.location.origin).toString();
        }
      }
    } catch {
      // Offline or relay unavailable - fall back seamlessly to Blob download
      serverDownloadUrl = null;
    }
  }

  const isWebView = isWebViewOrApkEnvironment();

  if (serverDownloadUrl) {
    if (win.Android?.downloadFile) {
      win.Android.downloadFile(serverDownloadUrl, filename);
      return { filename, blob, base64, serverDownloadUrl, blobUrl, methodUsed: 'native-bridge' };
    }

    if (isWebView) {
      // In Android WebView / APK wrappers, navigating a real HTTP URL with Content-Disposition: attachment
      // triggers DownloadListener / Android DownloadManager directly without unloading the SPA.
      window.location.assign(serverDownloadUrl);
    } else {
      const link = document.createElement('a');
      link.href = serverDownloadUrl;
      link.download = filename;
      link.rel = 'noopener noreferrer';
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      setTimeout(() => {
        if (link.parentNode) link.parentNode.removeChild(link);
      }, 1000);
    }

    return {
      filename,
      blob,
      base64,
      serverDownloadUrl,
      blobUrl,
      methodUsed: 'http-relay',
    };
  }

  // 3. Offline fallback: Web Share API on WebView/mobile if blob download may fail, else standard Blob <a download>
  if (isWebView && canShareDocxFiles()) {
    const shared = await shareDocxBlob(blob, filename);
    if (shared) {
      return { filename, blob, base64, serverDownloadUrl: null, blobUrl, methodUsed: 'web-share' };
    }
  }

  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  link.rel = 'noopener noreferrer';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  setTimeout(() => {
    if (link.parentNode) link.parentNode.removeChild(link);
  }, 1000);

  return {
    filename,
    blob,
    base64,
    serverDownloadUrl: null,
    blobUrl,
    methodUsed: 'blob-download',
  };
}
