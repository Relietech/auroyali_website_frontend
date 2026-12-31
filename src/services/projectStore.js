import { projectsData } from '../data/projects';
import { apiRequest, getAuthToken, resolveMediaUrl } from './apiClient';

const STORAGE_KEY = 'auroyali_projects_v1';
const UPDATE_EVENT = 'auroyali_projects_updated';

// Default enriched projects with operational metadata
function getDefaultProjects() {
  return projectsData.map((project, index) => ({
    ...project,
    status: 'Published',
    featured: index < 3,
    createdAt: new Date(2023, index, 15).toISOString(),
    updatedAt: new Date(2024, index, 1).toISOString(),
  }));
}

/**
 * Fetch all projects from localStorage, fallback to default seed data
 */
export function getStoredProjects() {
  if (typeof window === 'undefined') return getDefaultProjects();

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = getDefaultProjects();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    return getDefaultProjects();
  } catch (err) {
    console.error('Error loading projects from storage:', err);
    return getDefaultProjects();
  }
}

/**
 * Save array of projects to storage and notify listeners
 */
function persistProjects(projects) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  } catch (err) {
    console.error('Error saving projects to storage:', err);
  }

  // Dispatch custom event for reactive real-time UI updates
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(UPDATE_EVENT, { detail: { count: projects.length } }));
  }
}

/**
 * Get single project by slug or ID
 */
export function getProjectBySlug(slugOrId) {
  const projects = getStoredProjects();
  const key = String(slugOrId ?? '');
  return projects.find((p) => p.slug === key || String(p.id) === key) || null;
}

function buildProjectApiPayload(project) {
  const nextStage =
    project.projectStage || project.specs?.projectStage || 'Completed';
  const coverImage = resolveMediaUrl(
    project.heroImage || project.image || project.cover_image || ''
  );

  return {
    ...project,
    summary: project.subtitle ?? project.summary ?? '',
    description: project.about ?? project.description ?? '',
    duration: project.timeTaken ?? project.duration ?? '',
    architects: project.architect ?? project.architects ?? '',
    cover_image: coverImage || null,
    gallery: Array.isArray(project.gallery)
      ? project.gallery.map(resolveMediaUrl).filter(Boolean)
      : [],
    materials: Array.isArray(project.materials) ? project.materials : [],
    specs: {
      ...(project.specs || {}),
      projectStage: nextStage,
      construction: project.construction || project.specs?.construction || '',
    },
  };
}

/**
 * Create or Update a project
 */
