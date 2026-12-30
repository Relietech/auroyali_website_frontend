import {
  MANAGEMENT_SECTION,
  ADMINISTRATION_SECTION,
  SITE_ENGINEERS_SECTION,
  ARTISANS_SECTION,
  CSEB_PRODUCTION_SECTION,
  CARETAKERS_SECTION,
} from '../data/teamData';

const TEAM_STORAGE_KEY = 'auroyali_team_data_v1';
const TEAM_UPDATE_EVENT = 'auroyali_team_updated';
const ABOUT_BANNER_KEY = 'auroyali_about_banner_v1';
const ABOUT_BANNER_EVENT = 'auroyali_about_banner_updated';
export const DEFAULT_ABOUT_BANNER_URL =
  'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1800&q=80';
export const DEFAULT_ABOUT_MEDIA = {
  bgImage: DEFAULT_ABOUT_BANNER_URL,
  storyImage: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1000&q=80',
  visionImage: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
  missionImage: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=80',
};
import { apiRequest, getAuthToken } from './apiClient';

export function getStoredAboutMedia() {
  if (typeof window === 'undefined') return { ...DEFAULT_ABOUT_MEDIA };
  try {
    const raw = localStorage.getItem(ABOUT_BANNER_KEY);
    if (!raw) return { ...DEFAULT_ABOUT_MEDIA };
    const parsed = JSON.parse(raw);
    return {
      bgImage: parsed?.bgImage !== undefined ? parsed.bgImage : DEFAULT_ABOUT_MEDIA.bgImage,
      storyImage: parsed?.storyImage !== undefined ? parsed.storyImage : DEFAULT_ABOUT_MEDIA.storyImage,
      visionImage: parsed?.visionImage !== undefined ? parsed.visionImage : DEFAULT_ABOUT_MEDIA.visionImage,
      missionImage: parsed?.missionImage !== undefined ? parsed.missionImage : DEFAULT_ABOUT_MEDIA.missionImage,
    };
  } catch {
    return { ...DEFAULT_ABOUT_MEDIA };
  }
}

export function saveAboutMedia(updates) {
  const current = getStoredAboutMedia();
  const next = { ...current, ...updates };
  if (typeof window !== 'undefined') {
    localStorage.setItem(ABOUT_BANNER_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(ABOUT_BANNER_EVENT, { detail: next }));
  }
  if (getAuthToken()) {
    apiRequest('/admin/sections/about_banner', {
      method: 'PUT',
      auth: true,
      body: next,
    }).catch((err) => console.warn('About media API sync failed:', err.message));
  }
  return next;
}

export function subscribeToAboutMedia(callback) {
  if (typeof window === 'undefined') return () => { };
  const handler = (e) => {
    const detail = e.detail;
    if (detail && typeof detail === 'object') {
      callback({ ...DEFAULT_ABOUT_MEDIA, ...detail });
    } else {
      callback(getStoredAboutMedia());
    }
  };
  window.addEventListener(ABOUT_BANNER_EVENT, handler);
  return () => window.removeEventListener(ABOUT_BANNER_EVENT, handler);
}

export function getStoredAboutBanner() {
  return getStoredAboutMedia().bgImage;
}

export function saveAboutBanner(bgImage) {
  return saveAboutMedia({ bgImage: bgImage || '' }).bgImage;
}

export function subscribeToAboutBanner(callback) {
  return subscribeToAboutMedia((media) => callback(media.bgImage));
}

// Section keys and their human-friendly labels
export const TEAM_SECTIONS = [
  { key: 'management', label: 'Management', description: 'Management & Strategic Direction' },
  { key: 'administration', label: 'Administration', description: 'Administration & Resource Flow' },
  { key: 'siteEngineers', label: 'Site Engineers', description: 'Site Engineering & Supervision' },
  { key: 'artisans', label: 'Artisans', description: 'Master Artisans & Guild Craftsmen' },
  { key: 'csebProduction', label: 'CSEB Production Team', description: 'On-Site Hydraulic Block Pressing' },
  { key: 'caretakers', label: 'Caretakers', description: 'Studio & Site Caretakers' },
];

/**
 * Build default team data from seed file
 */
