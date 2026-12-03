'use client';

import React, { useState, useEffect } from 'react';
import { Upload, AlertCircle, CheckCircle, FileSpreadsheet, X } from 'lucide-react';
import { boothCommitteeApi, boothsApi } from '@/lib/api';
import { useLanguage } from '@/context/LanguageContext';

export default function BoothCommitteeBulkUpload({ hideHeader = false }) {
  const { t } = useLanguage();
  const [booths, setBooths] = useState([]);
  const [localities, setLocalities] = useState([]);
  const [selectedLocalityId, setSelectedLocalityId] = useState('');
  const [selectedBoothId, setSelectedBoothId] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewData, setPreviewData] = useState(null);
  const [validating, setValidating] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const loadBooths = async () => {
      try {
        const res = await boothsApi.list();
        if (res?.success) {
          const allBooths = res.data?.booths || [];
          setBooths(allBooths);

          const uniqueLocalities = Array.from(
            new Map(
              allBooths
                .filter(b => b.locality && b.locality.name)
                .map(b => [b.localityId, { id: b.localityId, name: b.locality.name }])
            ).values()
          );
          setLocalities(uniqueLocalities);

          if (uniqueLocalities.length > 0) {
            setSelectedLocalityId(uniqueLocalities[0].id);
          }
        }
      } catch (err) {
        console.error('Failed to load booths:', err);
      }
    };
    loadBooths();
  }, []);

  useEffect(() => {
    if (!selectedLocalityId) return;
    const boothsInLocality = booths.filter(b => b.localityId === selectedLocalityId);
    setSelectedBoothId(boothsInLocality.length > 0 ? boothsInLocality[0].id : '');
  }, [selectedLocalityId, booths]);

  const handleFileChange = (event) => {
    const file = event.target.files[0];
    if (!file) return;
    setSelectedFile(file);
    setPreviewData(null);
    // reset input so same file can be re-selected after clearing
    event.target.value = '';
  };

  const handleClearFile = () => {
    setSelectedFile(null);
    setPreviewData(null);
  };

  const handleValidate = async () => {
    if (!selectedBoothId) {
      alert(t('boothCommittee.pleaseSelectBooth'));
      return;
    }
    if (!selectedFile) {
      alert('Please select an Excel file first');
      return;
    }

    setValidating(true);
    try {
      const formData = new FormData();
      formData.append('boothId', selectedBoothId);
      formData.append('file', selectedFile);

      const res = await boothCommitteeApi.validateBulk(formData);
      if (res?.success) {
        setPreviewData(res.data);
      } else {
        alert(res?.message || 'Validation failed');
      }
    } catch (err) {
      alert('Error: ' + (err?.message || 'Validation failed'));
    } finally {
      setValidating(false);
    }
  };

  const handleUpload = async () => {
    if (!previewData?.validRecords?.length) {
      alert(t('boothCommittee.noRecordsToUpload'));
      return;
    }

    setUploading(true);
    try {
      const res = await boothCommitteeApi.confirmBulk({ records: previewData.validRecords });
      if (res?.success) {
        alert(`${res.data.created} records uploaded successfully!`);
        setSelectedFile(null);
        setPreviewData(null);
      } else {
        alert(res?.message || 'Upload failed');
      }
    } catch (err) {
      alert('Error: ' + (err?.message || 'Upload failed'));
    } finally {
      setUploading(false);
    }
  };

  const validCount = previewData?.validCount ?? 0;
  const errorCount = previewData?.errorCount ?? previewData?.errors?.length ?? 0;

  return (
    <div>
      {!hideHeader && (
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900">{t('boothCommittee.bulkTitle')}</h1>
          <p className="text-slate-600 mt-1">{t('boothCommittee.bulkSubtitle')}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Instructions */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="font-semibold text-blue-900 mb-3">📋 Required Excel Columns</h3>
          <div className="space-y-1 mb-4">
            {[
              ['Village Name', 'required'],
              ['Position', 'required'],
              ['Worker Name', 'required'],
              ['Mobile Number', 'required, 10–15 digits'],
              ['Remarks', 'optional'],
            ].map(([col, note]) => (
              <div key={col} className="flex items-center gap-2 text-sm">
                <span className="text-green-600 font-bold">✓</span>
                <span className="font-medium text-blue-900">{col}</span>
                <span className="text-blue-600 text-xs">({note})</span>
              </div>
            ))}
          </div>
          <div className="bg-white rounded p-3 font-mono text-xs text-slate-700 overflow-x-auto">
            <div className="text-slate-500">Village Name | Position | Worker Name | Mobile Number | Remarks</div>
            <div className="text-blue-600 mt-2">Qadian | President | Sukhdev Singh | 9876543210 | Active</div>
            <div className="text-blue-600">Jattan Patti | Secretary | Kulwant Rai | 9123456789 |</div>
          </div>
          <p className="text-xs text-blue-700 mt-3">
            Column headers must match exactly (case-insensitive).
          </p>
        </div>

        {/* Upload Form */}
        <div className="space-y-4">
          {/* Locality */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              {t('boothCommittee.selectLocality')} <span className="text-red-600">*</span>
            </label>
            <select
              value={selectedLocalityId}
              onChange={(e) => setSelectedLocalityId(e.target.value)}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium"
            >
              <option value="">{t('boothCommittee.selectLocality')}</option>
              {localities.map(l => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </select>
          </div>

          {/* Booth */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              {t('boothCommittee.selectBooth')} <span className="text-red-600">*</span>
            </label>
            <select
              value={selectedBoothId}
              onChange={(e) => setSelectedBoothId(e.target.value)}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium"
            >
              <option value="">{t('boothCommittee.selectBooth')}</option>
              {booths
                .filter(b => b.localityId === selectedLocalityId)
                .map(b => (
                  <option key={b.id} value={b.id}>
                    Booth #{b.boothNumber} - {b.name}
                  </option>
                ))}
            </select>
          </div>

          {/* File picker */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Excel File <span className="text-red-600">*</span>
            </label>

            {selectedFile ? (
              <div className="flex items-center gap-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                <FileSpreadsheet className="w-8 h-8 text-green-600 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">{selectedFile.name}</p>
                  <p className="text-xs text-slate-500">
                    {(selectedFile.size / 1024).toFixed(1)} KB
                  </p>
                </div>
                <button
                  onClick={handleClearFile}
                  className="p-1 text-slate-400 hover:text-red-500 rounded"
                  title="Remove file"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <label
                htmlFor="excelFile"
                className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-lg p-6 cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-colors"
              >
                <Upload className="w-8 h-8 text-slate-400 mb-2" />
                <p className="text-sm font-medium text-slate-700">Click to select Excel file</p>
                <p className="text-xs text-slate-500 mt-1">.xlsx or .xls</p>
                <input
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleFileChange}
                  className="hidden"
                  id="excelFile"
                />
              </label>
            )}
          </div>

          {/* Validate */}
          <button
            onClick={handleValidate}
            disabled={validating || !selectedFile || !selectedBoothId}
            className="w-full bg-blue-600 text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {validating ? (
              <>
                <span className="animate-spin inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                Validating…
              </>
            ) : 'Parse & Validate'}
          </button>
        </div>
      </div>

      {/* Results */}
      {previewData && (
        <div className="mt-6 space-y-4">
          {/* Stats */}
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: 'Total Rows', value: validCount + errorCount, color: 'slate' },
              { label: 'Valid',      value: validCount,              color: 'green' },
              { label: 'Errors',     value: errorCount,              color: errorCount > 0 ? 'red' : 'green' },
            ].map(({ label, value, color }) => (
              <div key={label} className={`bg-${color}-50 border border-${color}-200 rounded-lg p-4 text-center`}>
                <p className={`text-2xl font-bold text-${color}-700`}>{value}</p>
                <p className={`text-xs font-medium text-${color}-600 mt-1`}>{label}</p>
              </div>
            ))}
          </div>

          {/* Valid records preview */}
          {validCount > 0 && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-3">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <span className="font-semibold text-green-900">{validCount} valid record{validCount !== 1 ? 's' : ''} ready to upload</span>
              </div>
              <div className="bg-white rounded overflow-hidden max-h-48 overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="bg-green-50 sticky top-0">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium text-green-900">Worker Name</th>
                      <th className="px-3 py-2 text-left font-medium text-green-900">Position</th>
                      <th className="px-3 py-2 text-left font-medium text-green-900">Mobile</th>
                      <th className="px-3 py-2 text-left font-medium text-green-900">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-green-100">
                    {previewData.validRecords.slice(0, 10).map((r, i) => (
                      <tr key={i} className="hover:bg-green-50">
                        <td className="px-3 py-2">{r.workerName}</td>
                        <td className="px-3 py-2">{r.position}</td>
                        <td className="px-3 py-2">{r.mobileNumber}</td>
                        <td className="px-3 py-2 text-slate-500">{r.remarks || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {validCount > 10 && (
                  <div className="px-3 py-2 text-center text-xs text-slate-500 border-t">
                    … and {validCount - 10} more
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Errors */}
          {previewData.errors?.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-3">
                <AlertCircle className="w-5 h-5 text-red-600" />
                <span className="font-semibold text-red-900">{previewData.errors.length} validation error{previewData.errors.length !== 1 ? 's' : ''}</span>
              </div>
              <div className="bg-white rounded max-h-40 overflow-y-auto">
                {previewData.errors.map((err, i) => (
                  <div key={i} className="px-3 py-2 border-b text-xs text-red-700 last:border-0">{err}</div>
                ))}
              </div>
            </div>
          )}

          {/* Upload button */}
          {validCount > 0 && (
            <button
              onClick={handleUpload}
              disabled={uploading}
              className="w-full bg-green-600 text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-green-700 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {uploading ? (
                <>
                  <span className="animate-spin inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                  Uploading…
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  Upload {validCount} Record{validCount !== 1 ? 's' : ''}
                </>
              )}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
