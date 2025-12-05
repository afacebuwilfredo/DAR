# Implementation Guide - Excel to DAR Uploader

This guide provides detailed implementation information for extending and maintaining the DAR uploader application.

## Quick Start

### 1. Install Dependencies

```bash
npm install xlsx react-dropzone lucide-react
npx shadcn-ui@latest add card button input label select badge alert
```

### 2. File Structure

```
src/
├── components/
│   └── DAR/
│       ├── DataTable.tsx
│       ├── FileUpload.tsx
│       ├── MemberCard.tsx
│       ├── MemberCards.tsx
│       ├── utils.ts
│       └── README.md
└── pages/
    └── Index.tsx (or integrate into your main page)
```

### 3. Integration Points

#### In your main App or Router:

```typescript
import DARUploader from '@/pages/Index';

export default function App() {
  return <DARUploader />;
}
```

## Detailed Component Documentation

### FileUpload.tsx

**Purpose**: Handles file input, parsing, and initial validation

**Key Functions**:
- `processFile(file)` - Main parsing logic
- `onDrop(acceptedFiles)` - Dropzone callback
- Validates Excel/CSV format
- Extracts headers and rows
- Groups by Member column

**State Management**:
```typescript
- dragActive: boolean
- isProcessing: boolean (from props)
```

**Props**:
```typescript
interface FileUploadProps {
  onFileProcessed: (groups: MemberGroup[]) => void;
  onError: (error: string) => void;
  isProcessing: boolean;
  setIsProcessing: (processing: boolean) => void;
}
```

**Error Handling**:
```typescript
// Missing Member column
throw new Error("Column 'Member' is required to group rows...")

// Empty file
throw new Error('The file appears to be empty')

// No valid rows
throw new Error('No valid rows found with Member values')
```

**Excel Parsing Flow**:
```
File Input
  ↓
→ CSV? Use XLSX.read(text, { type: 'string' })
→ Excel? Use XLSX.read(buffer, { type: 'array' })
  ↓
Extract first sheet
  ↓
Convert to JSON with headers
  ↓
Validate Member column exists
  ↓
Create RowData objects
  ↓
Group by Member value
  ↓
Sort alphabetically
  ↓
Return MemberGroup[]
```

### MemberCard.tsx

**Purpose**: Display and manage individual member's rows and spreadsheet target

**Key Functions**:
- `validateSpreadsheet()` - Call backend to verify access
- `uploadToDAR()` - Send rows to target spreadsheet
- `extractSpreadsheetId()` - Parse URL or return ID

**State Management**:
```typescript
- spreadsheetInput: string
- showAllRows: boolean
- availableSheets: any[]
- spreadsheetInfo: any
- showSettings: boolean
- duplicateHandling: 'append' | 'skip-duplicates' | 'overwrite'
- keyColumns: string[]
```

**Props**:
```typescript
interface MemberCardProps {
  group: MemberGroup;
  onUpdate: (updates: Partial<MemberGroup>) => void;
  onError: (error: string) => void;
}
```

**Validation Flow**:
```
User enters Spreadsheet URL/ID
  ↓
extractSpreadsheetId() parses input
  ↓
validateSpreadsheet() calls backend
  ↓
Backend checks:
  - Sheet exists
  - User has permissions
  - Retrieves available sheets
  ↓
Display sheets in dropdown
  ↓
Show spreadsheet info/title
```

**Upload Flow**:
```
User clicks "Upload to DAR"
  ↓
Validate spreadsheet selected
  ↓
Convert rows to array format
  ↓
Call upload backend function
  ↓
Backend:
  - Authenticates
  - Maps columns if needed
  - Handles duplicates based on strategy
  - Appends rows in batches
  ↓
Return success/failure summary
  ↓
Display results to user
```

**Duplicate Handling Strategies**:

1. **Append Always** (Default)
   - Simply adds all rows to the sheet
   - Fastest but may create duplicates
   - Use when certainty of unique data

2. **Skip Duplicates**
   - Compares rows by key columns
   - Only adds truly new rows
   - Use for regular sync operations

3. **Overwrite on Match**
   - Updates existing rows with matching keys
   - Replaces old data with new
   - Use when data needs updating

### DataTable.tsx

**Purpose**: Display and allow inline editing of rows

**Key Functions**:
- `startEdit(rowIndex, column, value)` - Begin editing cell
- `saveEdit()` - Persist cell value
- `cancelEdit()` - Discard changes
- `deleteRow(rowIndex)` - Remove row from data
- `handleKeyDown(e)` - Keyboard controls

**State Management**:
```typescript
- editingCell: { row: number; col: string } | null
- editValue: string
```

**Props**:
```typescript
interface DataTableProps {
  data: RowData[];
  onDataChange: (newData: RowData[]) => void;
}
```