export function getDefaultTeamData() {
  const siteEngineersList = Array.isArray(SITE_ENGINEERS_SECTION.members)
    ? SITE_ENGINEERS_SECTION.members
    : SITE_ENGINEERS_SECTION.member
      ? [SITE_ENGINEERS_SECTION.member]
      : [];

  return {
    management: {
      ...MANAGEMENT_SECTION,
      members: MANAGEMENT_SECTION.members.map((m) => ({ ...m })),
    },
    administration: {
      ...ADMINISTRATION_SECTION,
      members: ADMINISTRATION_SECTION.members.map((m) => ({ ...m })),
    },
    siteEngineers: {
      ...SITE_ENGINEERS_SECTION,
      members: siteEngineersList.map((m) => ({ ...m })),
    },
    artisans: {
      ...ARTISANS_SECTION,
      members: ARTISANS_SECTION.members.map((m) => ({ ...m })),
    },
    csebProduction: {
      ...CSEB_PRODUCTION_SECTION,
    },
    caretakers: {
      ...CARETAKERS_SECTION,
      members: CARETAKERS_SECTION.members.map((m) => ({ ...m })),
    },
  };
}

/**
 * Fetch all team data from localStorage, fallback to default seed data
 */
export function getStoredTeamData() {
  if (typeof window === 'undefined') return getDefaultTeamData();

  try {
    const raw = localStorage.getItem(TEAM_STORAGE_KEY);
    if (!raw) {
      const seeded = getDefaultTeamData();
      localStorage.setItem(TEAM_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);

    // Safeguard missing sections
    const defaultData = getDefaultTeamData();
    return {
      management: parsed.management || defaultData.management,
      administration: parsed.administration || defaultData.administration,
      siteEngineers: parsed.siteEngineers || defaultData.siteEngineers,
      artisans: parsed.artisans || defaultData.artisans,
      csebProduction: parsed.csebProduction || defaultData.csebProduction,
      caretakers: parsed.caretakers || defaultData.caretakers,
    };
  } catch (err) {
    console.error('Failed to parse team data from localStorage:', err);
    return getDefaultTeamData();
  }
}

/**
 * Persist team data to localStorage and dispatch update events
 */
function persistTeamData(data) {
  if (typeof window === 'undefined') return;

  try {
    localStorage.setItem(TEAM_STORAGE_KEY, JSON.stringify(data));
    window.dispatchEvent(new CustomEvent(TEAM_UPDATE_EVENT, { detail: data }));
  } catch (err) {
    console.error('Failed to save team data to localStorage:', err);
  }
}

/**
 * Subscribe to team updates (cross-tab and within-app)
 */
export function subscribeToTeam(callback) {
  if (typeof window === 'undefined') return () => { };

  const handleCustom = (e) => {
    callback(e.detail);
  };

  const handleStorage = (e) => {
    if (e.key === TEAM_STORAGE_KEY) {
      try {
        const parsed = JSON.parse(e.newValue);
        callback(parsed);
      } catch (err) {
        console.error('Error handling storage event for team data:', err);
      }
    }
  };

  window.addEventListener(TEAM_UPDATE_EVENT, handleCustom);
  window.addEventListener('storage', handleStorage);

  return () => {
    window.removeEventListener(TEAM_UPDATE_EVENT, handleCustom);
    window.removeEventListener('storage', handleStorage);
  };
}

/**
 * Add or Update a team member in a specified section
 * @param {string} sectionKey - 'management' | 'administration' | 'siteEngineers' | 'artisans' | 'csebProduction' | 'caretakers'
 * @param {object} memberData - { id?, name, role, trade, image, height? }
 */
export function saveTeamMember(sectionKey, memberData) {
  const data = getStoredTeamData();

  if (sectionKey === 'csebProduction') {
    const updated = updateCsebProduction({
      name: memberData.name?.trim() || 'Kumar and Team',
      role: memberData.role?.trim() || 'On-Site Hydraulic Block Pressing',
      image: memberData.image || '',
    });
    return {
      id: 'cseb-production-collective',
      name: updated.name,
      role: updated.role,
      trade: 'On-site hydraulic block pressing & precision masonry production unit',
      image: updated.image,
      sectionKey: 'csebProduction',
      sectionLabel: 'CSEB Production Team',
      isCollective: true,
    };
  }

  const section = data[sectionKey];

  if (!section || !Array.isArray(section.members)) {
    console.error(`Invalid section key: ${sectionKey}`);
    return null;
  }

  const members = [...section.members];
  const nowId = memberData.id || `member-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;

  const existingIdx = members.findIndex((m) => m.id === nowId);

  const formattedMember = {
    ...memberData,
    id: nowId,
    name: memberData.name?.trim() || 'Guild Member',
    role: memberData.role?.trim() || 'Craftsperson',
    trade: memberData.trade?.trim() || '',
    image: memberData.image || '',
    ...(sectionKey === 'artisans' && {
      height: Number(memberData.height) || 500,
    }),
  };

  if (existingIdx !== -1) {
    // Update existing member
    members[existingIdx] = {
      ...members[existingIdx],
      ...formattedMember,
    };
  } else {
    // Add new member to start or end of section
    members.push(formattedMember);
  }

  data[sectionKey].members = members;
  persistTeamData(data);

  if (getAuthToken()) {
    const existingRecord = existingIdx !== -1 ? members[existingIdx] : null;
    const dbId = formattedMember.dbId || existingRecord?.dbId || (Number.isInteger(Number(formattedMember.id)) ? Number(formattedMember.id) : null);
    if (existingIdx !== -1 && dbId) {
      apiRequest(`/admin/team/${dbId}`, {
        method: 'PUT',
        auth: true,
        body: {
          department: sectionKey,
          name: formattedMember.name,
          role: formattedMember.role,
          trade: formattedMember.trade || null,
          bio: formattedMember.bio || null,
          image: formattedMember.image || null,
        },
      }).catch((err) => console.warn('Team update API sync failed:', err.message));
    } else {
      apiRequest('/admin/team', {
        method: 'POST',
        auth: true,
        body: {
          slug_id: String(formattedMember.id),
          department: sectionKey,
          name: formattedMember.name,
          role: formattedMember.role,
          trade: formattedMember.trade || null,
          bio: formattedMember.bio || null,
          image: formattedMember.image || null,
        },
      })
        .then((res) => {
          if (res?.data?.id) {
            const latest = getStoredTeamData();
            if (latest[sectionKey]?.members) {
              latest[sectionKey].members = latest[sectionKey].members.map((m) =>
                m.id === formattedMember.id ? { ...m, dbId: res.data.id } : m
              );
              persistTeamData(latest);
            }
          }
        })
        .catch((err) => console.warn('Team create API sync failed:', err.message));
    }
  }

  return formattedMember;
}

/**
 * Delete a team member from a section
 */
export function deleteTeamMember(sectionKey, memberId) {
  const data = getStoredTeamData();

  if (sectionKey === 'csebProduction') {
    // Reset CSEB section to default
    const defaults = getDefaultTeamData();
    data.csebProduction = { ...defaults.csebProduction };
    persistTeamData(data);
    return true;
  }

  const section = data[sectionKey];

  if (!section || !Array.isArray(section.members)) return false;

  const target = section.members.find((m) => m.id === memberId);
  data[sectionKey].members = section.members.filter((m) => m.id !== memberId);
  persistTeamData(data);

  const dbId = target?.dbId || (Number.isInteger(Number(memberId)) ? Number(memberId) : null);
  if (getAuthToken() && dbId) {
    apiRequest(`/admin/team/${dbId}`, { method: 'DELETE', auth: true })
      .catch((err) => console.warn('Team delete API sync failed:', err.message));
  }

  return true;
}

/**
 * Update the CSEB Production Team group card
 */
export function updateCsebProduction(csebData) {
  const data = getStoredTeamData();
  data.csebProduction = {
    ...data.csebProduction,
    ...csebData,
  };
  persistTeamData(data);

  if (getAuthToken()) {
    apiRequest('/admin/sections/team_cseb_production', {
      method: 'PUT',
      auth: true,
      body: data.csebProduction,
    }).catch((err) => console.warn('CSEB Production API sync failed:', err.message));
  }

  return data.csebProduction;
}

/**
 * Reset all team data back to the default guild seed roster
 */
export function resetTeamToDefault() {
  const defaults = getDefaultTeamData();
  persistTeamData(defaults);
  return defaults;
}

/**
 * Export all team data to a JSON string
 */
export function exportTeamToJSON() {
  const data = getStoredTeamData();
  return JSON.stringify(data, null, 2);
}
