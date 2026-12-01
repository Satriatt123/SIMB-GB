import React, { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  PanelRightClose,
  PanelRightOpen,
  Volume2,
  VolumeX,
  RefreshCw,
  Activity,
  Navigation,
  Backpack,
  ChevronDown,
  ExternalLink,
  Search,
} from 'lucide-react';
import VolcanoScene from '../components/VolcanoScene.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import TelemetryCard from '../components/TelemetryCard.jsx';
import SafetyChecklist from '../components/SafetyChecklist.jsx';
import MythFactDeck from '../components/MythFactDeck.jsx';
import EvacuationPanel from '../components/EvacuationPanel.jsx';
import EmergencyBanner from '../components/EmergencyBanner.jsx';
import {
  fetchVolcanoes,
  fetchVolcanoTelemetry,
  fetchVolcanoEvacuation,
  fetchBmkgAdvisories,
} from '../services/magmaApi.js';
import { seismicAudio } from '../utils/seismicAudio.js';

const TABS = [
  { id: 'telemetri', label: 'Telemetri', icon: Activity },
  { id: 'evakuasi', label: 'Evakuasi', icon: Navigation },
  { id: 'safety', label: 'Safety Kit', icon: Backpack },
];

export default function Beranda({ isPanelOpen, setIsPanelOpen }) {
  const [volcanoes, setVolcanoes] = useState([]);
  const [selectedId, setSelectedId] = useState('lewotobi');
  const [levelFilter, setLevelFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);

  const [telemetry, setTelemetry] = useState(null);
  const [evacuation, setEvacuation] = useState(null);
  const [advisories, setAdvisories] = useState([]);
  const [dataSource, setDataSource] = useState('Memuat...');
  const [isFallback, setIsFallback] = useState(false);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Fallback local state if rendered standalone without App parent props
  const [localPanelOpen, setLocalPanelOpen] = useState(true);
  const panelOpen = isPanelOpen !== undefined ? isPanelOpen : localPanelOpen;
  const updatePanelOpen = setIsPanelOpen || setLocalPanelOpen;

  // 3D & UI controls
  const [activeTab, setActiveTab] = useState('telemetri');
  const [crossSection, setCrossSection] = useState(false);
  const [showKrb, setShowKrb] = useState(true);
  const [showShelters, setShowShelters] = useState(true);
  const [selectedShelterId, setSelectedShelterId] = useState(null);
  const [audioEnabled, setAudioEnabled] = useState(false);

  const pickerRef = useRef(null);
  const detailSeqRef = useRef(0);

  const loadVolcanoList = useCallback(async () => {
    const res = await fetchVolcanoes();
    setVolcanoes(res.data || []);
    setDataSource(res.source || 'SIMB-GB');
    setIsFallback(Boolean(res.isFallback));
    setLoadingList(false);
  }, []);

  useEffect(() => {
    loadVolcanoList();
    const interval = setInterval(loadVolcanoList, 20000);
    return () => clearInterval(interval);
  }, [loadVolcanoList]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target)) {
        setPickerOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setPickerOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const selectedVolcano = useMemo(() => {
    if (volcanoes.length === 0) return null;
    return volcanoes.find((v) => v.id === selectedId) || volcanoes[0];
  }, [volcanoes, selectedId]);

  const filteredVolcanoes = useMemo(() => {
    return volcanoes.filter((v) => {
      if (levelFilter !== 'all' && v.level !== Number(levelFilter)) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          v.name.toLowerCase().includes(q) ||
          (v.province || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [volcanoes, levelFilter, searchQuery]);

  const loadSelectedDetails = useCallback(async (volcanoObj) => {
    if (!volcanoObj) return;
    const seq = ++detailSeqRef.current;
    setLoadingDetail(true);
    try {
      const [telRes, evacRes, bmkgRes] = await Promise.all([
        fetchVolcanoTelemetry(volcanoObj.id, volcanoObj),
        fetchVolcanoEvacuation(volcanoObj.id, volcanoObj),
        fetchBmkgAdvisories(volcanoObj.id),
      ]);
      if (seq !== detailSeqRef.current) return;
      setTelemetry(telRes.data);
      setEvacuation(evacRes.data);
      setAdvisories(bmkgRes.data?.advisories || []);
      if (evacRes.data?.shelters?.length > 0) {
        setSelectedShelterId(evacRes.data.shelters[0].id);
      } else {
        setSelectedShelterId(null);
      }
    } finally {
      if (seq === detailSeqRef.current) {
        setLoadingDetail(false);
      }
    }
  }, []);

  useEffect(() => {
    if (selectedVolcano) {
      loadSelectedDetails(selectedVolcano);
    }
  }, [selectedVolcano?.id, selectedVolcano?.level, loadSelectedDetails]);

  useEffect(() => {
    if (audioEnabled && selectedVolcano) {
      seismicAudio.updateForLevel(selectedVolcano.level, true);
    }
  }, [audioEnabled, selectedVolcano?.id, selectedVolcano?.level]);

  useEffect(() => {
    return () => {
      seismicAudio.setEnabled(false);
    };
  }, []);

  const toggleAudio = () => {
    const next = !audioEnabled;
    const ok = seismicAudio.setEnabled(next, selectedVolcano?.level || 1);
    setAudioEnabled(next && ok);
  };

  const handleSelectVolcano = (id) => {
    setSelectedId(id);
    setPickerOpen(false);
  };

  const toggleDrawer = () => {
    updatePanelOpen((prev) => !prev);
  };

  const activeAdvisory = useMemo(
    () => advisories.find((a) => a.volcanoId === selectedVolcano?.id) || advisories[0] || null,
    [advisories, selectedVolcano]
  );

  return (
    <div className="flex flex-col h-[calc(100vh-56px)] bg-[#0F172A] text-[#F8FAFC] overflow-hidden">
      {/* Top Status Banner — Strictly Synchronized with Active Selected Volcano */}
      <EmergencyBanner volcano={selectedVolcano} />

      {/* Command Toolbar */}
      <div className="relative z-30 border-b border-slate-800 bg-[#0F172A] px-4 lg:px-6 py-2 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
        <div className="flex flex-wrap items-center gap-2">
          {/* Volcano Picker */}
          <div className="relative" ref={pickerRef}>
            <button
              type="button"
              data-testid="volcano-selector-btn"
              onClick={() => setPickerOpen((o) => !o)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#162032] px-3 py-1.5 text-xs font-semibold text-slate-100 hover:border-slate-500 transition-colors cursor-pointer"
            >
              <span className="text-slate-400 font-normal">Gunung:</span>
              <span>{selectedVolcano ? selectedVolcano.name : 'Memuat...'}</span>
              {selectedVolcano && (
                <StatusBadge level={selectedVolcano.level} size="sm" showCode={false} />
              )}
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {pickerOpen && (
              <div
                data-testid="volcano-picker-dropdown"
                className="absolute left-0 mt-2 w-80 sm:w-96 rounded-lg border border-slate-700 bg-[#0F172A] shadow-2xl z-50 p-2.5 space-y-2"
              >
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama gunung atau provinsi..."
                    className="w-full rounded border border-slate-700 bg-[#162032] pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-slate-500"
                  />
                </div>

                <div className="flex flex-wrap gap-1">
                  {[
                    { val: 'all', label: 'Semua' },
                    { val: '4', label: 'Awas' },
                    { val: '3', label: 'Siaga' },
                    { val: '2', label: 'Waspada' },
                    { val: '1', label: 'Normal' },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setLevelFilter(opt.val)}
                      className={`px-2 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                        levelFilter === opt.val
                          ? 'bg-slate-200 text-[#0F172A]'
                          : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="max-h-64 overflow-y-auto divide-y divide-slate-800/80">
                  {filteredVolcanoes.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      data-testid={`volcano-option-${v.id}`}
                      onClick={() => handleSelectVolcano(v.id)}
                      className={`w-full text-left px-2.5 py-2 flex items-center justify-between gap-2 hover:bg-slate-800/70 transition-colors cursor-pointer ${
                        v.id === selectedVolcano?.id ? 'bg-slate-800/90' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">{v.name}</p>
                        <p className="text-[11px] text-slate-400 truncate">{v.province}</p>
                      </div>
                      <StatusBadge level={v.level} size="sm" showCode={false} />
                    </button>
                  ))}
                  {filteredVolcanoes.length === 0 && (
                    <p className="py-4 text-center text-xs text-slate-400">
                      Tidak ada gunung api yang sesuai filter.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Quick Jump Tabs for High-Alert Volcanoes */}
          <div className="hidden xl:flex items-center gap-1">
            {volcanoes
              .filter((v) => v.level >= 3)
              .slice(0, 4)
              .map((v) => (
                <button
                  key={v.id}
                  type="button"
                  data-testid={`quick-volcano-${v.id}`}
                  onClick={() => handleSelectVolcano(v.id)}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    v.id === selectedVolcano?.id
                      ? 'border-slate-500 bg-slate-800 text-white'
                      : 'border-transparent bg-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                  }`}
                >
                  {v.name}
                </button>
              ))}
          </div>
        </div>

        {/* Right Toolbar Actions */}
        <div className="flex items-center gap-2">
          <span
            data-testid="data-source-pill"
            className="hidden sm:inline-flex items-center gap-1.5 rounded border border-slate-800 bg-[#111827] px-2.5 py-1 text-[11px] text-slate-400"
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isFallback ? 'bg-slate-400' : 'bg-[#10B981]'
              }`}
            />
            <span className="truncate max-w-[170px]">{dataSource}</span>
          </span>

          <button
            type="button"
            onClick={() => {
              loadVolcanoList();
              if (selectedVolcano) loadSelectedDetails(selectedVolcano);
            }}
            title="Sinkronkan telemetri"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#162032] px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-600 hover:text-white transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingDetail ? 'animate-spin' : ''}`} />
            <span className="hidden md:inline">Sinkronkan</span>
          </button>

          <button
            type="button"
            data-testid="toggle-seismic-audio"
            onClick={toggleAudio}
            aria-pressed={audioEnabled}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              audioEnabled
                ? 'border-slate-500 bg-slate-800 text-white'
                : 'border-slate-800 bg-[#162032] text-slate-300 hover:border-slate-600'
            }`}
          >
            {audioEnabled ? <Volume2 className="w-3.5 h-3.5 text-[#10B981]" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span className="hidden md:inline">Audio Sismik</span>
          </button>

          <button
            type="button"
            data-testid="toggle-drawer-btn"
            aria-expanded={panelOpen}
            onClick={toggleDrawer}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#162032] px-2.5 py-1.5 text-xs font-semibold text-slate-100 hover:border-slate-500 transition-colors cursor-pointer relative z-50"
          >
            {panelOpen ? (
              <>
                <PanelRightClose className="w-3.5 h-3.5 text-slate-400" />
                <span className="hidden sm:inline">Sembunyikan Panel</span>
              </>
            ) : (
              <>
                <PanelRightOpen className="w-3.5 h-3.5 text-slate-200" />
                <span>Buka Panel</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Asymmetric Workspace: 3D Scene (z-0) + Persistent Slide-Over Panel (z-40) */}
      <div className="relative flex-1 min-h-0 overflow-hidden">
        {/* 3D Stratovolcano Viewport at z-0 */}
        <div
          className={`relative z-0 w-full h-full transition-[padding] duration-300 ease-in-out ${
            panelOpen ? 'pb-[46vh] lg:pb-0 lg:pr-[430px] xl:pr-[465px]' : 'pb-0 lg:pr-0'
          }`}
        >
          <VolcanoScene
            volcano={selectedVolcano}
            telemetry={telemetry}
            evacuation={evacuation}
            crossSection={crossSection}
            onToggleCrossSection={() => setCrossSection((c) => !c)}
            showKrb={showKrb}
            onToggleKrb={() => setShowKrb((k) => !k)}
            showShelters={showShelters}
            onToggleShelters={() => setShowShelters((s) => !s)}
            selectedShelterId={selectedShelterId}
            onSelectShelter={(shelterId) => {
              setSelectedShelterId(shelterId);
              updatePanelOpen(true);
              setActiveTab('evakuasi');
            }}
          />
        </div>

        {/* Slide-Over Real-Time & Actionable Panel at z-40 (never unmounts on toggle) */}
        <aside
          data-testid="telemetry-drawer"
          data-open={panelOpen ? 'true' : 'false'}
          aria-hidden={!panelOpen}
          aria-label="Panel data dan kesiapsiagaan gunung api"
          className={`fixed bottom-0 left-0 right-0 h-[46vh] lg:absolute lg:top-0 lg:bottom-0 lg:left-auto lg:right-0 lg:h-full lg:w-[430px] xl:w-[465px] z-40 border-t lg:border-t-0 lg:border-l border-slate-800 bg-[#111827] flex flex-col overflow-hidden transform transition-transform duration-300 ease-in-out shadow-2xl ${
            panelOpen ? 'translate-x-0' : 'translate-x-full pointer-events-none'
          }`}
        >
          {/* Volcano Status Summary Header */}
          {selectedVolcano && (
            <div className="p-4 border-b border-slate-800 bg-[#0F172A]/80 space-y-2.5 shrink-0">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2
                      data-testid="selected-volcano-title"
                      className="text-base font-bold text-white truncate"
                    >
                      {selectedVolcano.name}
                    </h2>
                    <StatusBadge level={selectedVolcano.level} size="sm" />
                  </div>
                  <p className="mt-1 font-telemetry text-[11px] text-slate-400">
                    Koordinat {selectedVolcano.coordinates?.[0]}, {selectedVolcano.coordinates?.[1]} • Radius Bahaya {selectedVolcano.hazardRadiusKm} km
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <Link
                    to={`/gunung/${selectedVolcano.id}`}
                    className="inline-flex items-center gap-1 rounded border border-slate-700 bg-[#162032] px-2 py-1 text-[11px] font-medium text-slate-300 hover:border-slate-500 hover:text-white"
                  >
                    <span>Detail</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => updatePanelOpen(false)}
                    title="Sembunyikan panel"
                    aria-label="Sembunyikan panel"
                    className="inline-flex items-center justify-center rounded border border-slate-700 bg-[#162032] p-1 text-slate-400 hover:border-slate-500 hover:text-white cursor-pointer"
                  >
                    <PanelRightClose className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed rounded border border-slate-800 bg-[#162032]/60 px-2.5 py-2">
                {selectedVolcano.recommendation}
              </p>
            </div>
          )}

          {/* Module Tabs */}
          <div className="grid grid-cols-3 border-b border-slate-800 bg-[#0F172A]/50 shrink-0">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-testid={`tab-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-2.5 px-2 flex items-center justify-center gap-1.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'border-slate-200 text-white bg-[#111827]'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Scrollable Panel Body */}
          <div className="flex-1 overflow-y-auto p-4 space-y-5">
            {loadingList && volcanoes.length === 0 ? (
              <div className="text-xs text-slate-400 py-8 text-center">
                Menghubungkan ke server pemantauan SIMB-GB...
              </div>
            ) : (
              <>
                {activeTab === 'telemetri' && (
                  <TelemetryCard
                    telemetry={telemetry}
                    advisory={activeAdvisory}
                    loading={loadingDetail}
                  />
                )}

                {activeTab === 'evakuasi' && (
                  <EvacuationPanel
                    evacuation={evacuation}
                    selectedShelterId={selectedShelterId}
                    onSelectShelter={setSelectedShelterId}
                    loading={loadingDetail}
                  />
                )}

                {activeTab === 'safety' && (
                  <div className="space-y-5">
                    <SafetyChecklist />
                    <div className="border-t border-slate-800 pt-4">
                      <h3 className="text-xs font-semibold text-white mb-2.5">
                        Mitos vs Fakta Erupsi
                      </h3>
                      <MythFactDeck />
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
