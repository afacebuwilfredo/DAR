# Excel → Cards by Member → Upload to DAR

A comprehensive web application for uploading Excel files, grouping rows by member, and syncing to Google Sheets.

## Project Structure

```
DAR/
├── Index.tsx              # Main page component with state management
├── FileUpload.tsx         # File drop zone and parsing
├── MemberCards.tsx        # Container for all member card components
├── MemberCard.tsx         # Individual member card with spreadsheet target
├── DataTable.tsx          # Editable data table for row display
├── DataTable-enhanced.tsx # Enhanced version with delete functionality
├── MemberCard-enhanced.tsx # Enhanced version with duplicate handling
├── utils.ts               # Utility functions and helpers
├── README.md              # This file
└── IMPLEMENTATION.md      # Detailed implementation guide
```

## Features

### ✅ File Input
- **Drag & drop** support for Excel files (.xlsx, .xls) and CSV
- Client-side parsing using `xlsx` library
- Automatic header detection
- Row validation before grouping

### ✅ Grouping by Member
- Automatic grouping of rows by "Member" column
- Required column validation with clear error messages
- Support for duplicate member names
- Sorted display for consistent UX

### ✅ Card Layout (One per Member)
- **Header**: Member name + row count
- **Body**: Editable table with inline editing
- **Footer**: Spreadsheet link input, validation, and upload buttons

### ✅ Row Editing
- Click any cell to edit inline
- Press Enter to save, Escape to cancel
- Delete individual rows with trash icon
- Real-time data updates

### ✅ Validate Target
- Extract spreadsheet ID from Google Sheets URL or direct ID
- Fetch available sheets/tabs
- Permissions validation
- Column mapping preview (future enhancement)

### ✅ Upload to DAR
- Batch upload support for large files
- Multiple duplicate handling strategies:
  - **Append Always**: Add all rows
  - **Skip Duplicates**: Avoid duplicates based on key columns
  - **Overwrite on Match**: Replace existing rows
- Upload progress tracking
- Success/failure summary

### ✅ Error Handling
- Missing Member column detection
- Invalid spreadsheet link/ID handling
- Permission error messages
- Rate-limit awareness
- Row-level error reporting

### ✅ User Feedback
- Real-time success/failure messages
- Upload statistics (total, validated, uploaded)
- Clear error descriptions with remediation steps
- Progress indicators during file processing and upload

## Component Tree

```
DARUploader (Index.tsx)
├── FileUpload
│   └── Dropzone for file selection
├── Stats Summary
│   ├── Member Groups count
│   ├── Total Rows count
│   ├── Validated count
│   └── Uploaded count
└── MemberCards
    ├── MemberCard (repeating)
    │   ├── Member Header
    │   ├── DataTable
    │   │   └── Inline Row Editing
    │   ├── Spreadsheet Input
    │   │   ├── Validate Button
    │   │   └── Sheet Selection Dropdown
    │   └── Upload Controls
    │       ├── Duplicate Handling Settings
    │       ├── Key Column Selection
    │       └── Upload to DAR Button
    └── Error Messages
```

## Data Flow

```
1. User drops Excel file
   ↓
2. FileUpload.tsx parses file
   ↓
3. Rows grouped by "Member" column
   ↓
4. MemberCards component receives MemberGroup[]
   ↓
5. MemberCard component for each group
   ↓
6. User enters spreadsheet ID/URL
   ↓
7. Validate Target checks permissions & fetches sheets
   ↓
8. User selects sheet & duplicate handling strategy
   ↓
9. Upload to DAR appends rows to spreadsheet
   ↓
10. Success/failure summary displayed
```

## Type Definitions

### RowData
```typescript
interface RowData {
  [key: string]: any;
}
```

### MemberGroup
```typescript
interface MemberGroup {
  member: string;
  rows: RowData[];
  spreadsheetId?: string;
  sheetName?: string;
  validationResult?: any;
  uploadResult?: any;
  isValidating?: boolean;
  isUploading?: boolean;
  duplicateHandling?: 'append' | 'skip-duplicates' | 'overwrite';
  keyColumns?: string[];
}
```

## Key Functions

### FileUpload
- `processFile()` - Parse Excel/CSV and extract rows
- Validates Member column exists
- Groups rows by Member value
- Sorts groups alphabetically

### MemberCard
- `validateSpreadsheet()` - Check spreadsheet access and fetch sheets
- `uploadToDAR()` - Send rows to Google Sheets
- Handles duplicate handling strategies
- Manages upload state and results

### DataTable
- Cell editing with inline controls
- Row deletion with confirmation
- Keyboard support (Enter/Escape)
- Empty state handling

