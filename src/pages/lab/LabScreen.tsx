import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Clock3, LogOut, TriangleAlert, WifiOff } from 'lucide-react';
import { BrandLogo } from '../../components/common/BrandLogo';
import { BusyButton, Notice, TextField } from '../../components/platform/ui';
import { usePageMeta } from '../../hooks/usePageMeta';
import { ApiError } from '../../lib/api';
import { countdown, hoursAndMinutes, timeInWords } from '../../lib/format';
import { useAction } from '../../lib/hooks';
import type { LabSession } from '../../types/platform';
import { labCall, labKey, makeClock, type Beat } from './labApi';

const BEAT_EVERY = 30_000;
/** The server stops counting after 3 minutes without contact, so the screen locks a little earlier. */
const MAX_SILENCE = 150_000;
const WARN_AT = [30, 10];
const CLOSE_SECONDS = 15;

type Stage = 'starting' | 'pair' | 'locked' | 'open' | 'ending';

export function LabScreen() {
  usePageMeta({ title: 'SSR Lab', description: 'Login screen for the computers at SSR Technologies.' });
  const [key, setKey] = useState(labKey.read);
  const [stage, setStage] = useState<Stage>(key ? 'starting' : 'pair');
  const [computer, setComputer] = useState('');
  const [session, setSession] = useState<LabSession | null>(null);
  const [notice, setNotice] = useState('');
  const [warning, setWarning] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const clock = useRef<() => number>(Date.now);
  const lastContact = useRef(performance.now());
  const warned = useRef(new Set<number>());
  const endsAt = session?.endsAt ?? null;
  const running = stage === 'open' || stage === 'ending';

  const lock = useCallback((message = '') => {
    setSession(null);
    setWarning(null);
    warned.current.clear();
    setNotice(message);
    setStage('locked');
  }, []);

  const accept = useCallback((reply: { session: LabSession | null; serverNow: number }) => {
    lastContact.current = performance.now();
    clock.current = makeClock(reply.serverNow);
    setNow(reply.serverNow);
    setSession(reply.session);
  }, []);

  const beat = useCallback(async () => {
    if (!key) return;
    try {
      const reply = await labCall<Beat>('beat', key);
      setComputer(reply.name);
      if (reply.session) {
        accept(reply);
        setStage((prev) => (prev === 'ending' ? prev : 'open'));
      } else {
        lastContact.current = performance.now();
        setStage((prev) => {
          // The countdown finishes by itself. In every other case the session was ended elsewhere.
          if (prev === 'open') window.setTimeout(() => lock('Your session has ended.'), 0);
          return prev === 'starting' ? 'locked' : prev;
        });
      }
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) {
        labKey.save('');
        setKey('');
        setSession(null);
        setStage('pair');
      } else if (stage === 'starting') {
        lock('Waiting for the internet…');
      }
    }
  }, [key, accept, lock, stage]);

  useEffect(() => {
    void beat();
    const timer = window.setInterval(() => void beat(), BEAT_EVERY);
    return () => window.clearInterval(timer);
  }, [beat]);

  // One tick each second drives the timer, the alerts and the lock.
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      const time = clock.current();
      setNow(time);
      if (endsAt === null) return;
      if (performance.now() - lastContact.current > MAX_SILENCE) {
        lock('The internet connection was lost, so your time has stopped. Please log in again or ask at the desk.');
        return;
      }
      const left = endsAt - time;
      if (left <= 0) {
        setWarning(null);
        setStage('ending');
        return;
      }
      const due = WARN_AT.filter((minutes) => left <= minutes * 60_000 && !warned.current.has(minutes));
      if (due.length > 0) {
        due.forEach((minutes) => warned.current.add(minutes));
        setWarning(Math.ceil(left / 60_000));
        beep();
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running, endsAt, lock]);

  const leave = useCallback(
    async (reason: 'time-over' | 'logout') => {
      await labCall('logout', key).catch(() => undefined);
      lock(reason === 'time-over' ? 'Your hours are finished. Recharge your SSR Pass to continue.' : 'You are logged out. See you soon.');
      window.ssrLab?.finish(reason);
    },
    [key, lock]
  );

  // Tells the app on the computer how much of the screen this page needs.
  useEffect(() => {
    window.ssrLab?.layout(stage === 'open' ? (warning === null ? 'bar' : 'alert') : 'full');
  }, [stage, warning]);

  if (stage === 'open' && session) {
    const left = endsAt === null ? null : endsAt - now;
    const onCard = session.cardMinutes === null ? null : session.cardMinutes - (now - session.startedAt) / 60_000;
    if (warning !== null && left !== null) {
      return (
        <Panel>
          <div role="alert" className="text-center">
            <TriangleAlert className="w-10 h-10 mx-auto text-[#FFC95C]" aria-hidden="true" />
            <p className="mt-3 font-display text-2xl font-extrabold">{timeInWords(warning)} left</p>
            <p className="mt-2 text-[15px] text-slate-200">Save your work now. The computer closes by itself when the time ends.</p>
            <BusyButton busy={false} variant="green" className="mt-5" onClick={() => setWarning(null)}>OK, I will save</BusyButton>
          </div>
        </Panel>
      );
    }
    return (
      <Panel>
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm text-slate-200 truncate">{session.name}</p>
            {left !== null ? (
              <p className={`font-display text-3xl font-extrabold tabular-nums ${left <= 10 * 60_000 ? 'text-[#FFC95C]' : 'text-white'}`}>
                {countdown(left)}
                <span className="sr-only"> left</span>
              </p>
            ) : (
              <p className="font-display text-xl font-extrabold capitalize">{session.kind}</p>
            )}
            {/* A visit can be shorter than the card, because of a daily limit or the 12-hour limit. */}
            {onCard !== null && left !== null && onCard * 60_000 > left + 60_000 && (
              <p className="text-xs text-slate-300">this visit · {hoursAndMinutes(onCard)} on your card</p>
            )}
          </div>
          <div className="flex flex-col gap-2 shrink-0">
            <BusyButton busy={false} variant="outlineDark" size="sm" onClick={() => void leave('logout')}>
              <LogOut className="w-4 h-4" aria-hidden="true" /> Log out
            </BusyButton>
            {session.kind === 'admin' && window.ssrLab && (
              <button type="button" onClick={() => window.ssrLab?.exit()} className="text-xs font-semibold text-slate-200 underline cursor-pointer min-h-[28px]">
                Close lock app
              </button>
            )}
          </div>
        </div>
      </Panel>
    );
  }

  return (
    <div className="min-h-screen bg-navy-circuit text-white flex flex-col">
      <header className="flex items-center justify-between gap-4 px-5 sm:px-10 pt-6 sm:pt-8">
        <span className="rounded-2xl bg-white px-4 py-2.5"><BrandLogo size="sm" /></span>
        <div className="text-right">
          <p className="font-display text-2xl sm:text-3xl font-extrabold tabular-nums"><WallClock /></p>
          {computer && <p className="text-sm text-slate-300">{computer}</p>}
        </div>
      </header>
      <main id="main-content" className="flex-1 flex items-center justify-center px-5 py-8">
        {stage === 'starting' && <p role="status" className="text-slate-200">Starting…</p>}
        {stage === 'pair' && (
          <Pair
            onPaired={(token, name) => {
              labKey.save(token);
              setKey(token);
              setComputer(name);
              setNotice('');
              setStage('locked');
            }}
          />
        )}
        {stage === 'locked' && (
          <Login
            labToken={key}
            notice={notice}
            onOpen={(reply) => {
              accept(reply);
              // Someone who logs in with 5 minutes left gets one alert, not two.
              warned.current.clear();
              setNotice('');
              setStage('open');
            }}
          />
        )}
        {stage === 'ending' && <Ending onDone={() => void leave('time-over')} />}
      </main>
      {!window.ssrLab && (
        <p className="px-5 pb-5 text-center text-xs text-slate-300">
          Practice view in a normal browser. The SSR Lab app is needed to really lock and restart a computer.
        </p>
      )}
    </div>
  );
}

