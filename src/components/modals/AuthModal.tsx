import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Loader2, Lock, Mail, Phone, User, X } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useModal } from '../../context/ModalContext';
import { useEnquiry } from '../../context/EnquiryContext';
import { siteConfig } from '../../data/siteConfig';
import { api, errorText } from '../../lib/api';
import type { LoginDoor, PublicUser } from '../../types/platform';
import { homeFor } from '../platform/RequireAuth';
import { Notice } from '../platform/ui';
import { Button } from '../common/Button';
import { GoogleButton } from './GoogleButton';

const doors: { id: LoginDoor; label: string; text: string }[] = [
  { id: 'student', label: 'Student', text: 'Open your courses, exams, purchases and SSR Pass.' },
  { id: 'faculty', label: 'Faculty', text: 'Open your classes, students and exams.' },
  { id: 'admin', label: 'Admin', text: 'Manage the whole website. For the SSR Technologies office team.' },
];

const AUTH_IMAGE = '/src/assets/images/hero_mentor_session_1798045585774.jpg';

export function AuthModal() {
  const { activeModal, authMode, authNext, setAuthMode, closeAuthModal } = useModal();
  const { features, setUser } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { openEnquiry } = useEnquiry();
  const isOpen = activeModal === 'auth';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [door, setDoor] = useState<LoginDoor>('student');
  const [forgot, setForgot] = useState<'closed' | 'open' | 'sent'>('closed');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setPassword('');
    setForgot('closed');
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAuthModal();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, closeAuthModal]);

  const switchMode = (next: 'login' | 'register') => {
    setAuthMode(next);
    setError('');
    setForgot('closed');
  };

  const signIn = async (request: () => Promise<{ user: PublicUser }>) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const { user } = await request();
      setUser(user);
      closeAuthModal();
      if (authNext) navigate(authNext);
      else if (user.role !== 'student' || pathname === '/') navigate(homeFor(user.role));
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      setBusy(false);
    }
  };

  const signInWithGoogle = (credential: string) => signIn(() => api.post('/auth/google', { credential }));

  const sendResetLink = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await api.post('/auth/forgot-password', { email });
      setForgot('sent');
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (authMode === 'register' && fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (forgot !== 'closed') {
      void sendResetLink();
      return;
    }
    if (authMode === 'register' && phone.replace(/\D/g, '').length < 10) {
      setError('Please enter a valid 10-digit phone number.');
      return;
    }
    if (authMode === 'register' && password.length < 8) {
      setError('Use at least 8 characters for your password.');
      return;
    }

    void signIn(() =>
      authMode === 'login'
        ? api.post('/auth/login', { door, email, password })
        : api.post('/auth/register', { fullName, email, phone, password })
    );
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 bg-[#0F273B]/65 backdrop-blur-[3px]"
            onClick={closeAuthModal}
            aria-hidden="true"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-3xl max-h-[90vh] rounded-[24px] bg-white shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12"
          >
            {/* Left Brand Image Panel */}
            <div className="hidden md:flex md:col-span-5 relative bg-[#0F273B] flex-col justify-end p-7 overflow-hidden">
              <img
                src={AUTH_IMAGE}
                alt="SSR Technologies mentor guiding students on a laptop"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover object-center opacity-70"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#0F273B] via-[#0F273B]/65 to-[#04798C]/35"
                aria-hidden="true"
              />
              <div className="relative z-10 text-white space-y-3">
                <span className="inline-block rounded-full bg-[#6BD38B] text-[#0F273B] px-3 py-1 text-xs font-bold">
                  SSR Tech Hub
                </span>
                <h3 className="font-display text-2xl font-extrabold leading-tight text-white">
                  Practical learning, built step by step.
                </h3>
                <p className="text-sm text-slate-200 leading-relaxed">
                  Explore structured modules, compare tracks, and connect directly with the SSR
                  Technologies team.
                </p>
              </div>
            </div>

            {/* Right Form Panel */}
            <div className="md:col-span-7 p-6 sm:p-8 overflow-y-auto relative">
              <button
                type="button"
                onClick={closeAuthModal}
                aria-label="Close modal"
                className="absolute top-5 right-5 w-10 h-10 rounded-full hover:bg-[#F4F8FA] text-[#526270] hover:text-[#0F273B] flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="pr-10">
                <h2
                  id="auth-modal-title"
                  className="font-display text-2xl font-extrabold text-[#0F273B]"
                >
                  {forgot !== 'closed' ? (
                    <>
                      Set a <span className="text-[#04798C]">new password</span>
                    </>
                  ) : authMode === 'login' ? (
                    <>
                      Welcome <span className="text-[#04798C]">back</span>
                    </>
                  ) : (
                    <>
                      Create your <span className="text-[#04798C]">account</span>
                    </>
                  )}
                </h2>
                <p className="mt-1 text-sm text-[#526270]">
                  {forgot !== 'closed'
                    ? 'We will email you a private link.'
                    : authMode === 'login'
                      ? doors.find((item) => item.id === door)?.text
                      : 'For students and SSR Pass users. It takes less than a minute.'}
                </p>
              </div>

              {/* Mode Switcher */}
              <div className={`mt-5 grid grid-cols-2 p-1 rounded-full bg-[#F4F8FA] border border-[#DDE6EC] ${forgot === 'closed' ? '' : 'hidden'}`}>
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className={`py-2 text-sm font-bold rounded-full transition-colors cursor-pointer ${
                    authMode === 'login'
                      ? 'bg-[#0F273B] text-white shadow-sm'
                      : 'text-[#526270] hover:text-[#0F273B]'
                  }`}
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className={`py-2 text-sm font-bold rounded-full transition-colors cursor-pointer ${
                    authMode === 'register'
                      ? 'bg-[#0F273B] text-white shadow-sm'
                      : 'text-[#526270] hover:text-[#0F273B]'
                  }`}
                >
                  Register
                </button>
              </div>

              {authMode === 'login' && forgot === 'closed' && (
                <fieldset className="mt-4">
                  <legend className="text-xs font-semibold text-[#0F273B] mb-1.5">I am logging in as</legend>
                  <div className="grid grid-cols-3 gap-2">
                    {doors.map((item) => (
                      <label
                        key={item.id}
                        className={`flex items-center justify-center min-h-[44px] rounded-2xl border text-sm font-semibold cursor-pointer transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#04798C] ${
                          door === item.id
                            ? 'border-[#04798C] bg-[#E3F3F6] text-[#035A68]'
                            : 'border-[#D3E0E8] text-[#334756] hover:border-[#04798C]/60'
                        }`}
                      >
                        <input
                          type="radio"
                          name="login-door"
                          value={item.id}
                          checked={door === item.id}
                          onChange={() => {
                            setDoor(item.id);
                            setError('');
                          }}
                          className="sr-only"
                        />
                        {item.label}
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}

              {features.googleClientId && forgot === 'closed' && (authMode === 'register' || door === 'student') && (
                <div className="mt-5">
                  <GoogleButton clientId={features.googleClientId} onCredential={signInWithGoogle} />
                  <p className="mt-4 flex items-center gap-3 text-xs text-[#526270] before:h-px before:flex-1 before:bg-[#DDE6EC] after:h-px after:flex-1 after:bg-[#DDE6EC]">
                    or use your email
                  </p>
                </div>
              )}

                <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
                  {authMode === 'register' && (
                    <div>
                      <label
                        htmlFor="auth-name"
                        className="block text-xs font-semibold text-[#0F273B] mb-1.5"
                      >
                        Full Name
                      </label>
                      <div className="relative">
                        <User
                          className="w-4 h-4 text-[#526270] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                          aria-hidden="true"
                        />
                        <input
                          id="auth-name"
                          type="text"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          autoComplete="name"
                          placeholder="Enter your full name"
                          className="w-full h-11 pl-11 pr-4 rounded-full border border-[#CBD8E0] text-sm text-[#202020] focus:border-[#04798C] focus:ring-2 focus:ring-[#04798C]/20 focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="auth-email"
                      className="block text-xs font-semibold text-[#0F273B] mb-1.5"
                    >
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail
                        className="w-4 h-4 text-[#526270] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="auth-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        autoComplete="email"
                        placeholder="you@example.com"
                        className="w-full h-11 pl-11 pr-4 rounded-full border border-[#CBD8E0] text-sm text-[#202020] focus:border-[#04798C] focus:ring-2 focus:ring-[#04798C]/20 focus:outline-none"
                      />
                    </div>
                  </div>

                  {authMode === 'register' && (
                    <div>
                      <label
                        htmlFor="auth-phone"
                        className="block text-xs font-semibold text-[#0F273B] mb-1.5"
                      >
                        Phone Number
                      </label>
                      <div className="relative">
                        <Phone
                          className="w-4 h-4 text-[#526270] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                          aria-hidden="true"
                        />
                        <input
                          id="auth-phone"
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          autoComplete="tel"
                          placeholder="+91 98765 43210"
                          className="w-full h-11 pl-11 pr-4 rounded-full border border-[#CBD8E0] text-sm text-[#202020] focus:border-[#04798C] focus:ring-2 focus:ring-[#04798C]/20 focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  {forgot === 'closed' && (
                    <div>
                      <label
                        htmlFor="auth-password"
                        className="block text-xs font-semibold text-[#0F273B] mb-1.5"
                      >
                        Password
                      </label>
                      <div className="relative">
                        <Lock
                          className="w-4 h-4 text-[#526270] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                          aria-hidden="true"
                        />
                        <input
                          id="auth-password"
                          type="password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                          placeholder={authMode === 'login' ? 'Your password' : 'At least 8 characters'}
                          className="w-full h-11 pl-11 pr-4 rounded-full border border-[#CBD8E0] text-sm text-[#202020] focus:border-[#04798C] focus:ring-2 focus:ring-[#04798C]/20 focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  {authMode === 'login' && forgot === 'closed' && (
                    <div className="text-right -mt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setForgot('open');
                          setError('');
                        }}
                        className="text-xs font-semibold text-[#04798C] hover:underline cursor-pointer min-h-[32px]"
                      >
                        Forgot password?
                      </button>
                    </div>
                  )}

                  {forgot === 'sent' && (
                    <Notice tone="success">
                      If {email.trim()} has an account, a link is on its way. It works once, for one hour. Check the
                      spam folder too.
                    </Notice>
                  )}
                  {forgot === 'open' && !features.emailEnabled && (
                    <Notice>
                      Email links are not ready yet.{' '}
                      <a
                        href={siteConfig.buildWhatsAppUrl(
                          'Hello SSR Technologies team, I forgot my SSR Tech Hub password. Please help me reset it.'
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-[#04798C] underline underline-offset-2"
                      >
                        Message us on WhatsApp
                      </a>{' '}
                      and we will send you a private link.
                    </Notice>
                  )}

                  {error && (
                    <p role="alert" className="text-xs font-semibold text-[#B42318]">
                      {error}
                    </p>
                  )}

                  {(forgot === 'closed' || features.emailEnabled) && (
                    <Button type="submit" variant="primary" size="lg" className="w-full mt-2" disabled={busy}>
                      {forgot === 'sent'
                        ? 'Send again'
                        : forgot === 'open'
                          ? 'Email me a link'
                          : authMode === 'login'
                            ? 'Login'
                            : 'Create Account'}
                      {busy ? (
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      )}
                    </Button>
                  )}
                  {forgot !== 'closed' && (
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="block mx-auto text-sm font-semibold text-[#04798C] hover:underline cursor-pointer min-h-[36px]"
                    >
                      Back to login
                    </button>
                  )}

                  {authMode === 'register' && (
                    <p className="text-center text-xs text-[#526270]">
                      By creating an account you agree to the{' '}
                      <Link to="/terms-and-conditions" onClick={closeAuthModal} className="text-[#04798C] underline underline-offset-2">
                        Terms
                      </Link>{' '}
                      and{' '}
                      <Link to="/privacy-policy" onClick={closeAuthModal} className="text-[#04798C] underline underline-offset-2">
                        Privacy Policy
                      </Link>
                      .
                    </p>
                  )}

                  <p className="text-center text-xs text-[#526270] pt-1">
                    Prefer to talk to someone directly?{' '}
                    <button
                      type="button"
                      onClick={() => openEnquiry({ source: 'Auth Modal Direct Enquiry' })}
                      className="font-semibold text-[#04798C] hover:underline cursor-pointer"
                    >
                      Send an enquiry
                    </button>
                  </p>
                </form>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