**Keyboard Shortcuts**:
- **Enter**: Save edit and close cell
- **Escape**: Cancel edit without saving

**Features**:
- Inline cell editing
- Hover to show edit state
- Delete row with confirmation
- Display row counts
- Truncated cell display with tooltips

### MemberCards.tsx

**Purpose**: Container component for displaying multiple MemberCard components

**Props**:
```typescript
interface MemberCardsProps {
  memberGroups: MemberGroup[];
  updateMemberGroup: (index: number, updates: Partial<MemberGroup>) => void;
  onError: (error: string) => void;
}
```

**Rendering**: Maps MemberGroup array to MemberCard components with update callbacks

## Backend Integration

### Expected Supabase Functions

#### Function 1: validate_spreadsheet_2025_12_05_00_00

**Input**:
```typescript
{
  spreadsheetId: string
}
```

**Output**:
```typescript
{
  success: boolean;
  sheets: Array<{
    id: string;
    title: string;
    index: number;
  }>;
  spreadsheet: {
    title: string;
    locale: string;
    autoRecalc: string;
  };
  error?: string;
}
```

**Implementation Notes**:
- Use Google Sheets API v4
- Check `spreadsheets.get()` for metadata
- Check `sheets.list()` for available sheets
- Validate user permissions with appropriate error messages

#### Function 2: upload_to_sheets_2025_12_05_00_00

**Input**:
```typescript
{
  spreadsheetId: string;
  sheetName: string;
  rows: any[][];  // 2D array of values
  duplicateHandling: 'append' | 'skip-duplicates' | 'overwrite';
  keyColumns?: string[];  // Optional, for duplicate handling
}
```

**Output**:
```typescript
{
  success: boolean;
  summary: {
    totalRows: number;
    successfulRows: number;
    failedRows: number;
    skippedRows?: number;
  };
  spreadsheetUrl: string;
  error?: string;
  failedRowDetails?: Array<{
    rowIndex: number;
    error: string;
  }>;
}
```

**Implementation Logic**:
```
1. Authenticate with Google Sheets API
2. Fetch existing sheet data (for duplicate detection)
3. For each batch of rows:
   a. If append: just add rows
   b. If skip-duplicates: compare key columns, skip if found
   c. If overwrite: find and replace matching rows
4. Use append() method for new rows
5. Use update() method for overwriting
6. Track successes/failures per row
7. Return comprehensive summary
```

## Utility Functions Reference

### Column & Data Mapping

```typescript
// Extract ID from Google Sheets URL
extractSpreadsheetId('https://docs.google.com/spreadsheets/d/ABC-123/edit')
→ 'ABC-123'

// Find and remove duplicates
findDuplicateRows(rows, ['Email', 'Name'])
→ { duplicates: [1, 5], unique: [0, 2, 3, 4] }

// Map column schemas
mapColumns(['Email', 'First Name'], ['email', 'first_name'])
→ { 'Email': 'email', 'First Name': 'first_name' }

// Apply column mapping to row
mapRowColumns(row, mapping)
→ { email: '...', first_name: '...' }
```

### Validation & Error Handling

```typescript
// Validate required columns exist
validateRequiredColumns(headers, ['Member', 'Email'])
→ null (if valid) or error message

// Parse various error formats
parseErrorMessage(error)
→ 'User-friendly error message'

// Check for empty values
isEmpty(null) → true
isEmpty('') → true
isEmpty([]) → true
isEmpty({}) → true
```

### Batch Processing

```typescript
// Split large arrays
chunkArray(rows, 100)
→ [[...100], [...100], [...50]] // for 250 rows

// Generate unique batch ID
generateBatchId()
→ 'batch_1702814400000_a1b2c3d4e'
```

## State Management Pattern

### In Index.tsx (Parent):

```typescript
const [memberGroups, setMemberGroups] = useState<MemberGroup[]>([]);

const updateMemberGroup = (index: number, updates: Partial<MemberGroup>) => {
  setMemberGroups(prev => {
    const newGroups = [...prev];
    newGroups[index] = { ...newGroups[index], ...updates };
    return newGroups;
  });
};

// Pass to MemberCard:
<MemberCard
  group={group}
  onUpdate={(updates) => updateMemberGroup(index, updates)}
  onError={handleError}
/>
```

### In MemberCard.tsx:

```typescript
// When validating:
onUpdate({
  isValidating: true,
  validationResult: null
});

// After validation success:
onUpdate({
  spreadsheetId,
  validationResult: data,
  isValidating: false
});

// During upload:
onUpdate({ isUploading: true });

// After upload:
onUpdate({
  uploadResult: data,
  isUploading: false
});
```

## Error Handling Best Practices