function Panel({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-navy-circuit text-white flex items-center justify-center p-4 [-webkit-app-region:drag]">
      <main id="main-content" className="w-full max-w-md [&_button]:[-webkit-app-region:no-drag]">{children}</main>
    </div>
  );
}

function WallClock() {
  const [time, setTime] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setTime(new Date()), 5000);
    return () => window.clearInterval(timer);
  }, []);
  return <>{time.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}</>;
}

function Ending({ onDone }: { onDone: () => void }) {
  const [left, setLeft] = useState(CLOSE_SECONDS);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    beep();
    const end = performance.now() + CLOSE_SECONDS * 1000;
    const timer = window.setInterval(() => {
      const seconds = Math.ceil((end - performance.now()) / 1000);
      setLeft(Math.max(0, seconds));
      if (seconds <= 0) {
        window.clearInterval(timer);
        done.current();
      }
    }, 200);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <div role="alert" className="text-center">
      <Clock3 className="w-12 h-12 mx-auto text-[#FFC95C]" aria-hidden="true" />
      <h1 className="mt-4 font-display text-3xl sm:text-4xl font-extrabold text-white">Your time is over</h1>
      <p className="mt-3 text-slate-200">This computer closes in</p>
      <p className="mt-2 font-display text-8xl font-extrabold tabular-nums text-[#6BD38B]">{left}</p>
      <p className="mt-2 text-slate-200">seconds</p>
    </div>
  );
}

const cardClass = 'w-full max-w-md rounded-[28px] bg-white text-[#0F273B] p-6 sm:p-8 shadow-2xl';

