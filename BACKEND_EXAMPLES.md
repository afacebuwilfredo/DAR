/**
 * EXAMPLE: Backend Supabase Functions for DAR Uploader
 * 
 * These are TypeScript examples showing how to implement the backend functions
 * called by the frontend application. Adapt these for your environment.
 * 
 * Deploy to: supabase/functions/
 */

// ============================================================================
// Function 1: validate_spreadsheet_2025_12_05_00_00
// ============================================================================

/**
 * LOCATION: supabase/functions/validate_spreadsheet_2025_12_05_00_00/index.ts
 * 
 * Validates spreadsheet access and retrieves available sheets
 */

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { GoogleAuth } from "https://esm.sh/google-auth-library@9.0.0";
import { google } from "https://esm.sh/googleapis@118.0.0";

const auth = new GoogleAuth({
  keyFile: "./service-account-key.json",
  scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
});

interface ValidateRequest {
  spreadsheetId: string;
  userId?: string;
}

interface ValidateResponse {
  success: boolean;
  sheets?: Array<{
    id: string;
    title: string;
    index: number;
  }>;
  spreadsheet?: {
    title: string;
    locale?: string;
  };
  error?: string;
}

serve(async (req: Request): Promise<Response> => {
  try {
    // Validate request method
    if (req.method !== "POST") {
      return new Response(
        JSON.stringify({ error: "Method not allowed" }),
        { status: 405 }
      );
    }

    // Parse request
    const body: ValidateRequest = await req.json();
    const { spreadsheetId, userId } = body;

    if (!spreadsheetId) {
      return new Response(
        JSON.stringify({ error: "spreadsheetId is required" }),
        { status: 400 }
      );
    }

    // Validate spreadsheet ID format
    if (!isValidSpreadsheetId(spreadsheetId)) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "Invalid spreadsheet ID format",
        }),
        { status: 400 }
      );
    }

    // Get authenticated client
    const sheets = google.sheets({ version: "v4", auth });

    // Fetch spreadsheet metadata
    const spreadsheetResponse = await sheets.spreadsheets.get({
      spreadsheetId,
      fields: "spreadsheetId,properties,sheets",
    });

    if (!spreadsheetResponse.data) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "Spreadsheet not found or access denied",
        }),
        { status: 404 }
      );
    }

    // Extract sheet information
    const sheets_list = spreadsheetResponse.data.sheets || [];
    const sheet_info = sheets_list.map((sheet: any, index: number) => ({
      id: sheet.properties?.sheetId || index,
      title: sheet.properties?.title || `Sheet ${index + 1}`,
      index,
    }));

    const response: ValidateResponse = {
      success: true,
      sheets: sheet_info,
      spreadsheet: {
        title: spreadsheetResponse.data.properties?.title || "Untitled",
        locale: spreadsheetResponse.data.properties?.locale,
      },
    };

    return new Response(JSON.stringify(response), {
      headers: { "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    console.error("Validation error:", error);

    const errorMessage = getErrorMessage(error);
    return new Response(
      JSON.stringify({
        success: false,
        error: errorMessage,
      }),
      {
        headers: { "Content-Type": "application/json" },
        status: 400,
      }
    );
  }
});

/**
 * Validate spreadsheet ID format
 */
function isValidSpreadsheetId(id: string): boolean {
  // Google Sheets IDs are typically 40+ alphanumeric, dash, underscore
  return /^[a-zA-Z0-9-_]+$/.test(id) && id.length > 10;
}

/**
 * Extract user-friendly error message
 */
function getErrorMessage(error: any): string {
  if (error.message?.includes("404")) {
    return "Spreadsheet not found. Please check the URL or ID.";
  }
  if (error.message?.includes("403")) {
    return "You do not have permission to access this spreadsheet.";
  }
  if (error.message?.includes("Unauthorized")) {
    return "Authentication failed. Please check your credentials.";
  }
  if (error.message) {
    return error.message;
  }
  return "Failed to validate spreadsheet";
}

// ============================================================================
// Function 2: upload_to_sheets_2025_12_05_00_00
// ============================================================================

