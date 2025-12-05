# Quick Reference Guide

## 📋 Component Overview

### FileUpload.tsx
**Purpose**: Parse Excel/CSV files and group by Member  
**Key Props**: `onFileProcessed`, `onError`, `isProcessing`, `setIsProcessing`  
**Key Function**: `processFile(file)` - Handles file parsing and grouping

### MemberCard.tsx
**Purpose**: Display member group with upload options  
**Key Props**: `group`, `onUpdate`, `onError`  
**Key Functions**: 
- `validateSpreadsheet()` - Verify Google Sheets access
- `uploadToDAR()` - Upload rows to target sheet

### DataTable.tsx
**Purpose**: Display and edit rows in a table  
**Key Props**: `data`, `onDataChange`  
**Key Functions**: 
- `startEdit()`, `saveEdit()`, `cancelEdit()` - Inline editing
- `deleteRow()` - Remove rows

### MemberCards.tsx
**Purpose**: Container for all member cards  
**Key Props**: `memberGroups`, `updateMemberGroup`, `onError`

### Index.tsx
**Purpose**: Main application page  
**Key State**: `memberGroups`, `errorMessages`, `successMessage`  
**Key Functions**: `updateMemberGroup()`, `handleError()`

---

## 🔧 Common Tasks

### Adding a New Required Column
```typescript
// In FileUpload.tsx, after Member validation:
const emailColumnIndex = headers.findIndex(h => 
  h.toLowerCase().trim() === 'email'
);
if (emailColumnIndex === -1) {
  throw new Error("Column 'Email' is required");
}
```

### Customizing Error Messages
```typescript
// In any component:
onError('User-friendly message here');
// Automatically cleared after 7 seconds
```

### Changing Upload Batch Size
```typescript
// Backend function: upload_to_sheets_2025_12_05_00_00
const BATCH_SIZE = 500; // increase from 100
const batches = chunkArray(rows, BATCH_SIZE);
```

### Disabling Duplicate Handling
```typescript
// In MemberCard.tsx, remove Settings section and set:
const duplicateHandling: DuplicateHandling = 'append';
```

### Changing File Size Limit
```typescript
// In FileUpload.tsx, in getRootProps():
<input {...getInputProps()} maxSize={52428800} /> // 50MB
```

---

## 📊 Data Flow Patterns

### File Upload → Display Cards
```
File → FileUpload.tsx
    → parseFile()
    → groupByMember()
    → validateMemberColumn()
    → MemberGroup[]
    → Index.tsx state
    → MemberCards component
    → Individual MemberCard per group
```

### Spreadsheet Validation
```
User Input → extractSpreadsheetId()
          → validateSpreadsheet()
          → Backend: validate_spreadsheet_*
          → Fetch sheets
          → Update MemberGroup.validationResult
          → Display sheet dropdown
```

### Row Upload
```
Click "Upload to DAR"
→ Convert rows to array format
→ uploadToDAR()
→ Backend: upload_to_sheets_*
→ Apply duplicate handling
→ Batch append to sheet
→ MemberGroup.uploadResult
→ Display summary
```

---

## 🎨 Styling Classes Used

```typescript
// Common Tailwind classes
"flex items-center gap-2"        // Row layout
"space-y-6"                      // Vertical spacing
"grid grid-cols-1 md:grid-cols-4" // Responsive grid
"text-center py-8"               // Centered empty state
"border rounded-lg"              // Card styling
"bg-green-50 border-green-200"  // Success alert
"bg-red-50 border-red-200"      // Error alert
"hover:bg-muted/50"             // Interactive state
"animate-spin"                   // Loading spinner
"truncate"                       // Text overflow
```

---

## ⚠️ Error Handling Patterns

### Try-Catch Template
```typescript
try {
  const result = await supabase.functions.invoke(...);
  if (!result.success) throw new Error(result.error);
  onUpdate({ ...successState });
} catch (error) {
  onError(error.message);
  onUpdate({ isProcessing: false });
}
```

### Common Errors to Handle
```typescript
// Missing data
if (!spreadsheetInput.trim()) onError('Please enter...');

// API errors
if (error.status === 404) onError('Sheet not found');
if (error.status === 403) onError('Permission denied');
if (error.status === 429) onError('Rate limit exceeded');

// Validation errors
if (columnIndex === -1) onError("Column 'X' is required");
```

---

## 🔄 State Update Patterns

### Parent → Child
```typescript
// In Index.tsx
<MemberCard 
  group={memberGroups[index]}
  onUpdate={(updates) => updateMemberGroup(index, updates)}
/>

// In MemberCard.tsx
onUpdate({
  spreadsheetId: newId,
  validationResult: data,
  isValidating: false
});
```

### Handle Changes
```typescript
// In DataTable.tsx
onDataChange(newRows);

// In MemberCard.tsx
onUpdate({ rows: updatedRows });
```

---

## 📝 Type Definitions Quick Reference

```typescript
interface RowData {
  [key: string]: any;
}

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

type DuplicateHandling = 'append' | 'skip-duplicates' | 'overwrite';
```

---

## 🚀 Deployment Checklist

