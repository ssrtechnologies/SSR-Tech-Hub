import type { ReactNode } from 'react';
import { ExternalLink, LogOut, type LucideIcon } from 'lucide-react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useActiveTabInView } from '../../lib/hooks';
import { BrandLogo } from '../common/BrandLogo';

export interface WorkspaceLink {
  to: string;
  label: string;
  Icon: LucideIcon;
}

/** The page frame with a side menu, used by the admin and faculty areas. The first link is the home page. */
export function Workspace({ label, links }: { label: string; links: WorkspaceLink[] }) {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const row = useActiveTabInView(pathname);
  const leave = async () => {
    navigate('/');
    await logout().catch(() => undefined);
  };

  return (
    <div className="min-h-screen bg-[#F4F8FA] lg:grid lg:grid-cols-[232px_minmax(0,1fr)]">
      <aside className="bg-white border-b lg:border-b-0 lg:border-r border-[#E2EBEF] lg:sticky lg:top-0 lg:h-screen flex flex-col">
        <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-2 lg:pb-5 lg:pt-6">
          <Link to="/" aria-label="SSR Technologies Home">
            <BrandLogo size="sm" />
          </Link>
          <button
            type="button"
            onClick={leave}
            className="lg:hidden inline-flex items-center gap-1.5 text-sm font-semibold text-[#04798C] cursor-pointer min-h-[40px]"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" /> Log out
          </button>
        </div>
        <nav ref={row} aria-label={label} className="relative flex lg:flex-col gap-1 px-3 pb-3 overflow-x-auto no-scrollbar lg:flex-1 lg:overflow-y-auto">
          {links.map(({ to, label: name, Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === links[0].to}
              className={({ isActive }) =>
                `shrink-0 flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 lg:py-2 text-sm font-semibold transition-colors ${
                  isActive ? 'bg-[#E3F3F6] text-[#035A68]' : 'text-[#334756] hover:bg-[#F4F8FA]'
                }`
              }
            >
              <Icon className="w-4.5 h-4.5 shrink-0" aria-hidden="true" />
              {name}
            </NavLink>
          ))}
        </nav>
        <div className="hidden lg:block px-5 py-5 border-t border-[#E2EBEF] text-sm">
          <p className="font-semibold text-[#0F273B] truncate">{user?.fullName}</p>
          <p className="text-xs text-[#526270] truncate">{user?.email}</p>
          <div className="mt-3 flex items-center gap-4 font-semibold text-[#04798C]">
            <Link to="/" className="inline-flex items-center gap-1.5 hover:underline">
              <ExternalLink className="w-4 h-4" aria-hidden="true" /> Website
            </Link>
            <button
              type="button"
              onClick={leave}
              className="inline-flex items-center gap-1.5 hover:underline cursor-pointer"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" /> Log out
            </button>
          </div>
        </div>
      </aside>
      <main id="main-content" className="min-w-0 px-4 sm:px-8 py-6 sm:py-9">
        <div className="max-w-[1120px] mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

export function PageTitle({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
      <h1 className="min-w-0 font-display text-2xl sm:text-[28px] font-extrabold text-[#0F273B]">{title}</h1>
      {action}
    </div>
  );
}