export async function saveProject(projectInput) {
  const projects = getStoredProjects();
  const now = new Date().toISOString();

  // Normalize slug
  const baseSlug = (projectInput.slug || projectInput.title || 'untitled')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  if (projectInput.id) {
    // UPDATE EXISTING
    const index = projects.findIndex((p) => String(p.id) === String(projectInput.id));
    if (index !== -1) {
      const existing = projects[index];
      const nextStage =
        projectInput.projectStage ||
        projectInput.specs?.projectStage ||
        existing.projectStage ||
        existing.specs?.projectStage ||
        'Completed';
      const rawCover =
        projectInput.heroImage !== undefined
          ? projectInput.heroImage
          : projectInput.image !== undefined
          ? projectInput.image
          : existing.heroImage || existing.image || existing.cover_image || '';
      const nextCover = resolveMediaUrl(rawCover);
      const nextConstruction =
        projectInput.construction !== undefined
          ? projectInput.construction
          : existing.construction || existing.specs?.construction || '';

      const updated = {
        ...existing,
        ...projectInput,
        image: nextCover,
        heroImage: nextCover,
        cover_image: nextCover || null,
        construction: nextConstruction,
        projectStage: nextStage,
        specs: {
          ...(existing.specs || {}),
          ...(projectInput.specs || {}),
          projectStage: nextStage,
          construction: nextConstruction,
        },
        slug: projectInput.slug ? baseSlug : existing.slug,
        updatedAt: now,
      };
      projects[index] = updated;
      persistProjects(projects);

      if (getAuthToken() && Number.isInteger(Number(updated.id))) {
        const payload = buildProjectApiPayload(updated);
        if (
          (typeof payload.cover_image === 'string' && payload.cover_image.startsWith('data:')) ||
          payload.gallery.some((url) => typeof url === 'string' && url.startsWith('data:'))
        ) {
          throw new Error('One or more images failed to upload to the server. Please re-upload them before saving.');
        }
        await apiRequest(`/admin/projects/${updated.id}`, {
          method: 'PUT',
          auth: true,
          body: payload,
        });
      }

      return updated;
    }
  }

  // CREATE NEW
  let uniqueSlug = baseSlug;
  let counter = 1;
  while (projects.some((p) => p.slug === uniqueSlug)) {
    uniqueSlug = `${baseSlug}-${counter++}`;
  }

  const nextStage = projectInput.projectStage || projectInput.specs?.projectStage || 'Completed';
  const nextCover = resolveMediaUrl(
    projectInput.heroImage || projectInput.image || projectInput.cover_image || ''
  );
  const nextConstruction = projectInput.construction || projectInput.specs?.construction || '';
  const newProject = {
    ...projectInput,
    id: projectInput.id || `project-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
    slug: uniqueSlug,
    image: nextCover,
    heroImage: nextCover,
    cover_image: nextCover || null,
    construction: nextConstruction,
    status: projectInput.status || 'Published',
    projectStage: nextStage,
    specs: {
      ...(projectInput.specs || {}),
      projectStage: nextStage,
      construction: nextConstruction,
    },
    featured: Boolean(projectInput.featured),
    materials: Array.isArray(projectInput.materials) ? projectInput.materials : [],
    gallery: Array.isArray(projectInput.gallery)
      ? projectInput.gallery.map(resolveMediaUrl).filter(Boolean)
      : [],
    createdAt: now,
    updatedAt: now,
  };

  projects.unshift(newProject);
  persistProjects(projects);

  if (getAuthToken()) {
    const payload = buildProjectApiPayload(newProject);
    if (
      (typeof payload.cover_image === 'string' && payload.cover_image.startsWith('data:')) ||
      payload.gallery.some((url) => typeof url === 'string' && url.startsWith('data:'))
    ) {
      throw new Error('One or more images failed to upload to the server. Please re-upload them before saving.');
    }
    const res = await apiRequest('/admin/projects', {
      method: 'POST',
      auth: true,
      body: payload,
    });
    if (res?.data?.id) {
      const synced = getStoredProjects().map((p) =>
        p.id === newProject.id ? { ...p, id: res.data.id } : p
      );
      persistProjects(synced);
      return { ...newProject, id: res.data.id };
    }
  }

  return newProject;
}

/**
 * Delete a project by ID
 */
export function deleteProject(id) {
  const projects = getStoredProjects();
  const filtered = projects.filter((p) => String(p.id) !== String(id));
  persistProjects(filtered);

  if (getAuthToken() && Number.isInteger(Number(id))) {
    apiRequest(`/admin/projects/${id}`, {
      method: 'DELETE',
      auth: true,
    }).catch((err) => console.warn('Project delete API sync failed:', err.message));
  }

  return filtered;
}

/**
 * Duplicate an existing project
 */
export function duplicateProject(id) {
  const projects = getStoredProjects();
  const source = projects.find((p) => String(p.id) === String(id));
  if (!source) return null;

  const now = new Date().toISOString();
  const newTitle = `${source.title} (Copy)`;
  const baseSlug = `${source.slug}-copy`;

  let uniqueSlug = baseSlug;
  let counter = 1;
  while (projects.some((p) => p.slug === uniqueSlug)) {
    uniqueSlug = `${baseSlug}-${counter++}`;
  }

  const clone = {
    ...source,
    id: `project-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
    title: newTitle,
    slug: uniqueSlug,
    status: 'Draft',
    featured: false,
    createdAt: now,
    updatedAt: now,
  };

  projects.unshift(clone);
  persistProjects(projects);
  return clone;
}

/**
 * Toggle Published / Draft status
 */
export function toggleProjectStatus(id) {
  const projects = getStoredProjects();
  const index = projects.findIndex((p) => String(p.id) === String(id));
  if (index === -1) return null;

  const nextStatus = projects[index].status === 'Published' ? 'Draft' : 'Published';
  projects[index].status = nextStatus;
  projects[index].updatedAt = new Date().toISOString();
  persistProjects(projects);

  if (getAuthToken() && Number.isInteger(Number(projects[index].id))) {
    apiRequest(`/admin/projects/${projects[index].id}`, {
      method: 'PUT',
      auth: true,
      body: buildProjectApiPayload(projects[index]),
    }).catch((err) => console.warn('Project status API sync failed:', err.message));
  }

  return projects[index];
}

/**
 * Toggle Featured status
 */
export function toggleProjectFeatured(id) {
  const projects = getStoredProjects();
  const index = projects.findIndex((p) => String(p.id) === String(id));
  if (index === -1) return null;

  projects[index].featured = !projects[index].featured;
  projects[index].updatedAt = new Date().toISOString();
  persistProjects(projects);

  if (getAuthToken() && Number.isInteger(Number(projects[index].id))) {
    apiRequest(`/admin/projects/${projects[index].id}`, {
      method: 'PUT',
      auth: true,
      body: buildProjectApiPayload(projects[index]),
    }).catch((err) => console.warn('Project featured API sync failed:', err.message));
  }

  return projects[index];
}

/**
 * Reset all projects back to system defaults
 */
export function resetProjectsToDefault() {
  const defaults = getDefaultProjects();
  persistProjects(defaults);
  return defaults;
}

/**
 * Export projects as a downloadable JSON file
 */
export function exportProjectsToJSON() {
  const projects = getStoredProjects();
  const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(projects, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', dataStr);
  downloadAnchor.setAttribute('download', `auroyali-projects-${new Date().toISOString().split('T')[0]}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

/**
 * Subscribe to project updates
 */
export function subscribeToProjects(callback) {
  if (typeof window === 'undefined') return () => {};

  const handler = () => {
    callback(getStoredProjects());
  };

  window.addEventListener(UPDATE_EVENT, handler);
  window.addEventListener('storage', handler);

  return () => {
    window.removeEventListener(UPDATE_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}
