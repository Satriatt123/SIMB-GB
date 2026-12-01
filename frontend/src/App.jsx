import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { BrowserRouter, Routes, Route, Link, NavLink, useLocation } from 'react-router-dom';
import { PanelRightOpen } from 'lucide-react';
import Beranda from './pages/Beranda.jsx';
import PetaKRB from './pages/PetaKRB.jsx';
import PusatMitigasi from './pages/PusatMitigasi.jsx';
import Ensiklo from './pages/Ensiklo.jsx';
import AboutUs from './pages/AboutUs.jsx';
import GunungDetail from './pages/GunungDetail';
import Footer from './component/Footer.jsx';

const NAV = [
  { to: '/', label: 'Pantau 3D', end: true },
  { to: '/peta', label: 'Peta KRB' },
  { to: '/mitigasi', label: 'Mitigasi' },
  { to: '/ensiklo', label: 'Ensiklopedia' },
  { to: '/tentang', label: 'Tentang Kami' },
];

const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-300';

function Mark() {
  return (
    <svg width="24" height="24" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="M3 27 L12 9 L16 14 L20 9 L29 27 Z" stroke="#F8FAFC" strokeWidth="2" strokeLinejoin="round" />
      <path d="M16 14 L14 21 L16 27" stroke="#EF4444" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Nav() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  const linkCls = ({ isActive }) =>
    `relative py-1.5 text-xs sm:text-sm font-semibold transition-colors ${
      isActive
        ? 'text-white after:absolute after:inset-x-0 after:-bottom-[15px] after:h-[2px] after:bg-[#EF4444]'
        : 'text-slate-400 hover:text-slate-100'
    } ${focusRing}`;

  return (
    <header className="sticky top-0 z-50 h-14 bg-[#0F172A]/95 backdrop-blur-md border-b border-slate-800">
      <nav
        aria-label="Navigasi utama"
        className="max-w-[1920px] mx-auto px-4 lg:px-6 h-full flex items-center justify-between"
      >
        <Link to="/" className={`flex items-center gap-2.5 ${focusRing}`}>
          <Mark />
          <div className="flex items-baseline gap-2">
            <span className="font-telemetry text-lg font-bold tracking-tight text-white">SIMB-GB</span>
            <span className="hidden sm:inline text-[11px] font-medium text-slate-400">
              Early Warning & Edukasi Vulkanik
            </span>
          </div>
        </Link>

        <div className="hidden md:flex items-center gap-6">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={linkCls}>
              {item.label}
            </NavLink>
          ))}
        </div>

        <button
          type="button"
          className={`md:hidden p-2 -mr-2 text-slate-200 ${focusRing}`}
          aria-expanded={open}
          aria-controls="menu-mobile"
          aria-label={open ? 'Tutup menu' : 'Buka menu'}
          onClick={() => setOpen((o) => !o)}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            {open ? <path d="M5 5 L19 19 M19 5 L5 19" /> : <path d="M4 7 H20 M4 12 H20 M4 17 H20" />}
          </svg>
        </button>
      </nav>

      {open && (
        <div
          id="menu-mobile"
          className="md:hidden bg-[#0F172A] border-b border-slate-800 px-4 pb-4 flex flex-col"
        >
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `py-3 text-sm font-medium border-b border-slate-800/80 ${
                  isActive ? 'text-white border-l-2 border-l-[#EF4444] pl-3' : 'text-slate-300'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </div>
      )}
    </header>
  );
}

function LayoutShell() {
  const location = useLocation();
  const reduce = useReducedMotion();
  const isWorkspace = location.pathname === '/';

  // Lifted parent state for the Telemetry & Info Panel
  const [isPanelOpen, setIsPanelOpen] = useState(true);

  return (
    <div className="min-h-screen bg-[#0F172A] text-[#F8FAFC] flex flex-col">
      <Nav />

      {/* Floating Reopen Trigger rendered outside the collapsible panel at z-50 */}
      {isWorkspace && !isPanelOpen && (
        <button
          type="button"
          data-testid="reopen-drawer-floating-btn"
          onClick={() => setIsPanelOpen(true)}
          className="fixed top-[224px] sm:top-[152px] right-4 z-50 bg-slate-800/95 text-white px-3.5 py-2 rounded-lg shadow-lg border border-slate-600 hover:bg-slate-700 transition-all flex items-center gap-2 text-xs font-semibold cursor-pointer backdrop-blur-md"
        >
          <PanelRightOpen className="w-4 h-4 text-slate-200" />
          <span>Buka Panel Telemetri</span>
        </button>
      )}

      <main className="flex-1">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: reduce ? 0 : 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduce ? 0 : 0.16 }}
        >
          <Routes location={location}>
            <Route
              path="/"
              element={
                <Beranda
                  isPanelOpen={isPanelOpen}
                  setIsPanelOpen={setIsPanelOpen}
                />
              }
            />
            <Route path="/ensiklo" element={<Ensiklo />} />
            <Route path="/peta" element={<PetaKRB />} />
            <Route path="/gunung/:id" element={<GunungDetail />} />
            <Route path="/mitigasi" element={<PusatMitigasi />} />
            <Route path="/tentang" element={<AboutUs />} />
          </Routes>
        </motion.div>
      </main>
      {!isWorkspace && <Footer />}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <LayoutShell />
    </BrowserRouter>
  );
}
