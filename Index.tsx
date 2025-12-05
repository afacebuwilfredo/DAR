import { useState } from 'react';
import { FileUpload } from '@/components/DAR/FileUpload';
import { MemberCards } from '@/components/DAR/MemberCards';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { AlertCircle, CheckCircle, X } from 'lucide-react';

export interface RowData {
  [key: string]: any;
}

export interface MemberGroup {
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

export default function DARUploader() {
  const [memberGroups, setMemberGroups] = useState<MemberGroup[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessages, setErrorMessages] = useState<string[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleFileProcessed = (groups: MemberGroup[]) => {
    setMemberGroups(groups);
    setErrorMessages([]);
    setSuccessMessage(`Successfully loaded ${groups.length} member groups!`);
    setTimeout(() => setSuccessMessage(null), 5000);
  };

  const handleError = (error: string) => {
    setErrorMessages(prev => [...prev, error]);
    setTimeout(() => {
      setErrorMessages(prev => prev.slice(1));
    }, 7000);
  };

  const updateMemberGroup = (index: number, updates: Partial<MemberGroup>) => {
    setMemberGroups(prev => {
      const newGroups = [...prev];
      newGroups[index] = { ...newGroups[index], ...updates };
      return newGroups;
    });
  };

  const clearAllGroups = () => {
    setMemberGroups([]);
    setErrorMessages([]);
    setSuccessMessage(null);
  };

  const getUploadStats = () => {
    if (memberGroups.length === 0) return null;
    
    const totalRows = memberGroups.reduce((sum, g) => sum + g.rows.length, 0);
    const validatedCount = memberGroups.filter(g => g.validationResult?.success).length;
    const uploadedCount = memberGroups.filter(g => g.uploadResult?.success).length;
    
    return { totalRows, validatedCount, uploadedCount };
  };

  const stats = getUploadStats();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2 text-slate-900">
            Excel → Cards by Member → Upload to DAR
          </h1>
          <p className="text-lg text-slate-600">
            Upload Excel files, group by member, and sync to Google Sheets
          </p>
        </div>

        {/* Error Messages */}
        {errorMessages.length > 0 && (
          <div className="space-y-2 mb-6">
            {errorMessages.map((msg, idx) => (
              <Alert key={idx} className="border-red-200 bg-red-50">
                <AlertCircle className="h-4 w-4 text-red-600 mr-2 inline" />
                <AlertDescription className="text-red-800">
                  {msg}
                </AlertDescription>
              </Alert>
            ))}
          </div>
        )}

        {/* Success Message */}
        {successMessage && (
          <Alert className="border-green-200 bg-green-50 mb-6">
            <CheckCircle className="h-4 w-4 text-green-600 mr-2 inline" />
            <AlertDescription className="text-green-800">
              {successMessage}
            </AlertDescription>
          </Alert>
        )}

        {/* File Upload */}
        <FileUpload
          onFileProcessed={handleFileProcessed}
          onError={handleError}
          isProcessing={isProcessing}
          setIsProcessing={setIsProcessing}
        />

        {/* Stats Summary */}
        {stats && memberGroups.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white rounded-lg p-4 border border-slate-200 shadow-sm">
              <div className="text-sm font-medium text-slate-600">Member Groups</div>
              <div className="text-3xl font-bold text-slate-900">{memberGroups.length}</div>
            </div>
            <div className="bg-white rounded-lg p-4 border border-slate-200 shadow-sm">
              <div className="text-sm font-medium text-slate-600">Total Rows</div>
              <div className="text-3xl font-bold text-slate-900">{stats.totalRows}</div>
            </div>
            <div className="bg-white rounded-lg p-4 border border-slate-200 shadow-sm">
              <div className="text-sm font-medium text-slate-600">Validated</div>
              <div className="text-3xl font-bold text-green-600">{stats.validatedCount}/{memberGroups.length}</div>
            </div>
            <div className="bg-white rounded-lg p-4 border border-slate-200 shadow-sm">
              <div className="text-sm font-medium text-slate-600">Uploaded</div>
              <div className="text-3xl font-bold text-blue-600">{stats.uploadedCount}/{memberGroups.length}</div>
            </div>
          </div>
        )}

        {/* Member Cards */}
        {memberGroups.length > 0 && (
          <>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-slate-900">Member Groups</h2>
              <Button
                variant="outline"
                onClick={clearAllGroups}
                className="gap-2"
              >
                <X className="h-4 w-4" />
                Clear All
              </Button>
            </div>

            <MemberCards
              memberGroups={memberGroups}
              updateMemberGroup={updateMemberGroup}
              onError={handleError}
            />
          </>
        )}

        {/* Empty State */}
        {memberGroups.length === 0 && !isProcessing && (
          <div className="text-center py-12">
            <p className="text-lg text-slate-600">
              Drop an Excel file above to get started
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
