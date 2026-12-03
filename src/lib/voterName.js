export const voterDisplayName = (voter, langCode) =>
  langCode === 'pa'
    ? (voter?.firstName || '')
    : (voter?.firstNameEn || voter?.firstName || '');

export const voterRelativeName = (voter, langCode) =>
  langCode === 'pa'
    ? (voter?.relativeName || '')
    : (voter?.relativeNameEn || voter?.relativeName || '');
