import React, { useState, useEffect, useMemo } from 'react';
import { ProjectCard } from './ProjectCard';
import { getStoredProjects, subscribeToProjects } from '../../services/projectStore';

const getProjectStage = (project) =>
  project?.projectStage || project?.project_stage || project?.specs?.projectStage || 'Completed';

export function ProjectGrid() {
  const [projects, setProjects] = useState(() => {
    return getStoredProjects().filter((p) => (p.status || 'Published') === 'Published');
  });
  const [activeStage, setActiveStage] = useState('All'); // 'All' | 'Ongoing' | 'Completed'

  useEffect(() => {
    const unsubscribe = subscribeToProjects((allProjects) => {
      setProjects(allProjects.filter((p) => (p.status || 'Published') === 'Published'));
    });
    return () => unsubscribe();
  }, []);

  const counts = useMemo(() => {
    const ongoing = projects.filter((p) => getProjectStage(p) === 'Ongoing').length;
    const completed = projects.filter((p) => getProjectStage(p) === 'Completed').length;
    return {
      All: projects.length,
      Ongoing: ongoing,
      Completed: completed,
    };
  }, [projects]);

  const visibleProjects = useMemo(() => {
    if (activeStage === 'All') return projects;
    return projects.filter((p) => getProjectStage(p) === activeStage);
  }, [projects, activeStage]);

  return (
    <div className="space-y-8">
      {/* Ongoing / Completed Filter Bar */}
      <div className="flex flex-wrap items-center gap-2.5">
        {[
          { id: 'All', label: 'All Projects' },
          { id: 'Ongoing', label: 'Ongoing Projects' },
          { id: 'Completed', label: 'Completed Projects' },
        ].map((tab) => {
          const isActive = activeStage === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveStage(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-mono uppercase tracking-wider font-semibold transition-all cursor-pointer border ${
                isActive
                  ? 'bg-[#2F1F13] text-[#FAF7F2] border-[#2F1F13] shadow-xs'
                  : 'bg-white text-[#524336] border-[#E5D7C5] hover:border-[#B5532F]/50 hover:text-[#2F1F13]'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] leading-none ${
                  isActive
                    ? 'bg-white/15 text-[#FAF7F2]'
                    : 'bg-[#FAF7F2] text-[#865430]'
                }`}
              >
                {counts[tab.id]}
              </span>
            </button>
          );
        })}
      </div>

      {visibleProjects.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E5D7C5] p-12 text-center space-y-2">
          <p className="font-heading text-2xl text-[#2F1F13]">
            No {activeStage.toLowerCase()} projects right now
          </p>
          <p className="text-sm text-[#524336]">
            Check back soon or switch tabs to explore our full architectural portfolio.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {visibleProjects.map((project, index) => (
            <ProjectCard key={project.id || index} project={project} index={index} />
          ))}
        </div>
      )}
    </div>
  );
}

export default ProjectGrid;