### Try-Catch Pattern:

```typescript
try {
  // Operation
  const result = await apiCall();
  
  if (!result.success) {
    throw new Error(result.error);
  }
  
  // Success path
  onUpdate({ result: data });
  
} catch (error) {
  console.error('Operation failed:', error);
  const message = error instanceof Error 
    ? error.message 
    : 'An unknown error occurred';
  onError(message);
  onUpdate({ isProcessing: false });
}
```

### User-Friendly Error Messages:

```typescript
// Bad ❌
throw new Error('400: Invalid request format')

// Good ✅
throw new Error('Please enter a valid Google Sheets URL or spreadsheet ID')

// Bad ❌
throw new Error('PERMISSION_DENIED')

// Good ✅
throw new Error('You do not have permission to access this spreadsheet. ' +
  'Please share it with your account or use a spreadsheet you own.')
```

## Performance Optimization

### File Parsing
```typescript
// For large files, set chunk size
const CHUNK_SIZE = 1000;
for (let i = 0; i < rows.length; i += CHUNK_SIZE) {
  // Process chunk
  const chunk = rows.slice(i, i + CHUNK_SIZE);
  // ... parse
}
```

### Upload Batching
```typescript
const BATCH_SIZE = 100;
const batches = chunkArray(rows, BATCH_SIZE);

for (const batch of batches) {
  await uploadBatch(batch);
  // Update progress
  setProgress((batches.indexOf(batch) + 1) / batches.length);
}
```

### Memoization for Lists
```typescript
import { useMemo } from 'react';

const displayRows = useMemo(
  () => showAllRows ? rows : rows.slice(0, 3),
  [rows, showAllRows]
);
```

## Testing Examples

### Test File 1: Simple Excel
```
Member | Email | Phone
Alice | alice@example.com | 555-0001
Alice | alice2@example.com | 555-0002
Bob | bob@example.com | 555-0003
```

### Test File 2: CSV Format
```csv
Member,Product,Amount,Date
John,Widget,100.00,2024-01-01
John,Gadget,50.00,2024-01-02
Jane,Widget,75.00,2024-01-01
```

### Test File 3: Duplicate Members
```
Member | Task | Status
Team-A | Review PR | Done
Team-A | Deploy | In Progress
Team-A | Test | Pending
Team-B | Monitor | Active
```

## Troubleshooting

### Issue: File parsing fails silently
**Solution**: Check browser console for XLSX errors. Verify file format.

### Issue: Spreadsheet validation fails
**Solution**: Verify spreadsheet ID is correct. Check Google Sheets API quota.

### Issue: Upload succeeds but rows don't appear
**Solution**: Check sheet name matches. Verify column mapping. Check formula conflicts.

### Issue: Duplicate handling not working
**Solution**: Ensure key columns are selected. Verify column names match exactly.

### Issue: Performance degradation with large files
**Solution**: Implement chunking. Consider server-side parsing for > 10MB files.

## Advanced Customization

### Adding Custom Validation Rules

```typescript
// In FileUpload.tsx
const validateRow = (row: RowData): string | null => {
  if (!row.Email?.includes('@')) {
    return 'Invalid email format';
  }
  if (!row.Amount || isNaN(Number(row.Amount))) {
    return 'Amount must be a number';
  }
  return null;
};

// Use during parsing:
rows.forEach((row, idx) => {
  const error = validateRow(row);
  if (error) {
    throw new Error(`Row ${idx}: ${error}`);
  }
});
```

### Custom Column Mapping UI

```typescript
// In MemberCard.tsx (future enhancement)
const [columnMapping, setColumnMapping] = useState<Record<string, string>>({});

// Display mapping interface
<div className="space-y-2">
  {sourceColumns.map(source => (
    <div key={source} className="flex gap-2">
      <span>{source}</span>
      <Select>
        <SelectItem value={targetColumns.find(...)}>
          {/* Dropdown of target columns */}
        </SelectItem>
      </Select>
    </div>
  ))}
</div>
```

## Deployment Checklist

- [ ] All TypeScript types are defined
- [ ] Error messages are user-friendly
- [ ] File upload limit is set appropriately
- [ ] Supabase functions are deployed
- [ ] Google Sheets API is configured
- [ ] Rate limiting is implemented
- [ ] Logging is in place
- [ ] Load testing completed
- [ ] Mobile responsiveness verified
- [ ] Accessibility (a11y) reviewed

## Support & Maintenance

For issues or enhancements:
1. Check existing error messages in code
2. Review utils.ts for utility functions
3. Verify Supabase function implementations
4. Check Google Sheets API documentation
5. Test with sample files provided

---

**Version**: 1.0.0  
**Last Updated**: December 5, 2024  
**Maintained By**: DAR Team
