import { apiRequest, getAuthToken, resolveMediaUrl } from './apiClient';

function writeAndNotify(storageKey, eventName, value, detail) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(storageKey, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent(eventName, { detail: detail ?? value }));
  } catch (err) {
    console.warn(`Failed syncing ${storageKey}:`, err);
  }
}

function mapHero3dFromApi(row) {
  if (!row) return null;
  return {
    activeSource: row.active_source === 'uploaded' ? 'upload' : (row.active_source || 'default'),
    modelName: row.model_name || '',
    modelSize: row.model_size || '',
    modelUrl: row.model_url || '',
    scale: Number(row.scale ?? 1.0),
    rotationY: Number(row.rotation_y ?? 0),
    posY: Number(row.pos_y ?? 0),
    autoRotate: Boolean(row.auto_rotate ?? true),
    autoRotateSpeed: Number(row.auto_rotate_speed ?? 0.8),
    defaultLightingMode: row.default_lighting_mode || 'sunset',
    overrideHeroText: Boolean(row.override_hero_text ?? false),
    heroBadge: row.hero_badge || '',
    heroHeadlinePrefix: row.hero_headline_prefix || 'Design.',
    heroHeadlineHighlight: row.hero_headline_highlight || 'Build.',
    heroHeadlineSuffix: row.hero_headline_suffix || 'Handover.',
    heroSubtitle: row.hero_subtitle || '',
    heroBody: row.hero_body || '',
    updatedAt: row.updated_at || new Date().toISOString(),
  };
}

function mapMaterialStudioFromApi(row) {
  if (!row) return null;
  return {
    activeSource: row.active_source === 'uploaded' ? 'upload' : (row.active_source || 'default'),
    modelName: row.model_name || '',
    modelSize: row.model_size || '',
    modelUrl: row.model_url || '',
    eyebrow: row.eyebrow || '',
    materialTitle: row.material_title || '',
    materialSubtitle: row.material_subtitle || '',
    densityLabel: row.density_label || 'DENSITY',
    densityValue: row.density_value || '',
    embodiedCarbonLabel: row.embodied_carbon_label || 'EMBODIED CARBON',
    embodiedCarbonValue: row.embodied_carbon_value || '',
    thermalLagLabel: row.thermal_lag_label || 'THERMAL LAG',
    thermalLagValue: row.thermal_lag_value || '',
    lifespanLabel: row.lifespan_label || 'LIFESPAN',
    lifespanValue: row.lifespan_value || '',
    compositionLabel: row.composition_label || 'COMPOSITION',
    compositionValue: row.composition_value || '',
    footerLeft: row.footer_left || '',
    footerRight: row.footer_right || '',
    updatedAt: row.updated_at || new Date().toISOString(),
  };
}

function mapLeadFromApi(row) {
  return {
    id: row.id,
    leadCode: row.lead_code,
    category: row.category || 'contact',
    source: row.source || 'Website Contact Page',
    title: row.category === 'workshop'
      ? `${row.workshop_title || 'Workshop'} Enrollment`
      : (row.service_type ? `${row.service_type} Inquiry` : 'Contact Form Inquiry'),
    workshopTitle: row.workshop_title || '',
    batch: row.batch || '',
    fee: row.fee || '',
    location: row.location || '',
    client: {
      name: row.name,
      email: row.email,
      phone: row.phone || '',
      location: row.location || '',
      profession: row.role_background || '',
    },
    projectDetails: row.project_details && typeof row.project_details === 'object'
      ? row.project_details
      : { service: row.service_type || 'General Inquiry' },
    message: row.message || '',
    status: row.status || 'new',
    priority: 'normal',
    internalNotes: row.internal_notes || '',
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || new Date().toISOString(),
  };
}

