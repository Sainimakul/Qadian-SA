'use client';
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { useLanguage } from '@/context/LanguageContext';
import { voterDisplayName, voterRelativeName } from '@/lib/voterName';
import { useLayout } from '@/context/LayoutContext';
import {
  Search, Upload, Download, Plus, X, Eye,
  Edit2, Trash2, ChevronLeft, ChevronRight,
  Users, Phone, Briefcase, Camera, Crown,
  CheckCircle, RefreshCw, ChevronDown, UserPlus,
  Home, AlertTriangle, UserCheck, Link,
  FileSpreadsheet, User,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { BASE_URL } from '@/lib/api/config';
import { tokenStorage } from '@/storage/tokenStorage';
import { votersApi, voterFamiliesApi, boothsApi } from '@/lib/api';
import SearchableSelect from '@/components/ui/SearchableSelect';

// ─────────────────────────────────────────────
//  Constants
// ─────────────────────────────────────────────

const VOTER_SIDES = [
  { value: 'BJP',      label: 'BJP',      color: '#c2440a', bg: '#FFF3E0' },
  { value: 'AAP',      label: 'AAP',      color: '#b71c1c', bg: '#FFEBEE' },
  { value: 'SAD',      label: 'SAD',      color: '#1a237e', bg: '#E8EAF6' },
  { value: 'Congress', label: 'INC',      color: '#1b5e20', bg: '#E8F5E9' },
  { value: 'INLD',     label: 'INLD',     color: '#0d47a1', bg: '#E3F2FD' },
  { value: 'BSP',      label: 'BSP',      color: '#004d40', bg: '#E0F2F1' },
  { value: 'Other',    label: 'Other',    color: '#37474f', bg: '#ECEFF1' },
  { value: 'Swing',    label: 'Swing ⚡',  color: '#e65100', bg: '#FFF8E1' },
];

export const GENDER_LABELS = { M: 'Male', F: 'Female', O: 'Other', Male: 'Male', Female: 'Female', 'Third gender': 'Other' };

export const SIDE_CARD_COLORS = {
  BJP:      { bg: '#fff7ed', border: '#fed7aa', accent: '#ea580c', photoBg: '#c2440a' },
  AAP:      { bg: '#fef2f2', border: '#fecaca', accent: '#dc2626', photoBg: '#b71c1c' },
  SAD:      { bg: '#eef2ff', border: '#c7d2fe', accent: '#4338ca', photoBg: '#1a237e' },
  Congress: { bg: '#f0fdf4', border: '#bbf7d0', accent: '#16a34a', photoBg: '#1b5e20' },
  INLD:     { bg: '#eff6ff', border: '#bfdbfe', accent: '#2563eb', photoBg: '#0d47a1' },
  BSP:      { bg: '#f0fdfa', border: '#99f6e4', accent: '#0d9488', photoBg: '#004d40' },
  Other:    { bg: '#f8fafc', border: '#cbd5e1', accent: '#64748b', photoBg: '#37474f' },
  Swing:    { bg: '#fffbeb', border: '#fde68a', accent: '#d97706', photoBg: '#e65100' },
  Unknown:  { bg: '#ffffff', border: '#e5e7eb', accent: '#9ca3af', photoBg: '#9ca3af' },
};

const OCCUPATIONS = [
  'Doctor', 'Nurse', 'Pharmacist', 'Dentist',
  'Engineer (Civil)', 'Engineer (Computer)', 'Engineer (Mechanical)',
  'Engineer (Electrical)', 'Engineer (Chemical)',
  'Software Developer', 'IT Professional',
  'Teacher', 'Professor', 'Principal',
  'Lawyer', 'Accountant', 'Chartered Accountant', 'Banker',
  'Government Employee', 'Police Officer', 'Army / Defence',
  'Farmer', 'Agricultural Laborer',
  'Shopkeeper', 'Trader / Businessman',
  'Transporter / Driver', 'Auto Rickshaw Driver',
  'Electrician', 'Plumber', 'Carpenter',
  'Mason / Construction Worker', 'Painter',
  'Tailor', 'Beautician', 'Barber',
  'Chef / Cook', 'Hotel / Restaurant Staff',
  'Petrol Pump Worker', 'Factory Worker',
  'Security Guard', 'Mechanic', 'Welder',
  'Goldsmith / Jeweler', 'Priest / Religious Leader',
  'Social Worker / NGO', 'Media / Journalist',
  'Artist / Performer', 'Sports Person',
  'Housewife', 'Student', 'Retired', 'Unemployed',
  'Other',
];

const fileToBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload  = () => resolve(reader.result);
    reader.onerror = reject;
  });

// ─────────────────────────────────────────────
//  Small reusable components
// ─────────────────────────────────────────────

const StatCard = ({ label, value, sub, color = '#1976d2', icon }) => (
  <div style={{
    flex: '1 1 160px', background: '#fff', border: '1px solid #E4E7EC',
    borderRadius: 12, padding: '14px 18px',
    display: 'flex', alignItems: 'center', gap: 12,
  }}>
    {icon && (
      <div style={{
        width: 38, height: 38, borderRadius: 8, flexShrink: 0,
        backgroundColor: color + '18',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        {icon}
      </div>
    )}
    <div style={{ minWidth: 0 }}>
      <p style={{ fontSize: 11, color: '#667085', fontWeight: 500, margin: '0 0 2px', whiteSpace: 'nowrap' }}>{label}</p>
      <p style={{ fontSize: 22, fontWeight: 700, color, margin: '0 0 1px', lineHeight: 1 }}>{value}</p>
      {sub && <p style={{ fontSize: 11, color: '#98A2B3', margin: 0 }}>{sub}</p>}
    </div>
  </div>
);

const ImportStatusBadge = ({ status }) => {
  const colors = {
    completed:  { bg: '#dcfce7', color: '#166534' },
    processing: { bg: '#fef9c3', color: '#854d0e' },
    failed:     { bg: '#fee2e2', color: '#991b1b' },
    rolled_back:{ bg: '#f3f4f6', color: '#374151' },
  };
  const s = colors[status] || colors.processing;
  return (
    <span style={{
      padding: '2px 10px', borderRadius: 99, fontSize: 12, fontWeight: 600,
      background: s.bg, color: s.color,
    }}>
      {status?.replace(/_/g, ' ')}
    </span>
  );
};

const ModalShell = ({ title, subtitle, onClose, children, width = 700, height = '84vh', maxHeight = '90vh', zIndex = 1000 }) => (
  <div style={{
    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)',
    zIndex, display: 'flex', alignItems: 'center', justifyContent: 'center',
    padding: 20,
  }}>
    <div style={{
      background: '#fff', borderRadius: 16, width: '100%', maxWidth: width,
      height, maxHeight, display: 'flex', flexDirection: 'column', overflow: 'hidden',
    }}>
      <div style={{
        padding: '20px 24px 16px', borderBottom: '1px solid #f0f0f0',
        display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexShrink: 0,
      }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#111' }}>{title}</h2>
          {subtitle && <p style={{ margin: '4px 0 0', fontSize: 13, color: '#6b7280' }}>{subtitle}</p>}
        </div>
        <button onClick={onClose} style={{
          background: 'none', border: 'none', cursor: 'pointer',
          padding: 4, borderRadius: 6, color: '#6b7280', flexShrink: 0,
        }}>
          <X size={20} />
        </button>
      </div>
      <div style={{ overflowY: 'auto', flex: 1 }}>{children}</div>
    </div>
  </div>
);

const VoterSideChip = ({ value, size = 'sm' }) => {
  const side = VOTER_SIDES.find(s => s.value === value);
  if (!side) return null;
  return (
    <span style={{
      display: 'inline-block',
      padding: size === 'sm' ? '2px 8px' : '4px 12px',
      borderRadius: 99, fontSize: size === 'sm' ? 11 : 13, fontWeight: 600,
      color: side.color, background: side.bg,
    }}>
      {side.label}
    </span>
  );
};

const InitialsAvatar = ({ name, size = 48 }) => {
  const initials = name
    ? name.split(' ').filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('')
    : '?';
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%',
      background: '#e8eaf6', display: 'flex', alignItems: 'center',
      justifyContent: 'center', fontWeight: 700,
      fontSize: size > 40 ? size * 0.35 : size * 0.4,
      color: '#3f51b5', flexShrink: 0,
    }}>
      {initials}
    </div>
  );
};

// ─────────────────────────────────────────────
//  VoterDetailModal — 4 tabs
// ─────────────────────────────────────────────

