import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Cloud,
  Code2,
  Database,
  Layers,
  LogOut,
  Menu,
  Palette,
  Terminal,
  X,
} from 'lucide-react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useModal } from '../../context/ModalContext';
import { homeFor } from '../platform/RequireAuth';
import { getCategories } from '../../data/categories';
import { getProgramsByCategory } from '../../data/programs';
import { siteConfig } from '../../data/siteConfig';
import { BrandLogo } from '../common/BrandLogo';
import { Button } from '../common/Button';

const categoryIconMap = {
  Code2,
  Database,
  Cloud,
  Terminal,
  Layers,
  Palette,
};

export function Header() {
  const { openAuthModal } = useModal();
  const { user, loading, features, logout } = useAuth();
  const navigate = useNavigate();
  const homePath = homeFor(user?.role ?? 'student');
  const homeLabel = { '/admin': 'Admin', '/faculty': 'My Classes' }[homePath] ?? 'My Dashboard';

  const handleLogout = async () => {
    setMobileOpen(false);
    // Leave the private page first, so "Please log in" does not flash by.
    navigate('/');
    await logout().catch(() => undefined);
  };

  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const categories = getCategories();
  const [activeDomainSlug, setActiveDomainSlug] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileDomainsOpen, setMobileDomainsOpen] = useState(false);
  const megaRef = useRef<HTMLDivElement>(null);

  const activeCategory = categories.find((c) => c.slug === activeDomainSlug) || categories[0];
  const activeDomainCourses = getProgramsByCategory(activeCategory.slug);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMegaOpen(false);
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!megaOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (megaRef.current && !megaRef.current.contains(e.target as Node)) {
        setMegaOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMegaOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [megaOpen]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', handleKey);
    };
  }, [mobileOpen]);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-[14px] font-semibold whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors duration-150 ${
      isActive
        ? 'text-[#04798C] border-[#04798C]'
        : 'text-[#202020] border-transparent hover:text-[#04798C]'
    }`;

  return (
    <div className="sticky top-0 z-40 px-3 sm:px-6 lg:px-8 pt-3 pointer-events-none">
      <header
        className={`pointer-events-auto max-w-[1280px] mx-auto rounded-full bg-white/95 backdrop-blur-md border transition-all duration-200 ${
          scrolled
            ? 'border-[#D7E2E9] shadow-[0_16px_40px_-14px_rgba(15,39,59,0.28)]'
            : 'border-[#E6EEF2] shadow-[0_10px_28px_-14px_rgba(15,39,59,0.18)]'
        }`}
      >
        <div className="px-4 sm:px-6 lg:px-7 h-[60px] sm:h-[66px] flex items-center justify-between gap-2 sm:gap-4 lg:gap-8">
          {/* Brand Logo — uncropped, no white box behind it */}
          <Link to="/" aria-label="SSR Technologies Home" className="shrink-0 flex items-center">
            <BrandLogo variant="light" size="md" className="hidden sm:block" />
            <BrandLogo variant="light" size="sm" className="sm:hidden" />
          </Link>

          {/* Primary Navigation (Desktop) */}
          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-6 xl:gap-7">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>

            <div
              ref={megaRef}
              className="relative"
              onMouseEnter={() => setMegaOpen(true)}
              onMouseLeave={() => setMegaOpen(false)}
            >
              <button
                type="button"
                aria-expanded={megaOpen}
                aria-haspopup="true"
                onClick={() => setMegaOpen((prev) => !prev)}
                className={`inline-flex items-center gap-1 text-[14px] font-semibold whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors duration-150 cursor-pointer ${
                  location.pathname.startsWith('/programs') ||
                  location.pathname.startsWith('/categories')
                    ? 'text-[#04798C] border-[#04798C]'
                    : 'text-[#202020] border-transparent hover:text-[#04798C]'
                }`}
              >
                Courses
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-150 ${
                    megaOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {/* Mega Menu: Domains Left, Courses Right */}
              <AnimatePresence>
                {megaOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute left-1/2 -translate-x-1/2 top-full pt-4 w-[780px] max-w-[92vw]"
                  >
                    <div className="rounded-[24px] bg-white border border-[#DDE6EC] shadow-[0_28px_64px_-18px_rgba(15,39,59,0.28)] overflow-hidden grid grid-cols-12">
                      {/* Left Column: Domains */}
                      <div className="col-span-5 bg-[#F4F8FA] p-4 border-r border-[#E4EDF2]">
                        <p className="px-3 pt-1 pb-2 text-xs font-semibold text-[#526270]">
                          Domains
                        </p>
                        <ul className="space-y-1">
                          {categories.map((cat) => {
                            const Icon = categoryIconMap[cat.iconName];
                            const isActive = cat.slug === activeCategory.slug;
                            return (
                              <li key={cat.id}>
                                <button
                                  type="button"
                                  onMouseEnter={() => setActiveDomainSlug(cat.slug)}
                                  onFocus={() => setActiveDomainSlug(cat.slug)}
                                  onClick={() => setActiveDomainSlug(cat.slug)}
                                  className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-2xl text-left transition-colors cursor-pointer ${
                                    isActive
                                      ? 'bg-white text-[#04798C] shadow-sm'
                                      : 'text-[#0F273B] hover:bg-white/70'
                                  }`}
                                >
                                  <span className="flex items-center gap-2.5 min-w-0">
                                    <Icon
                                      className={`w-4 h-4 shrink-0 ${
                                        isActive ? 'text-[#04798C]' : 'text-[#526270]'
                                      }`}
                                      aria-hidden="true"
                                    />
                                    <span className="text-[13.5px] font-semibold truncate">
                                      {cat.shortName}
                                    </span>
                                  </span>
                                  <ChevronRight
                                    className={`w-4 h-4 shrink-0 transition-transform ${
                                      isActive ? 'text-[#04798C] translate-x-0.5' : 'text-[#90A2B0]'
                                    }`}
                                    aria-hidden="true"
                                  />
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </div>

                      {/* Right Column: Courses in Hovered Domain */}
                      <div className="col-span-7 p-6 flex flex-col justify-between bg-white">
                        <div>
                          <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#EBF0F4]">
                            <div>
                              <h3 className="font-display text-[17px] font-bold text-[#0F273B]">
                                {activeCategory.name}
                              </h3>
                              <p className="mt-1 text-xs text-[#526270] line-clamp-2">
                                {activeCategory.description}
                              </p>
                            </div>
                            <Link
                              to={`/categories/${activeCategory.slug}`}
                              onClick={() => setMegaOpen(false)}
                              className="text-xs font-semibold text-[#04798C] hover:underline whitespace-nowrap shrink-0 mt-0.5"
                            >
                              View track
                            </Link>
                          </div>

                          <ul className="mt-4 space-y-2">
                            {activeDomainCourses.map((course) => (
                              <li key={course.id}>
                                <Link
                                  to={`/programs/${course.slug}`}
                                  onClick={() => setMegaOpen(false)}
                                  className="group flex items-center gap-3.5 p-2.5 rounded-2xl hover:bg-[#F4F8FA] transition-colors"
                                >
                                  {course.image && (
                                    <img
                                      src={course.image}
                                      alt={course.title}
                                      referrerPolicy="no-referrer"
                                      className="w-14 h-10 rounded-xl object-cover shrink-0 bg-[#0F273B]"
                                    />
                                  )}
                                  <div className="min-w-0 flex-1">
                                    <p className="text-[13.5px] font-bold text-[#0F273B] group-hover:text-[#04798C] line-clamp-1">
                                      {course.title}
                                    </p>
                                    <p className="text-xs text-[#526270] mt-0.5 truncate">
                                      {course.level || 'Guided'} · {course.learningMode || 'Contact team'}
                                    </p>
                                  </div>
                                  <ArrowRight
                                    className="w-4 h-4 text-[#04798C] opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                                    aria-hidden="true"
                                  />
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="mt-5 pt-4 border-t border-[#EBF0F4] flex items-center justify-between gap-3">
                          <span className="text-xs text-[#526270]">
                            Not sure where to start? Try our 3-step finder.
                          </span>
                          <Link
                            to="/programs"
                            onClick={() => setMegaOpen(false)}
                            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#04798C] hover:text-[#036272] whitespace-nowrap shrink-0"
                          >
                            All Courses
                            <ArrowRight className="w-4 h-4" aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {features.passOnSale && (
              <NavLink to="/ssr-pass" className={navLinkClass}>
                SSR Pass
              </NavLink>
            )}
            <NavLink to="/learning-experience" className={navLinkClass}>
              Experience
            </NavLink>
            <NavLink to="/about" className={navLinkClass}>
              About
            </NavLink>
            <NavLink to="/contact" className={navLinkClass}>
              Contact
            </NavLink>
          </nav>

          {/* Right Actions: Login (outline) + Register Now (filled teal) — Register Now always visible on mobile */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {user ? (
              <>
                <Button to={homePath} variant="primary" size="sm" className="px-3.5 sm:px-4 text-xs sm:text-sm">
                  {homeLabel}
                </Button>
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Log out"
                  title="Log out"
                  className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-full border border-[#DDE6EC] text-[#0F273B] hover:bg-[#F4F8FA] hover:text-[#04798C] transition-colors cursor-pointer shrink-0"
                >
                  <LogOut className="w-4.5 h-4.5" aria-hidden="true" />
                </button>
              </>
            ) : (
              // Kept in place but unseen until the login state is known, so the buttons never flicker.
              <div className={`flex items-center gap-2 sm:gap-2.5 ${loading ? 'invisible' : ''}`}>
                <Button
                  variant="outline"
                  size="sm"
                  className="max-[349px]:hidden px-3 sm:px-4 text-xs sm:text-sm"
                  onClick={() => openAuthModal('login')}
                >
                  Login
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  className="px-3 sm:px-4 text-xs sm:text-sm"
                  onClick={() => openAuthModal('register')}
                >
                  Register Now
                </Button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-full border border-[#DDE6EC] text-[#0F273B] hover:bg-[#F4F8FA] transition-colors cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Full-Screen Mobile Menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto fixed inset-0 z-50 lg:hidden bg-white flex flex-col overflow-y-auto"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation menu"
          >
            <div className="flex items-center justify-between px-5 h-[70px] border-b border-[#DDE6EC] shrink-0">
              <Link to="/" onClick={() => setMobileOpen(false)} aria-label="SSR Technologies Home">
                <BrandLogo variant="light" size="sm" />
              </Link>
              <div className="flex items-center gap-2">
                {user ? (
                  <Button to={homePath} variant="primary" size="sm" className="text-xs px-3.5">
                    {homeLabel}
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="sm"
                    className="text-xs px-3.5"
                    onClick={() => {
                      setMobileOpen(false);
                      openAuthModal('register');
                    }}
                  >
                    Register Now
                  </Button>
                )}
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="w-10 h-10 rounded-full border border-[#DDE6EC] flex items-center justify-center text-[#0F273B] hover:bg-[#F4F8FA] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <nav className="flex-1 px-6 py-7 space-y-1.5">
              <Link
                to="/"
                className="block py-3 font-display text-2xl font-bold text-[#0F273B] hover:text-[#04798C] border-b border-[#F0F4F7]"
              >
                Home
              </Link>
              <Link
                to="/programs"
                className="block py-3 font-display text-2xl font-bold text-[#0F273B] hover:text-[#04798C] border-b border-[#F0F4F7]"
              >
                Courses
              </Link>

              <div className="border-b border-[#F0F4F7]">
                <button
                  type="button"
                  aria-expanded={mobileDomainsOpen}
                  onClick={() => setMobileDomainsOpen((prev) => !prev)}
                  className="w-full py-3 font-display text-xl font-bold text-[#04798C] flex items-center justify-between cursor-pointer"
                >
                  Browse by Domain
                  <ChevronDown
                    className={`w-5 h-5 transition-transform ${
                      mobileDomainsOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {mobileDomainsOpen && (
                  <ul className="pb-3 pl-2 space-y-1">
                    {categories.map((cat) => (
                      <li key={cat.id}>
                        <Link
                          to={`/categories/${cat.slug}`}
                          className="block py-2 text-[15px] font-medium text-[#202020] hover:text-[#04798C]"
                        >
                          {cat.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {features.passOnSale && (
                <Link
                  to="/ssr-pass"
                  className="block py-3 font-display text-2xl font-bold text-[#0F273B] hover:text-[#04798C] border-b border-[#F0F4F7]"
                >
                  SSR Pass
                </Link>
              )}
              <Link
                to="/learning-experience"
                className="block py-3 font-display text-2xl font-bold text-[#0F273B] hover:text-[#04798C] border-b border-[#F0F4F7]"
              >
                Experience
              </Link>
              <Link
                to="/about"
                className="block py-3 font-display text-2xl font-bold text-[#0F273B] hover:text-[#04798C] border-b border-[#F0F4F7]"
              >
                About
              </Link>
              <Link
                to="/contact"
                className="block py-3 font-display text-2xl font-bold text-[#0F273B] hover:text-[#04798C] border-b border-[#F0F4F7]"
              >
                Contact
              </Link>
            </nav>

            <div className="px-6 py-6 bg-[#F4F8FA] border-t border-[#DDE6EC] space-y-3 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              {user ? (
                <Button variant="outline" size="lg" className="w-full" onClick={handleLogout}>
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  Log out
                </Button>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <Button
                    variant="outline"
                    size="lg"
                    className="w-full"
                    onClick={() => {
                      setMobileOpen(false);
                      openAuthModal('login');
                    }}
                  >
                    Login
                  </Button>
                  <Button
                    variant="primary"
                    size="lg"
                    className="w-full"
                    onClick={() => {
                      setMobileOpen(false);
                      openAuthModal('register');
                    }}
                  >
                    Register Now
                  </Button>
                </div>
              )}
              <p className="text-center text-xs text-[#526270]">
                Call{' '}
                <a href={siteConfig.contact.phoneHref} className="font-semibold text-[#04798C]">
                  {siteConfig.contact.phoneDisplay}
                </a>
                {' · '}
                <a href={siteConfig.contact.emailHref} className="font-semibold text-[#04798C]">
                  Email us
                </a>
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