export async function hydratePublicData() {
  if (typeof window === 'undefined') return;

  const results = await Promise.allSettled([
    apiRequest('/projects'),
    apiRequest('/studio/hero-3d'),
    apiRequest('/studio/material-studio'),
    apiRequest('/sections/ethos'),
    apiRequest('/sections/construction'),
    apiRequest('/workshops'),
    apiRequest('/workshops/gallery'),
    apiRequest('/team?grouped=1'),
    apiRequest('/sections/team_cseb_production'),
    apiRequest('/sections/architecture_full'),
    apiRequest('/sections/carpentry_full'),
    apiRequest('/sections/metal_full'),
    apiRequest('/sections/about_banner'),
  ]);

  const [
    projectsRes,
    heroRes,
    materialRes,
    ethosRes,
    constructionRes,
    workshopsRes,
    galleryRes,
    teamRes,
    csebRes,
    architectureRes,
    carpentryRes,
    metalRes,
    aboutBannerRes,
  ] = results;

  if (projectsRes.status === 'fulfilled' && Array.isArray(projectsRes.value?.data) && projectsRes.value.data.length > 0) {
    const mapped = projectsRes.value.data.map((p) => {
      const cover = resolveMediaUrl(p.cover_image || p.image || p.heroImage || '');
      return {
        ...p,
        subtitle: p.subtitle || p.summary || '',
        about: p.about || p.description || p.summary || '',
        timeTaken: p.timeTaken || p.duration || '',
        architect: p.architect || p.architects || '',
        construction: p.construction || p.specs?.construction || '',
        image: cover,
        heroImage: cover,
        gallery: Array.isArray(p.gallery) ? p.gallery.map(resolveMediaUrl).filter(Boolean) : [],
        materials: Array.isArray(p.materials) ? p.materials : [],
        projectStage: p.projectStage || p.project_stage || p.specs?.projectStage || 'Completed',
        createdAt: p.created_at,
        updatedAt: p.updated_at,
      };
    });
    writeAndNotify('auroyali_projects_v1', 'auroyali_projects_updated', mapped, { count: mapped.length });
  }

  if (heroRes.status === 'fulfilled' && heroRes.value?.data) {
    const mapped = mapHero3dFromApi(heroRes.value.data);
    if (mapped) {
      writeAndNotify('auroyali_hero3d_config_v1', 'auroyali_hero3d_updated', mapped, mapped);
    }
  }

  if (materialRes.status === 'fulfilled' && materialRes.value?.data) {
    const mapped = mapMaterialStudioFromApi(materialRes.value.data);
    if (mapped) {
      writeAndNotify('auroyali_material_studio_config_v1', 'auroyali_material_studio_updated', mapped, mapped);
    }
  }

  if (ethosRes.status === 'fulfilled' && ethosRes.value?.data?.payload) {
    const current = (() => {
      try {
        return JSON.parse(localStorage.getItem('auroyali_ethos_data_v1') || '{}');
      } catch {
        return {};
      }
    })();
    const merged = { ...current, ...ethosRes.value.data.payload };
    writeAndNotify('auroyali_ethos_data_v1', 'auroyali_ethos_updated', merged, merged);
  }

  if (constructionRes.status === 'fulfilled' && constructionRes.value?.data?.payload) {
    const current = (() => {
      try {
        return JSON.parse(localStorage.getItem('auroyali_construction_data_v1') || '{}');
      } catch {
        return {};
      }
    })();
    const merged = { ...current, ...constructionRes.value.data.payload };
    writeAndNotify('auroyali_construction_data_v1', 'auroyali_construction_updated', merged, merged);
  }

  if (workshopsRes.status === 'fulfilled' && Array.isArray(workshopsRes.value?.data) && workshopsRes.value.data.length > 0) {
    const mapped = workshopsRes.value.data.map((w) => ({
      ...w,
      id: w.slug_id || w.id,
      dbId: w.id,
      desc: w.description || w.desc || '',
    }));
    writeAndNotify('auroyali_offered_workshops_v1', 'auroyali_workshops_updated', mapped, mapped);
  }

  if (galleryRes.status === 'fulfilled' && Array.isArray(galleryRes.value?.data) && galleryRes.value.data.length > 0) {
    const mapped = galleryRes.value.data.map((g) => ({
      ...g,
      id: g.slug_id || g.id,
      dbId: g.id,
      categoryLabel: g.category_label || g.categoryLabel || '',
      tall: Boolean(g.tall),
    }));
    writeAndNotify('auroyali_workshop_gallery_v1', 'auroyali_workshop_gallery_updated', mapped, mapped);
  }

  if (teamRes.status === 'fulfilled' && teamRes.value?.data) {
    const grouped = teamRes.value.data;
    const hasMembers = Object.values(grouped).some((arr) => Array.isArray(arr) && arr.length > 0);
    if (hasMembers || (csebRes.status === 'fulfilled' && csebRes.value?.data?.payload)) {
      const current = (() => {
        try {
          return JSON.parse(localStorage.getItem('auroyali_team_data_v1') || '{}');
        } catch {
          return {};
        }
      })();
      const next = { ...current };
      for (const key of ['management', 'administration', 'siteEngineers', 'artisans', 'caretakers']) {
        if (Array.isArray(grouped[key]) && grouped[key].length > 0) {
          next[key] = {
            ...(next[key] || {}),
            members: grouped[key].map((m) => ({
              ...m,
              id: m.slug_id || m.id,
              dbId: m.id,
            })),
          };
        }
      }
      if (csebRes.status === 'fulfilled' && csebRes.value?.data?.payload) {
        next.csebProduction = { ...(next.csebProduction || {}), ...csebRes.value.data.payload };
      }
      writeAndNotify('auroyali_team_data_v1', 'auroyali_team_updated', next, next);
    }
  }

  if (architectureRes.status === 'fulfilled' && architectureRes.value?.data?.payload) {
    writeAndNotify('auroyali_architecture_data_v1', 'auroyali_architecture_updated', architectureRes.value.data.payload);
  }

  if (carpentryRes.status === 'fulfilled' && carpentryRes.value?.data?.payload) {
    writeAndNotify('auroyali_carpentry_data_v2', 'auroyali_carpentry_updated', carpentryRes.value.data.payload);
  }

  if (metalRes.status === 'fulfilled' && metalRes.value?.data?.payload) {
    writeAndNotify('auroyali_metal_data_v1', 'auroyali_metal_updated', metalRes.value.data.payload);
  }

  if (aboutBannerRes.status === 'fulfilled' && aboutBannerRes.value?.data?.payload) {
    const payload = aboutBannerRes.value.data.payload;
    writeAndNotify('auroyali_about_banner_v1', 'auroyali_about_banner_updated', payload, payload);
  }
}

export async function hydrateAdminData() {
  if (typeof window === 'undefined' || !getAuthToken()) return;

  try {
    const leadsRes = await apiRequest('/admin/leads', { auth: true });
    if (Array.isArray(leadsRes?.data)) {
      const mapped = leadsRes.data.map(mapLeadFromApi);
      if (mapped.length > 0) {
        writeAndNotify('auroyali_contact_leads_v2', 'auroyali_leads_updated', mapped, mapped);
      }
    }
  } catch (err) {
    console.warn('Failed hydrating admin leads:', err.message);
  }
}
