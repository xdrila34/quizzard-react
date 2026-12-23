import { CSV_CONSTANTS, parseCSV } from './csvParser';
import type { FlashcardItem, OptionKey, ParsedCsvRow, QuizOption, QuizQuestion } from './types';

export function sanitizeText(value: unknown): string {
  return String(value ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim();
}

function getField(fields: string[], index: number | undefined): string {
  if (typeof index !== 'number' || index < 0 || index >= fields.length) {
    return '';
  }
  return sanitizeText(fields[index]);
}

function inspectHeaders(rawHeaders: string[]): { columnMap: Record<string, number>; errors: string[] } {
  const errors: string[] = [];
  const columnMap: Record<string, number> = {};

  if (rawHeaders.length > CSV_CONSTANTS.MAX_COLUMNS) {
    errors.push(`Too many columns in CSV header (maximum ${CSV_CONSTANTS.MAX_COLUMNS}).`);
    return { columnMap, errors };
  }

  for (let i = 0; i < rawHeaders.length; i += 1) {
    const normalized = sanitizeText(rawHeaders[i]).toLowerCase();
    if (!normalized) {
      errors.push(`Header column ${i + 1} is empty.`);
      continue;
    }
    if (normalized.length > CSV_CONSTANTS.MAX_HEADER_LENGTH) {
      errors.push(`Header column ${i + 1} exceeds ${CSV_CONSTANTS.MAX_HEADER_LENGTH} characters.`);
      continue;
    }
    if (Object.prototype.hasOwnProperty.call(columnMap, normalized)) {
      errors.push(`Duplicate header found: "${normalized}".`);
      continue;
    }
    columnMap[normalized] = i;
  }

  return { columnMap, errors };
}

export function validateQuizRows(rows: ParsedCsvRow[]): {
  valid: boolean;
  questions: QuizQuestion[];
  errors: string[];
} {
  if (!rows || rows.length === 0) {
    return {
      valid: false,
      questions: [],
      errors: ['The CSV file is empty and contains no headers or questions.'],
    };
  }

  const headerAnalysis = inspectHeaders(rows[0].fields);
  const errors = [...headerAnalysis.errors];
  const colMap = headerAnalysis.columnMap;

  const missing = CSV_CONSTANTS.REQUIRED_HEADERS.filter(
    (req) => !Object.prototype.hasOwnProperty.call(colMap, req)
  );
  if (missing.length > 0) {
    errors.push(`Missing required header(s): ${missing.join(', ')}.`);
  }
  if (errors.length > 0) {
    return { valid: false, questions: [], errors };
  }

  const dataRows = rows.slice(1);
  if (dataRows.length < CSV_CONSTANTS.MIN_QUESTIONS) {
    return {
      valid: false,
      questions: [],
      errors: ['Your CSV contains headers, but no question rows were found. Add at least 1 question.'],
    };
  }
  if (dataRows.length > CSV_CONSTANTS.MAX_QUESTIONS) {
    return {
      valid: false,
      questions: [],
      errors: [
        `Too many questions: your file has ${dataRows.length} questions. Maximum allowed is ${CSV_CONSTANTS.MAX_QUESTIONS}.`,
      ],
    };
  }

  const expectedCols = rows[0].fields.length;
  const questions: QuizQuestion[] = [];

  for (let i = 0; i < dataRows.length; i += 1) {
    const { lineNumber: rowNum, fields } = dataRows[i];
    if (fields.length !== expectedCols) {
      errors.push(
        `Row ${rowNum}: expected ${expectedCols} columns, found ${fields.length}. (Check for unquoted commas.)`
      );
      continue;
    }

    const questionText = getField(fields, colMap.question);
    const optionA = getField(fields, colMap.option_a);
    const optionB = getField(fields, colMap.option_b);
    const optionC = getField(fields, colMap.option_c);
    const optionD = getField(fields, colMap.option_d);
    const correctRaw = getField(fields, colMap.correct_answer);
    const explanation = getField(fields, colMap.explanation);

    let rowError = false;
    if (!questionText) {
      errors.push(`Row ${rowNum}: question cannot be empty.`);
      rowError = true;
    }
    if (!optionA) {
      errors.push(`Row ${rowNum}: option_a is required.`);
      rowError = true;
    }
    if (!optionB) {
      errors.push(`Row ${rowNum}: option_b is required.`);
      rowError = true;
    }
    if (optionD && !optionC) {
      errors.push(`Row ${rowNum}: option_c must be filled when option_d is provided.`);
      rowError = true;
    }

    const correctLetter = correctRaw.toUpperCase() as OptionKey;
    if (!CSV_CONSTANTS.OPTION_KEYS.includes(correctLetter)) {
      errors.push(`Row ${rowNum}: correct_answer must be one of A, B, C, D.`);
      rowError = true;
    } else {
      const lookup: Record<OptionKey, string> = {
        A: optionA,
        B: optionB,
        C: optionC,
        D: optionD,
      };
      if (!lookup[correctLetter]) {
        errors.push(
          `Row ${rowNum}: correct_answer is "${correctLetter}", but ${CSV_CONSTANTS.OPTION_COLUMNS[correctLetter]} is empty.`
        );
        rowError = true;
      }
    }

    if (!rowError) {
      const options: QuizOption[] = [
        { key: 'A', text: optionA },
        { key: 'B', text: optionB },
      ];
      if (optionC) options.push({ key: 'C', text: optionC });
      if (optionD) options.push({ key: 'D', text: optionD });

      questions.push({
        id: i + 1,
        rowNumber: rowNum,
        question: questionText,
        options,
        correctAnswer: correctLetter,
        explanation,
      });
    }
  }

  return {
    valid: errors.length === 0,
    questions: errors.length === 0 ? questions : [],
    errors,
  };
}

export function validateFlashcardRows(rows: ParsedCsvRow[]): {
  valid: boolean;
  cards: FlashcardItem[];
  sourceFormat: 'flashcard' | 'quiz' | null;
  errors: string[];
} {
  if (!rows || rows.length === 0) {
    return {
      valid: false,
      cards: [],
      sourceFormat: null,
      errors: ['The CSV file is empty and contains no headers or flashcards.'],
    };
  }

  const headerAnalysis = inspectHeaders(rows[0].fields);
  if (headerAnalysis.errors.length > 0) {
    return { valid: false, cards: [], sourceFormat: null, errors: headerAnalysis.errors };
  }

  const colMap = headerAnalysis.columnMap;
  const hasFlashcards =
    Object.prototype.hasOwnProperty.call(colMap, 'front') &&
    Object.prototype.hasOwnProperty.call(colMap, 'back');
  const hasQuiz =
    Object.prototype.hasOwnProperty.call(colMap, 'question') &&
    Object.prototype.hasOwnProperty.call(colMap, 'option_a') &&
    Object.prototype.hasOwnProperty.call(colMap, 'option_b') &&
    Object.prototype.hasOwnProperty.call(colMap, 'correct_answer');

  if (hasFlashcards) {
    const errors: string[] = [];
    const dataRows = rows.slice(1);
    if (dataRows.length < CSV_CONSTANTS.MIN_QUESTIONS) {
      return {
        valid: false,
        cards: [],
        sourceFormat: 'flashcard',
        errors: ['Your CSV contains headers, but no flashcard rows were found.'],
      };
    }
    if (dataRows.length > CSV_CONSTANTS.MAX_QUESTIONS) {
      return {
        valid: false,
        cards: [],
        sourceFormat: 'flashcard',
        errors: [
          `Too many flashcards: your file has ${dataRows.length} cards. Maximum allowed is ${CSV_CONSTANTS.MAX_QUESTIONS}.`,
        ],
      };
    }

    const expectedCols = rows[0].fields.length;
    const cards: FlashcardItem[] = [];
    for (let i = 0; i < dataRows.length; i += 1) {
      const { lineNumber: rowNum, fields } = dataRows[i];
      if (fields.length !== expectedCols) {
        errors.push(`Row ${rowNum}: expected ${expectedCols} columns, found ${fields.length}.`);
        continue;
      }
      const front = getField(fields, colMap.front);
      const back = getField(fields, colMap.back);
      const hint = Object.prototype.hasOwnProperty.call(colMap, 'hint')
        ? getField(fields, colMap.hint)
        : '';
      if (!front) {
        errors.push(`Row ${rowNum}: front cannot be empty.`);
        continue;
      }
      if (!back) {
        errors.push(`Row ${rowNum}: back cannot be empty.`);
        continue;
      }
      cards.push({ id: i + 1, rowNumber: rowNum, front, back, hint, explanation: '' });
    }

    return {
      valid: errors.length === 0,
      cards: errors.length === 0 ? cards : [],
      sourceFormat: 'flashcard',
      errors,
    };
  }

  if (hasQuiz) {
    const quizRes = validateQuizRows(rows);
    if (!quizRes.valid) {
      return { valid: false, cards: [], sourceFormat: 'quiz', errors: quizRes.errors };
    }
    const cards: FlashcardItem[] = quizRes.questions.map((q) => {
      const ans = q.options.find((opt) => opt.key === q.correctAnswer)?.text ?? '';
      return {
        id: q.id,
        rowNumber: q.rowNumber,
        front: q.question,
        back: ans,
        hint: '',
        explanation: q.explanation,
      };
    });
    return { valid: true, cards, sourceFormat: 'quiz', errors: [] };
  }

  return {
    valid: false,
    cards: [],
    sourceFormat: null,
    errors: [
      'Unrecognized CSV headers. Use Flashcard headers (front, back, hint) or Quiz headers (question, option_a, option_b, option_c, option_d, correct_answer, explanation).',
    ],
  };
}

export function parseAndValidateQuizCsv(rawCsv: string): {
  valid: boolean;
  questions: QuizQuestion[];
  errors: string[];
} {
  const parsed = parseCSV(rawCsv);
  if (parsed.error) {
    return { valid: false, questions: [], errors: [parsed.error] };
  }
  return validateQuizRows(parsed.rows);
}

export function parseAndValidateFlashcardsCsv(rawCsv: string): {
  valid: boolean;
  cards: FlashcardItem[];
  sourceFormat: 'flashcard' | 'quiz' | null;
  errors: string[];
} {
  const parsed = parseCSV(rawCsv);
  if (parsed.error) {
    return { valid: false, cards: [], sourceFormat: null, errors: [parsed.error] };
  }
  return validateFlashcardRows(parsed.rows);
}

export function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
