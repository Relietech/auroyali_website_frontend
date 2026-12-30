import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Menu,
  ArrowUpRight,
  LogOut,
  Bell,
  MessageSquare,
  GraduationCap,
  CheckCircle2,
  Check,
  Trash2
} from 'lucide-react';
import { clearAuthSession } from '../../services/apiClient';
import { hydrateAdminData } from '../../services/backendSync';
import {
  deleteLead,
  getStoredLeads,
  subscribeToLeads,
  updateLeadStatus
} from '../../services/leadStore';

const CLEARED_NOTIFS_KEY = 'auroyali_cleared_notifs_v1';

function getClearedNotifIds() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CLEARED_NOTIFS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function AdminNavbar({ adminUser, onOpenMobileMenu }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [leads, setLeads] = useState(() => getStoredLeads());
  const [clearedIds, setClearedIds] = useState(() => getClearedNotifIds());
  const notifRef = useRef(null);

  useEffect(() => {
    setLeads(getStoredLeads());
    return subscribeToLeads((updated) => {
      if (Array.isArray(updated)) {
        setLeads(updated);
      } else {
        setLeads(getStoredLeads());
      }
    });
  }, []);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setIsNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const persistClearedIds = (ids) => {
    const unique = Array.from(new Set(ids));
    setClearedIds(unique);
    if (typeof window !== 'undefined') {
      localStorage.setItem(CLEARED_NOTIFS_KEY, JSON.stringify(unique));
    }
  };

  const visibleNotifs = leads
    .filter((l) => !clearedIds.includes(String(l.id)) && (l.status === 'new' || l.status === 'contacted'))
    .slice(0, 10);

  const unreadCount = visibleNotifs.filter((l) => l.status === 'new').length;

  const handleToggleNotif = () => {
    const nextOpen = !isNotifOpen;
    setIsNotifOpen(nextOpen);
    if (nextOpen) {
      hydrateAdminData();
    }
  };

  const handleMarkSeen = (e, leadId) => {
    e.stopPropagation();
    updateLeadStatus(leadId, 'contacted');
  };

  const handleDeleteNotif = (e, leadId) => {
    e.stopPropagation();
    persistClearedIds([...clearedIds, String(leadId)]);
    deleteLead(leadId);
  };

  const handleClearAll = () => {
    const idsToClear = visibleNotifs.map((l) => String(l.id));
    visibleNotifs
      .filter((l) => l.status === 'new')
      .forEach((l) => updateLeadStatus(l.id, 'contacted'));
    persistClearedIds([...clearedIds, ...idsToClear]);
  };

  // Simple breadcrumb determination
  const getBreadcrumb = () => {
    if (location.pathname.includes('/admin/ethos')) return 'Auroville Ethos & Narrative';
    if (location.pathname.includes('/admin/hero')) return 'Hero 3D Studio & Model Manager';
    if (location.pathname.includes('/admin/material')) return '3D Material Studio Manager';
    if (location.pathname.includes('/admin/team')) return 'About Page Team & Guild';
    if (location.pathname.includes('/admin/projects')) return 'Projects Management';
    if (location.pathname.includes('/admin/workshops')) return 'Workshops & Offerings';
    if (location.pathname.includes('/admin/workshop-inquiries') || location.pathname.includes('/admin/workshop-leads')) return 'Workshop Enquiries & Cohorts';
    if (location.pathname.includes('/admin/inquiries') || location.pathname.includes('/admin/leads')) return 'Contact Inbound Leads';
    if (location.pathname === '/admin' || location.pathname.includes('/admin/dashboard')) return 'Dashboard';
    return 'Console Overview';
  };

  return (
    <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-[#E5D7C5] px-4 sm:px-6 lg:px-8 py-3 transition-all select-none font-body">
      <div className="flex items-center justify-between gap-2 sm:gap-4">

        {/* Left: Mobile hamburger & Breadcrumb */}
        <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="md:hidden shrink-0 p-2 rounded-xl border border-[#E5D7C5] bg-[#FAF7F2] text-[#2F1F13] hover:text-[#B5532F] transition-colors"
            aria-label="Open sidebar menu"
          >
            <Menu size={18} />
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <span className="hidden sm:inline text-[10px] font-mono uppercase tracking-widest text-[#B5532F] font-bold shrink-0">
                Console
              </span>
              <span className="hidden sm:inline text-xs text-[#865430]/40 shrink-0">/</span>
              <span className="text-[11px] sm:text-xs font-mono uppercase tracking-wider text-[#524336] font-semibold truncate block">
                {getBreadcrumb()}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Notifications, Public site link, user profile */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">

          {/* Notification Bell */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={handleToggleNotif}
              className={`relative p-2 rounded-xl border transition-colors cursor-pointer ${isNotifOpen
                ? 'bg-[#B5532F] text-white border-[#B5532F]'
                : 'bg-[#FAF7F2] hover:bg-[#F3EBE0] border-[#E5D7C5] text-[#524336] hover:text-[#B5532F]'
                }`}
              title="Notifications"
              aria-label="Notifications"
            >
              <Bell size={16} />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#B5532F] text-white border-2 border-white text-[9px] font-mono font-bold flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {isNotifOpen && (
              <div className="fixed inset-x-3 top-16 sm:inset-x-auto sm:top-auto sm:absolute sm:right-0 sm:mt-2 sm:w-96 bg-white rounded-2xl shadow-xl border border-[#E5D7C5] overflow-hidden z-50">
                <div className="px-4 py-3 bg-[#FAF7F2] border-b border-[#E5D7C5] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono uppercase tracking-wider font-bold text-[#2F1F13]">
                      Notifications
                    </span>
                    <span className="text-[10px] font-mono text-[#B5532F] font-bold">
                      {unreadCount} New
                    </span>
                  </div>
                  {visibleNotifs.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearAll}
                      className="text-[10px] font-mono uppercase tracking-wider font-bold text-[#865430] hover:text-[#B5532F] cursor-pointer transition-colors"
                    >
                      Clear All
                    </button>
                  )}
                </div>

                <div className="max-h-72 overflow-y-auto divide-y divide-[#E5D7C5]/50">
                  {visibleNotifs.length === 0 ? (
                    <div className="p-6 text-center space-y-1.5">
                      <CheckCircle2 size={20} className="mx-auto text-[#7A8B69]" />
                      <p className="text-xs font-medium text-[#2F1F13]">All caught up</p>
                      <p className="text-[11px] text-[#865430]">No notifications right now.</p>
                    </div>
                  ) : (
                    visibleNotifs.map((lead) => {
                      const isWorkshop = lead.category === 'workshop' || Boolean(lead.workshopTitle);
                      const isSeen = lead.status !== 'new';
                      const targetRoute = isWorkshop ? '/admin/workshop-inquiries' : '/admin/inquiries';
                      return (
                        <div
                          key={lead.id}
                          onClick={() => {
                            setIsNotifOpen(false);
                            navigate(targetRoute);
                          }}
                          className={`w-full px-4 py-3 text-left hover:bg-[#FAF7F2] transition-colors flex items-start gap-3 cursor-pointer ${isSeen ? 'opacity-65 bg-[#FAF7F2]/40' : ''
                            }`}
                        >
                          <div className={`p-1.5 rounded-lg shrink-0 mt-0.5 ${isWorkshop ? 'bg-purple-100 text-purple-700' : 'bg-[#B5532F]/10 text-[#B5532F]'
                            }`}>
                            {isWorkshop ? <GraduationCap size={14} /> : <MessageSquare size={14} />}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-[#2F1F13] truncate">
                              {lead.client?.name || lead.name || 'New Inquiry'}
                            </p>
                            <p className="text-[11px] text-[#524336] truncate">
                              {isWorkshop
                                ? (lead.workshopTitle || 'Workshop Enrollment')
                                : (lead.projectDetails?.service || lead.title || 'Contact Inquiry')}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {!isSeen && (
                              <button
                                type="button"
                                onClick={(e) => handleMarkSeen(e, lead.id)}
                                className="p-1.5 rounded-lg bg-white border border-[#E5D7C5] text-[#5C6E4B] hover:bg-emerald-50 hover:border-emerald-300 cursor-pointer transition-colors"
                                title="Mark as seen"
                                aria-label="Mark as seen"
                              >
                                <Check size={12} />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={(e) => handleDeleteNotif(e, lead.id)}
                              className="p-1.5 rounded-lg bg-white border border-[#E5D7C5] text-red-500 hover:bg-red-50 hover:border-red-300 cursor-pointer transition-colors"
                              title="Delete"
                              aria-label="Delete"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="px-4 py-2.5 bg-[#FAF7F2] border-t border-[#E5D7C5] flex items-center justify-between text-[11px] font-mono">
                  <Link
                    to="/admin/inquiries"
                    onClick={() => setIsNotifOpen(false)}
                    className="text-[#B5532F] hover:underline font-bold"
                  >
                    Contact Leads
                  </Link>
                  <Link
                    to="/admin/workshop-inquiries"
                    onClick={() => setIsNotifOpen(false)}
                    className="text-purple-700 hover:underline font-bold"
                  >
                    Workshop Leads
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Public Website Link */}
          <Link
            to="/projects"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-white hover:bg-[#FAF7F2] border border-[#E5D7C5] text-[#2F1F13] hover:text-[#B5532F] text-xs font-mono uppercase tracking-wider font-semibold transition-all shadow-2xs active:scale-95"
            title="Open visitor website in new tab"
          >
            <span className="hidden sm:inline">Live Site</span>
            <ArrowUpRight size={14} className="text-[#B5532F]" />
          </Link>

          {/* Admin Avatar & Logout */}
          <div className="flex items-center gap-1.5 sm:gap-2 pl-1.5 sm:pl-2 border-l border-[#E5D7C5]">
            <div className="hidden sm:flex w-8 h-8 rounded-full bg-[#2F1F13] text-[#FAF7F2] font-mono text-xs items-center justify-center font-bold shadow-xs">
              {(adminUser?.name || 'AD').slice(0, 2).toUpperCase()}
            </div>
            <div className="hidden xl:block text-left">
              <span className="text-xs font-bold text-[#2F1F13] block leading-none">
                {adminUser?.name || 'Studio Admin'}
              </span>
              <span className="text-[9px] font-mono text-[#865430] block uppercase tracking-wider mt-0.5">
                {adminUser?.role || 'Curator'}
              </span>
            </div>
            <button
              type="button"
              onClick={clearAuthSession}
              className="p-2 rounded-xl bg-[#FAF7F2] hover:bg-red-50 border border-[#E5D7C5] hover:border-red-200 text-[#524336] hover:text-red-600 transition-colors cursor-pointer"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut size={14} />
            </button>
          </div>

        </div>

      </div>
    </header>
  );
}

export default AdminNavbar;
