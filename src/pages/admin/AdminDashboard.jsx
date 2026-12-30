import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FolderKanban,
  Users,
  MessageSquare,
  GraduationCap,
  Calendar,
  ChevronDown,
  ArrowRight,
  ArrowUpRight,
  Plus,
  Sparkles,
  BarChart3,
  PieChart,
  Zap,
  Mail
} from 'lucide-react';
import { getStoredProjects, subscribeToProjects } from '../../services/projectStore';
import { getStoredLeads, subscribeToLeads, LEAD_STATUSES } from '../../services/leadStore';
import { getStoredTeamData, subscribeToTeam } from '../../services/teamStore';
import { getStoredOfferedWorkshops, subscribeToWorkshops } from '../../services/workshopStore';

export function AdminDashboard() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState(() => getStoredProjects());
  const [leads, setLeads] = useState(() => getStoredLeads());
  const [teamData, setTeamData] = useState(() => getStoredTeamData());
  const [workshops, setWorkshops] = useState(() => getStoredOfferedWorkshops());
  const [chartTab, setChartTab] = useState('both'); // 'both' | 'projects' | 'enquiries'
  const [timeframe, setTimeframe] = useState('Last 6 Months');
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const [isCompactChart, setIsCompactChart] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 640
  );

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(max-width: 639px)');
    const update = () => setIsCompactChart(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const u1 = subscribeToProjects((p) => setProjects(Array.isArray(p) ? p : getStoredProjects()));
    const u2 = subscribeToLeads((l) => setLeads(Array.isArray(l) ? l : getStoredLeads()));
    const u3 = subscribeToTeam((t) => setTeamData(t || getStoredTeamData()));
    const u4 = subscribeToWorkshops((w) => setWorkshops(Array.isArray(w) ? w : getStoredOfferedWorkshops()));
    return () => {
      u1?.();
      u2?.();
      u3?.();
      u4?.();
    };
  }, []);

  const totalTeamCount = useMemo(() => {
    if (!teamData) return 0;
    const keys = ['management', 'administration', 'siteEngineers', 'artisans', 'caretakers'];
    const memberSum = keys.reduce((acc, k) => acc + (teamData[k]?.members?.length || 0), 0);
    return memberSum + (teamData.csebProduction ? 1 : 0);
  }, [teamData]);

  const projectBreakdown = useMemo(() => {
    const published = projects.filter((p) => (p.status || 'Published') === 'Published').length;
    const draft = projects.filter((p) => p.status === 'Draft').length;
    const archived = projects.filter((p) => p.status === 'Archived').length;
    const total = Math.max(projects.length, 1);
    return {
      total: projects.length,
      published,
      draft,
      archived,
      pubPct: Math.round((published / total) * 100),
      draftPct: Math.round((draft / total) * 100),
      archPct: Math.round((archived / total) * 100),
    };
  }, [projects]);

  const newLeadsCount = useMemo(() => leads.filter((l) => l.status === 'new').length, [leads]);
  const recentLeads = useMemo(() => leads.slice(0, 5), [leads]);

  const { months, contactSeries, workshopSeries } = useMemo(() => {
    const now = new Date();
    const parseDate = (item) => {
      const raw = item?.createdAt || item?.created_at || item?.updatedAt || item?.updated_at;
      const d = raw ? new Date(raw) : null;
      return d && !Number.isNaN(d.getTime()) ? d : now;
    };

    const contactDates = leads.filter((l) => l.category !== 'workshop').map(parseDate);
    const workshopDates = leads.filter((l) => l.category === 'workshop').map(parseDate);

    let buckets = [];
    if (timeframe === 'This Week') {
      buckets = Array.from({ length: 7 }, (_, i) => {
        const start = new Date(now);
        start.setDate(now.getDate() - (6 - i));
        start.setHours(0, 0, 0, 0);
        const end = new Date(start);
        end.setHours(23, 59, 59, 999);
        const label = start.toLocaleDateString('en-US', { weekday: 'short' });
        return { label, start, end };
      });
    } else if (timeframe === 'Last 30 Days') {
      buckets = Array.from({ length: 6 }, (_, i) => {
        const end = new Date(now);
        end.setDate(now.getDate() - (5 - i) * 5);
        end.setHours(23, 59, 59, 999);
        const start = new Date(end);
        start.setDate(end.getDate() - 4);
        start.setHours(0, 0, 0, 0);
        const label = end.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        return { label, start, end };
      });
    } else if (timeframe === 'This Year') {
      const year = now.getFullYear();
      const monthCount = now.getMonth() + 1;
      buckets = Array.from({ length: monthCount }, (_, m) => {
        const start = new Date(year, m, 1, 0, 0, 0, 0);
        const end = new Date(year, m + 1, 0, 23, 59, 59, 999);
        const label = start.toLocaleDateString('en-US', { month: 'short' });
        return { label, start, end };
      });
    } else {
      buckets = Array.from({ length: 6 }, (_, i) => {
        const start = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1, 0, 0, 0, 0);
        const end = new Date(start.getFullYear(), start.getMonth() + 1, 0, 23, 59, 59, 999);
        const label = start.toLocaleDateString('en-US', { month: 'short' });
        return { label, start, end };
      });
    }

    return {
      months: buckets.map((b) => b.label),
      contactSeries: buckets.map((b) => contactDates.filter((d) => d >= b.start && d <= b.end).length),
      workshopSeries: buckets.map((b) => workshopDates.filter((d) => d >= b.start && d <= b.end).length),
    };
  }, [leads, timeframe]);

  const rawMaxY = Math.max(...contactSeries, ...workshopSeries, 4);
  const maxChartY = Math.ceil(rawMaxY / 4) * 4;

  const chartW = isCompactChart ? 360 : 760;
  const chartH = isCompactChart ? 195 : 220;
  const padLeft = isCompactChart ? 30 : 40;
  const padRight = isCompactChart ? 16 : 24;
  const padTop = 24;
  const baselineY = chartH - 36;
  const plotW = chartW - padLeft - padRight;
  const plotH = baselineY - padTop;

  const buildCurve = (series, overlapShift = 0, otherSeries = null) => {
    const pts = series.map((val, idx) => {
      const x = padLeft + (idx / Math.max(series.length - 1, 1)) * plotW;
      const isOverlapping = chartTab === 'both' && otherSeries && otherSeries[idx] === val;
      const rawY = baselineY - (val / maxChartY) * plotH;
      const y = isOverlapping ? Math.min(baselineY, rawY + overlapShift) : rawY;
      return { x, y, val };
    });

    const d = pts.reduce((acc, p, i) => {
      if (i === 0) return `M ${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      const prev = pts[i - 1];
      const cx1 = prev.x + (p.x - prev.x) * 0.45;
      const cx2 = p.x - (p.x - prev.x) * 0.45;
      return `${acc} C ${cx1.toFixed(1)},${prev.y.toFixed(1)} ${cx2.toFixed(1)},${p.y.toFixed(1)} ${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    }, '');

    const area = `${d} L ${pts[pts.length - 1].x.toFixed(1)},${baselineY} L ${pts[0].x.toFixed(1)},${baselineY} Z`;
    return { pts, d, area };
  };

  const contactCurve = buildCurve(contactSeries, -3, workshopSeries);
  const workshopCurve = buildCurve(workshopSeries, 0, contactSeries);

  // SVG Donut calculation for Projects
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const pubDash = (projectBreakdown.pubPct / 100) * circumference;
  const draftDash = (projectBreakdown.draftPct / 100) * circumference;
  const archDash = (projectBreakdown.archPct / 100) * circumference;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 font-body">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl sm:text-4xl font-bold text-[#2F1F13] tracking-tight">
            Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-[#524336] mt-0.5">
            Welcome back, Studio Admin! Here&apos;s what&apos;s happening on AuroYali today.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#E5D7C5] text-xs font-mono text-[#2F1F13] shadow-2xs">
            <Calendar size={13} className="text-[#865430]" />
            <span>{new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
          </div>

          <div className="relative">
            <select
              value={timeframe}
              onChange={(e) => {
                setHoveredIdx(null);
                setTimeframe(e.target.value);
              }}
              className="appearance-none pl-3.5 pr-8 py-2 rounded-xl bg-white border border-[#E5D7C5] text-xs font-mono text-[#2F1F13] shadow-2xs cursor-pointer focus:outline-none focus:border-[#B5532F]"
            >
              <option>This Week</option>
              <option>Last 30 Days</option>
              <option>Last 6 Months</option>
              <option>This Year</option>
            </select>
            <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#865430] pointer-events-none" />
          </div>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        {/* Card 1: Team & Guild */}
        <div
          onClick={() => navigate('/admin/team')}
          className="group relative overflow-hidden bg-gradient-to-br from-white via-white to-[#FAF7F2]/70 rounded-xl sm:rounded-2xl p-3.5 sm:p-5 border border-[#E5D7C5] shadow-[0_2px_12px_-4px_rgba(47,31,19,0.06)] hover:shadow-[0_12px_28px_-8px_rgba(181,83,47,0.14)] hover:border-[#B5532F]/45 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center justify-between gap-1.5 sm:gap-2">
            <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
              <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-[#FAF7F2] border border-[#E5D7C5] flex items-center justify-center text-[#865430] shrink-0 group-hover:scale-105 transition-transform">
                <Users size={15} className="sm:w-[17px] sm:h-[17px]" />
              </div>
              <span className="text-[11px] sm:text-xs font-semibold tracking-wide text-[#524336] truncate">
                Team &amp; Guild
              </span>
            </div>
            <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[#FAF7F2] border border-[#E5D7C5]/80 flex items-center justify-center text-[#865430] opacity-75 group-hover:opacity-100 group-hover:bg-[#B5532F] group-hover:text-white group-hover:border-[#B5532F] transition-all shrink-0">
              <ArrowUpRight size={12} className="sm:w-[13px] sm:h-[13px]" />
            </span>
          </div>

          <div className="mt-2.5 sm:mt-4">
            <span className="font-heading text-2xl sm:text-[34px] font-bold text-[#2F1F13] tracking-tight leading-none tabular-nums">
              {totalTeamCount}
            </span>
          </div>

          <div className="mt-2.5 sm:mt-3.5 pt-2 sm:pt-3 border-t border-[#F0E6D8] flex items-center justify-between gap-1.5 min-w-0">
            <span className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-0.5 rounded-full bg-[#EEF2EA] text-[#4F5D3F] text-[10px] sm:text-[11px] font-mono font-medium max-w-full truncate">
              <span className="w-1.5 h-1.5 rounded-full bg-[#4F5D3F] shrink-0" />
              <span className="truncate">Active artisans &amp; leads</span>
            </span>
          </div>
        </div>

        {/* Card 2: Total Projects */}
        <div
          onClick={() => navigate('/admin/projects')}
          className="group relative overflow-hidden bg-gradient-to-br from-white via-white to-[#FAF7F2]/70 rounded-xl sm:rounded-2xl p-3.5 sm:p-5 border border-[#E5D7C5] shadow-[0_2px_12px_-4px_rgba(47,31,19,0.06)] hover:shadow-[0_12px_28px_-8px_rgba(181,83,47,0.14)] hover:border-[#B5532F]/45 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center justify-between gap-1.5 sm:gap-2">
            <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
              <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-[#FAF7F2] border border-[#E5D7C5] flex items-center justify-center text-[#B5532F] shrink-0 group-hover:scale-105 transition-transform">
                <FolderKanban size={15} className="sm:w-[17px] sm:h-[17px]" />
              </div>
              <span className="text-[11px] sm:text-xs font-semibold tracking-wide text-[#524336] truncate">
                Total Projects
              </span>
            </div>
            <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[#FAF7F2] border border-[#E5D7C5]/80 flex items-center justify-center text-[#865430] opacity-75 group-hover:opacity-100 group-hover:bg-[#B5532F] group-hover:text-white group-hover:border-[#B5532F] transition-all shrink-0">
              <ArrowUpRight size={12} className="sm:w-[13px] sm:h-[13px]" />
            </span>
          </div>

          <div className="mt-2.5 sm:mt-4">
            <span className="font-heading text-2xl sm:text-[34px] font-bold text-[#2F1F13] tracking-tight leading-none tabular-nums">
              {projectBreakdown.total}
            </span>
          </div>

          <div className="mt-2.5 sm:mt-3.5 pt-2 sm:pt-3 border-t border-[#F0E6D8] flex items-center justify-between gap-1.5 min-w-0">
            <span className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-0.5 rounded-full bg-[#FAF0EB] text-[#B5532F] text-[10px] sm:text-[11px] font-mono font-medium max-w-full truncate">
              <span className="w-1.5 h-1.5 rounded-full bg-[#B5532F] shrink-0" />
              <span className="truncate">{projectBreakdown.published} published</span>
            </span>
          </div>
        </div>

        {/* Card 3: Enquiries */}
        <div
          onClick={() => navigate('/admin/inquiries')}
          className="group relative overflow-hidden bg-gradient-to-br from-white via-white to-[#FAF7F2]/70 rounded-xl sm:rounded-2xl p-3.5 sm:p-5 border border-[#E5D7C5] shadow-[0_2px_12px_-4px_rgba(47,31,19,0.06)] hover:shadow-[0_12px_28px_-8px_rgba(181,83,47,0.14)] hover:border-[#B5532F]/45 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center justify-between gap-1.5 sm:gap-2">
            <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
              <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-[#FAF7F2] border border-[#E5D7C5] flex items-center justify-center text-[#865430] shrink-0 group-hover:scale-105 transition-transform">
                <MessageSquare size={15} className="sm:w-[17px] sm:h-[17px]" />
              </div>
              <span className="text-[11px] sm:text-xs font-semibold tracking-wide text-[#524336] truncate">
                Enquiries
              </span>
            </div>
            <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[#FAF7F2] border border-[#E5D7C5]/80 flex items-center justify-center text-[#865430] opacity-75 group-hover:opacity-100 group-hover:bg-[#B5532F] group-hover:text-white group-hover:border-[#B5532F] transition-all shrink-0">
              <ArrowUpRight size={12} className="sm:w-[13px] sm:h-[13px]" />
            </span>
          </div>

          <div className="mt-2.5 sm:mt-4">
            <span className="font-heading text-2xl sm:text-[34px] font-bold text-[#2F1F13] tracking-tight leading-none tabular-nums">
              {leads.length}
            </span>
          </div>

          <div className="mt-2.5 sm:mt-3.5 pt-2 sm:pt-3 border-t border-[#F0E6D8] flex items-center justify-between gap-1.5 min-w-0">
            <span
              className={`inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-mono font-medium max-w-full truncate ${newLeadsCount > 0
                ? 'bg-[#FAF0EB] text-[#B5532F]'
                : 'bg-[#EEF2EA] text-[#4F5D3F]'
                }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${newLeadsCount > 0 ? 'bg-[#B5532F] animate-pulse' : 'bg-[#4F5D3F]'
                  }`}
              />
              <span className="truncate">{newLeadsCount} fresh unread</span>
            </span>
          </div>
        </div>

        {/* Card 4: Workshops */}
        <div
          onClick={() => navigate('/admin/workshops')}
          className="group relative overflow-hidden bg-gradient-to-br from-white via-white to-[#FAF7F2]/70 rounded-xl sm:rounded-2xl p-3.5 sm:p-5 border border-[#E5D7C5] shadow-[0_2px_12px_-4px_rgba(47,31,19,0.06)] hover:shadow-[0_12px_28px_-8px_rgba(181,83,47,0.14)] hover:border-[#B5532F]/45 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center justify-between gap-1.5 sm:gap-2">
            <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
              <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-[#FAF7F2] border border-[#E5D7C5] flex items-center justify-center text-[#B5532F] shrink-0 group-hover:scale-105 transition-transform">
                <GraduationCap size={15} className="sm:w-[17px] sm:h-[17px]" />
              </div>
              <span className="text-[11px] sm:text-xs font-semibold tracking-wide text-[#524336] truncate">
                Workshops
              </span>
            </div>
            <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[#FAF7F2] border border-[#E5D7C5]/80 flex items-center justify-center text-[#865430] opacity-75 group-hover:opacity-100 group-hover:bg-[#B5532F] group-hover:text-white group-hover:border-[#B5532F] transition-all shrink-0">
              <ArrowUpRight size={12} className="sm:w-[13px] sm:h-[13px]" />
            </span>
          </div>

          <div className="mt-2.5 sm:mt-4">
            <span className="font-heading text-2xl sm:text-[34px] font-bold text-[#2F1F13] tracking-tight leading-none tabular-nums">
              {workshops.length}
            </span>
          </div>

          <div className="mt-2.5 sm:mt-3.5 pt-2 sm:pt-3 border-t border-[#F0E6D8] flex items-center justify-between gap-1.5 min-w-0">
            <span className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-0.5 rounded-full bg-[#F5EFE6] text-[#865430] text-[10px] sm:text-[11px] font-mono font-medium max-w-full truncate">
              <span className="w-1.5 h-1.5 rounded-full bg-[#865430] shrink-0" />
              <span className="truncate">Active programs</span>
            </span>
          </div>
        </div>
      </section>

      {/* Middle Row: Growth Chart (8 cols) + Portfolio Overview Donut (4 cols) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        {/* Studio Growth Chart */}
        <div className="lg:col-span-8 bg-gradient-to-br from-white via-white to-[#FAF7F2]/60 rounded-2xl p-5 sm:p-6 border border-[#E5D7C5] shadow-[0_2px_12px_-4px_rgba(47,31,19,0.06)] flex flex-col justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#FAF7F2] border border-[#E5D7C5] flex items-center justify-center text-[#865430] shrink-0">
                <BarChart3 size={17} />
              </div>
              <div>
                <h2 className="font-heading text-lg font-bold text-[#2F1F13] leading-tight">
                  Studio Growth
                </h2>
                <p className="text-xs text-[#865430] mt-0.5">
                  Contact leads and workshop enquiries over {timeframe.toLowerCase()}
                </p>
              </div>
            </div>

            <div className="flex sm:inline-flex w-full sm:w-auto items-center p-1 rounded-xl bg-[#FAF7F2] border border-[#E5D7C5]">
              {[
                { id: 'both', label: 'All' },
                { id: 'contact', label: 'Contact Leads' },
                { id: 'enquiries', label: 'Workshop Enquiries' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setChartTab(t.id)}
                  className={`flex-1 sm:flex-initial text-center whitespace-nowrap px-2 sm:px-3 py-1.5 rounded-lg text-[10.5px] sm:text-xs font-mono font-semibold transition-all cursor-pointer ${chartTab === t.id
                    ? 'bg-[#B5532F] text-white shadow-2xs'
                    : 'text-[#524336] hover:text-[#2F1F13]'
                    }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="w-full">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full h-auto select-none"
              onMouseLeave={() => setHoveredIdx(null)}
            >
              <defs>
                <linearGradient id="projGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4F5D3F" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#4F5D3F" stopOpacity="0.01" />
                </linearGradient>
                <linearGradient id="enqGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#B5532F" stopOpacity="0.20" />
                  <stop offset="100%" stopColor="#B5532F" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
                const y = baselineY - ratio * plotH;
                return (
                  <g key={idx}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={chartW - padRight}
                      y2={y}
                      stroke={idx === 0 ? '#E5D7C5' : '#EFE5D8'}
                      strokeDasharray={idx === 0 ? undefined : '4 4'}
                      strokeWidth="1"
                    />
                    <text
                      x={padLeft - 10}
                      y={y + 3.5}
                      textAnchor="end"
                      className="fill-[#865430] text-[11px] font-mono"
                    >
                      {Math.round(ratio * maxChartY)}
                    </text>
                  </g>
                );
              })}

              {hoveredIdx !== null && (
                <line
                  x1={contactCurve.pts[hoveredIdx].x}
                  y1={padTop - 4}
                  x2={contactCurve.pts[hoveredIdx].x}
                  y2={baselineY}
                  stroke="#D9C7B2"
                  strokeDasharray="3 3"
                  strokeWidth="1.25"
                />
              )}

              {(chartTab === 'both' || chartTab === 'contact') && (
                <>
                  <path d={contactCurve.area} fill="url(#projGrad)" />
                  <path d={contactCurve.d} fill="none" stroke="#4F5D3F" strokeWidth="2.5" strokeLinecap="round" />
                  {contactCurve.pts.map((p, i) => (
                    <circle
                      key={i}
                      cx={p.x}
                      cy={p.y}
                      r={hoveredIdx === i ? 5.5 : 4}
                      fill={hoveredIdx === i ? '#4F5D3F' : '#FFFFFF'}
                      stroke="#4F5D3F"
                      strokeWidth="2.25"
                      className="transition-all duration-150"
                    />
                  ))}
                </>
              )}

              {(chartTab === 'both' || chartTab === 'enquiries') && (
                <>
                  <path d={workshopCurve.area} fill="url(#enqGrad)" />
                  <path d={workshopCurve.d} fill="none" stroke="#B5532F" strokeWidth="2.5" strokeLinecap="round" />
                  {workshopCurve.pts.map((p, i) => (
                    <circle
                      key={i}
                      cx={p.x}
                      cy={p.y}
                      r={hoveredIdx === i ? 5.5 : 4}
                      fill={hoveredIdx === i ? '#B5532F' : '#FFFFFF'}
                      stroke="#B5532F"
                      strokeWidth="2.25"
                      className="transition-all duration-150"
                    />
                  ))}
                </>
              )}

              {months.map((m, idx) => {
                const x = padLeft + (idx / Math.max(months.length - 1, 1)) * plotW;
                const colW = plotW / months.length;
                const isHovered = hoveredIdx === idx;
                return (
                  <g key={m}>
                    <text
                      x={x}
                      y={chartH - 12}
                      textAnchor="middle"
                      className={`text-[11px] font-mono transition-colors ${isHovered ? 'fill-[#2F1F13] font-bold' : 'fill-[#865430]'
                        }`}
                    >
                      {m}
                    </text>
                    <rect
                      x={x - colW / 2}
                      y={padTop - 8}
                      width={colW}
                      height={plotH + 28}
                      fill="transparent"
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredIdx(idx)}
                    />
                  </g>
                );
              })}

              {hoveredIdx !== null && (() => {
                const ptX = contactCurve.pts[hoveredIdx].x;
                const tipW = 148;
                const tipX = Math.min(Math.max(ptX - tipW / 2, padLeft), chartW - padRight - tipW);
                return (
                  <g transform={`translate(${tipX}, 4)`} className="pointer-events-none">
                    <rect width={tipW} height="24" rx="8" fill="#2F1F13" />
                    <text
                      x={tipW / 2}
                      y="15.5"
                      textAnchor="middle"
                      className="fill-[#FAF7F2] text-[10px] font-mono font-medium"
                    >
                      {`${months[hoveredIdx]} · ${contactSeries[hoveredIdx]}C / ${workshopSeries[hoveredIdx]}W`}
                    </text>
                  </g>
                );
              })()}
            </svg>
          </div>

          <div className="flex items-center justify-center gap-4 sm:gap-6 pt-2 border-t border-[#F0E6D8] text-[11px] sm:text-xs font-mono text-[#524336]">
            <span className="inline-flex items-center gap-1.5 sm:gap-2 whitespace-nowrap">
              <span className="w-2.5 h-2.5 rounded-full bg-[#4F5D3F] shrink-0" /> Contact Leads
            </span>
            <span className="inline-flex items-center gap-1.5 sm:gap-2 whitespace-nowrap">
              <span className="w-2.5 h-2.5 rounded-full bg-[#B5532F] shrink-0" /> Workshop Enquiries
            </span>
          </div>
        </div>

        {/* Projects Donut */}
        <div
          onClick={() => navigate('/admin/projects')}
          className="group lg:col-span-4 bg-gradient-to-br from-white via-white to-[#FAF7F2]/60 rounded-2xl p-5 sm:p-6 border border-[#E5D7C5] shadow-[0_2px_12px_-4px_rgba(47,31,19,0.06)] hover:border-[#B5532F]/45 transition-all cursor-pointer flex flex-col justify-between gap-5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#FAF7F2] border border-[#E5D7C5] flex items-center justify-center text-[#865430] shrink-0">
                <PieChart size={17} />
              </div>
              <div className="min-w-0">
                <h2 className="font-heading text-lg font-bold text-[#2F1F13] leading-tight truncate">
                  Projects
                </h2>
                <p className="text-xs text-[#865430] mt-0.5 truncate">
                  Portfolio status
                </p>
              </div>
            </div>
            <span className="w-7 h-7 rounded-full bg-[#FAF7F2] border border-[#E5D7C5]/80 flex items-center justify-center text-[#865430] opacity-75 group-hover:opacity-100 group-hover:bg-[#B5532F] group-hover:text-white group-hover:border-[#B5532F] transition-all shrink-0">
              <ArrowUpRight size={13} />
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 sm:gap-4 my-auto py-1">
            <div className="relative w-24 h-24 sm:w-36 sm:h-36 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 130 130" className="w-full h-full -rotate-90">
                <circle cx="65" cy="65" r={radius} fill="none" stroke="#F3EBE0" strokeWidth="16" />
                {pubDash > 0 && (
                  <circle
                    cx="65"
                    cy="65"
                    r={radius}
                    fill="none"
                    stroke="#4F5D3F"
                    strokeWidth="16"
                    strokeDasharray={`${pubDash} ${circumference}`}
                    strokeDashoffset={0}
                  />
                )}
                {draftDash > 0 && (
                  <circle
                    cx="65"
                    cy="65"
                    r={radius}
                    fill="none"
                    stroke="#D9A34A"
                    strokeWidth="16"
                    strokeDasharray={`${draftDash} ${circumference}`}
                    strokeDashoffset={-pubDash}
                  />
                )}
                {archDash > 0 && (
                  <circle
                    cx="65"
                    cy="65"
                    r={radius}
                    fill="none"
                    stroke="#B5532F"
                    strokeWidth="16"
                    strokeDasharray={`${archDash} ${circumference}`}
                    strokeDashoffset={-(pubDash + draftDash)}
                  />
                )}
              </svg>
              <div className="absolute text-center">
                <span className="font-heading text-lg sm:text-2xl font-bold text-[#2F1F13] block leading-none tabular-nums">
                  {projectBreakdown.total}
                </span>
                <span className="text-[9px] sm:text-[10px] font-mono text-[#865430] uppercase tracking-wider mt-0.5 sm:mt-1 block">
                  Total
                </span>
              </div>
            </div>

            <div className="space-y-2.5 sm:space-y-3 flex-1 min-w-0 text-[11px] sm:text-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 sm:gap-2 text-[#524336] min-w-0">
                  <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-[#4F5D3F] shrink-0" />
                  <span className="whitespace-nowrap">Published</span>
                </div>
                <span className="font-mono font-bold text-[#2F1F13] whitespace-nowrap">
                  {projectBreakdown.published} <span className="text-[#865430] font-normal">({projectBreakdown.pubPct}%)</span>
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 sm:gap-2 text-[#524336] min-w-0">
                  <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-[#D9A34A] shrink-0" />
                  <span className="whitespace-nowrap">Drafts</span>
                </div>
                <span className="font-mono font-bold text-[#2F1F13] whitespace-nowrap">
                  {projectBreakdown.draft} <span className="text-[#865430] font-normal">({projectBreakdown.draftPct}%)</span>
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 sm:gap-2 text-[#524336] min-w-0">
                  <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-[#B5532F] shrink-0" />
                  <span className="whitespace-nowrap">Archived</span>
                </div>
                <span className="font-mono font-bold text-[#2F1F13] whitespace-nowrap">
                  {projectBreakdown.archived} <span className="text-[#865430] font-normal">({projectBreakdown.archPct}%)</span>
                </span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[#F0E6D8] flex items-center justify-between text-[11px] font-mono">
            <span className="text-[#865430]">
              {projectBreakdown.published} live on website
            </span>
            <span className="text-[#B5532F] font-semibold inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
              Open Projects <ArrowRight size={12} />
            </span>
          </div>
        </div>
      </section>

      {/* Bottom Row: Recent Enquiries (7 cols) + Quick Actions (5 cols) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        {/* Recent Enquiries */}
        <div className="lg:col-span-7 bg-white rounded-2xl p-5 sm:p-6 border border-[#E5D7C5] shadow-[0_2px_12px_-4px_rgba(47,31,19,0.06)] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#FAF7F2] border border-[#E5D7C5] flex items-center justify-center text-[#B5532F] shrink-0">
                <Mail size={16} />
              </div>
              <div>
                <h2 className="font-heading text-lg font-bold text-[#2F1F13] leading-tight">
                  Recent Enquiries
                </h2>
                <p className="text-[11px] text-[#865430]">
                  Workshop enquiries &amp; contact leads
                </p>
              </div>
            </div>

            <Link
              to="/admin/inquiries"
              className="inline-flex items-center gap-1 text-xs font-mono font-bold text-[#B5532F] hover:underline whitespace-nowrap"
            >
              <span>View all</span>
              <ArrowRight size={13} />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E5D7C5] text-[#865430] font-mono text-[10px] uppercase tracking-wider">
                  <th className="py-2.5 pr-3">Name</th>
                  <th className="py-2.5 px-3">Category &amp; Enquiry</th>
                  <th className="py-2.5 pl-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5D7C5]/60">
                {recentLeads.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-6 text-center text-[#865430]">
                      No recent enquiries yet.
                    </td>
                  </tr>
                ) : (
                  recentLeads.map((lead) => {
                    const name = lead.client?.name || lead.name || 'Prospect';
                    const initials = name
                      .split(' ')
                      .map((p) => p[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase();
                    const statusMeta = LEAD_STATUSES.find((s) => s.id === lead.status) || LEAD_STATUSES[0];
                    const isWorkshop = lead.category === 'workshop' || Boolean(lead.workshopTitle);
                    const typeLabel = isWorkshop
                      ? lead.workshopTitle || 'Workshop Enrollment'
                      : lead.projectDetails?.service || lead.title || 'Contact Inquiry';

                    return (
                      <tr
                        key={lead.id}
                        onClick={() => navigate(isWorkshop ? '/admin/workshop-inquiries' : '/admin/inquiries')}
                        className="hover:bg-[#FAF7F2] cursor-pointer transition-colors"
                      >
                        <td className="py-3 pr-3">
                          <div className="flex items-center gap-2.5">
                            <span className="w-7 h-7 rounded-full bg-[#FAF7F2] border border-[#E5D7C5] text-[#B5532F] font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                              {initials}
                            </span>
                            <span className="font-semibold text-[#2F1F13] truncate max-w-[140px]">
                              {name}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`shrink-0 px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold border ${isWorkshop
                                ? 'bg-[#F3EEFA] text-[#6D3BB8] border-[#E0D2F5]'
                                : 'bg-[#FAF0EB] text-[#B5532F] border-[#F0D5C8]'
                                }`}
                            >
                              {isWorkshop ? 'Workshop Enquiry' : 'Contact Lead'}
                            </span>
                            <span className="text-[#524336] truncate max-w-[170px]">
                              {typeLabel}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 pl-3 text-right">
                          <span className={`inline-block px-2.5 py-0.5 rounded-full border text-[10px] font-mono font-bold ${statusMeta.color}`}>
                            {statusMeta.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="lg:col-span-5 bg-gradient-to-br from-white via-white to-[#FAF7F2]/60 rounded-2xl p-5 sm:p-6 border border-[#E5D7C5] shadow-[0_2px_12px_-4px_rgba(47,31,19,0.06)] flex flex-col justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#FAF7F2] border border-[#E5D7C5] flex items-center justify-center text-[#B5532F] shrink-0">
              <Zap size={17} />
            </div>
            <div>
              <h2 className="font-heading text-lg font-bold text-[#2F1F13] leading-tight">
                Quick Actions
              </h2>
              <p className="text-xs text-[#865430] mt-0.5">
                Common studio shortcuts
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-3 my-auto">
            <Link
              to="/admin/projects/new"
              className="group flex flex-col justify-between gap-2.5 p-3.5 rounded-xl bg-[#FAF7F2]/80 hover:bg-white border border-[#E5D7C5] hover:border-[#B5532F]/50 hover:shadow-xs transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="w-8 h-8 rounded-lg bg-white border border-[#E5D7C5] flex items-center justify-center text-[#B5532F] group-hover:bg-[#B5532F] group-hover:text-white group-hover:border-[#B5532F] transition-colors">
                  <Plus size={15} />
                </span>
                <ArrowUpRight size={13} className="text-[#865430]/50 group-hover:text-[#B5532F] transition-colors" />
              </div>
              <div>
                <span className="text-xs font-mono font-bold text-[#2F1F13] block leading-tight">
                  Add Project
                </span>
                <span className="text-[10px] text-[#865430] block mt-0.5 truncate">
                  New portfolio entry
                </span>
              </div>
            </Link>

            <Link
              to="/admin/workshops/new"
              className="group flex flex-col justify-between gap-2.5 p-3.5 rounded-xl bg-[#FAF7F2]/80 hover:bg-white border border-[#E5D7C5] hover:border-[#B5532F]/50 hover:shadow-xs transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="w-8 h-8 rounded-lg bg-white border border-[#E5D7C5] flex items-center justify-center text-[#B5532F] group-hover:bg-[#B5532F] group-hover:text-white group-hover:border-[#B5532F] transition-colors">
                  <GraduationCap size={15} />
                </span>
                <ArrowUpRight size={13} className="text-[#865430]/50 group-hover:text-[#B5532F] transition-colors" />
              </div>
              <div>
                <span className="text-xs font-mono font-bold text-[#2F1F13] block leading-tight">
                  Add Workshop
                </span>
                <span className="text-[10px] text-[#865430] block mt-0.5 truncate">
                  Create new program
                </span>
              </div>
            </Link>

            <Link
              to="/admin/inquiries"
              className="group flex flex-col justify-between gap-2.5 p-3.5 rounded-xl bg-[#FAF7F2]/80 hover:bg-white border border-[#E5D7C5] hover:border-[#4F5D3F]/50 hover:shadow-xs transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="w-8 h-8 rounded-lg bg-white border border-[#E5D7C5] flex items-center justify-center text-[#4F5D3F] group-hover:bg-[#4F5D3F] group-hover:text-white group-hover:border-[#4F5D3F] transition-colors">
                  <MessageSquare size={15} />
                </span>
                <ArrowUpRight size={13} className="text-[#865430]/50 group-hover:text-[#4F5D3F] transition-colors" />
              </div>
              <div>
                <span className="text-xs font-mono font-bold text-[#2F1F13] block leading-tight">
                  View Enquiries
                </span>
                <span className="text-[10px] text-[#865430] block mt-0.5 truncate">
                  Contact &amp; workshops
                </span>
              </div>
            </Link>

            <Link
              to="/admin/team"
              className="group flex flex-col justify-between gap-2.5 p-3.5 rounded-xl bg-[#FAF7F2]/80 hover:bg-white border border-[#E5D7C5] hover:border-[#865430]/50 hover:shadow-xs transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="w-8 h-8 rounded-lg bg-white border border-[#E5D7C5] flex items-center justify-center text-[#865430] group-hover:bg-[#865430] group-hover:text-white group-hover:border-[#865430] transition-colors">
                  <Sparkles size={15} />
                </span>
                <ArrowUpRight size={13} className="text-[#865430]/50 group-hover:text-[#865430] transition-colors" />
              </div>
              <div>
                <span className="text-xs font-mono font-bold text-[#2F1F13] block leading-tight">
                  Team &amp; Guild
                </span>
                <span className="text-[10px] text-[#865430] block mt-0.5 truncate">
                  Manage members
                </span>
              </div>
            </Link>
          </div>

          <div className="pt-3 border-t border-[#F0E6D8] flex items-center justify-between text-[11px] font-mono">
            <span className="text-[#865430]">Live studio portal</span>
            <Link
              to="/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#B5532F] font-semibold inline-flex items-center gap-1 hover:underline"
            >
              Public Website <ArrowUpRight size={12} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export default AdminDashboard;
