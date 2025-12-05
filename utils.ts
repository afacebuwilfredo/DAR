/**
 * Utility functions for the DAR Excel Uploader
 */

import { RowData } from './Index';

/**
 * Extract spreadsheet ID from a Google Sheets URL or return the ID as-is
 */
export const extractSpreadsheetId = (input: string): string => {
  const urlMatch = input.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (urlMatch) {
    return urlMatch[1];
  }
  return input.trim();
};

/**
 * Format a spreadsheet URL from an ID
 */
export const formatSpreadsheetUrl = (spreadsheetId: string): string => {
  return `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;
};

/**
 * Validate email or spreadsheet ID format
 */
export const isValidSpreadsheetId = (input: string): boolean => {
  // Google Sheets IDs are typically 40+ characters of alphanumeric, dashes, underscores
  return /^[a-zA-Z0-9-_]+$/.test(input) && input.length > 10;
};

/**
 * Find duplicate rows based on key columns
 */
export const findDuplicateRows = (rows: RowData[], keyColumns: string[]): { duplicates: number[]; unique: number[] } => {
  const seen = new Set<string>();
  const duplicates: number[] = [];
  const unique: number[] = [];

  rows.forEach((row, index) => {
    const key = keyColumns
      .map(col => row[col]?.toString() || '')
      .join('|');
    
    if (seen.has(key)) {
      duplicates.push(index);
    } else {
      seen.add(key);
      unique.push(index);
    }
  });

  return { duplicates, unique };
};

/**
 * Remove duplicate rows
 */
export const removeDuplicates = (rows: RowData[], keyColumns: string[]): RowData[] => {
  const { unique } = findDuplicateRows(rows, keyColumns);
  return rows.filter((_, index) => unique.includes(index));
};

/**
 * Batch array into chunks
 */
export const chunkArray = <T>(array: T[], chunkSize: number): T[][] => {
  const chunks: T[][] = [];
  for (let i = 0; i < array.length; i += chunkSize) {
    chunks.push(array.slice(i, i + chunkSize));
  }
  return chunks;
};

/**
 * Parse CSV content
 */
export const parseCSV = (content: string): string[][] => {
  const rows = content.trim().split('\n');
  return rows.map(row => {
    // Simple CSV parsing - handles quoted fields with commas
    const result: string[] = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < row.length; i++) {
      const char = row[i];
      const nextChar = row[i + 1];

      if (char === '"') {
        if (inQuotes && nextChar === '"') {
          current += '"';
          i++; // Skip next quote
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }

    result.push(current.trim());
    return result;
  });
};

/**
 * Format file size for display
 */
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
};

/**
 * Validate required columns exist
 */
export const validateRequiredColumns = (headers: string[], required: string[]): string | null => {
  const missing = required.filter(
    req => !headers.some(h => h.toLowerCase() === req.toLowerCase())
  );

  if (missing.length > 0) {
    return `Missing required columns: ${missing.join(', ')}`;
  }

  return null;
};

/**
 * Map column names between different schemas
 */
export const mapColumns = (
  sourceHeaders: string[],
  targetHeaders: string[]
): Record<string, string> => {
  const mapping: Record<string, string> = {};

  sourceHeaders.forEach(source => {
    const target = targetHeaders.find(
      t => t.toLowerCase() === source.toLowerCase()
    );
    if (target) {
      mapping[source] = target;
    }
  });

  return mapping;
};

/**
 * Create a row with mapped columns
 */
export const mapRowColumns = (
  row: RowData,
  columnMapping: Record<string, string>
): RowData => {
  const mappedRow: RowData = {};

  Object.entries(row).forEach(([source, value]) => {
    const target = columnMapping[source] || source;
    mappedRow[target] = value;
  });

  return mappedRow;
};

/**
 * Generate a timestamp-based batch ID
 */
export const generateBatchId = (): string => {
  return `batch_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

/**
 * Parse error message from API response
 */
export const parseErrorMessage = (error: any): string => {
  if (typeof error === 'string') return error;
  if (error?.message) return error.message;
  if (error?.error) return error.error;
  if (error?.details) return error.details;
  return 'An unknown error occurred';
};

/**
 * Check if a value is empty
 */
export const isEmpty = (value: any): boolean => {
  return (
    value === null ||
    value === undefined ||
    value === '' ||
    (Array.isArray(value) && value.length === 0) ||
    (typeof value === 'object' && Object.keys(value).length === 0)
  );
};

/**
 * Convert row object to array (preserving column order)
 */
export const rowToArray = (row: RowData, columns: string[]): any[] => {
  return columns.map(col => row[col] ?? '');
};

/**
 * Convert row array to object (with column headers)
 */
export const arrayToRow = (array: any[], columns: string[]): RowData => {
  const row: RowData = {};
  columns.forEach((col, index) => {
    row[col] = array[index] ?? '';
  });
  return row;
};
