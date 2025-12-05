import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import * as XLSX from 'xlsx';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Upload, FileSpreadsheet, Loader2, AlertCircle, CheckCircle } from 'lucide-react';
import { MemberGroup, RowData } from '@/pages/Index';

interface FileUploadProps {
  onFileProcessed: (groups: MemberGroup[]) => void;
  onError: (error: string) => void;
  isProcessing: boolean;
  setIsProcessing: (processing: boolean) => void;
}

export const FileUpload = ({ onFileProcessed, onError, isProcessing, setIsProcessing }: FileUploadProps) => {
  const [dragActive, setDragActive] = useState(false);

  const processFile = useCallback(async (file: File) => {
    setIsProcessing(true);
    
    try {
      const arrayBuffer = await file.arrayBuffer();
      let workbook: XLSX.WorkBook;
      
      // Parse different file types
      if (file.name.endsWith('.csv')) {
        const text = new TextDecoder().decode(arrayBuffer);
        workbook = XLSX.read(text, { type: 'string' });
      } else {
        workbook = XLSX.read(arrayBuffer, { type: 'array' });
      }

      // Get the first worksheet
      const firstSheetName = workbook.SheetNames[0];
      if (!firstSheetName) {
        throw new Error('No worksheets found in the file');
      }

      const worksheet = workbook.Sheets[firstSheetName];
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];

      if (jsonData.length === 0) {
        throw new Error('The file appears to be empty');
      }

      // Get headers from first row
      const headers = jsonData[0] as string[];
      if (!headers || headers.length === 0) {
        throw new Error('No headers found in the first row');
      }

      // Check if Member column exists
      const memberColumnIndex = headers.findIndex(header => 
        header && header.toString().toLowerCase().trim() === 'member'
      );

      if (memberColumnIndex === -1) {
        throw new Error("Column 'Member' is required to group rows. Please ensure your file has a 'Member' column.");
      }

      // Convert rows to objects
      const rows: RowData[] = [];
      for (let i = 1; i < jsonData.length; i++) {
        const row = jsonData[i];
        if (row && row.length > 0) {
          const rowObj: RowData = {};
          headers.forEach((header, index) => {
            if (header) {
              rowObj[header] = row[index] || '';
            }
          });
          
          // Only include rows that have a Member value
          if (rowObj.Member && rowObj.Member.toString().trim()) {
            rows.push(rowObj);
          }
        }
      }

      if (rows.length === 0) {
        throw new Error('No valid rows found with Member values');
      }

      // Group by Member
      const memberMap = new Map<string, RowData[]>();
      rows.forEach(row => {
        const member = row.Member.toString().trim();
        if (!memberMap.has(member)) {
          memberMap.set(member, []);
        }
        memberMap.get(member)!.push(row);
      });

      // Convert to MemberGroup array
      const memberGroups: MemberGroup[] = Array.from(memberMap.entries()).map(([member, memberRows]) => ({
        member,
        rows: memberRows,
      }));

      // Sort by member name for consistent display
      memberGroups.sort((a, b) => a.member.localeCompare(b.member));

      onFileProcessed(memberGroups);

    } catch (error) {
      console.error('Error processing file:', error);
      onError(error instanceof Error ? error.message : 'Failed to process file');
    } finally {
      setIsProcessing(false);
    }
  }, [onFileProcessed, onError, setIsProcessing]);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      processFile(file);
    }
  }, [processFile]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls'],
      'text/csv': ['.csv'],
    },
    multiple: false,
    disabled: isProcessing,
  });

  return (
    <Card className="mb-8">
      <CardContent className="p-8">
        <div
          {...getRootProps()}
          className={`
            border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-colors
            ${isDragActive || dragActive ? 'border-primary bg-primary/5' : 'border-muted-foreground/25'}
            ${isProcessing ? 'cursor-not-allowed opacity-50' : 'hover:border-primary hover:bg-primary/5'}
          `}
          onDragEnter={() => setDragActive(true)}
          onDragLeave={() => setDragActive(false)}
        >
          <input {...getInputProps()} />
          
          <div className="flex flex-col items-center gap-4">
            {isProcessing ? (
              <Loader2 className="h-12 w-12 text-primary animate-spin" />
            ) : (
              <FileSpreadsheet className="h-12 w-12 text-primary" />
            )}
            
            <div>
              <h3 className="text-lg font-semibold mb-2">
                {isProcessing ? 'Processing file...' : 'Drop your Excel file here'}
              </h3>
              <p className="text-muted-foreground mb-4">
                {isProcessing 
                  ? 'Parsing data and grouping by Member column'
                  : 'Supports .xlsx, .xls, and .csv files'
                }
              </p>
              
              {!isProcessing && (
                <Button variant="outline" className="gap-2">
                  <Upload className="h-4 w-4" />
                  Choose File
                </Button>
              )}
            </div>
          </div>
        </div>
        
        <div className="mt-4 text-sm text-muted-foreground">
          <p><strong>Requirements:</strong></p>
          <ul className="list-disc list-inside mt-2 space-y-1">
            <li>File must contain a "Member" column for grouping</li>
            <li>First row should contain column headers</li>
            <li>Supported formats: Excel (.xlsx, .xls) and CSV (.csv)</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};