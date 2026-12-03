'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Plus, Edit, Trash2, Search, Upload, Download, ChevronDown } from 'lucide-react';
import { boothCommitteeApi, boothsApi } from '@/lib/api';
import { useLanguage } from '@/context/LanguageContext';

export default function BoothCommitteeList({ hideHeader = false, onBulkUploadClick, triggerAdd = 0 }) {
  const { t } = useLanguage();
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLocalityId, setSelectedLocalityId] = useState('');
  const [selectedBoothId, setSelectedBoothId] = useState('');
  const [localities, setLocalities] = useState([]);
  const [booths, setBooths] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [localityDropdownOpen, setLocalityDropdownOpen] = useState(false);
  const [localitySearchTerm, setLocalitySearchTerm] = useState('');
  const localityDropdownRef = useRef(null);
  const [formData, setFormData] = useState({
    boothId: '',
    position: '',
    workerName: '',
    mobileNumber: '',
    remarks: '',
  });

  // Open add form when parent triggers it
  useEffect(() => {
    if (triggerAdd > 0) {
      setEditingMember(null);
      setFormData({ boothId: selectedBoothId, position: '', workerName: '', mobileNumber: '', remarks: '' });
      setShowForm(true);
    }
  }, [triggerAdd]);

  // Load booths and extract localities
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

  const filteredLocalities = localities.filter(l =>
    l && l.name && l.name.toLowerCase().includes(localitySearchTerm.toLowerCase())
  );

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (localityDropdownRef.current && !localityDropdownRef.current.contains(e.target)) {
        setLocalityDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!selectedLocalityId) return;
    const boothsInLocality = booths.filter(b => b.localityId === selectedLocalityId);
    if (boothsInLocality.length > 0) {
      setSelectedBoothId(boothsInLocality[0].id);
    } else {
      setSelectedBoothId('');
    }
  }, [selectedLocalityId, booths]);

  useEffect(() => {
    if (!selectedBoothId) return;
    const loadMembers = async () => {
      setLoading(true);
      try {
        const res = await boothCommitteeApi.list({ boothId: selectedBoothId });
        if (res?.success) {
          setMembers(res.data?.members || []);
        }
      } catch (err) {
        console.error('Failed to load members:', err);
      } finally {
        setLoading(false);
      }
    };
    loadMembers();
  }, [selectedBoothId]);

  const filteredMembers = members.filter(m =>
    m.workerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.mobileNumber.includes(searchTerm) ||
    m.villageName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSave = async () => {
    if (!formData.boothId || !formData.position || !formData.workerName || !formData.mobileNumber) {
      alert(t("boothCommittee.requiredFields"));
      return;
    }

    const selectedLocality = localities.find(l => l.id === selectedLocalityId);
    const dataToSend = {
      boothId: formData.boothId,
      villageName: selectedLocality?.name || '',
      position: formData.position,
      workerName: formData.workerName,
      mobileNumber: formData.mobileNumber,
      remarks: formData.remarks || undefined,
    };

    try {
      let res;
      if (editingMember) {
        res = await boothCommitteeApi.update(editingMember.id, dataToSend);
      } else {
        res = await boothCommitteeApi.create(dataToSend);
      }

      if (res?.success) {
        alert(editingMember ? t("boothCommittee.memberUpdated") : t("boothCommittee.memberAdded"));
        setShowForm(false);
        setEditingMember(null);
        setFormData({ boothId: '', position: '', workerName: '', mobileNumber: '' });
        const listRes = await boothCommitteeApi.list({ boothId: selectedBoothId });
        if (listRes?.success) {
          setMembers(listRes.data?.members || []);
        }
      }
    } catch (err) {
      alert('Error: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleDelete = async (id) => {
    if (!confirm(t("boothCommittee.confirmDelete"))) return;
    try {
      const res = await boothCommitteeApi.delete(id);
      if (res?.success) {
        setMembers(members.filter(m => m.id !== id));
        alert(t("boothCommittee.memberDeleted"));
      }
    } catch (err) {
      alert('Error: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleEdit = (member) => {
    setEditingMember(member);
    const booth = booths.find(b => b.id === member.boothId);
    if (booth) {
      setSelectedLocalityId(booth.localityId);
    }
    setFormData({
      boothId: member.boothId,
      position: member.position || '',
      workerName: member.workerName,
      mobileNumber: member.mobileNumber,
      remarks: member.remarks || '',
    });
    setShowForm(true);
  };

  return (
    <div>
      {!hideHeader && (
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900">{t("boothCommittee.title")}</h1>
          <p className="text-slate-600 mt-1">{t("boothCommittee.subtitle")}</p>
        </div>
      )}

      {/* Controls */}
      <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
        <div className="flex gap-4 flex-wrap">
          {/* Searchable Locality Dropdown */}
          <div ref={localityDropdownRef} className="relative w-64">
            <button
              onClick={() => setLocalityDropdownOpen(!localityDropdownOpen)}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-left bg-white flex items-center justify-between hover:bg-slate-50"
            >
              <span>{localities.find(l => l.id === selectedLocalityId)?.name || t("boothCommittee.selectLocality")}</span>
              <ChevronDown size={16} className={`transform transition-transform ${localityDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {localityDropdownOpen && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-300 rounded-lg shadow-lg z-50">
                <input
                  type="text"
                  placeholder={t("boothCommittee.searchLocalities")}
                  value={localitySearchTerm}
                  onChange={(e) => setLocalitySearchTerm(e.target.value)}
                  className="w-full px-4 py-2 border-b border-slate-200 rounded-t-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  autoFocus
                />
                <div className="max-h-48 overflow-y-auto">
                  {filteredLocalities.length > 0 ? (
                    filteredLocalities.map(l => (
                      <button
                        key={l.id}
                        onClick={() => {
                          setSelectedLocalityId(l.id);
                          setLocalityDropdownOpen(false);
                          setLocalitySearchTerm('');
                        }}
                        className={`w-full text-left px-4 py-2 hover:bg-blue-50 border-b border-slate-100 last:border-0 flex items-center justify-between ${
                          selectedLocalityId === l.id ? 'bg-blue-50 text-blue-600 font-semibold' : 'text-slate-700'
                        }`}
                      >
                        {l.name}
                        {selectedLocalityId === l.id && <span className="text-blue-600">✓</span>}
                      </button>
                    ))
                  ) : (
                    <div className="px-4 py-6 text-center text-slate-500 text-sm">{t("boothCommittee.noLocalities")}</div>
                  )}
                </div>
              </div>
            )}
          </div>

          <select
            value={selectedBoothId}
            onChange={(e) => setSelectedBoothId(e.target.value)}
            className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium"
          >
            <option value="">{t("boothCommittee.selectBooth")}</option>
            {booths
              .filter(b => b.localityId === selectedLocalityId)
              .map(b => (
                <option key={b.id} value={b.id}>
                  Booth #{b.boothNumber} - {b.name}
                </option>
              ))}
          </select>

          <div className="flex-1 relative">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder={t("boothCommittee.searchPlaceholder")}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
        </div>
      </div>

      {/* Members Table */}
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-500">{t("boothCommittee.loading")}</div>
        ) : filteredMembers.length === 0 ? (
          <div className="p-8 text-center text-slate-500">{t("boothCommittee.noMembers")}</div>
        ) : (
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-900">{t("boothCommittee.colMemberName")}</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-900">{t("boothCommittee.colPosition")}</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-900">{t("boothCommittee.colMobile")}</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-900">Remarks</th>
                <th className="px-6 py-3 text-right text-xs font-semibold text-slate-900">{t("boothCommittee.colActions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredMembers.map(member => (
                <tr key={member.id} className="hover:bg-slate-50">
                  <td className="px-6 py-3 text-sm font-medium text-slate-900">{member.workerName}</td>
                  <td className="px-6 py-3 text-sm text-slate-600">{member.position || '—'}</td>
                  <td className="px-6 py-3 text-sm text-slate-600">{member.mobileNumber}</td>
                  <td className="px-6 py-3 text-sm text-slate-500 max-w-xs truncate">{member.remarks || '—'}</td>
                  <td className="px-6 py-3 text-right">
                    <button
                      onClick={() => handleEdit(member)}
                      className="text-blue-600 hover:text-blue-700 mr-3 inline"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(member.id)}
                      className="text-red-600 hover:text-red-700 inline"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Form Modal */}
      {showForm && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 }}>
          <div style={{ backgroundColor: "#fff", borderRadius: "12px", padding: "24px", maxWidth: "480px", width: "100%", margin: "0 16px", boxShadow: "0 20px 60px rgba(0,0,0,0.3)" }}>
            <h2 style={{ fontSize: "18px", fontWeight: "700", color: "#021A32", marginBottom: "20px" }}>
              {editingMember ? t("boothCommittee.editMember") : t("boothCommittee.addMemberModal")}
            </h2>

            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div>
                <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#374151", marginBottom: "6px" }}>
                  {t("boothCommittee.fieldBooth")} <span style={{ color: "#DC2626" }}>*</span>
                </label>
                <select
                  value={formData.boothId}
                  onChange={(e) => setFormData({ ...formData, boothId: e.target.value })}
                  style={{ width: "100%", padding: "8px 12px", border: "1px solid #D1D5DB", borderRadius: "8px", fontSize: "13px", color: "#0F172A", backgroundColor: "#fff" }}
                >
                  <option value="">{t("boothCommittee.selectBooth")}</option>
                  {booths
                    .filter(b => b.localityId === selectedLocalityId)
                    .map(b => (
                      <option key={b.id} value={b.id}>
                        Booth #{b.boothNumber} - {b.name}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#374151", marginBottom: "6px" }}>
                  {t("boothCommittee.fieldPosition")} <span style={{ color: "#DC2626" }}>*</span>
                </label>
                <input
                  type="text"
                  value={formData.position}
                  onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                  style={{ width: "100%", padding: "8px 12px", border: "1px solid #D1D5DB", borderRadius: "8px", fontSize: "13px", color: "#0F172A", boxSizing: "border-box" }}
                  placeholder={t("boothCommittee.fieldPositionPlaceholder")}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#374151", marginBottom: "6px" }}>
                  {t("boothCommittee.fieldMemberName")} <span style={{ color: "#DC2626" }}>*</span>
                </label>
                <input
                  type="text"
                  value={formData.workerName}
                  onChange={(e) => setFormData({ ...formData, workerName: e.target.value })}
                  style={{ width: "100%", padding: "8px 12px", border: "1px solid #D1D5DB", borderRadius: "8px", fontSize: "13px", color: "#0F172A", boxSizing: "border-box" }}
                  placeholder={t("boothCommittee.fieldMemberPlaceholder")}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#374151", marginBottom: "6px" }}>
                  {t("boothCommittee.fieldMobile")} <span style={{ color: "#DC2626" }}>*</span>
                </label>
                <input
                  type="tel"
                  value={formData.mobileNumber}
                  onChange={(e) => setFormData({ ...formData, mobileNumber: e.target.value })}
                  style={{ width: "100%", padding: "8px 12px", border: "1px solid #D1D5DB", borderRadius: "8px", fontSize: "13px", color: "#0F172A", boxSizing: "border-box" }}
                  placeholder={t("boothCommittee.fieldMobilePlaceholder")}
                  maxLength="15"
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#374151", marginBottom: "6px" }}>
                  Remarks / Others
                </label>
                <textarea
                  value={formData.remarks}
                  onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                  style={{ width: "100%", padding: "8px 12px", border: "1px solid #D1D5DB", borderRadius: "8px", fontSize: "13px", color: "#0F172A", boxSizing: "border-box", minHeight: "72px", resize: "vertical" }}
                  placeholder="Any additional notes (optional)"
                  maxLength="500"
                />
              </div>
            </div>

            <div style={{ display: "flex", gap: "12px", marginTop: "24px" }}>
              <button
                onClick={() => setShowForm(false)}
                style={{ flex: 1, padding: "10px 16px", border: "1px solid #D1D5DB", borderRadius: "8px", fontSize: "13px", fontWeight: "600", color: "#374151", backgroundColor: "#fff", cursor: "pointer" }}
              >
                {t("boothCommittee.cancel")}
              </button>
              <button
                onClick={handleSave}
                style={{ flex: 1, padding: "10px 16px", border: "none", borderRadius: "8px", fontSize: "13px", fontWeight: "700", color: "#fff", backgroundColor: "#2563EB", cursor: "pointer" }}
              >
                {t("boothCommittee.save")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
