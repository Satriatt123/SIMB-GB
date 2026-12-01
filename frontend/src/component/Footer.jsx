import { Link } from 'react-router-dom';

const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-slate-300';

const linkCls =
  `text-slate-400 hover:text-white transition-colors underline underline-offset-4 decoration-slate-600 ${focusRing}`;

const NAV_LINKS = [
  { to: '/', label: 'Pantau 3D' },
  { to: '/peta', label: 'Peta KRB' },
  { to: '/mitigasi', label: 'Mitigasi' },
  { to: '/ensiklo', label: 'Ensiklopedia' },
  { to: '/tentang', label: 'Tentang Kami' },
];

const SUMBER_DATA = [
  { href: 'https://magma.esdm.go.id/', label: 'MAGMA Indonesia (PVMBG)' },
  { href: 'https://www.bmkg.go.id/', label: 'BMKG Meteorologi & Abu Vulkanik' },
  { href: 'https://vsi.esdm.go.id/', label: 'Badan Geologi ESDM' },
];

export default function Footer() {
  return (
    <footer className="bg-[#0F172A] border-t border-slate-800">
      <div className="max-w-[1920px] mx-auto px-6 lg:px-12 py-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-2.5">
            <Link to="/" className={`inline-flex items-center gap-2.5 ${focusRing}`}>
              <span className="font-telemetry text-lg font-bold text-white">SIMB-GB</span>
            </Link>
            <p className="text-slate-400 text-xs leading-relaxed max-w-xs">
              Sistem Informasi Manajemen Bencana Gunung Berapi — platform peringatan dini dan edukasi kesiapsiagaan vulkanik.
            </p>
          </div>

          <div>
            <p className="mb-3 text-xs font-semibold text-slate-300">Navigasi</p>
            <ul className="space-y-2" role="list">
              {NAV_LINKS.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className={`text-xs ${linkCls}`}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="mb-3 text-xs font-semibold text-slate-300">Referensi Data</p>
            <ul className="space-y-2" role="list">
              {SUMBER_DATA.map((item) => (
                <li key={item.href}>
                  <a href={item.href} target="_blank" rel="noreferrer" className={`text-xs ${linkCls}`}>
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