/**
 * LOCATION: supabase/functions/upload_to_sheets_2025_12_05_00_00/index.ts
 * 
 * Uploads rows to a Google Sheet with duplicate handling
 */

interface UploadRequest {
  spreadsheetId: string;
  sheetName: string;
  rows: any[][];
  duplicateHandling: "append" | "skip-duplicates" | "overwrite";
  keyColumns?: string[];
  headers?: string[];
}

interface UploadResponse {
  success: boolean;
  summary: {
    totalRows: number;
    successfulRows: number;
    failedRows: number;
    skippedRows: number;
  };
  spreadsheetUrl?: string;
  failedRowDetails?: Array<{
    rowIndex: number;
    error: string;
  }>;
  error?: string;
}

serve(async (req: Request): Promise<Response> => {
  try {
    if (req.method !== "POST") {
      return new Response(
        JSON.stringify({ error: "Method not allowed" }),
        { status: 405 }
      );
    }

    const body: UploadRequest = await req.json();
    const {
      spreadsheetId,
      sheetName,
      rows,
      duplicateHandling,
      keyColumns,
      headers,
    } = body;

    // Validation
    if (!spreadsheetId || !sheetName || !rows || rows.length === 0) {
      return new Response(
        JSON.stringify({
          error: "Missing required fields: spreadsheetId, sheetName, rows",
        }),
        { status: 400 }
      );
    }

    // Get authenticated sheets client
    const sheets = google.sheets({ version: "v4", auth });

    // Fetch existing data for duplicate detection
    let existingRows: any[][] = [];
    if (
      duplicateHandling === "skip-duplicates" ||
      duplicateHandling === "overwrite"
    ) {
      const getResponse = await sheets.spreadsheets.values.get({
        spreadsheetId,
        range: `${sheetName}!A:Z`,
      });
      existingRows = getResponse.data.values || [];
    }

    // Process rows based on duplicate handling strategy
    const processedRows: any[][] = [];
    const failedRows: Array<{ index: number; error: string }> = [];
    let skippedRows = 0;

    for (let i = 0; i < rows.length; i++) {
      try {
        const row = rows[i];

        if (duplicateHandling === "append") {
          processedRows.push(row);
        } else if (duplicateHandling === "skip-duplicates") {
          if (!isDuplicate(row, existingRows, keyColumns)) {
            processedRows.push(row);
          } else {
            skippedRows++;
          }
        } else if (duplicateHandling === "overwrite") {
          // For overwrite, we'd need to implement update logic
          // For now, treating similar to append
          processedRows.push(row);
        }
      } catch (error) {
        failedRows.push({
          index: i,
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    }

    if (processedRows.length === 0) {
      return new Response(
        JSON.stringify({
          success: true,
          summary: {
            totalRows: rows.length,
            successfulRows: 0,
            failedRows: failedRows.length,
            skippedRows,
          },
          spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
        }),
        { status: 200 }
      );
    }

    // Append processed rows to sheet
    const appendResponse = await sheets.spreadsheets.values.append({
      spreadsheetId,
      range: `${sheetName}!A:Z`,
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: processedRows,
      },
    });

    const successfulRows = processedRows.length;

    const response: UploadResponse = {
      success: true,
      summary: {
        totalRows: rows.length,
        successfulRows,
        failedRows: failedRows.length,
        skippedRows,
      },
      spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
    };

    if (failedRows.length > 0) {
      response.failedRowDetails = failedRows;
    }

    return new Response(JSON.stringify(response), {
      headers: { "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    console.error("Upload error:", error);
    return new Response(
      JSON.stringify({
        success: false,
        error: getErrorMessage(error),
      }),
      {
        headers: { "Content-Type": "application/json" },
        status: 400,
      }
    );
  }
});

/**
 * Check if a row is a duplicate based on key columns
 */
function isDuplicate(
  row: any[],
  existingRows: any[][],
  keyColumns?: string[]
): boolean {
  if (!keyColumns || keyColumns.length === 0) {
    return false;
  }

  // Simple implementation: compare first N values (assuming key columns are first)
  // In production, you'd want to use actual column indices
  const keyValues = row.slice(0, keyColumns.length).join("|");

  for (const existingRow of existingRows) {
    const existingKeyValues = existingRow
      .slice(0, keyColumns.length)
      .join("|");
    if (keyValues === existingKeyValues) {
      return true;
    }
  }

  return false;
}

/**
 * Format error message for user
 */
function getErrorMessage(error: any): string {
  if (error.message?.includes("PERMISSION_DENIED")) {
    return "You do not have permission to write to this spreadsheet.";
  }
  if (error.message?.includes("INVALID_ARGUMENT")) {
    return "Invalid spreadsheet range or data format.";
  }
  if (error.message?.includes("NOT_FOUND")) {
    return "Sheet not found. Please check the sheet name.";
  }
  if (error.message) {
    return error.message;
  }
  return "Failed to upload data";
}

// ============================================================================
// ENVIRONMENT SETUP
// ============================================================================

/**
 * Required environment variables in .env.local:
 * 
 * GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account-key.json
 * GOOGLE_SHEETS_API_KEY=your-api-key (optional, for public sheets)
 * 
 * Service account key structure:
 * {
 *   "type": "service_account",
 *   "project_id": "...",
 *   "private_key_id": "...",
 *   "private_key": "...",
 *   "client_email": "...",
 *   "client_id": "...",
 *   "auth_uri": "https://accounts.google.com/o/oauth2/auth",
 *   "token_uri": "https://oauth2.googleapis.com/token"
 * }
 */

// ============================================================================
// DEPLOYMENT INSTRUCTIONS
// ============================================================================

/**
 * 1. Create service account in Google Cloud Console
 * 2. Download service account key JSON
 * 3. Save to supabase/functions/secrets/
 * 4. Deploy functions:
 *    supabase functions deploy validate_spreadsheet_2025_12_05_00_00
 *    supabase functions deploy upload_to_sheets_2025_12_05_00_00
 * 5. Test with curl:
 *    curl -X POST http://localhost:54321/functions/v1/validate_spreadsheet_2025_12_05_00_00 \
 *      -H "Content-Type: application/json" \
 *      -d '{"spreadsheetId":"SHEET_ID"}'
 */

// ============================================================================
// ALTERNATIVE: Using OAuth instead of Service Account
// ============================================================================

/**
 * For production with user accounts, implement OAuth flow:
 * 
 * 1. Store access tokens in Supabase Auth
 * 2. Refresh tokens as needed
 * 3. Pass token to Google Sheets API
 * 
 * Example:
 */

// const oauth2Client = new GoogleAuth({
//   clientId: Deno.env.get("GOOGLE_CLIENT_ID"),
//   clientSecret: Deno.env.get("GOOGLE_CLIENT_SECRET"),
// });

// const tokens = await getUserTokens(userId); // From Supabase
// oauth2Client.setCredentials(tokens);
// const sheets = google.sheets({ version: "v4", auth: oauth2Client });

// ============================================================================
// RATE LIMITING HELPER
// ============================================================================

/**
 * Implement rate limiting for batch uploads
 */

interface RateLimitConfig {
  maxRequestsPerMinute: number;
  batchSize: number;
  delayBetweenBatches: number; // milliseconds
}

async function uploadWithRateLimit(
  rows: any[][],
  config: RateLimitConfig = {
    maxRequestsPerMinute: 100,
    batchSize: 100,
    delayBetweenBatches: 500,
  }
) {
  const batches = chunkArray(rows, config.batchSize);
  const results = [];

  for (let i = 0; i < batches.length; i++) {
    // Rate limiting
    if (i > 0) {
      await new Promise((resolve) =>
        setTimeout(resolve, config.delayBetweenBatches)
      );
    }

    const batch = batches[i];
    // Upload batch...
    results.push(batch);
  }

  return results;
}

function chunkArray<T>(array: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
}

// ============================================================================
// LOGGING HELPER
// ============================================================================

/**
 * Log uploads for audit trail
 */

async function logUpload(
  supabase: any,
  spreadsheetId: string,
  userId: string,
  rowCount: number,
  status: "success" | "failed" | "partial"
) {
  await supabase.from("upload_logs").insert({
    spreadsheet_id: spreadsheetId,
    user_id: userId,
    row_count: rowCount,
    status,
    created_at: new Date().toISOString(),
  });
}
