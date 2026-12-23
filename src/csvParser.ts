import type { ParsedCsvRow } from './types';

export const CSV_CONSTANTS = {
  MAX_QUESTIONS: 50,
  MIN_QUESTIONS: 1,
  MAX_CSV_BYTES: 250_000,
  MAX_FILENAME_LENGTH: 140,
  MAX_HEADER_LENGTH: 64,
  MAX_COLUMNS: 16,
  MAX_ROWS_RAW: 250,
  MAX_FIELD_RAW_LEN: 5000,
  MAX_QUESTION_LEN: 1000,
  MAX_OPTION_LEN: 500,
  MAX_EXPLANATION_LEN: 1500,
  MAX_FRONT_LEN: 1000,
  MAX_BACK_LEN: 1500,
  MAX_HINT_LEN: 1500,
  REQUIRED_HEADERS: [
    'question',
    'option_a',
    'option_b',
    'option_c',
    'option_d',
    'correct_answer',
    'explanation',
  ] as const,
  OPTION_KEYS: ['A', 'B', 'C', 'D'] as const,
  OPTION_COLUMNS: {
    A: 'option_a',
    B: 'option_b',
    C: 'option_c',
    D: 'option_d',
  } as const,
};

function getUtf8ByteLength(str: string): number {
  let bytes = 0;
  for (let i = 0; i < str.length; i += 1) {
    const code = str.charCodeAt(i);
    if (code < 0x80) bytes += 1;
    else if (code < 0x800) bytes += 2;
    else if (code >= 0xd800 && code <= 0xdbff) {
      i += 1;
      bytes += 4;
    } else bytes += 3;
  }
  return bytes;
}

function peekNextNonWhitespace(text: string, startIndex: number): string {
  for (let j = startIndex + 1; j < text.length; j += 1) {
    const c = text.charAt(j);
    if (c !== ' ' && c !== '\t') {
      return c;
    }
  }
  return '';
}

function pushRowIfNonEmpty(rows: ParsedCsvRow[], fields: string[], lineNumber: number): void {
  if (fields.length === 1 && fields[0].trim() === '') {
    return;
  }
  rows.push({ lineNumber, fields });
}

export function parseCSV(rawText: string): { rows: ParsedCsvRow[]; error: string | null } {
  const maxBytes = CSV_CONSTANTS.MAX_CSV_BYTES;
  const maxColumns = CSV_CONSTANTS.MAX_COLUMNS;
  const maxRowsRaw = CSV_CONSTANTS.MAX_ROWS_RAW;
  const maxFieldRawLen = CSV_CONSTANTS.MAX_FIELD_RAW_LEN;

  if (typeof rawText !== 'string') {
    return { rows: [], error: 'File content could not be read as text.' };
  }
  if (getUtf8ByteLength(rawText) > maxBytes) {
    return { rows: [], error: 'CSV content is too large. Maximum supported size is 250 KB.' };
  }
  if (rawText.indexOf('\u0000') !== -1) {
    return { rows: [], error: 'Malformed CSV: null bytes are not allowed.' };
  }

  let text = rawText.charCodeAt(0) === 0xfeff ? rawText.slice(1) : rawText;
  if (text.indexOf('\uFFFD') !== -1) {
    return {
      rows: [],
      error: 'Encoding issue detected: please save your CSV file using UTF-8 encoding.',
    };
  }

  text = text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  text = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  const rows: ParsedCsvRow[] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;
  let justClosedQuote = false;
  let fieldStarted = false;
  let currentLine = 1;
  let rowStartLine = 1;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text.charAt(i);

    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < text.length && text.charAt(i + 1) === '"') {
          currentField += '"';
          i += 1;
        } else {
          inQuotes = false;
          justClosedQuote = true;
        }
      } else {
        if (ch === '\n') {
          currentLine += 1;
        }
        currentField += ch;
      }
    } else if (justClosedQuote) {
      if (ch === ',') {
        currentRow.push(currentField);
        if (currentRow.length > maxColumns) {
          return {
            rows: [],
            error: `Malformed CSV on line ${rowStartLine}: too many columns (max ${maxColumns}).`,
          };
        }
        currentField = '';
        justClosedQuote = false;
        fieldStarted = false;
      } else if (ch === '\n') {
        currentRow.push(currentField);
        if (currentRow.length > maxColumns) {
          return {
            rows: [],
            error: `Malformed CSV on line ${rowStartLine}: too many columns (max ${maxColumns}).`,
          };
        }
        pushRowIfNonEmpty(rows, currentRow, rowStartLine);
        if (rows.length > maxRowsRaw) {
          return {
            rows: [],
            error: `CSV file contains too many rows (maximum ${maxRowsRaw} rows allowed).`,
          };
        }
        currentRow = [];
        currentField = '';
        justClosedQuote = false;
        fieldStarted = false;
        currentLine += 1;
        rowStartLine = currentLine;
      } else if (ch === ' ' || ch === '\t') {
        continue;
      } else {
        return {
          rows: [],
          error: `Malformed CSV on line ${currentLine}: unexpected character after closing quotation mark.`,
        };
      }
    } else if (!fieldStarted && ch === '"') {
      inQuotes = true;
      fieldStarted = true;
    } else if (ch === ',') {
      currentRow.push(currentField);
      if (currentRow.length > maxColumns) {
        return {
          rows: [],
          error: `Malformed CSV on line ${rowStartLine}: too many columns (max ${maxColumns}).`,
        };
      }
      currentField = '';
      fieldStarted = false;
    } else if (ch === '\n') {
      currentRow.push(currentField);
      if (currentRow.length > maxColumns) {
        return {
          rows: [],
          error: `Malformed CSV on line ${rowStartLine}: too many columns (max ${maxColumns}).`,
        };
      }
      pushRowIfNonEmpty(rows, currentRow, rowStartLine);
      if (rows.length > maxRowsRaw) {
        return {
          rows: [],
          error: `CSV file contains too many rows (maximum ${maxRowsRaw} rows allowed).`,
        };
      }
      currentRow = [];
      currentField = '';
      fieldStarted = false;
      currentLine += 1;
      rowStartLine = currentLine;
    } else {
      if (!fieldStarted && (ch === ' ' || ch === '\t')) {
        if (peekNextNonWhitespace(text, i) === '"') {
          continue;
        }
      }
      fieldStarted = true;
      currentField += ch;
    }

    if (currentField.length > maxFieldRawLen) {
      return {
        rows: [],
        error: `Malformed or oversized cell near line ${rowStartLine} (exceeds ${maxFieldRawLen} characters).`,
      };
    }
  }

  if (inQuotes) {
    return {
      rows: [],
      error: `Malformed CSV near line ${rowStartLine}: unclosed quotation mark.`,
    };
  }

  if (fieldStarted || currentRow.length > 0 || currentField.length > 0) {
    currentRow.push(currentField);
    if (currentRow.length > maxColumns) {
      return {
        rows: [],
        error: `Malformed CSV on line ${rowStartLine}: too many columns (max ${maxColumns}).`,
      };
    }
    pushRowIfNonEmpty(rows, currentRow, rowStartLine);
    if (rows.length > maxRowsRaw) {
      return {
        rows: [],
        error: `CSV file contains too many rows (maximum ${maxRowsRaw} rows allowed).`,
      };
    }
  }

  return { rows, error: null };
}