export const VoterDetailModal = ({ voter: initialVoter, onClose, onVoterUpdated, onDelete, zIndex = 1100 }) => {
  const { t, langCode } = useLanguage();
  const [voter, setVoter]             = useState(initialVoter);
  const [activeTab, setActiveTab]     = useState('info');

  // Profile tab state
  const [phone, setPhone]             = useState(initialVoter.phone || '');
  const [occupation, setOccupation]   = useState(initialVoter.occupation || '');
  const [occOther, setOccOther]       = useState(initialVoter.occupationOther || '');
  const [profileImg, setProfileImg]   = useState(initialVoter.profileImage || null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg]   = useState('');
  const fileRef = useRef(null);

  // Political tab state
  const [localSide, setLocalSide]     = useState(initialVoter.expectedVoterSide || null);
  const [savingSide, setSavingSide]   = useState(false);

  // Contact log state
  const [logs, setLogs]               = useState([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [showLogForm, setShowLogForm] = useState(false);
  const [logForm, setLogForm]         = useState({ date: '', channel: '', outcome: '', followUpRequest: '' });
  const [addingLog, setAddingLog]     = useState(false);
  const [logErr, setLogErr]           = useState('');

  // Delete confirmation
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting]           = useState(false);

  useEffect(() => {
    if (activeTab === 'logs') {
      setLogsLoading(true);
      votersApi.getContactLogs(voter.id)
        .then(d => setLogs(d.data?.logs || []))
        .catch(() => {})
        .finally(() => setLogsLoading(false));
    }
  }, [activeTab, voter.id]);

  const handleImagePick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const b64 = await fileToBase64(file);
    setProfileImg(b64);
  };

  const handleSaveProfile = async () => {
    setSavingProfile(true);
    setProfileMsg('');
    try {
      const data = await votersApi.patch(voter.id, {
        phone:           phone || null,
        occupation:      occupation || null,
        occupationOther: occupation === 'Other' ? (occOther || null) : null,
        profileImage:    profileImg || null,
      });
      const updated = { ...voter, ...data.data?.voter };
      setVoter(updated);
      onVoterUpdated?.(updated);
      setProfileMsg('saved');
      setTimeout(() => setProfileMsg(''), 2500);
    } catch {
      setProfileMsg('error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleVoterSide = async (value) => {
    if (savingSide) return;
    const newVal = localSide === value ? null : value;
    setLocalSide(newVal);
    setSavingSide(true);
    try {
      const data = await votersApi.patch(voter.id, { expectedVoterSide: newVal });
      const updated = { ...voter, ...data.data?.voter };
      setVoter(updated);
      onVoterUpdated?.(updated);
    } catch {
      setLocalSide(voter.expectedVoterSide || null);
    } finally {
      setSavingSide(false);
    }
  };

  const handleAddLog = async () => {
    if (!logForm.date || !logForm.channel || !logForm.outcome) {
      setLogErr(t('voters.contactLog.addEntry'));
      return;
    }
    setAddingLog(true);
    setLogErr('');
    try {
      await votersApi.addContactLog(voter.id, logForm);
      const d = await votersApi.getContactLogs(voter.id);
      setLogs(d.data?.logs || []);
      setShowLogForm(false);
      setLogForm({ date: '', channel: '', outcome: '', followUpRequest: '' });
    } catch {
      setLogErr('Failed to save');
    } finally {
      setAddingLog(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await votersApi.delete(voter.id);
      onDelete?.(voter.id);
      onClose();
    } catch {
      setDeleting(false);
    }
  };

  const name = voterDisplayName(voter, langCode);

  const TABS = [
    { id: 'info',      label: t('voters.detail.tabDetail') },
    { id: 'profile',   label: t('voters.profile.title') },
    { id: 'political', label: t('voters.political.title') },
    { id: 'logs',      label: t('voters.detail.tabLogs') },
  ];

  return (
    <ModalShell title={name} subtitle={`EPIC: ${voter.epicNumber || '—'}`} onClose={onClose} width={740} zIndex={zIndex}>
      {/* Tabs */}
      <div style={{
        display: 'flex', gap: 0, borderBottom: '1px solid #f0f0f0',
        padding: '0 24px', flexShrink: 0, background: '#fafafa',
      }}>
        {TABS.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{
            padding: '12px 16px', border: 'none', background: 'none', cursor: 'pointer',
            fontSize: 13, fontWeight: activeTab === tab.id ? 600 : 400,
            color: activeTab === tab.id ? '#1976d2' : '#6b7280',
            borderBottom: activeTab === tab.id ? '2px solid #1976d2' : '2px solid transparent',
            transition: 'all 0.15s',
          }}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Info tab ── */}
      {activeTab === 'info' && (
        <div style={{ padding: 24 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px 24px' }}>
            {[
              [t('voters.detail.voterNumber'),   voter.voterNumber],
              [t('voters.detail.serialNumber'),  voter.serialNumber],
              [t('voters.detail.epicNumber'),    voter.epicNumber],
              [t('voters.detail.partNumber'),    voter.partNumber],
              [t('voters.detail.sectionNumber'), voter.sectionNumber],
              [t('voters.detail.firstName'),     voter.firstName],
              [t('voters.detail.middleName'),    voter.middleName],
              [t('voters.detail.lastName'),      voter.lastName],
              [t('voters.detail.age'),           voter.age],
              [t('voters.detail.gender'),        voter.gender === 'M' ? 'Male' : voter.gender === 'F' ? 'Female' : voter.gender],
              [t('voters.detail.booth'),         voter.booth ? `#${voter.booth.boothNumber} — ${voter.booth.name}` : '—'],
            ].map(([label, val]) => (
              <div key={label}>
                <p style={{ margin: 0, fontSize: 11, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</p>
                <p style={{ margin: '2px 0 0', fontSize: 14, color: '#111', fontWeight: 500 }}>{val || '—'}</p>
              </div>
            ))}
            <div style={{ gridColumn: '1 / -1' }}>
              <p style={{ margin: 0, fontSize: 11, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{t('voters.detail.address')}</p>
              <p style={{ margin: '2px 0 0', fontSize: 14, color: '#111' }}>{voter.address || '—'}</p>
            </div>
            {voter.family && (
              <div style={{ gridColumn: '1 / -1' }}>
                <p style={{ margin: 0, fontSize: 11, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{t('voters.profile.family')}</p>
                <p style={{ margin: '2px 0 0', fontSize: 14, color: '#111', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Users size={14} color="#6366f1" />
                  {voter.family.name}
                  {voter.isHead && <Crown size={13} color="#f59e0b" />}
                </p>
              </div>
            )}
          </div>
          <div style={{ marginTop: 24, display: 'flex', gap: 10 }}>
            {confirmDelete ? (
              <>
                <span style={{ fontSize: 13, color: '#dc2626', flex: 1, alignSelf: 'center' }}>
                  {t('voters.detail.deleteConfirm')}
                </span>
                <button onClick={handleDelete} disabled={deleting} style={{
                  padding: '8px 16px', borderRadius: 8, border: 'none',
                  background: '#dc2626', color: '#fff', cursor: 'pointer', fontWeight: 600, fontSize: 13,
                }}>
                  {deleting ? 'Deleting…' : 'Confirm'}
                </button>
                <button onClick={() => setConfirmDelete(false)} style={{
                  padding: '8px 16px', borderRadius: 8, border: '1px solid #e5e7eb',
                  background: '#fff', cursor: 'pointer', fontSize: 13,
                }}>
                  Cancel
                </button>
              </>
            ) : (
              <button onClick={() => setConfirmDelete(true)} style={{
                padding: '8px 16px', borderRadius: 8, border: '1px solid #fca5a5',
                background: '#fff', color: '#dc2626', cursor: 'pointer', fontSize: 13,
                display: 'flex', alignItems: 'center', gap: 6,
              }}>
                <Trash2 size={14} /> {t('voters.detail.delete')}
              </button>
            )}
          </div>
        </div>
      )}

      {/* ── Profile tab ── */}
      {activeTab === 'profile' && (
        <div style={{ padding: 24 }}>
          <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>
            {/* Photo */}
            <div style={{ flexShrink: 0 }}>
              <div style={{ position: 'relative', width: 96, height: 96 }}>
                {profileImg
                  ? <img src={profileImg} alt="Profile" style={{ width: 96, height: 96, borderRadius: '50%', objectFit: 'cover', border: '2px solid #e5e7eb' }} />
                  : <InitialsAvatar name={name} size={96} />
                }
                <button
                  onClick={() => fileRef.current?.click()}
                  style={{
                    position: 'absolute', bottom: 0, right: 0,
                    width: 28, height: 28, borderRadius: '50%',
                    background: '#1976d2', border: '2px solid #fff',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <Camera size={13} color="#fff" />
                </button>
                <input ref={fileRef} type="file" accept="image/*" onChange={handleImagePick} style={{ display: 'none' }} />
              </div>
              <p style={{ margin: '8px 0 0', fontSize: 11, color: '#9ca3af', textAlign: 'center' }}>
                {t('voters.profile.uploadPhoto')}
              </p>
            </div>

            {/* Fields */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={{ fontSize: 12, color: '#6b7280', display: 'block', marginBottom: 4 }}>
                  {t('voters.profile.phone')}
                </label>
                <input
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder={t('voters.profile.phonePlaceholder')}
                  style={{
                    width: '100%', boxSizing: 'border-box',
                    padding: '9px 12px', borderRadius: 8, border: '1px solid #e5e7eb',
                    fontSize: 14, outline: 'none',
                  }}
                />
              </div>
              <div>
                <label style={{ fontSize: 12, color: '#6b7280', display: 'block', marginBottom: 4 }}>
                  {t('voters.profile.occupation')}
                </label>
                <select
                  value={occupation}
                  onChange={e => setOccupation(e.target.value)}
                  style={{
                    width: '100%', padding: '9px 12px', borderRadius: 8,
                    border: '1px solid #e5e7eb', fontSize: 14, outline: 'none', background: '#fff',
                  }}
                >
                  <option value="">{t('voters.profile.selectOccupation')}</option>
                  {OCCUPATIONS.map(o => (
                    <option key={o} value={o}>{o}</option>
                  ))}
                </select>
                {occupation === 'Other' && (
                  <input
                    value={occOther}
                    onChange={e => setOccOther(e.target.value)}
                    placeholder={t('voters.profile.occupationOther')}
                    style={{
                      width: '100%', boxSizing: 'border-box', marginTop: 8,
                      padding: '9px 12px', borderRadius: 8, border: '1px solid #e5e7eb',
                      fontSize: 14, outline: 'none',
                    }}
                  />
                )}
              </div>
              <div>
                <p style={{ margin: 0, fontSize: 12, color: '#6b7280', marginBottom: 4 }}>
                  {t('voters.profile.family')}
                </p>
                <p style={{ margin: 0, fontSize: 14, color: '#111', display: 'flex', alignItems: 'center', gap: 6 }}>
                  {voter.family
                    ? <><Users size={14} color="#6366f1" /> {voter.family.name} {voter.isHead && <Crown size={13} color="#f59e0b" />}</>
                    : <span style={{ color: '#9ca3af' }}>{t('voters.profile.noFamily')}</span>
                  }
                </p>
              </div>
            </div>
          </div>

          <div style={{ marginTop: 20, display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              onClick={handleSaveProfile}
              disabled={savingProfile}
              style={{
                padding: '9px 20px', borderRadius: 8, border: 'none',
                background: '#1976d2', color: '#fff', cursor: savingProfile ? 'not-allowed' : 'pointer',
                fontWeight: 600, fontSize: 14, opacity: savingProfile ? 0.7 : 1,
              }}
            >
              {savingProfile ? t('voters.profile.saving') : t('voters.profile.save')}
            </button>
            {profileMsg === 'saved' && (
              <span style={{ fontSize: 13, color: '#16a34a', display: 'flex', alignItems: 'center', gap: 4 }}>
                <CheckCircle size={14} /> {t('voters.profile.saved')}
              </span>
            )}
            {profileMsg === 'error' && (
              <span style={{ fontSize: 13, color: '#dc2626' }}>Error saving</span>
            )}
          </div>
        </div>
      )}

      {/* ── Political tab ── */}
      {activeTab === 'political' && (
        <div style={{ padding: 24 }}>
          <div style={{ marginBottom: 8 }}>
            <p style={{ margin: 0, fontSize: 15, fontWeight: 600, color: '#111' }}>
              {t('voters.political.expectedSide')}
            </p>
            <p style={{ margin: '4px 0 16px', fontSize: 12, color: '#9ca3af' }}>
              {t('voters.political.clickToSave')}
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {VOTER_SIDES.map(side => {
              const isSelected = localSide === side.value;
              return (
                <button
                  key={side.value}
                  onClick={() => handleVoterSide(side.value)}
                  disabled={savingSide}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                    padding: '8px 18px', borderRadius: 99, cursor: 'pointer',
                    fontWeight: 600, fontSize: 14,
                    background:   isSelected ? side.color : '#F9FAFB',
                    color:        isSelected ? '#fff'     : '#374151',
                    border:       isSelected ? `2px solid ${side.color}` : '2px solid #E5E7EB',
                    transition:   'all 0.15s',
                    opacity:      savingSide ? 0.6 : 1,
                  }}
                >
                  {!isSelected && (
                    <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: side.color, flexShrink: 0, display: 'inline-block' }} />
                  )}
                  {side.label}
                </button>
              );
            })}
          </div>
          {savingSide && (
            <p style={{ marginTop: 12, fontSize: 12, color: '#6b7280', display: 'flex', alignItems: 'center', gap: 6 }}>
              <RefreshCw size={13} style={{ animation: 'spin 1s linear infinite' }} />
              {t('voters.political.saving')}
            </p>
          )}
          {localSide && !savingSide && (
            <div style={{ marginTop: 16 }}>
              <button
                onClick={() => handleVoterSide(localSide)}
                style={{
                  background: 'none', border: 'none', cursor: 'pointer',
                  fontSize: 12, color: '#9ca3af', textDecoration: 'underline',
                }}
              >
                {t('voters.political.clearSide')}
              </button>
            </div>
          )}
          <p style={{ marginTop: 16, fontSize: 12, color: '#d97706', display: 'flex', alignItems: 'center', gap: 6 }}>
            ⚡ {t('voters.political.swingNote')}
          </p>
        </div>
      )}

      {/* ── Contact Log tab ── */}
      {activeTab === 'logs' && (
        <div style={{ padding: 24 }}>
          {!showLogForm && (
            <button
              onClick={() => setShowLogForm(true)}
              style={{
                padding: '8px 16px', borderRadius: 8, border: '1px dashed #d1d5db',
                background: '#fafafa', cursor: 'pointer', fontSize: 13,
                color: '#374151', marginBottom: 16,
              }}
            >
              {t('voters.contactLog.addEntry')}
            </button>
          )}
          {showLogForm && (
            <div style={{
              background: '#f8fafc', border: '1px solid #e5e7eb', borderRadius: 10,
              padding: 16, marginBottom: 16,
            }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, color: '#6b7280', display: 'block', marginBottom: 4 }}>{t('voters.contactLog.date')}</label>
                  <input type="date" value={logForm.date} onChange={e => setLogForm(f => ({ ...f, date: e.target.value }))}
                    style={{ width: '100%', boxSizing: 'border-box', padding: '8px 10px', borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 13, outline: 'none' }} />
                </div>
                <div>
                  <label style={{ fontSize: 12, color: '#6b7280', display: 'block', marginBottom: 4 }}>{t('voters.contactLog.channel')}</label>
                  <select value={logForm.channel} onChange={e => setLogForm(f => ({ ...f, channel: e.target.value }))}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 13, outline: 'none', background: '#fff' }}>
                    <option value="">—</option>
                    {['phone','door','whatsapp','event'].map(c => (
                      <option key={c} value={c}>{t(`voters.contactLog.channels.${c}`)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 12, color: '#6b7280', display: 'block', marginBottom: 4 }}>{t('voters.contactLog.outcome')}</label>
                  <select value={logForm.outcome} onChange={e => setLogForm(f => ({ ...f, outcome: e.target.value }))}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 13, outline: 'none', background: '#fff' }}>
                    <option value="">—</option>
                    {['reached','not-reached','callback-requested'].map(o => (
                      <option key={o} value={o}>{t(`voters.contactLog.outcomes.${o}`)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 12, color: '#6b7280', display: 'block', marginBottom: 4 }}>{t('voters.contactLog.followUp')}</label>
                  <input value={logForm.followUpRequest} onChange={e => setLogForm(f => ({ ...f, followUpRequest: e.target.value }))}
                    style={{ width: '100%', boxSizing: 'border-box', padding: '8px 10px', borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 13, outline: 'none' }} />
                </div>
              </div>
              {logErr && <p style={{ margin: '8px 0 0', fontSize: 12, color: '#dc2626' }}>{logErr}</p>}
              <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                <button onClick={handleAddLog} disabled={addingLog} style={{
                  padding: '8px 16px', borderRadius: 8, border: 'none',
                  background: '#1976d2', color: '#fff', cursor: 'pointer', fontWeight: 600, fontSize: 13,
                }}>
                  {addingLog ? '…' : t('voters.contactLog.save')}
                </button>
                <button onClick={() => setShowLogForm(false)} style={{
                  padding: '8px 12px', borderRadius: 8, border: '1px solid #e5e7eb',
                  background: '#fff', cursor: 'pointer', fontSize: 13,
                }}>
                  Cancel
                </button>
              </div>
            </div>
          )}
          {logsLoading ? (
            <p style={{ color: '#9ca3af', fontSize: 14 }}>Loading…</p>
          ) : logs.length === 0 ? (
            <p style={{ color: '#9ca3af', fontSize: 14 }}>{t('voters.contactLog.empty')}</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {logs.map(log => (
                <div key={log.id} style={{
                  background: '#f8fafc', borderRadius: 8, padding: '10px 14px',
                  border: '1px solid #e5e7eb',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 600, fontSize: 13, color: '#111' }}>
                      {log.channel?.replace(/-/g, ' ')} — {log.outcome?.replace(/-/g, ' ')}
                    </span>
                    <span style={{ fontSize: 12, color: '#9ca3af' }}>{log.date?.slice(0, 10)}</span>
                  </div>
                  {log.followUpRequest && (
                    <p style={{ margin: '4px 0 0', fontSize: 12, color: '#6b7280' }}>{log.followUpRequest}</p>
                  )}
                  {log.staff && (
                    <p style={{ margin: '4px 0 0', fontSize: 11, color: '#9ca3af' }}>
                      by {log.staff.firstName} {log.staff.lastName}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </ModalShell>
  );
};

// ─────────────────────────────────────────────
//  VoterPickerModal — pick voters to add to family
// ─────────────────────────────────────────────

const VoterPickerModal = ({ family, onClose, onAdded, zIndex = 1050 }) => {
  const { t, langCode } = useLanguage();
  const [search, setSearch]   = useState('');
  const [voters, setVoters]   = useState([]);
  const [loading, setLoading] = useState(false);
  const [adding, setAdding]   = useState({});

  const fetchVoters = useCallback(async (q) => {
    setLoading(true);
    try {
      const params = { search: q, limit: 30 };
      const d = await votersApi.list(params);
      setVoters(d.data?.voters || []);
    } catch {
      setVoters([]);
    } finally {
      setLoading(false);
    }
  }, [family.boothId]);

  useEffect(() => { fetchVoters(''); }, [fetchVoters]);

  useEffect(() => {
    const timer = setTimeout(() => fetchVoters(search), 300);
    return () => clearTimeout(timer);
  }, [search, fetchVoters]);

  const handleAdd = async (voter, shift = false) => {
    if (adding[voter.id]) return;
    setAdding(p => ({ ...p, [voter.id]: true }));
    try {
      await voterFamiliesApi.addMember(family.id, { recordId: voter.id, shift });
      onAdded?.();
      setVoters(prev => prev.filter(v => v.id !== voter.id));
    } catch {
      // show nothing, leave voter in list
    } finally {
      setAdding(p => ({ ...p, [voter.id]: false }));
    }
  };

  const memberIds = new Set((family.members || []).map(m => m.id));

  return (
    <ModalShell title={t('voters.family.addMembers')} subtitle={family.name} onClose={onClose} width={560} zIndex={zIndex}>
      <div style={{ padding: 20 }}>
        <div style={{ position: 'relative', marginBottom: 16 }}>
          <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
          <input
            autoFocus
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={t('voters.family.searchVoters')}
            style={{
              width: '100%', boxSizing: 'border-box',
              padding: '9px 12px 9px 34px', borderRadius: 8,
              border: '1px solid #e5e7eb', fontSize: 13, outline: 'none',
            }}
          />
        </div>
        {loading ? (
          <p style={{ color: '#9ca3af', fontSize: 14, textAlign: 'center', padding: '20px 0' }}>Loading…</p>
        ) : voters.length === 0 ? (
          <p style={{ color: '#9ca3af', fontSize: 14, textAlign: 'center', padding: '20px 0' }}>
            {t('voters.family.noVotersFound')}
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }} >
            {voters.map(v => {
              const isMember = memberIds.has(v.id);
              const vName = voterDisplayName(v, langCode);
              const inOther = v.familyId && v.familyId !== family.id;
              return (
                <div key={v.id} style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '8px 12px', borderRadius: 8,
                  background: isMember ? '#f0fdf4' : '#fafafa',
                  border: '1px solid #e5e7eb',
                }}>
                  {v.profileImage
                    ? <img src={v.profileImage} alt="" style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
                    : <InitialsAvatar name={vName} size={36} />
                  }
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#111' }}>{vName}</p>
                    {voterRelativeName(v, langCode) && (
                      <p style={{ margin: 0, fontSize: 11, color: '#6b7280' }}>
                        {voterRelativeName(v, langCode)}
                      </p>
                    )}
                    <p style={{ margin: 0, fontSize: 11, color: '#9ca3af' }}>
                      {v.age ? `${v.age}y` : ''} {v.gender || ''} • {v.booth?.boothNumber ? `${t('voters.detail.booth') || 'Booth'} ${v.booth.boothNumber}` : ''}
                    </p>
                  </div>
                  {isMember ? (
                    <span style={{ fontSize: 11, color: '#16a34a', fontWeight: 600 }}>
                      {t('voters.family.alreadyMember')}
                    </span>
                  ) : inOther ? (
                    <button
                      onClick={() => handleAdd(v, true)}
                      disabled={!!adding[v.id]}
                      style={{
                        padding: '5px 14px', borderRadius: 6, border: 'none',
                        background: '#b54708', color: '#fff', cursor: 'pointer',
                        fontWeight: 600, fontSize: 12, flexShrink: 0,
                        opacity: adding[v.id] ? 0.6 : 1,
                      }}
                    >
                      {adding[v.id] ? '…' : (t('voters.family.shiftHere') || 'Shift Here')}
                    </button>
                  ) : (
                    <button
                      onClick={() => handleAdd(v)}
                      disabled={!!adding[v.id]}
                      style={{
                        padding: '5px 14px', borderRadius: 6, border: 'none',
                        background: '#1976d2', color: '#fff', cursor: 'pointer',
                        fontWeight: 600, fontSize: 12, flexShrink: 0,
                        opacity: adding[v.id] ? 0.6 : 1,
                      }}
                    >
                      {adding[v.id] ? '…' : t('voters.family.add')}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </ModalShell>
  );
};

// ─────────────────────────────────────────────
//  FamilyDetailModal
// ─────────────────────────────────────────────

const FamilyDetailModal = ({ familyId, onClose, onVoterOpen }) => {
  const { t, langCode } = useLanguage();
  const [family, setFamily]         = useState(null);
  const [loading, setLoading]       = useState(true);
  const [showPicker, setShowPicker] = useState(false);
  const [editName, setEditName]     = useState(false);
  const [nameVal, setNameVal]       = useState('');
  const [savingName, setSavingName] = useState(false);
  const [removing, setRemoving]     = useState({});
  const [confirmDel, setConfirmDel] = useState(false);
  const [deleting, setDeleting]     = useState(false);
  const [markingParty,  setMarkingParty]  = useState(false);
  const [confirmParty,  setConfirmParty]  = useState(null); // { value, label, newValue }

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await voterFamiliesApi.get(familyId);
      setFamily(d.data?.family);
      setNameVal(d.data?.family?.name || '');
    } catch {
      setFamily(null);
    } finally {
      setLoading(false);
    }
  }, [familyId]);

  useEffect(() => { load(); }, [load]);

  const handleSaveName = async () => {
    if (!nameVal.trim()) return;
    setSavingName(true);
    try {
      await voterFamiliesApi.update(family.id, { name: nameVal.trim() });
      setFamily(f => ({ ...f, name: nameVal.trim() }));
      setEditName(false);
    } catch {
      /* ignore */
    } finally {
      setSavingName(false);
    }
  };

  const handleRemoveMember = async (memberId) => {
    setRemoving(p => ({ ...p, [memberId]: true }));
    try {
      await voterFamiliesApi.removeMember(family.id, memberId);
      setFamily(f => ({ ...f, members: f.members.filter(m => m.id !== memberId) }));
    } catch { /* ignore */ }
    finally { setRemoving(p => ({ ...p, [memberId]: false })); }
  };

  const handleSetHead = async (memberId) => {
    try {
      await voterFamiliesApi.update(family.id, { headRecordId: memberId });
      await load();
    } catch { /* ignore */ }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await voterFamiliesApi.remove(family.id);
      onClose(true);
    } catch {
      setDeleting(false);
    }
  };

  const handleMarkPartyAll = (partyValue) => {
    const mems     = family?.members || [];
    if (mems.length === 0) return;
    const alreadyAll = mems.every(m => m.expectedVoterSide === partyValue);
    const newValue   = alreadyAll ? null : partyValue;
    const side       = VOTER_SIDES.find(s => s.value === partyValue);
    setConfirmParty({ value: partyValue, label: side?.label || partyValue, newValue, count: mems.length });
  };

  const handleConfirmParty = async () => {
    if (!confirmParty) return;
    const mems = family?.members || [];
    setMarkingParty(true);
    setConfirmParty(null);
    try {
      await Promise.all(mems.map(m => votersApi.patch(m.id, { expectedVoterSide: confirmParty.newValue })));
      setFamily(f => ({ ...f, members: f.members.map(m => ({ ...m, expectedVoterSide: confirmParty.newValue })) }));
    } catch { /* ignore */ }
    finally { setMarkingParty(false); }
  };

  if (loading) {
    return (
      <ModalShell title="…" onClose={() => onClose(false)} width={720}>
        <div style={{ padding: 40, textAlign: 'center', color: '#9ca3af' }}>Loading…</div>
      </ModalShell>
    );
  }

  if (!family) {
    return (
      <ModalShell title="Not found" onClose={() => onClose(false)} width={500}>
        <div style={{ padding: 40, textAlign: 'center', color: '#dc2626' }}>Family not found.</div>
      </ModalShell>
    );
  }

  const members = family.members || [];

  return (
    <ModalShell
      title={
        editName ? (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input
              value={nameVal}
              onChange={e => setNameVal(e.target.value)}
              autoFocus
              style={{ fontSize: 17, fontWeight: 700, border: 'none', borderBottom: '2px solid #1976d2', outline: 'none', padding: '2px 4px', width: 200 }}
            />
            <button onClick={handleSaveName} disabled={savingName} style={{ padding: '4px 10px', borderRadius: 6, border: 'none', background: '#1976d2', color: '#fff', cursor: 'pointer', fontSize: 13 }}>
              {savingName ? '…' : t('voters.family.save')}
            </button>
            <button onClick={() => setEditName(false)} style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid #e5e7eb', background: '#fff', cursor: 'pointer', fontSize: 13 }}>
              {t('voters.family.cancel')}
            </button>
          </div>
        ) : (
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {family.name}
            <button onClick={() => setEditName(true)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, color: '#9ca3af' }}>
              <Edit2 size={14} />
            </button>
          </span>
        )
      }
      subtitle={`${family.booth ? `${t('voters.detail.booth') || 'Booth'} #${family.booth.boothNumber}` : ''} • ${members.length} ${t('voters.family.members')}`}
      onClose={() => onClose(false)}
      width={720}
    >
      <div style={{ padding: 24 }}>
        {/* Head */}
        {family.head && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 12,
            padding: '10px 14px', borderRadius: 8,
            background: '#fffbeb', border: '1px solid #fcd34d',
            marginBottom: 20,
          }}>
            <Crown size={16} color="#d97706" />
            <div>
              <p style={{ margin: 0, fontSize: 12, color: '#d97706', fontWeight: 600 }}>{t('voters.family.headLabel')}</p>
              <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: '#111' }}>
                {voterDisplayName(family.head, langCode)}
              </p>
              {voterRelativeName(family.head, langCode) && (
                <p style={{ margin: 0, fontSize: 11, color: '#6b7280' }}>
                  {voterRelativeName(family.head, langCode)}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Party preference for whole family */}
        <div style={{ marginBottom: 20, background: '#F9FAFB', border: '1px solid #E4E7EC', borderRadius: 12, padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#344054', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {t('voters.political.expectedSide') || 'Party Preference'}
            </p>
            {markingParty && <span style={{ fontSize: 12, color: '#6b7280' }}>{t('voters.family.saving') || 'Saving…'}</span>}
          </div>

          {confirmParty ? (
            /* Inline confirm strip */
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#fff', border: '1px solid #E4E7EC', borderRadius: 8, padding: '10px 14px' }}>
              <span style={{ flex: 1, fontSize: 13, color: '#344054' }}>
                {confirmParty.newValue
                  ? (t('voters.family.markPartyConfirm') || 'Mark all {n} members as {party} supporters?')
                      .replace('{n}', confirmParty.count).replace('{party}', confirmParty.label)
                  : (t('voters.family.clearPartyConfirm') || 'Clear {party} from all {n} members?')
                      .replace('{n}', confirmParty.count).replace('{party}', confirmParty.label)
                }
              </span>
              <button
                onClick={handleConfirmParty}
                style={{
                  padding: '6px 16px', borderRadius: 7, border: 'none', cursor: 'pointer',
                  background: VOTER_SIDES.find(s => s.value === confirmParty.value)?.color || '#374151',
                  color: '#fff', fontWeight: 600, fontSize: 13, whiteSpace: 'nowrap',
                }}
              >
                {t('voters.family.confirm') || 'Confirm'}
              </button>
              <button
                onClick={() => setConfirmParty(null)}
                style={{
                  padding: '6px 14px', borderRadius: 7, border: '1px solid #E4E7EC',
                  background: '#fff', cursor: 'pointer', fontSize: 13, color: '#344054', whiteSpace: 'nowrap',
                }}
              >
                {t('voters.family.cancel') || 'Cancel'}
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {VOTER_SIDES.map(side => {
                const mems        = family?.members || [];
                const activeCount = mems.filter(m => m.expectedVoterSide === side.value).length;
                const allActive   = mems.length > 0 && activeCount === mems.length;
                return (
                  <button
                    key={side.value}
                    onClick={() => handleMarkPartyAll(side.value)}
                    disabled={markingParty}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 6,
                      padding: '6px 14px', borderRadius: 99, cursor: 'pointer',
                      fontWeight: 600, fontSize: 13,
                      background:  allActive ? side.color : '#fff',
                      color:       allActive ? '#fff'     : '#374151',
                      border:      allActive ? `2px solid ${side.color}` : '2px solid #E5E7EB',
                      opacity:     markingParty ? 0.6 : 1,
                      transition:  'all 0.15s',
                    }}
                  >
                    {!allActive && <span style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: side.color, display: 'inline-block', flexShrink: 0 }} />}
                    {side.label}
                    {activeCount > 0 && !allActive && (
                      <span style={{ background: side.color, color: '#fff', borderRadius: 10, padding: '0 5px', fontSize: 10, fontWeight: 700, minWidth: 16, textAlign: 'center' }}>
                        {activeCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Members grid */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 600, color: '#111' }}>{t('voters.family.members')}</h3>
          <button
            onClick={() => setShowPicker(true)}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '7px 14px', borderRadius: 8, border: '1px solid #1976d2',
              background: '#fff', color: '#1976d2', cursor: 'pointer',
              fontWeight: 600, fontSize: 13,
            }}
          >
            <UserPlus size={14} /> {t('voters.family.addMembers')}
          </button>
        </div>

        {members.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '30px 0', color: '#9ca3af', fontSize: 14 }}>
            No members yet. Click "Add Members" to add voters.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 10 }}>
            {members.map(m => {
              const mName = voterDisplayName(m, langCode);
              const isHead = family.headRecordId === m.id;
              return (
                <div key={m.id} style={{
                  background: '#fafafa', border: '1px solid #e5e7eb',
                  borderRadius: 10, padding: 12, position: 'relative',
                  boxShadow: isHead ? '0 0 0 2px #fcd34d' : 'none',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                    {m.profileImage
                      ? <img src={m.profileImage} alt="" style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover' }} />
                      : <InitialsAvatar name={mName} size={40} />
                    }
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#111', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {mName}
                        {isHead && <Crown size={12} color="#d97706" style={{ marginLeft: 4, verticalAlign: 'middle' }} />}
                      </p>
                      {voterRelativeName(m, langCode) && (
                        <p style={{ margin: 0, fontSize: 11, color: '#6b7280', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {voterRelativeName(m, langCode)}
                        </p>
                      )}
                      <p style={{ margin: 0, fontSize: 11, color: '#9ca3af' }}>{m.age ? `${m.age}y` : ''} {m.gender || ''}</p>
                    </div>
                  </div>
                  {m.expectedVoterSide && <VoterSideChip value={m.expectedVoterSide} />}
                  {m.occupation && <p style={{ margin: '6px 0 0', fontSize: 11, color: '#6b7280' }}>{m.occupation}</p>}
                  <div style={{ display: 'flex', gap: 4, marginTop: 8 }}>
                    <button
                      onClick={() => onVoterOpen?.(m)}
                      style={{ flex: 1, padding: '5px 0', borderRadius: 6, border: '1px solid #e5e7eb', background: '#fff', cursor: 'pointer', fontSize: 11, color: '#374151' }}
                    >
                      {t('voters.family.viewProfile')}
                    </button>
                    {!isHead && (
                      <button
                        onClick={() => handleSetHead(m.id)}
                        title={t('voters.family.setAsHead')}
                        style={{ padding: '5px 8px', borderRadius: 6, border: '1px solid #fcd34d', background: '#fffbeb', cursor: 'pointer' }}
                      >
                        <Crown size={12} color="#d97706" />
                      </button>
                    )}
                    <button
                      onClick={() => handleRemoveMember(m.id)}
                      disabled={!!removing[m.id]}
                      title={t('voters.family.removeFromFamily')}
                      style={{ padding: '5px 8px', borderRadius: 6, border: '1px solid #fca5a5', background: '#fff', cursor: 'pointer' }}
                    >
                      {removing[m.id] ? '…' : <X size={12} color="#dc2626" />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Delete family */}
        <div style={{ marginTop: 24, paddingTop: 16, borderTop: '1px solid #f0f0f0' }}>
          {confirmDel ? (
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <span style={{ fontSize: 13, color: '#dc2626', flex: 1 }}>{t('voters.family.confirmDelete')}</span>
              <button onClick={handleDelete} disabled={deleting} style={{
                padding: '7px 14px', borderRadius: 8, border: 'none',
                background: '#dc2626', color: '#fff', cursor: 'pointer', fontWeight: 600, fontSize: 13,
              }}>
                {deleting ? 'Deleting…' : 'Confirm Delete'}
              </button>
              <button onClick={() => setConfirmDel(false)} style={{
                padding: '7px 14px', borderRadius: 8, border: '1px solid #e5e7eb',
                background: '#fff', cursor: 'pointer', fontSize: 13,
              }}>
                Cancel
              </button>
            </div>
          ) : (
            <button onClick={() => setConfirmDel(true)} style={{
              padding: '7px 14px', borderRadius: 8,
              border: '1px solid #fca5a5', background: '#fff', color: '#dc2626',
              cursor: 'pointer', fontSize: 13, display: 'flex', alignItems: 'center', gap: 6,
            }}>
              <Trash2 size={13} /> {t('voters.family.deleteFamily')}
            </button>
          )}
        </div>
      </div>

      {showPicker && (
        <VoterPickerModal
          family={family}
          onClose={() => setShowPicker(false)}
          onAdded={() => { setShowPicker(false); load(); }}
        />
      )}
    </ModalShell>
  );
};

// ─────────────────────────────────────────────
//  CreateFamilyModal
// ─────────────────────────────────────────────

const CreateFamilyModal = ({ onClose, onCreate }) => {
  const { t, langCode } = useLanguage();
  const [name,         setName]         = useState('');
  const [address,      setAddress]      = useState('');
  const [headQuery,    setHeadQuery]    = useState('');
  const [headResults,  setHeadResults]  = useState([]);
  const [headLoading,  setHeadLoading]  = useState(false);
  const [selectedHead, setSelectedHead] = useState(null);
  const [saving,       setSaving]       = useState(false);
  const [err,          setErr]          = useState('');
  const headDebounce = React.useRef(null);

  const searchHead = (q) => {
    clearTimeout(headDebounce.current);
    if (!q.trim()) { setHeadResults([]); return; }
    headDebounce.current = setTimeout(async () => {
      setHeadLoading(true);
      try {
        const d = await votersApi.list({ search: q, limit: 10 });
        setHeadResults(d.data?.voters || []);
      } catch { setHeadResults([]); }
      finally { setHeadLoading(false); }
    }, 300);
  };

  const handleCreate = async () => {
    if (!name.trim())   { setErr(t('voters.family.familyName') + ' is required'); return; }
    if (!selectedHead)  { setErr(t('voters.family.headRequired') || 'Please select a family head'); return; }
    setSaving(true);
    setErr('');
    try {
      const d = await voterFamiliesApi.create({ name: name.trim(), headRecordId: selectedHead.id, address: address || null });
      onCreate?.(d.data?.family);
      onClose();
    } catch (e) {
      setErr(e?.message || 'Failed to create family');
    } finally {
      setSaving(false);
    }
  };

  const inputStyle = { width: '100%', boxSizing: 'border-box', padding: '9px 12px', borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 14, outline: 'none' };

  return (
    <ModalShell title={t('voters.family.createFamily')} onClose={onClose} width={500}>
      <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Family name */}
        <div>
          <label style={{ fontSize: 12, color: '#6b7280', display: 'block', marginBottom: 4 }}>{t('voters.family.familyName')} *</label>
          <input autoFocus value={name} onChange={e => setName(e.target.value)} placeholder={t('voters.family.namePlaceholder')} style={inputStyle} />
        </div>

        {/* Head voter */}
        <div>
          <label style={{ fontSize: 12, color: '#6b7280', display: 'block', marginBottom: 4 }}>
            {t('voters.family.selectHead') || 'Family Head'} *
          </label>
          {selectedHead ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', borderRadius: 8, border: '1px solid #d1fae5', background: '#f0fdf4' }}>
              {selectedHead.profileImage
                ? <img src={selectedHead.profileImage} alt="" style={{ width: 32, height: 32, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
                : <InitialsAvatar name={voterDisplayName(selectedHead, langCode)} size={32} />
              }
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#111' }}>
                  {voterDisplayName(selectedHead, langCode)}
                </p>
                <p style={{ margin: 0, fontSize: 11, color: '#6b7280' }}>
                  {selectedHead.age ? `${selectedHead.age}y · ` : ''}{selectedHead.booth ? `Booth #${selectedHead.booth.boothNumber}` : ''}
                </p>
              </div>
              <button onClick={() => { setSelectedHead(null); setHeadQuery(''); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280', fontSize: 18, lineHeight: 1 }}>×</button>
            </div>
          ) : (
            <div style={{ position: 'relative' }}>
              <input
                value={headQuery}
                onChange={e => { setHeadQuery(e.target.value); searchHead(e.target.value); }}
                placeholder={t('voters.family.searchHead') || 'Search voter by name…'}
                style={inputStyle}
              />
              {headLoading && <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', fontSize: 12, color: '#9ca3af' }}>…</span>}
              {headResults.length > 0 && (
                <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 10, background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', maxHeight: 220, overflowY: 'auto', marginTop: 2 }}>
                  {headResults.map(v => {
                    const vName = voterDisplayName(v, langCode);
                    return (
                      <div
                        key={v.id}
                        onClick={() => { setSelectedHead(v); setHeadResults([]); setHeadQuery(''); }}
                        style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', cursor: 'pointer', borderBottom: '1px solid #f3f4f6' }}
                        onMouseEnter={e => e.currentTarget.style.background = '#f9fafb'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >
                        {v.profileImage
                          ? <img src={v.profileImage} alt="" style={{ width: 28, height: 28, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
                          : <InitialsAvatar name={vName} size={28} />
                        }
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#111' }}>{vName}</p>
                          {voterRelativeName(v, langCode) && (
                            <p style={{ margin: 0, fontSize: 11, color: '#6b7280' }}>
                              {voterRelativeName(v, langCode)}
                            </p>
                          )}
                          <p style={{ margin: 0, fontSize: 11, color: '#9ca3af' }}>
                            {v.age ? `${v.age}y · ` : ''}{v.booth ? `${t('voters.detail.booth') || 'Booth'} #${v.booth.boothNumber}` : ''}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Address */}
        <div>
          <label style={{ fontSize: 12, color: '#6b7280', display: 'block', marginBottom: 4 }}>{t('voters.family.address')}</label>
          <input value={address} onChange={e => setAddress(e.target.value)} style={inputStyle} placeholder={t('voters.family.addressPlaceholder') || 'Optional'} />
        </div>

        {/* Booth auto-info */}
        {selectedHead?.booth && (
          <p style={{ margin: 0, fontSize: 12, color: '#6b7280', background: '#f9fafb', padding: '8px 12px', borderRadius: 6 }}>
            📍 Family will be assigned to <strong>Booth #{selectedHead.booth.boothNumber}</strong> — {selectedHead.booth.name}
          </p>
        )}

        {err && <p style={{ margin: 0, fontSize: 12, color: '#dc2626' }}>{err}</p>}
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={handleCreate} disabled={saving || !selectedHead} style={{
            flex: 1, padding: '10px 0', borderRadius: 8, border: 'none',
            background: '#1976d2', color: '#fff', fontWeight: 600, fontSize: 14, cursor: 'pointer',
            opacity: (saving || !selectedHead) ? 0.6 : 1,
          }}>
            {saving ? t('voters.family.saving') : t('voters.family.save')}
          </button>
          <button onClick={onClose} style={{ padding: '10px 20px', borderRadius: 8, border: '1px solid #e5e7eb', background: '#fff', fontSize: 14, cursor: 'pointer' }}>
            {t('voters.family.cancel')}
          </button>
        </div>
      </div>
    </ModalShell>
  );
};

// ─────────────────────────────────────────────
//  ImportModal
// ─────────────────────────────────────────────

const EXPECTED_EXCEL_COLUMNS = [
  { field: 'First Name', headers: 'first_name, name', required: true, desc: 'Primary identifier', example: 'Gurpreet' },
  { field: 'Last Name', headers: 'last_name, surname', required: false, desc: 'Voter surname', example: 'Singh' },
  { field: 'Middle / Father Name', headers: 'middle_name, father_name', required: false, desc: 'Middle / Father name', example: 'Kaur / Amarjit' },
  { field: 'EPIC / Voter ID', headers: 'epic_number, epic_no, voter_id', required: false, recommended: true, desc: 'ECI Photo ID card number', example: 'PBQ1234567' },
  { field: 'Serial Number', headers: 'serial_number, serial_no, sr_no', required: false, recommended: true, desc: 'Roll serial number', example: '145' },
  { field: 'Booth Number', headers: 'booth_number, booth_no', required: false, desc: 'Auto-maps to polling booth', example: '42' },
  { field: 'Age', headers: 'age', required: false, desc: 'Age in years', example: '32' },
  { field: 'Gender', headers: 'gender, sex', required: false, desc: 'M, F, O / Male, Female', example: 'M / F' },
  { field: 'Address', headers: 'address', required: false, desc: 'Residential address', example: 'H.No 124, VPO Qadian' },
  { field: 'Part Number', headers: 'part_number, part_no', required: false, desc: 'Assembly part number', example: '42' },
  { field: 'Section Number', headers: 'section_number, section_no', required: false, desc: 'Section identifier', example: '1' },
  { field: 'Voter Number', headers: 'voter_number, voter_no', required: false, desc: 'Roll internal number', example: 'VR-0092' },
];

const ImportModal = ({ onClose, onSuccess }) => {
  const { t }  = useLanguage();
  const [step, setStep]           = useState(1);
  const [file, setFile]           = useState(null);
  const [preview, setPreview]     = useState(null);
  const [previewing, setPreviewing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [result, setResult]       = useState(null);
  const [err, setErr]             = useState('');
  const fileRef = useRef(null);

  const downloadSampleTemplate = () => {
    const headers = [
      'Serial Number',
      'EPIC Number',
      'First Name',
      'Middle Name',
      'Last Name',
      'Age',
      'Gender',
      'Address',
      'Booth Number',
      'Part Number',
      'Section Number',
      'Voter Number',
    ];
    const sampleRows = [
      ['1', 'PBQ1029384', 'Gurpreet', 'Singh', 'Kaur', '34', 'M', 'VPO Qadian Near Gurudwara', '12', '12', '1', '1001'],
      ['2', 'PBQ5678901', 'Harpreet', 'Kaur', 'Gill', '29', 'F', 'Main Bazar Qadian Ward 3', '12', '12', '1', '1002'],
    ];
    const csvContent = [headers.join(','), ...sampleRows.map(r => r.map(c => `"${c}"`).join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'voter-import-sample-template.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  const handleFile = async (f) => {
    setFile(f);
    setPreviewing(true);
    setErr('');
    try {
      const fd = new FormData();
      fd.append('file', f);
      fd.append('dryRun', 'true');
      const d = await votersApi.import(fd);
      setPreview(d.data || d);
      setStep(2);
    } catch {
      setErr('Preview failed. Check file format.');
    } finally {
      setPreviewing(false);
    }
  };

  const handleImport = async () => {
    setImporting(true);
    setErr('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const d = await votersApi.import(fd);
      setResult(d.data || d);
      setStep(3);
      onSuccess?.();
    } catch {
      setErr('Import failed. Please try again.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <ModalShell
      title={t('voters.importModal.title')}
      subtitle="Upload voter roll spreadsheets (CSV or Excel) with recognized columns"
      onClose={onClose}
      width={680}
      height="auto"
      maxHeight="88vh"
    >
      <div style={{ padding: '20px 24px 24px' }}>
        {step === 1 && (
          <div>
            {previewing ? (
              <p style={{ color: '#6b7280', textAlign: 'center', padding: '30px 0' }}>{t('voters.importModal.previewing')}</p>
            ) : (
              <div
                onClick={() => fileRef.current?.click()}
                style={{
                  border: '2px dashed #93c5fd', borderRadius: 12, padding: '32px 20px',
                  textAlign: 'center', cursor: 'pointer', color: '#6b7280',
                  background: '#f8fafc', transition: 'all 0.15s ease-in-out',
                }}
              >
                <Upload size={32} style={{ margin: '0 auto 8px', display: 'block', color: '#2563eb' }} />
                <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: '#1e293b' }}>
                  {t('voters.importModal.dropzone')}
                </p>
                <p style={{ margin: '4px 0 0', fontSize: 12, color: '#64748b' }}>
                  Supports .xlsx, .xls, and .csv files
                </p>
                <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])} style={{ display: 'none' }} />
              </div>
            )}
            {err && <p style={{ marginTop: 12, color: '#dc2626', fontSize: 13 }}>{err}</p>}

            {/* Expected Excel / CSV Fields Reference */}
            <div style={{ marginTop: 20 }}>
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                marginBottom: 10, flexWrap: 'wrap', gap: 8,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <FileSpreadsheet size={16} color="#1976d2" />
                  <span style={{ fontSize: 13, fontWeight: 700, color: '#1f2937' }}>
                    Supported Excel Sheet Columns
                  </span>
                </div>
                <button
                  type="button"
                  onClick={downloadSampleTemplate}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 5,
                    fontSize: 12, fontWeight: 600, color: '#1976d2',
                    background: '#eff6ff', border: '1px solid #bfdbfe',
                    padding: '5px 10px', borderRadius: 6, cursor: 'pointer',
                  }}
                >
                  <Download size={13} /> Download Sample Template
                </button>
              </div>

              <div style={{
                border: '1px solid #e5e7eb', borderRadius: 8, overflow: 'hidden',
                background: '#fafafa', maxHeight: 250, overflowY: 'auto',
              }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                  <thead>
                    <tr style={{ background: '#f1f5f9', borderBottom: '1px solid #e2e8f0', color: '#475569', textAlign: 'left' }}>
                      <th style={{ padding: '8px 10px', fontWeight: 600 }}>Field Name</th>
                      <th style={{ padding: '8px 10px', fontWeight: 600 }}>Supported Headers</th>
                      <th style={{ padding: '8px 10px', fontWeight: 600 }}>Status</th>
                      <th style={{ padding: '8px 10px', fontWeight: 600 }}>Example</th>
                    </tr>
                  </thead>
                  <tbody>
                    {EXPECTED_EXCEL_COLUMNS.map((col, idx) => (
                      <tr key={col.field} style={{
                        borderBottom: idx < EXPECTED_EXCEL_COLUMNS.length - 1 ? '1px solid #f1f5f9' : 'none',
                        background: idx % 2 === 0 ? '#fff' : '#fafafa',
                      }}>
                        <td style={{ padding: '7px 10px', fontWeight: 600, color: '#111827' }}>
                          {col.field}
                        </td>
                        <td style={{ padding: '7px 10px', color: '#4b5563', fontFamily: 'monospace', fontSize: 11 }}>
                          {col.headers}
                        </td>
                        <td style={{ padding: '7px 10px' }}>
                          {col.required ? (
                            <span style={{
                              display: 'inline-block', fontSize: 10, fontWeight: 700,
                              color: '#b91c1c', background: '#fee2e2', padding: '2px 6px', borderRadius: 4,
                            }}>
                              Required
                            </span>
                          ) : col.recommended ? (
                            <span style={{
                              display: 'inline-block', fontSize: 10, fontWeight: 600,
                              color: '#1d4ed8', background: '#dbeafe', padding: '2px 6px', borderRadius: 4,
                            }}>
                              Recommended
                            </span>
                          ) : (
                            <span style={{
                              display: 'inline-block', fontSize: 10, fontWeight: 500,
                              color: '#6b7280', background: '#f3f4f6', padding: '2px 6px', borderRadius: 4,
                            }}>
                              Optional
                            </span>
                          )}
                        </td>
                        <td style={{ padding: '7px 10px', color: '#6b7280' }}>
                          {col.example}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p style={{ margin: '8px 0 0', fontSize: 11, color: '#6b7280' }}>
                💡 Tip: Column headers are case-insensitive. Extra columns not in this list will be safely ignored during import.
              </p>
            </div>
          </div>
        )}

        {step === 2 && preview && (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 20 }}>
              {[
                [t('voters.importModal.statTotal'),      preview.total],
                [t('voters.importModal.statValid'),      preview.valid],
                [t('voters.importModal.statDuplicates'), preview.duplicates],
                [t('voters.importModal.statErrors'),     preview.errors],
              ].map(([l, v]) => (
                <div key={l} style={{ background: '#f8fafc', borderRadius: 8, padding: '12px 16px', border: '1px solid #e5e7eb' }}>
                  <p style={{ margin: 0, fontSize: 12, color: '#6b7280' }}>{l}</p>
                  <p style={{ margin: '4px 0 0', fontSize: 22, fontWeight: 700, color: '#111' }}>{v ?? 0}</p>
                </div>
              ))}
            </div>
            {err && <p style={{ color: '#dc2626', fontSize: 13, marginBottom: 12 }}>{err}</p>}
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={handleImport} disabled={importing} style={{
                flex: 1, padding: '10px 0', borderRadius: 8, border: 'none',
                background: '#1976d2', color: '#fff', fontWeight: 600, fontSize: 14, cursor: 'pointer',
                opacity: importing ? 0.7 : 1,
              }}>
                {importing ? t('voters.importing') : t('voters.importBtn')}
              </button>
              <button onClick={() => setStep(1)} style={{ padding: '10px 16px', borderRadius: 8, border: '1px solid #e5e7eb', background: '#fff', cursor: 'pointer', fontSize: 14 }}>Back</button>
            </div>
          </div>
        )}

        {step === 3 && result && (
          <div style={{ textAlign: 'center', padding: '16px 0' }}>
            <CheckCircle size={40} color="#16a34a" style={{ marginBottom: 12 }} />
            <p style={{ fontSize: 15, fontWeight: 600, color: '#111', margin: '0 0 4px' }}>
              {t('voters.upload.success').replace('{n}', result.imported || 0).replace('{total}', result.total || 0)}
            </p>
            <button onClick={onClose} style={{ marginTop: 16, padding: '9px 24px', borderRadius: 8, border: 'none', background: '#1976d2', color: '#fff', fontWeight: 600, fontSize: 14, cursor: 'pointer' }}>
              {t('voters.importModal.done')}
            </button>
          </div>
        )}
      </div>
    </ModalShell>
  );
};

// ─────────────────────────────────────────────
//  ExportModal
// ─────────────────────────────────────────────

const ExportModal = ({
  onClose,
  booths = [],
  localities = [],
  initialBooth = '',
  initialLocality = '',
  initialGender = '',
}) => {
  const { t, langCode } = useLanguage();
  const [selectedLocality, setSelectedLocality] = useState(initialLocality);
  const [selectedBooth, setSelectedBooth] = useState(initialBooth);
  const [selectedGender, setSelectedGender] = useState(initialGender);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');

  // Filter booths if a locality is selected
  const availableBooths = useMemo(() => {
    if (!selectedLocality) return booths;
    return booths.filter(b => String(b.localityId) === String(selectedLocality));
  }, [booths, selectedLocality]);

  const handleExport = async () => {
    setExporting(true);
    setError('');
    try {
      const token = tokenStorage.getToken();
      const params = {};
      if (selectedBooth) params.boothId = selectedBooth;
      if (selectedGender) params.gender = selectedGender;

      const q = new URLSearchParams(
        Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
      ).toString();

      const res = await fetch(`${BASE_URL}/api/voters/export${q ? `?${q}` : ''}`, {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (!res.ok) {
        throw new Error(`Export failed with status ${res.status}`);
      }

      const blob = await res.blob();
      const filename = `voter-export-${new Date().toISOString().slice(0, 10)}.xlsx`;
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      toast.success(t('voters.exportModal.success') || 'Voter records exported successfully!');
      onClose();
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to export voter records.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <ModalShell
      title={t('voters.exportModal.title') || 'Export Electoral Roll'}
      subtitle={t('voters.exportModal.subtitle') || 'Filter and download voter records as an Excel spreadsheet'}
      onClose={onClose}
      width={520}
      height="auto"
      maxHeight="90vh"
    >
      <div style={{ padding: 24 }}>
        {error && (
          <div style={{
            background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: 8,
            padding: '10px 14px', marginBottom: 16, color: '#b91c1c', fontSize: 13,
          }}>
            {error}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Locality */}
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
              Locality
            </label>
            <select
              value={selectedLocality}
              onChange={(e) => {
                setSelectedLocality(e.target.value);
                setSelectedBooth('');
              }}
              style={{
                width: '100%', padding: '9px 12px', borderRadius: 8,
                border: '1px solid #d1d5db', fontSize: 13, background: '#fff', outline: 'none',
              }}
            >
              <option value="">All Localities</option>
              {localities.map(loc => (
                <option key={loc.id} value={loc.id}>{loc.name} ({loc.type || 'locality'})</option>
              ))}
            </select>
          </div>

          {/* Booth */}
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
              Polling Booth
            </label>
            <select
              value={selectedBooth}
              onChange={(e) => setSelectedBooth(e.target.value)}
              style={{
                width: '100%', padding: '9px 12px', borderRadius: 8,
                border: '1px solid #d1d5db', fontSize: 13, background: '#fff', outline: 'none',
              }}
            >
              <option value="">All Booths</option>
              {availableBooths.map(b => (
                <option key={b.id} value={b.id}>
                  Booth {b.boothNumber} - {b.name}
                </option>
              ))}
            </select>
          </div>

          {/* Gender */}
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
              Gender
            </label>
            <select
              value={selectedGender}
              onChange={(e) => setSelectedGender(e.target.value)}
              style={{
                width: '100%', padding: '9px 12px', borderRadius: 8,
                border: '1px solid #d1d5db', fontSize: 13, background: '#fff', outline: 'none',
              }}
            >
              <option value="">All Genders</option>
              <option value="M">Male</option>
              <option value="F">Female</option>
              <option value="O">Other</option>
            </select>
          </div>

          {/* Export format info card */}
          <div style={{
            background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8,
            padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 10,
          }}>
            <FileSpreadsheet size={24} color="#16a34a" />
            <div>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#1e293b' }}>
                Excel Spreadsheet (.xlsx)
              </p>
              <p style={{ margin: '2px 0 0', fontSize: 11, color: '#64748b' }}>
                Downloads standard electoral roll columns including masked EPIC numbers.
              </p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 24, paddingTop: 16, borderTop: '1px solid #f1f5f9' }}>
          <button
            type="button"
            onClick={onClose}
            disabled={exporting}
            style={{
              padding: '9px 16px', borderRadius: 8, border: '1px solid #d1d5db',
              background: '#fff', fontSize: 13, cursor: 'pointer', color: '#374151',
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleExport}
            disabled={exporting}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '9px 18px', borderRadius: 8, border: 'none',
              background: '#1976d2', color: '#fff', fontWeight: 600, fontSize: 13,
              cursor: exporting ? 'not-allowed' : 'pointer', opacity: exporting ? 0.7 : 1,
            }}
          >
            <Download size={14} />
            {exporting ? 'Exporting...' : 'Export & Download'}
          </button>
        </div>
      </div>
    </ModalShell>
  );
};

// ─────────────────────────────────────────────
//  Main VotersPage
// ─────────────────────────────────────────────

export default function VotersPage() {
  const { isMobile } = useLayout();
  const { t, langCode } = useLanguage();
  const searchParams = useSearchParams();

  // Tab — can be pre-set from URL (?tab=families)
  const [tab, setTab] = useState(() => searchParams.get('tab') === 'families' ? 'families' : 'voters');

  // Voter list state
  const [voters, setVoters]       = useState([]);
  const [total, setTotal]         = useState(0);
  const [page, setPage]           = useState(1);
  const [pages, setPages]         = useState(1);
  const [loading, setLoading]     = useState(false);
  const [err, setErr]             = useState('');
  const [search, setSearch]       = useState('');
  const [filterBooth, setFilterBooth] = useState(() => searchParams.get('boothId') || '');
  const [filterGender, setFilterGender] = useState('');

  // Family list state
  const [families, setFamilies]       = useState([]);
  const [familyTotal, setFamilyTotal] = useState(0);
  const [familyPage, setFamilyPage]   = useState(1);
  const [familyPages, setFamilyPages] = useState(1);
  const [familiesLoading, setFamiliesLoading] = useState(false);
  const [familySearch, setFamilySearch] = useState('');
  const [familyBooth, setFamilyBooth]   = useState(() => searchParams.get('boothId') || '');

  // Import history
  const [imports, setImports]     = useState([]);
  const [importsLoading, setImportsLoading] = useState(false);

  // Stats
  const [stats, setStats] = useState({ totalVoters: 0, totalImports: 0, membersInFamilies: 0 });

  // Shared
  const [booths,      setBooths]      = useState([]);
  const [localities,  setLocalities]  = useState([]);
  const [filterLocality, setFilterLocality] = useState(() => searchParams.get('localityId') || '');
  const [activeVoter, setActiveVoter] = useState(null);
  const [activeFamily, setActiveFamily] = useState(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showCreateFamily, setShowCreateFamily] = useState(false);

  // Load booths + localities once
  useEffect(() => {
    boothsApi.list({ limit: 500 })
      .then(d => setBooths(d.data?.booths || []))
      .catch(() => {});
    boothsApi.listLocalities()
      .then(d => setLocalities(d.data?.localities || []))
      .catch(() => {});
  }, []);

  // Load voters
  const loadVoters = useCallback(async (p = page) => {
    setLoading(true);
    setErr('');
    try {
      const params = { page: p, limit: 50 };
      if (search)           params.search     = search;
      if (filterBooth)      params.boothId    = filterBooth;
      if (filterLocality)   params.localityId = filterLocality;
      if (filterGender)     params.gender     = filterGender;
      const d = await votersApi.list(params);
      setVoters(d.data?.voters || []);
      setTotal(d.data?.total   || 0);
      setPages(d.data?.pages   || 1);
      setPage(p);
    } catch {
      setErr('Failed to load voters.');
    } finally {
      setLoading(false);
    }
  }, [search, filterBooth, filterLocality, filterGender, page]);

  // Load families
  const loadFamilies = useCallback(async (p = familyPage) => {
    setFamiliesLoading(true);
    try {
      const params = { page: p, limit: 30 };
      if (familySearch) params.search  = familySearch;
      if (familyBooth)  params.boothId = familyBooth;
      const d = await voterFamiliesApi.list(params);
      setFamilies(d.data?.families || []);
      setFamilyTotal(d.data?.total  || 0);
      setFamilyPages(d.data?.pages  || 1);
      setFamilyPage(p);
    } catch {
      setFamilies([]);
    } finally {
      setFamiliesLoading(false);
    }
  }, [familySearch, familyBooth, familyPage]);

  // Load imports
  const loadImports = useCallback(async () => {
    setImportsLoading(true);
    try {
      const d = await votersApi.listImports();
      setImports(d.data?.imports || []);
    } catch {
      setImports([]);
    } finally {
      setImportsLoading(false);
    }
  }, []);

  // Compute stats
  useEffect(() => {
    votersApi.list({ limit: 1 })
      .then(d => setStats(s => ({ ...s, totalVoters: d.data?.total || 0 })))
      .catch(() => {});
    votersApi.listImports()
      .then(d => setStats(s => ({ ...s, totalImports: (d.data?.imports || []).length })))
      .catch(() => {});
    votersApi.list({ limit: 1, inFamily: 'true' })
      .then(d => setStats(s => ({ ...s, membersInFamilies: d.data?.total || 0 })))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (tab === 'voters')  loadVoters(1);
  }, [search, filterBooth, filterLocality, filterGender]);      // eslint-disable-line

  useEffect(() => {
    if (tab === 'families') loadFamilies(1);
  }, [familySearch, familyBooth]);                             // eslint-disable-line

  useEffect(() => {
    if (tab === 'voters')  loadVoters(page);
    if (tab === 'families') loadFamilies(familyPage);
    if (tab === 'imports')  loadImports();
  }, [tab]);                                                   // eslint-disable-line

  // Update voter in list
  const handleVoterUpdated = (updated) => {
    setVoters(prev => prev.map(v => v.id === updated.id ? { ...v, ...updated } : v));
    if (activeVoter?.id === updated.id) setActiveVoter(u => ({ ...u, ...updated }));
  };

  const handleVoterDeleted = (id) => {
    setVoters(prev => prev.filter(v => v.id !== id));
    setTotal(t => t - 1);
  };


  return (
    <div style={{ padding: isMobile ? '14px 12px' : '24px 32px', fontFamily: 'Inter, sans-serif', maxWidth: 1400 }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        flexDirection: isMobile ? 'column' : 'row',
        justifyContent: 'space-between',
        alignItems: isMobile ? 'stretch' : 'flex-start',
        gap: isMobile ? 12 : 16,
        marginBottom: isMobile ? 16 : 24
      }}>
        <div>
          <p style={{ margin: 0, fontSize: 12, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            {t('voters.breadcrumb')}
          </p>
          <h1 style={{ margin: '4px 0 4px', fontSize: isMobile ? 20 : 26, fontWeight: 700, color: '#111' }}>{t('voters.title')}</h1>
          <p style={{ margin: 0, fontSize: isMobile ? 12 : 14, color: '#6b7280' }}>{t('voters.subtitle')}</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', width: isMobile ? '100%' : 'auto' }}>
          {tab === 'voters' && (
            <>
              <button
                onClick={() => setShowExportModal(true)}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                  padding: isMobile ? '8px 12px' : '9px 16px', borderRadius: 8, border: '1px solid #e5e7eb',
                  background: '#fff', cursor: 'pointer', fontSize: 13, flex: isMobile ? '1 1 auto' : 'none',
                  color: '#374151', fontWeight: 500,
                }}
              >
                <Download size={14} /> {t('voters.exportBtn')}
              </button>
              <button
                onClick={() => setShowImportModal(true)}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                  padding: isMobile ? '8px 14px' : '9px 16px', borderRadius: 8, border: 'none',
                  background: '#1976d2', color: '#fff', cursor: 'pointer',
                  fontWeight: 600, fontSize: 13, flex: isMobile ? '1 1 auto' : 'none',
                }}
              >
                <Upload size={14} /> {t('voters.importBtn')}
              </button>
            </>
          )}
          {tab === 'families' && (
            <button
              onClick={() => setShowCreateFamily(true)}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                padding: isMobile ? '8px 14px' : '9px 16px', borderRadius: 8, border: 'none',
                background: '#1976d2', color: '#fff', cursor: 'pointer',
                fontWeight: 600, fontSize: 13, width: isMobile ? '100%' : 'auto',
              }}
            >
              <Plus size={14} /> {t('voters.family.createFamily')}
            </button>
          )}
        </div>
      </div>

      {/* Stats row */}
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)', gap: isMobile ? 8 : 12, marginBottom: isMobile ? 16 : 20 }}>
        <StatCard
          label={t('voters.stats.totalVoters')}
          value={stats.totalVoters.toLocaleString()}
          sub={t('voters.stats.inElectoralRoll')}
          color="#1976d2"
          icon={<Users size={17} color="#1976d2" />}
        />
        <StatCard
          label={t('voters.stats.totalImports')}
          value={stats.totalImports}
          sub={t('voters.stats.successful').replace('{n}', stats.totalImports)}
          color="#0f766e"
          icon={<Upload size={17} color="#0f766e" />}
        />
        <StatCard
          label={t('voters.family.title')}
          value={familyTotal || '—'}
          sub={t('voters.stats.familyGroups') || 'Family groups'}
          color="#7c3aed"
          icon={<Home size={17} color="#7c3aed" />}
        />
        <StatCard
          label={t('voters.stats.membersInFamilies') || 'Members in Families'}
          value={stats.membersInFamilies.toLocaleString()}
          sub={stats.totalVoters > 0
            ? `${stats.totalVoters - stats.membersInFamilies} unassigned`
            : 'Voters covered'}
          color="#b45309"
          icon={<UserCheck size={17} color="#b45309" />}
        />
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 0, borderBottom: '1px solid #e5e7eb', marginBottom: 16, overflowX: 'auto', scrollbarWidth: 'none' }}>
        {[
          { id: 'voters',   label: t('voters.tabs.voterList') },
          { id: 'families', label: t('voters.tabs.familyView') },
          { id: 'imports',  label: t('voters.tabs.importHistory') },
        ].map(({ id, label }) => (
          <button key={id} onClick={() => setTab(id)} style={{
            padding: isMobile ? '8px 14px' : '10px 18px', border: 'none', background: 'none', cursor: 'pointer',
            fontSize: isMobile ? 13 : 14, fontWeight: tab === id ? 600 : 400,
            color: tab === id ? '#1976d2' : '#6b7280',
            borderBottom: tab === id ? '2px solid #1976d2' : '2px solid transparent',
            whiteSpace: 'nowrap',
          }}>
            {label}
          </button>
        ))}
      </div>

      {/* ── Voter List Tab ── */}
      {tab === 'voters' && (
        <div>
          {/* Filters */}
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
            <div style={{ position: 'relative', flex: isMobile ? '1 1 100%' : '1 1 220px' }}>
              <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder={t('voters.filters.search')}
                style={{
                  width: '100%', boxSizing: 'border-box',
                  padding: '9px 12px 9px 34px', borderRadius: 8,
                  border: '1px solid #e5e7eb', fontSize: 13, outline: 'none',
                }}
              />
            </div>
            <SearchableSelect
              options={[
                { value: '', label: t('voters.filters.allLocalities') || 'All localities' },
                ...localities.map(l => ({ value: l.id, label: l.name })),
              ]}
              value={filterLocality}
              onChange={v => { setFilterLocality(v); setFilterBooth(''); }}
              placeholder={t('voters.filters.allLocalities') || 'All localities'}
              searchPlaceholder={t('voters.filters.searchLocality') || 'Search locality…'}
              height={36}
              minWidth={160}
            />
            <SearchableSelect
              options={[
                { value: '', label: t('voters.filters.allBooths') },
                ...(filterLocality
                  ? booths.filter(b => b.localityId === filterLocality)
                  : booths
                ).map(b => ({ value: b.id, label: `#${b.boothNumber} ${b.name}` })),
              ]}
              value={filterBooth}
              onChange={v => setFilterBooth(v)}
              placeholder={t('voters.filters.allBooths')}
              searchPlaceholder={t('voters.filters.searchBooth') || 'Search booth…'}
              height={36}
              minWidth={160}
            />
            <SearchableSelect
              options={[
                { value: '', label: t('voters.filters.allGenders') },
                { value: 'M', label: t('voters.gender.male') },
                { value: 'F', label: t('voters.gender.female') },
                { value: 'O', label: t('voters.gender.other') },
              ]}
              value={filterGender}
              onChange={v => setFilterGender(v)}
              placeholder={t('voters.filters.allGenders')}
              height={36}
              minWidth={120}
            />
            {(search || filterBooth || filterLocality || filterGender) && (
              <button
                onClick={() => { setSearch(''); setFilterBooth(''); setFilterLocality(''); setFilterGender(''); }}
                style={{ padding: '9px 14px', borderRadius: 8, border: '1px solid #e5e7eb', background: '#fff', cursor: 'pointer', fontSize: 13, color: '#6b7280' }}
              >
                {t('voters.filters.clear')}
              </button>
            )}
          </div>

          {/* Voter Cards Grid */}
          {loading ? (
            <div style={{ textAlign: 'center', padding: '48px 0', color: '#9ca3af', fontSize: 14 }}>
              {t('voters.table.loading')}
            </div>
          ) : voters.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '64px 0', color: '#9ca3af', fontSize: 14 }}>
              {search || filterBooth || filterGender ? t('voters.table.noResults') : t('voters.table.noVoters')}
            </div>
          ) : (
            <div style={{
              display: 'grid',
              gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(3, 1fr)',
              gap: isMobile ? 6 : 10,
            }}>
              {voters.map((v) => {
                const name = voterDisplayName(v, langCode);
                const c = SIDE_CARD_COLORS[v.expectedVoterSide] || SIDE_CARD_COLORS.Unknown;
                return (
                  <div
                    key={v.id}
                    onClick={() => setActiveVoter(v)}
                    style={{
                      background: c.bg,
                      border: `1px solid ${c.border}`,
                      borderRadius: isMobile ? 6 : 8,
                      padding: isMobile ? '6px 7px' : '10px 12px',
                      cursor: 'pointer',
                      transition: 'box-shadow 0.15s, transform 0.1s',
                    }}
                    onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 4px 14px rgba(0,0,0,0.12)'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                    onMouseLeave={e => { e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.transform = 'none'; }}
                  >
                    {/* Top bar: serial number box + EPIC ID */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: isMobile ? 5 : 8 }}>
                      <div style={{
                        border: `1px solid ${c.accent}`,
                        borderRadius: 3,
                        padding: isMobile ? '0px 4px' : '1px 7px',
                        fontSize: isMobile ? 10 : 12,
                        fontWeight: 700,
                        color: c.accent,
                        minWidth: 20,
                        textAlign: 'center',
                        background: '#fff',
                      }}>
                        {v.serialNumber || v.voterNumber || '—'}
                      </div>
                      <span style={{ fontSize: isMobile ? 8 : 10, fontFamily: 'monospace', color: '#6b7280', letterSpacing: '0.02em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: isMobile ? '55%' : '65%' }}>
                        {v.epicId || ''}
                      </span>
                    </div>

                    {/* Body: info left + photo right */}
                    <div style={{ display: 'flex', gap: isMobile ? 5 : 10, alignItems: 'flex-start' }}>
                      {/* Voter info */}
                      <div style={{ flex: 1, fontSize: isMobile ? 9.5 : 11.5, color: '#1f2937', lineHeight: isMobile ? 1.5 : 1.65, minWidth: 0 }}>
                        <div style={{ display: 'flex', gap: 4 }}>
                          <span style={{ color: '#6b7280', flexShrink: 0 }}>{t('voters.detail.name') || 'ਨਾਮ'}:</span>
                          <span style={{ fontWeight: 600, color: '#111', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name || '—'}</span>
                          {v.isHead && <Crown size={11} color="#d97706" style={{ flexShrink: 0 }} />}
                        </div>
                        <div style={{ display: 'flex', gap: 4 }}>
                          <span style={{ color: '#6b7280', flexShrink: 0 }}>{t('voters.detail.relativeName') || 'ਪਿਤਾ/ਪਤੀ'}:</span>
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{voterRelativeName(v, langCode) || '—'}</span>
                        </div>
                        <div style={{ display: 'flex', gap: 4 }}>
                          <span style={{ color: '#6b7280', flexShrink: 0 }}>{t('voters.detail.houseNo') || 'ਮਕਾਨ ਨੰ'}:</span>
                          <span>{v.address || '—'}</span>
                        </div>
                        <div style={{ display: 'flex', gap: 4 }}>
                          <span style={{ color: '#6b7280', flexShrink: 0 }}>{t('voters.detail.age') || 'ਉਮਰ'}:</span>
                          <span>{v.age ? `${v.age}` : '—'}</span>
                          <span style={{ color: '#6b7280', marginLeft: 4, flexShrink: 0 }}>{t('voters.detail.gender') || 'ਲਿੰਗ'}:</span>
                          <span>{GENDER_LABELS[v.gender] || v.gender || '—'}</span>
                        </div>
                        {!isMobile && v.booth && (
                          <div style={{ marginTop: 4, fontSize: 10, color: c.accent, fontWeight: 600 }}>
                            Booth #{v.booth.boothNumber}{v.booth.name ? ` · ${v.booth.name}` : ''}
                          </div>
                        )}
                        {!isMobile && v.family && (
                          <div style={{ marginTop: 2, fontSize: 10, color: '#6366f1', display: 'flex', alignItems: 'center', gap: 3 }}>
                            <Users size={9} color="#6366f1" /> {v.family.name}
                          </div>
                        )}
                      </div>

                      {/* Photo */}
                      <div style={{
                        width: isMobile ? 36 : 56,
                        height: isMobile ? 48 : 70,
                        flexShrink: 0,
                        borderRadius: 4,
                        overflow: 'hidden',
                        border: `1px solid ${c.border}`,
                        background: c.photoBg,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                        {v.profileImage ? (
                          <img src={v.profileImage} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          <User size={isMobile ? 18 : 26} color="rgba(255,255,255,0.8)" />
                        )}
                      </div>
                    </div>

                    {/* Phone if available — desktop only */}
                    {!isMobile && v.phone && (
                      <div style={{ marginTop: 7, paddingTop: 6, borderTop: `1px solid ${c.border}`, display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: '#6b7280' }}>
                        <Phone size={10} /> {v.phone}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {total > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, flexWrap: isMobile ? 'wrap' : 'nowrap', gap: 8 }}>
              <p style={{ fontSize: 13, color: '#6b7280', margin: 0 }}>
                {t('voters.table.showingText')
                  .replace('{from}', ((page - 1) * 50 + 1).toLocaleString())
                  .replace('{to}',   Math.min(page * 50, total).toLocaleString())
                  .replace('{total}', total.toLocaleString())}
              </p>
              <div style={{ display: 'flex', gap: 6, marginLeft: isMobile ? 'auto' : 0 }}>
                <button onClick={() => loadVoters(page - 1)} disabled={page <= 1} style={{
                  padding: '6px 12px', borderRadius: 7, border: '1px solid #e5e7eb',
                  background: '#fff', cursor: page <= 1 ? 'not-allowed' : 'pointer',
                  opacity: page <= 1 ? 0.5 : 1, display: 'flex', alignItems: 'center', gap: 4,
                }}>
                  <ChevronLeft size={14} /> Prev
                </button>
                <span style={{ padding: '6px 10px', fontSize: 13, color: '#374151' }}>{page} / {pages}</span>
                <button onClick={() => loadVoters(page + 1)} disabled={page >= pages} style={{
                  padding: '6px 12px', borderRadius: 7, border: '1px solid #e5e7eb',
                  background: '#fff', cursor: page >= pages ? 'not-allowed' : 'pointer',
                  opacity: page >= pages ? 0.5 : 1, display: 'flex', alignItems: 'center', gap: 4,
                }}>
                  Next <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Families Tab ── */}
      {tab === 'families' && (
        <div>
          {/* Filters */}
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
            <div style={{ position: 'relative', flex: '1 1 220px' }}>
              <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
              <input
                value={familySearch}
                onChange={e => setFamilySearch(e.target.value)}
                placeholder={t('voters.family.searchFamily')}
                style={{
                  width: '100%', boxSizing: 'border-box',
                  padding: '9px 12px 9px 34px', borderRadius: 8,
                  border: '1px solid #e5e7eb', fontSize: 13, outline: 'none',
                }}
              />
            </div>
            <select
              value={familyBooth}
              onChange={e => setFamilyBooth(e.target.value)}
              style={{ padding: '9px 12px', borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 13, outline: 'none', background: '#fff', minWidth: 160 }}
            >
              <option value="">{t('voters.filters.allBooths')}</option>
              {booths.map(b => <option key={b.id} value={b.id}>#{b.boothNumber} {b.name}</option>)}
            </select>
          </div>

          {familiesLoading ? (
            <p style={{ color: '#9ca3af', textAlign: 'center', padding: '40px 0' }}>Loading…</p>
          ) : families.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 0', color: '#9ca3af' }}>
              <Users size={40} style={{ marginBottom: 12, opacity: 0.4 }} />
              <p style={{ margin: 0, fontSize: 15, fontWeight: 500 }}>{t('voters.family.empty')}</p>
              <p style={{ margin: '6px 0 0', fontSize: 13 }}>{t('voters.family.emptyHint')}</p>
            </div>
          ) : (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 14 }}>
                {families.map(f => {
                  const headName = f.head ? voterDisplayName(f.head, langCode) : null;
                  return (
                    <div
                      key={f.id}
                      onClick={() => setActiveFamily(f.id)}
                      style={{
                        background: '#fff', border: '1px solid #e5e7eb',
                        borderRadius: 12, padding: 16, cursor: 'pointer',
                        transition: 'box-shadow 0.15s, border-color 0.15s',
                      }}
                      onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 2px 12px rgba(0,0,0,0.08)'; e.currentTarget.style.borderColor = '#a5b4fc'; }}
                      onMouseLeave={e => { e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.borderColor = '#e5e7eb'; }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                        <div style={{
                          width: 40, height: 40, borderRadius: '50%',
                          background: '#ede9fe', display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}>
                          <Home size={18} color="#7c3aed" />
                        </div>
                        <span style={{
                          padding: '3px 9px', borderRadius: 99,
                          background: '#f3f4f6', fontSize: 12, fontWeight: 600, color: '#374151',
                        }}>
                          {t('voters.family.memberCount').replace('{n}', f.memberCount || 0)}
                        </span>
                      </div>
                      <h3 style={{ margin: '0 0 4px', fontSize: 14, fontWeight: 700, color: '#111' }}>{f.name}</h3>
                      <p style={{ margin: 0, fontSize: 12, color: '#9ca3af', display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Crown size={11} color="#d97706" />
                        {headName || t('voters.family.noHead')}
                      </p>
                      {f.booth && (
                        <p style={{ margin: '6px 0 0', fontSize: 11, color: '#6366f1', fontWeight: 500 }}>
                          {f.booth.locality?.name && (
                            <span style={{ color: '#9ca3af', fontWeight: 400, marginRight: 4 }}>{f.booth.locality.name} ·</span>
                          )}
                          {t('voters.table.booth') || t('voters.detail.booth') || 'Booth'} #{f.booth.boothNumber}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Pagination */}
              {familyTotal > 30 && (
                <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 20 }}>
                  <button onClick={() => loadFamilies(familyPage - 1)} disabled={familyPage <= 1} style={{
                    padding: '7px 14px', borderRadius: 7, border: '1px solid #e5e7eb',
                    background: '#fff', cursor: familyPage <= 1 ? 'not-allowed' : 'pointer',
                    opacity: familyPage <= 1 ? 0.5 : 1,
                  }}>
                    <ChevronLeft size={14} />
                  </button>
                  <span style={{ padding: '7px 10px', fontSize: 13, color: '#374151' }}>
                    {familyPage} / {familyPages}
                  </span>
                  <button onClick={() => loadFamilies(familyPage + 1)} disabled={familyPage >= familyPages} style={{
                    padding: '7px 14px', borderRadius: 7, border: '1px solid #e5e7eb',
                    background: '#fff', cursor: familyPage >= familyPages ? 'not-allowed' : 'pointer',
                    opacity: familyPage >= familyPages ? 0.5 : 1,
                  }}>
                    <ChevronRight size={14} />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ── Import History Tab ── */}
      {tab === 'imports' && (
        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto', width: '100%', WebkitOverflowScrolling: 'touch' }}>
            <table style={{ width: '100%', minWidth: isMobile ? '580px' : '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
                  {[t('voters.imports.fileName'), t('voters.imports.importedRows'), t('voters.imports.totalRows'), t('voters.imports.status'), t('voters.imports.date')].map(h => (
                    <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {importsLoading ? (
                  <tr><td colSpan={5} style={{ padding: '32px', textAlign: 'center', color: '#9ca3af' }}>Loading…</td></tr>
                ) : imports.length === 0 ? (
                  <tr><td colSpan={5} style={{ padding: '40px', textAlign: 'center', color: '#9ca3af' }}>{t('voters.imports.noImports')}</td></tr>
                ) : imports.map((imp, i) => (
                  <tr key={imp.id} style={{ borderBottom: i < imports.length - 1 ? '1px solid #f3f4f6' : 'none' }}>
                    <td style={{ padding: '10px 14px', fontWeight: 500, color: '#111' }}>{imp.originalName}</td>
                    <td style={{ padding: '10px 14px', color: '#374151' }}>{imp.importedRows ?? '—'}</td>
                    <td style={{ padding: '10px 14px', color: '#374151' }}>{imp.totalRows ?? '—'}</td>
                    <td style={{ padding: '10px 14px' }}><ImportStatusBadge status={imp.status} /></td>
                    <td style={{ padding: '10px 14px', color: '#6b7280', whiteSpace: 'nowrap' }}>{new Date(imp.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modals: Render FamilyDetailModal first, then VoterDetailModal on top with higher z-index */}
      {activeFamily && (
        <FamilyDetailModal
          familyId={activeFamily}
          onClose={(deleted) => {
            setActiveFamily(null);
            if (deleted) loadFamilies(familyPage);
          }}
          onVoterOpen={(voter) => {
            setActiveVoter(voter);
          }}
        />
      )}

      {activeVoter && (
        <VoterDetailModal
          voter={activeVoter}
          onClose={() => setActiveVoter(null)}
          onVoterUpdated={handleVoterUpdated}
          onDelete={handleVoterDeleted}
          zIndex={activeFamily ? 1200 : 1000}
        />
      )}

      {showImportModal && (
        <ImportModal
          onClose={() => setShowImportModal(false)}
          onSuccess={() => {
            loadVoters(1);
            loadImports();
          }}
        />
      )}

      {showExportModal && (
        <ExportModal
          onClose={() => setShowExportModal(false)}
          booths={booths}
          localities={localities}
          initialBooth={filterBooth}
          initialLocality={filterLocality}
          initialGender={filterGender}
        />
      )}

      {showCreateFamily && (
        <CreateFamilyModal
          onClose={() => setShowCreateFamily(false)}
          onCreate={(newFamily) => {
            setFamilies(prev => [{ ...newFamily, memberCount: 0 }, ...prev]);
            setFamilyTotal(t => t + 1);
          }}
        />
      )}
    </div>
  );
}
