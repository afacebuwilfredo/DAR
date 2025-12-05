import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, CheckCircle, XCircle, Upload, Eye, EyeOff, Settings } from 'lucide-react';
import { MemberGroup } from '@/pages/Index';
import { DataTable } from './DataTable';
import { supabase } from '@/integrations/supabase/client';

interface MemberCardProps {
  group: MemberGroup;
  onUpdate: (updates: Partial<MemberGroup>) => void;
  onError: (error: string) => void;
}

export type DuplicateHandling = 'append' | 'skip-duplicates' | 'overwrite';

export const MemberCard = ({ group, onUpdate, onError }: MemberCardProps) => {
  const [spreadsheetInput, setSpreadsheetInput] = useState(group.spreadsheetId || '');
  const [showAllRows, setShowAllRows] = useState(false);
  const [availableSheets, setAvailableSheets] = useState<any[]>([]);
  const [spreadsheetInfo, setSpreadsheetInfo] = useState<any>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [duplicateHandling, setDuplicateHandling] = useState<DuplicateHandling>(group.duplicateHandling || 'append');
  const [keyColumns, setKeyColumns] = useState<string[]>(group.keyColumns || []);

  const extractSpreadsheetId = (input: string): string => {
    // Handle Google Sheets URL
    const urlMatch = input.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    if (urlMatch) {
      return urlMatch[1];
    }
    
    // Assume it's already an ID if it doesn't match URL pattern
    return input.trim();
  };

  const validateSpreadsheet = async () => {
    if (!spreadsheetInput.trim()) {
      onError('Please enter a spreadsheet URL or ID');
      return;
    }

    const spreadsheetId = extractSpreadsheetId(spreadsheetInput);
    
    onUpdate({ isValidating: true, validationResult: null });

    try {
      const { data, error } = await supabase.functions.invoke('validate_spreadsheet_2025_12_05_00_00', {
        body: { spreadsheetId }
      });

      if (error) {
        throw new Error(error.message || 'Failed to validate spreadsheet');
      }

      if (data.error) {
        throw new Error(data.error);
      }

      setAvailableSheets(data.sheets || []);
      setSpreadsheetInfo(data.spreadsheet);
      
      onUpdate({
        spreadsheetId,
        validationResult: data,
        isValidating: false
      });

    } catch (error) {
      console.error('Validation error:', error);
      onError(error instanceof Error ? error.message : 'Failed to validate spreadsheet');
      onUpdate({ isValidating: false, validationResult: null });
    }
  };

  const uploadToDAR = async () => {
    if (!group.spreadsheetId || !group.sheetName) {
      onError('Please validate the spreadsheet and select a sheet first');
      return;
    }

    onUpdate({ isUploading: true, uploadResult: null });

    try {
      // Convert rows to array format for upload
      const rowsArray = group.rows.map(row => Object.values(row));
      
      const { data, error } = await supabase.functions.invoke('upload_to_sheets_2025_12_05_00_00', {
        body: {
          spreadsheetId: group.spreadsheetId,
          sheetName: group.sheetName,
          rows: rowsArray,
          duplicateHandling,
          keyColumns: keyColumns.length > 0 ? keyColumns : undefined
        }
      });

      if (error) {
        throw new Error(error.message || 'Failed to upload data');
      }

      if (data.error) {
        throw new Error(data.error);
      }

      onUpdate({
        uploadResult: data,
        isUploading: false,
        duplicateHandling,
        keyColumns
      });

    } catch (error) {
      console.error('Upload error:', error);
      onError(error instanceof Error ? error.message : 'Failed to upload data');
      onUpdate({ isUploading: false, uploadResult: null });
    }
  };

  const displayRows = showAllRows ? group.rows : group.rows.slice(0, 3);
  const columnNames = group.rows.length > 0 ? Object.keys(group.rows[0]) : [];

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <span>{group.member}</span>
            <Badge variant="secondary">{group.rows.length} rows</Badge>
          </CardTitle>
          
          <div className="flex items-center gap-2">
            {group.validationResult && (
              <Badge variant={group.validationResult.success ? "default" : "destructive"}>
                {group.validationResult.success ? (
                  <><CheckCircle className="h-3 w-3 mr-1" /> Validated</>
                ) : (
                  <><XCircle className="h-3 w-3 mr-1" /> Invalid</>
                )}
              </Badge>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowSettings(!showSettings)}
              className="gap-1"
            >
              <Settings className="h-4 w-4" />
              Options
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Settings Panel */}
        {showSettings && (
          <div className="border rounded-lg p-4 bg-slate-50 space-y-4">
            <Label className="text-sm font-semibold">Upload Settings</Label>
            
            <div className="space-y-2">
              <Label className="text-sm font-medium">Duplicate Handling</Label>
              <Select value={duplicateHandling} onValueChange={(value) => setDuplicateHandling(value as DuplicateHandling)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="append">
                    <div>
                      <div className="font-medium">Append Always</div>
                      <div className="text-xs text-muted-foreground">Add all rows without checking for duplicates</div>
                    </div>
                  </SelectItem>
                  <SelectItem value="skip-duplicates">
                    <div>
                      <div className="font-medium">Skip Duplicates</div>
                      <div className="text-xs text-muted-foreground">Compare by key columns to avoid duplicates</div>
                    </div>
                  </SelectItem>
                  <SelectItem value="overwrite">
                    <div>
                      <div className="font-medium">Overwrite on Match</div>
                      <div className="text-xs text-muted-foreground">Replace existing rows with matching keys</div>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {(duplicateHandling === 'skip-duplicates' || duplicateHandling === 'overwrite') && (
              <div className="space-y-2">
                <Label className="text-sm font-medium">Key Columns (for duplicate detection)</Label>
                <p className="text-xs text-muted-foreground mb-2">Select which columns identify a unique row</p>
                <div className="space-y-1">
                  {columnNames.map((col) => (
                    <label key={col} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={keyColumns.includes(col)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setKeyColumns([...keyColumns, col]);
                          } else {
                            setKeyColumns(keyColumns.filter(c => c !== col));
                          }
                        }}
                        className="rounded"
                      />
                      {col}
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Data Preview */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <Label className="text-sm font-medium">Data Preview</Label>
            {group.rows.length > 3 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowAllRows(!showAllRows)}
                className="gap-1"
              >
                {showAllRows ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                {showAllRows ? 'Show Less' : `Show All (${group.rows.length})`}
              </Button>
            )}
          </div>
          
          <DataTable 
            data={displayRows} 
            onDataChange={(newData) => {
              const updatedRows = [...group.rows];
              newData.forEach((row, index) => {
                if (index < updatedRows.length) {
                  updatedRows[index] = row;
                }
              });
              onUpdate({ rows: updatedRows });
            }}
          />
          
          {!showAllRows && group.rows.length > 3 && (
            <p className="text-sm text-muted-foreground mt-2">
              Showing 3 of {group.rows.length} rows
            </p>
          )}
        </div>

        {/* Spreadsheet Target */}
        <div className="space-y-3">
          <Label className="text-sm font-medium">Spreadsheet Target</Label>
          
          <div className="flex gap-2">
            <Input
              placeholder="Paste Google Sheets URL or ID"
              value={spreadsheetInput}
              onChange={(e) => setSpreadsheetInput(e.target.value)}
              disabled={group.isValidating}
            />
            <Button
              onClick={validateSpreadsheet}
              disabled={group.isValidating || !spreadsheetInput.trim()}
              variant="outline"
            >
              {group.isValidating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                'Validate Target'
              )}
            </Button>
          </div>

          {/* Sheet Selection */}
          {availableSheets.length > 0 && (
            <div>
              <Label className="text-sm font-medium mb-2 block">Select Sheet</Label>
              <Select
                value={group.sheetName || "none"}
                onValueChange={(value) => onUpdate({ sheetName: value === "none" ? "" : value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose a sheet" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Select a sheet</SelectItem>
                  {availableSheets.map((sheet) => (
                    <SelectItem key={sheet.id} value={sheet.title}>
                      {sheet.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Spreadsheet Info */}
          {spreadsheetInfo && (
            <Alert>
              <AlertDescription>
                <strong>{spreadsheetInfo.title}</strong><br />
                Found {availableSheets.length} sheet(s)
              </AlertDescription>
            </Alert>
          )}
        </div>

        {/* Upload Section */}
        <div className="space-y-3">
          <Button
            onClick={uploadToDAR}
            disabled={group.isUploading || !group.spreadsheetId || !group.sheetName}
            className="w-full gap-2"
            size="lg"
          >
            {group.isUploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            {group.isUploading ? 'Uploading...' : 'Upload to DAR'}
          </Button>

          {/* Upload Results */}
          {group.uploadResult && (
            <Alert className={group.uploadResult.success ? "border-green-200 bg-green-50" : "border-red-200 bg-red-50"}>
              <AlertDescription>
                {group.uploadResult.success ? (
                  <div>
                    <div className="font-medium text-green-800 mb-1">Upload Successful!</div>
                    <div className="text-sm text-green-700">
                      {group.uploadResult.summary.successfulRows} of {group.uploadResult.summary.totalRows} rows uploaded
                      {group.uploadResult.summary.failedRows > 0 && (
                        <span className="text-red-600">
                          {' '}({group.uploadResult.summary.failedRows} failed)
                        </span>
                      )}
                    </div>
                    {group.uploadResult.summary.skippedRows > 0 && (
                      <div className="text-sm text-yellow-700">
                        {group.uploadResult.summary.skippedRows} rows skipped (duplicates or errors)
                      </div>
                    )}
                    {group.uploadResult.spreadsheetUrl && (
                      <a 
                        href={group.uploadResult.spreadsheetUrl} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline text-sm"
                      >
                        View in Google Sheets →
                      </a>
                    )}
                  </div>
                ) : (
                  <div className="text-red-800">
                    <div className="font-medium mb-1">Upload Failed</div>
                    <div className="text-sm">{group.uploadResult.error || 'Unknown error occurred'}</div>
                  </div>
                )}
              </AlertDescription>
            </Alert>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