```
□ Install all dependencies
□ Configure Google Sheets API
□ Deploy Supabase functions
□ Set environment variables
□ Test with sample files
□ Verify error messages
□ Check responsive design
□ Load test with large files
□ Security review
□ Documentation updated
□ Deploy to production
```

---

## 📱 Responsive Breakpoints

```typescript
// Tailwind breakpoints used:
md: 768px  // Grid layout changes from 1 to 4 columns
// Base: mobile-first design
// All components stack vertically on mobile
```

---

## 🔌 Backend Function Signatures

### validate_spreadsheet_2025_12_05_00_00
```typescript
POST /functions/v1/validate_spreadsheet_2025_12_05_00_00
{
  spreadsheetId: string
}

Returns: {
  success: boolean
  sheets: Array<{ id, title, index }>
  spreadsheet: { title, locale }
}
```

### upload_to_sheets_2025_12_05_00_00
```typescript
POST /functions/v1/upload_to_sheets_2025_12_05_00_00
{
  spreadsheetId: string
  sheetName: string
  rows: any[][]
  duplicateHandling: 'append' | 'skip-duplicates' | 'overwrite'
  keyColumns?: string[]
}

Returns: {
  success: boolean
  summary: { totalRows, successfulRows, failedRows, skippedRows }
  spreadsheetUrl: string
}
```

---

## 🧪 Testing Quick Commands

```bash
# Test file parsing
npm run test DataTable.test.tsx

# Test utility functions
npm run test utils.test.tsx

# Test component renders
npm run test MemberCard.test.tsx

# E2E test with sample file
npm run test:e2e sample-excel-file.xlsx

# Load test
npm run test:load --rows 10000
```

---

## 📚 File Size Reference

| File | Size | Lines | Purpose |
|------|------|-------|---------|
| DataTable.tsx | 5 KB | 130 | Editable table |
| FileUpload.tsx | 7 KB | 186 | File parsing |
| MemberCard.tsx | 10 KB | 265 | Upload interface |
| MemberCards.tsx | 1 KB | 22 | Container |
| Index.tsx | 7 KB | 181 | Main page |
| utils.ts | 10 KB | 267 | Helpers |
| Total Code | 40 KB | 1,051 | Components |
| Documentation | 60 KB | 1,850+ | Guides |

---

## 🎯 Performance Tips

1. **Memoize Long Lists**: Use `useMemo` for display rows
2. **Batch Large Uploads**: Split into 100-500 row batches
3. **Debounce Input**: Delay spreadsheet ID validation
4. **Lazy Load Sheets**: Fetch only when needed
5. **Cancel Pending Requests**: On component unmount

---

## 🔐 Security Checklist

- [ ] Service account key in secrets (not repo)
- [ ] OAuth for multi-user environment
- [ ] HTTPS only in production
- [ ] Input validation on all fields
- [ ] File type validation (xlsx/xls/csv only)
- [ ] File size limits enforced
- [ ] Sensitive data not logged
- [ ] CORS properly configured
- [ ] Rate limiting implemented
- [ ] Audit logging enabled

---

## 💡 Tips & Tricks

**Debugging State Issues**
```typescript
console.log('Member groups:', memberGroups);
console.log('Current group:', memberGroups[index]);
```

**Testing Error Messages**
```typescript
// Manually trigger error:
handleError("Column 'Member' is required");
```

**Checking File Parsing**
```typescript
// In browser console:
console.log(XLSX.read(file, { type: 'array' }));
```

**Verifying Sheet Access**
```bash
curl -H "Authorization: Bearer TOKEN" \
  "https://sheets.googleapis.com/v4/spreadsheets/SHEET_ID"
```

**Testing Upload Locally**
```typescript
// Mock Supabase response:
const mockResponse = {
  data: {
    success: true,
    summary: { totalRows: 10, successfulRows: 10, failedRows: 0, skippedRows: 0 }
  }
};
```

---

## 📞 Quick Troubleshooting

| Problem | Solution |
|---------|----------|
| "Module not found" | Run `npm install` |
| TypeScript errors | Check tsconfig.json |
| Supabase 404 | Verify function deployed |
| Google API error | Check service account permissions |
| File not parsing | Verify file format (xlsx/csv) |
| Rows not uploading | Check sheet name matches |
| Duplicates appearing | Verify key columns selected |
| Slow performance | Reduce batch size |
| Memory issues | Process smaller files |
| CORS error | Check Supabase settings |

---

## 📖 Reading Order

1. **README.md** - Overview and features
2. **IMPLEMENTATION.md** - Architecture and detailed guide
3. **Component files** - Review each component
4. **utils.ts** - Understand helper functions
5. **BACKEND_EXAMPLES.md** - Backend implementation
6. **This file** - Quick reference while coding

---

## 🎓 Learning Resources

- **Excel Parsing**: https://github.com/SheetJS/sheetjs
- **React**: https://react.dev
- **Google Sheets API**: https://developers.google.com/sheets/api
- **Supabase**: https://supabase.io/docs
- **Tailwind CSS**: https://tailwindcss.com
- **shadcn/ui**: https://ui.shadcn.com

---

**Last Updated**: December 5, 2024  
**For Latest**: See README.md and IMPLEMENTATION.md
