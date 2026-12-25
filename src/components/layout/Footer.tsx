import { Mail, MessageCircle, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getCategories } from '../../data/categories';
import { useAuth } from '../../context/AuthContext';
import { siteConfig } from '../../data/siteConfig';
import { BrandLogo } from '../common/BrandLogo';

export function Footer() {
  const currentYear = new Date().getFullYear();
  const { features } = useAuth();

  return (
    <footer className="bg-[#0F273B] text-slate-200 border-t border-white/10">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 py-14 lg:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
          {/* Brand */}
          <div className="lg:col-span-4 space-y-5">
            <Link to="/" aria-label="SSR Technologies Home" className="inline-block">
              <BrandLogo variant="dark" size="md" />
            </Link>
            <p className="text-sm leading-relaxed text-slate-300 max-w-xs">
              SSR Tech Hub is the educational technology platform of SSR Technologies—connecting
              structured learning, hands-on technical practice, and guided program support.
            </p>
          </div>

          {/* Courses */}
          <div className="lg:col-span-3">
            <h3 className="font-display text-sm font-bold text-white tracking-tight mb-4">
              Explore Courses
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/programs" className="hover:text-[#00ABC4] transition-colors">
                  All Courses
                </Link>
              </li>
              {features.passOnSale && (
                <li>
                  <Link to="/ssr-pass" className="hover:text-[#00ABC4] transition-colors">
                    SSR Pass
                  </Link>
                </li>
              )}
              {getCategories().map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={`/categories/${cat.slug}`}
                    className="hover:text-[#00ABC4] transition-colors"
                  >
                    {cat.shortName}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div className="lg:col-span-2">
            <h3 className="font-display text-sm font-bold text-white tracking-tight mb-4">
              Company
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/" className="hover:text-[#00ABC4] transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-[#00ABC4] transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/learning-experience" className="hover:text-[#00ABC4] transition-colors">
                  Experience
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-[#00ABC4] transition-colors">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          {/* Direct Contact */}
          <div className="lg:col-span-3">
            <h3 className="font-display text-sm font-bold text-white tracking-tight mb-4">
              Connect
            </h3>
            <ul className="space-y-3 text-sm">
              <li>
                <a
                  href={siteConfig.contact.phoneHref}
                  className="inline-flex items-center gap-2.5 hover:text-[#6BD38B] transition-colors tabular-nums"
                >
                  <Phone className="w-4 h-4 text-[#00ABC4] shrink-0" aria-hidden="true" />
                  <span>{siteConfig.contact.phoneDisplay}</span>
                </a>
              </li>
              <li>
                <a
                  href={siteConfig.contact.emailHref}
                  className="inline-flex items-start gap-2.5 hover:text-[#6BD38B] transition-colors break-all"
                >
                  <Mail className="w-4 h-4 text-[#00ABC4] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{siteConfig.contact.email}</span>
                </a>
              </li>
              <li>
                <a
                  href={siteConfig.buildWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 hover:text-[#6BD38B] transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-[#6BD38B] shrink-0" aria-hidden="true" />
                  <span>Chat on WhatsApp</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Legal Row */}
        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-300">
          <p>
            © {currentYear} {siteConfig.brandName}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/privacy-policy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms-and-conditions" className="hover:text-white transition-colors">
              Terms and Conditions
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
