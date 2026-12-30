/**
 * Ethos & Homepage Philosophy Storage & Settings Service
 * Handles persistence of "The Auroville Ethos" section in localStorage
 * and dispatches reactive window events for instant site synchronization.
 */

const STORAGE_KEY = 'auroyali_ethos_data_v1';
import { apiRequest, getAuthToken, uploadImageOrDataUrl } from './apiClient';
const UPDATE_EVENT = 'auroyali_ethos_updated';

export const DEFAULT_ETHOS_DATA = {
  heading: {
    tag: 'The Auroville Ethos',
    title: 'AuroYali is a unit under Auroville Universal Town. We work to manifest a new consciousness in the field of building construction.',
    subtitle: 'Our aim is to develop ourselves into a model organization in providing multi-disciplinary services and products necessary for construction. These services range from block making, architectural design, metal fabrication, carpentry works and painting. ',
  },
  showcaseImages: [
    {
      id: 'architecture',
      src: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
      alt: 'Auroyali Auroville Earth Architecture',
      tag: 'Our Philosophy',
      quote: '"Architecture is not an imposition on nature, but a quiet conversation with sun, wind, and soil."',
    },
    {
      id: 'craft',
      src: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=80',
      alt: 'CSEB Earth Blocks & Artisanal Craft',
      tag: 'Material Craft',
      quote: '"Every earth block and timber joint is shaped with intention, breathing vitality into each space."',
    },
  ],
  cards: [
    {
      id: 'thermal',
      badge: '01 / THERMAL',
      title: 'Bioclimatic Engineering',
      subtitle: 'Passive Thermal Regulation',
      description: 'Passive ventilation shafts, solar-aligned orientation, and thermal mass walls that eliminate reliance on air-conditioning.',
      pills: ['Passive Ventilation', 'Zero-HVAC'],
      iconType: 'sun',
    },
    {
      id: 'timber',
      badge: '02 / TIMBER',
      title: 'Regenerative Forestry',
      subtitle: 'Ethical & Non-Toxic Sourcing',
      description: 'Engineered structural bamboo treated with mineral salts, coupled with salvaged local acacia, neem, and vintage timber.',
      pills: ['Borate Bamboo', 'Reclaimed Wood'],
      iconType: 'trees',
    },
  ],
  actions: {
    primaryText: 'Read Our Full Story',
    primaryLink: '/about',
    secondaryText: 'Explore Workshops',
    secondaryLink: '/workshops',
  },
  updatedAt: new Date().toISOString(),
};

export function getStoredEthosData() {
  if (typeof window === 'undefined') return { ...DEFAULT_ETHOS_DATA };

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_ETHOS_DATA };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_ETHOS_DATA,
      ...parsed,
      heading: { ...DEFAULT_ETHOS_DATA.heading, ...(parsed.heading || {}) },
      actions: { ...DEFAULT_ETHOS_DATA.actions, ...(parsed.actions || {}) },
    };
  } catch (err) {
    console.error('[ethosStore] Error reading ethos config:', err);
    return { ...DEFAULT_ETHOS_DATA };
  }
}

export function saveEthosData(newData) {
  try {
    const current = getStoredEthosData();
    const updated = {
      ...current,
      ...newData,
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(UPDATE_EVENT, { detail: updated }));
    }

    if (getAuthToken()) {
      apiRequest('/admin/sections/ethos', {
        method: 'PUT',
        auth: true,
        body: updated,
      }).catch((err) => console.warn('Ethos API sync failed:', err.message));
    }

    return updated;
  } catch (err) {
    console.error('[ethosStore] Error saving ethos data:', err);
    return getStoredEthosData();
  }
}

export function resetEthosToDefault() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (err) {
    // ignore
  }

  const fresh = { ...DEFAULT_ETHOS_DATA };
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(UPDATE_EVENT, { detail: fresh }));
  }
  return fresh;
}

export function subscribeToEthos(callback) {
  if (typeof window === 'undefined') return () => {};

  const handler = (e) => {
    callback(e.detail || getStoredEthosData());
  };

  window.addEventListener(UPDATE_EVENT, handler);
  return () => window.removeEventListener(UPDATE_EVENT, handler);
}

export function readImageFileAsDataUrl(file, maxDimension = 1920, quality = 0.85) {
  return uploadImageOrDataUrl(file, maxDimension, quality);
}

export default {
  getStoredEthosData,
  saveEthosData,
  resetEthosToDefault,
  subscribeToEthos,
  readImageFileAsDataUrl,
};