function Pair({ onPaired }: { onPaired: (token: string, name: string) => void }) {
  const [code, setCode] = useState('');
  const action = useAction();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void action.run(async () => {
      const { token, name } = await labCall<{ token: string; name: string }>('pair', '', { code });
      onPaired(token, name);
    });
  };
  return (
    <form onSubmit={submit} className={cardClass}>
      <h1 className="font-display text-2xl font-extrabold">Connect this computer</h1>
      <p className="mt-2 mb-6 text-[15px] text-[#526270]">In the admin panel, open “Hour plans and PCs”, add this computer and type its setup code here.</p>
      <TextField label="Setup code" autoComplete="off" autoCapitalize="characters" value={code} onChange={setCode} />
      {action.error && <Notice tone="error" className="mt-4">{action.error}</Notice>}
      <BusyButton busy={action.busy} type="submit" size="lg" className="mt-5 w-full" disabled={code.trim().length < 6}>Connect</BusyButton>
    </form>
  );
}

type Door = 'pass' | 'student' | 'faculty' | 'admin';
const doors: { id: Door; label: string }[] = [
  { id: 'pass', label: 'Rent by hour' },
  { id: 'student', label: 'Student' },
  { id: 'faculty', label: 'Faculty' },
  { id: 'admin', label: 'Admin' },
];

interface LoginProps {
  labToken: string;
  notice: string;
  onOpen: (reply: { session: LabSession; serverNow: number }) => void;
}

function Login({ labToken, notice, onOpen }: LoginProps) {
  const [door, setDoor] = useState<Door>('pass');
  const [cardNo, setCardNo] = useState('');
  const [pin, setPin] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const action = useAction();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const body = door === 'pass' ? { door, cardNo, pin } : { door, email, password };
    const ok = await action.run(async () => onOpen(await labCall<{ session: LabSession; serverNow: number }>('login', labToken, body)));
    if (!ok) {
      setPin('');
      setPassword('');
    }
  };
  const digits = cardNo.replace(/\D/g, '');

  return (
    <div className="w-full max-w-md">
      {notice && (
        <p role="status" className="mb-4 flex items-start gap-2.5 rounded-2xl bg-white/10 px-4 py-3 text-sm">
          {notice.includes('internet') && <WifiOff className="w-4.5 h-4.5 shrink-0 mt-0.5" aria-hidden="true" />}
          {notice}
        </p>
      )}
      <form onSubmit={submit} className={cardClass} noValidate>
        <h1 className="font-display text-2xl font-extrabold">
          Welcome to <span className="text-[#04798C]">SSR Technologies</span>
        </h1>
        <div role="radiogroup" aria-label="Who are you?" className="mt-5 grid grid-cols-2 gap-2">
          {doors.map((item) => (
            <label
              key={item.id}
              className={`flex items-center justify-center min-h-[46px] rounded-2xl border text-sm font-semibold cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#04798C] ${
                door === item.id ? 'border-[#04798C] bg-[#E3F3F6] text-[#035A68]' : 'border-[#D3E0E8] text-[#334756]'
              }`}
            >
              <input type="radio" name="lab-door" checked={door === item.id} onChange={() => { setDoor(item.id); action.setError(''); }} className="sr-only" />
              {item.label}
            </label>
          ))}
        </div>
        <div className="mt-5 space-y-4">
          {door === 'pass' ? (
            <>
              <TextField
                label="Card number"
                hint="The 8 digits on your SSR Pass"
                inputMode="numeric"
                autoComplete="off"
                placeholder="0000 0000"
                value={cardNo}
                onChange={(value) => {
                  const next = value.replace(/\D/g, '').slice(0, 8);
                  setCardNo(next.length > 4 ? `${next.slice(0, 4)} ${next.slice(4)}` : next);
                }}
              />
              <TextField label="PIN" type="password" inputMode="numeric" autoComplete="off" maxLength={6} value={pin} onChange={(value) => setPin(value.replace(/\D/g, ''))} />
            </>
          ) : (
            <>
              <TextField label="Email" type="email" autoComplete="off" value={email} onChange={setEmail} />
              <TextField label="Password" type="password" autoComplete="off" value={password} onChange={setPassword} />
            </>
          )}
        </div>
        {action.error && <Notice tone="error" className="mt-4">{action.error}</Notice>}
        <BusyButton busy={action.busy} type="submit" size="lg" className="mt-5 w-full" disabled={door === 'pass' ? digits.length !== 8 || pin.length !== 6 : !email || !password}>
          {door === 'pass' ? 'Start my time' : 'Log in'}
        </BusyButton>
      </form>
    </div>
  );
}

function beep(): void {
  try {
    const audio = new AudioContext();
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    volume.gain.value = 0.12;
    tone.frequency.value = 740;
    tone.connect(volume).connect(audio.destination);
    tone.start();
    tone.stop(audio.currentTime + 0.35);
    tone.onended = () => void audio.close();
  } catch {
    // The alert is also on the screen.
  }
}