### Utils (utils.ts)
- `extractSpreadsheetId()` - Parse Google Sheets URLs
- `findDuplicateRows()` - Identify duplicates by key columns
- `removeDuplicates()` - Filter duplicate rows
- `chunkArray()` - Batch processing for rate limits
- `mapColumns()` - Column schema mapping
- `validateRequiredColumns()` - Header validation
- `parseErrorMessage()` - Standardize error handling

## Configuration & Customization

### Column Requirements
The "Member" column is required. To add other required columns:

```typescript
// In FileUpload.tsx
const requiredColumns = ['Member', 'Email']; // Add as needed
```

### Duplicate Handling Strategies
Add or modify in MemberCard.tsx:

```typescript
type DuplicateHandling = 'append' | 'skip-duplicates' | 'overwrite' | 'merge';
```

### Batch Size
For large uploads, adjust batch size in backend function to avoid rate limits:

```typescript
const BATCH_SIZE = 100; // rows per request
```

### File Size Limit
Set maximum file size for client-side parsing:

```typescript
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
```

## Error Scenarios & Resolution

| Error | Cause | Solution |
|-------|-------|----------|
| "Column 'Member' is required" | Missing Member column | Add Member column to Excel file |
| "Invalid spreadsheet link/ID" | Bad URL or ID format | Use full Google Sheets URL or correct ID |
| "Permission denied" | No access to spreadsheet | Share spreadsheet with current user |
| "Sheet not found" | Selected sheet doesn't exist | Validate sheet name |
| "Rate limit exceeded" | Too many requests | Reduce batch size or wait before retrying |
| "Invalid column mapping" | Source/target columns don't match | Review column names and mapping |

## API Integration Points

### Supabase Functions Used

1. **validate_spreadsheet_2025_12_05_00_00**
   - Input: `{ spreadsheetId: string }`
   - Output: `{ sheets: array, spreadsheet: object, success: boolean }`

2. **upload_to_sheets_2025_12_05_00_00**
   - Input: `{ spreadsheetId, sheetName, rows, duplicateHandling, keyColumns }`
   - Output: `{ success: boolean, summary: object, spreadsheetUrl?: string }`

## Testing Checklist

- [ ] Drop Excel file with proper Member column
- [ ] Drop CSV file and verify parsing
- [ ] Verify rows group correctly by Member
- [ ] Edit cell values inline
- [ ] Delete rows and confirm update
- [ ] Enter valid Google Sheets URL
- [ ] Enter valid spreadsheet ID
- [ ] Validate spreadsheet and see available sheets
- [ ] Select sheet from dropdown
- [ ] Test "Append Always" upload
- [ ] Test "Skip Duplicates" with key columns
- [ ] Test "Overwrite on Match" strategy
- [ ] Verify success/failure summary
- [ ] Check error messages for missing Member column
- [ ] Verify responsive design on mobile

## Performance Considerations

1. **File Size**: For files > 5MB, consider server-side parsing
2. **Row Count**: Batch upload in chunks of 100-500 rows
3. **Memory**: Avoid loading entire file into memory twice
4. **Sheet Size**: Warn users if target sheet > 10,000 rows
5. **Network**: Implement retry logic for failed requests

## Future Enhancements

1. **Column Mapping**: Visual tool to map source→target columns
2. **Data Validation**: Type checking and format validation before upload
3. **Undo/Redo**: Track edits and allow reverting changes
4. **Sheet Preview**: Show target sheet columns before mapping
5. **Multi-file**: Support uploading multiple files in one batch
6. **Schedule Upload**: Queue uploads and run on schedule
7. **Email Notification**: Send summary to user after upload
8. **Audit Log**: Track all uploads with timestamps and user info
9. **Template Support**: Save and reuse member group mappings
10. **Advanced Filtering**: Filter rows before upload based on criteria

## Dependencies

- **React** - UI framework
- **xlsx** - Excel file parsing
- **react-dropzone** - File drop zone
- **shadcn/ui** - UI components
  - Card, Button, Input, Label, Select, Badge, Alert
- **lucide-react** - Icons
- **@supabase/supabase-js** - Backend integration
- **TypeScript** - Type safety

## Setup & Installation

1. Copy all files to `src/components/DAR/` directory
2. Ensure shadcn/ui components are installed
3. Configure Supabase client in `@/integrations/supabase/client`
4. Add route to Index.tsx in main application
5. Implement backend Supabase functions for validation and upload

## Contributing

When extending this application:

1. Follow existing component structure
2. Add types to MemberGroup interface
3. Update this README with new features
4. Test with various Excel file formats
5. Maintain error handling standards

## License

This component is part of the DAR (Data Aggregation & Reporting) system.
