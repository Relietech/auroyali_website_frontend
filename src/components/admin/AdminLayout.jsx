import React, { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AdminSidebar } from './AdminSidebar';
import { AdminNavbar } from './AdminNavbar';
import { AdminLogin } from './AdminLogin';
import {
  AUTH_EVENT,
  clearAuthSession,
  fetchCurrentAdmin,
  getAuthToken,
  getStoredAdmin,
} from '../../services/apiClient';
import { hydrateAdminData } from '../../services/backendSync';

export function AdminLayout() {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [adminUser, setAdminUser] = useState(() => getStoredAdmin());
  const [isAuthenticated, setIsAuthenticated] = useState(() => Boolean(getAuthToken()));
  const [isCheckingAuth, setIsCheckingAuth] = useState(() => Boolean(getAuthToken() && !getStoredAdmin()));
  const mainRef = useRef(null);
  const { pathname } = useLocation();

  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTop = 0;
    }
  }, [pathname]);

  useEffect(() => {
    let active = true;

    const verify = async () => {
      const token = getAuthToken();
      if (!token) {
        if (active) {
          setIsAuthenticated(false);
          setIsCheckingAuth(false);
        }
        return;
      }

      hydrateAdminData();

      try {
        const me = await fetchCurrentAdmin();
        if (active) {
          setAdminUser(me);
          setIsAuthenticated(true);
        }
      } catch (err) {
        if (err?.status === 401 || err?.status === 403) {
          clearAuthSession();
          if (active) {
            setAdminUser(null);
            setIsAuthenticated(false);
          }
        }
      } finally {
        if (active) setIsCheckingAuth(false);
      }
    };

    verify();

    const onAuthChange = (e) => {
      const detail = e.detail || {};
      setIsAuthenticated(Boolean(detail.authenticated));
      setAdminUser(detail.admin || null);
    };

    window.addEventListener(AUTH_EVENT, onAuthChange);
    return () => {
      active = false;
      window.removeEventListener(AUTH_EVENT, onAuthChange);
    };
  }, []);

  if (isCheckingAuth) {
    return (
      <div className="h-screen w-full bg-[#FAF7F2] text-[#524336] flex items-center justify-center font-mono text-xs uppercase tracking-widest">
        Verifying Studio Session...
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <AdminLogin
        onSuccess={(admin) => {
          setAdminUser(admin);
          setIsAuthenticated(true);
          hydrateAdminData();
        }}
      />
    );
  }

  return (
    <div className="fixed inset-0 h-screen w-full overflow-hidden bg-[#FAF7F2] text-[#2F1F13] flex font-body selection:bg-[#B5532F] selection:text-white">
      {/* 1. LEFT SIDEBAR */}
      <AdminSidebar
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      {/* 2. MAIN APPLICATION CONTENT AREA */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Top Admin Navbar */}
        <AdminNavbar
          adminUser={adminUser}
          onOpenMobileMenu={() => setIsMobileSidebarOpen(true)}
        />

        {/* Dynamic Route Content (scrolls cleanly inside this container) */}
        <main ref={mainRef} className="flex-1 overflow-y-auto min-h-0 bg-[#FAF7F2]">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
