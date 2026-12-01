import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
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

export default function Beranda() {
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

  // 3D & UI controls
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [activeTab, setActiveTab] = useState('telemetri');
  const [crossSection, setCrossSection] = useState(false);
  const [showKrb, setShowKrb] = useState(true);
  const [showShelters, setShowShelters] = useState(true);
  const [selectedShelterId, setSelectedShelterId] = useState(null);
  const [audioEnabled, setAudioEnabled] = useState(false);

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

  const selectedVolcano = useMemo(() => {
    if (volcanoes.length === 0) return null;
    return volcanoes.find((v) => v.id === selectedId) || volcanoes[0];
  }, [volcanoes, selectedId]);

  const awasVolcanoes = useMemo(
    () => volcanoes.filter((v) => v.level === 4),
    [volcanoes]
  );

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
    setLoadingDetail(true);
    try {
      const [telRes, evacRes, bmkgRes] = await Promise.all([
        fetchVolcanoTelemetry(volcanoObj.id, volcanoObj),
        fetchVolcanoEvacuation(volcanoObj.id, volcanoObj),
        fetchBmkgAdvisories(volcanoObj.id),
      ]);
      setTelemetry(telRes.data);
      setEvacuation(evacRes.data);
      setAdvisories(bmkgRes.data?.advisories || []);
      if (evacRes.data?.shelters?.length > 0) {
        setSelectedShelterId(evacRes.data.shelters[0].id);
      }
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  useEffect(() => {
    if (selectedVolcano) {
      loadSelectedDetails(selectedVolcano);
    }
  }, [selectedVolcano?.id, selectedVolcano?.level, loadSelectedDetails]);

  // Sync audio feedback when volcano or status changes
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

  const activeAdvisory = useMemo(
    () => advisories.find((a) => a.volcanoId === selectedVolcano?.id) || advisories[0] || null,
    [advisories, selectedVolcano]
  );

  return (
    <div className="flex flex-col min-h-[calc(100vh-56px)] lg:h-[calc(100vh-56px)] bg-[#0F172A] text-[#F8FAFC]">
      {/* One-Click Emergency Broadcast Banner when any volcano is Level IV Awas */}
      <EmergencyBanner
        awasVolcanoes={awasVolcanoes}
        selectedVolcanoId={selectedVolcano?.id}
        onSelectVolcano={handleSelectVolcano}
      />

      {/* Command Toolbar */}
      <div className="border-b border-slate-800 bg-[#0F172A] px-4 lg:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2.5 z-20">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Volcano Picker */}
          <div className="relative">
            <button
              type="button"
              data-testid="volcano-selector-btn"
              onClick={() => setPickerOpen((o) => !o)}
              className="inline-flex items-center gap-2.5 rounded-lg border border-slate-700 bg-[#1E293B] px-3 py-1.5 text-xs font-semibold text-white hover:border-slate-500 transition-colors cursor-pointer"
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
                    className="w-full rounded border border-slate-700 bg-[#1E293B] pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-slate-500"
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
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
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

          {/* Quick Jump Pills for High-Alert Volcanoes */}
          <div className="hidden xl:flex items-center gap-1.5">
            {volcanoes
              .filter((v) => v.level >= 3)
              .slice(0, 4)
              .map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => handleSelectVolcano(v.id)}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    v.id === selectedVolcano?.id
                      ? 'border-slate-400 bg-slate-800 text-white'
                      : 'border-slate-800 bg-[#1E293B]/60 text-slate-300 hover:border-slate-600'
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
            className="hidden sm:inline-flex items-center gap-1.5 rounded border border-slate-800 bg-[#1E293B]/70 px-2.5 py-1 text-[11px] text-slate-300"
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isFallback ? 'bg-[#F59E0B]' : 'bg-[#10B981]'
              }`}
            />
            <span className="truncate max-w-[180px]">{dataSource}</span>
          </span>

          <button
            type="button"
            onClick={() => {
              loadVolcanoList();
              if (selectedVolcano) loadSelectedDetails(selectedVolcano);
            }}
            title="Sinkronkan telemetri"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#1E293B] px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500 transition-colors cursor-pointer"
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
                ? 'border-[#10B981] bg-[#10B981]/15 text-[#34D399]'
                : 'border-slate-700 bg-[#1E293B] text-slate-300 hover:border-slate-500'
            }`}
          >
            {audioEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span className="hidden md:inline">Audio Sismik</span>
          </button>

          <button
            type="button"
            data-testid="toggle-drawer-btn"
            onClick={() => setDrawerOpen((o) => !o)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#1E293B] px-2.5 py-1.5 text-xs font-semibold text-white hover:border-slate-500 transition-colors cursor-pointer"
          >
            {drawerOpen ? (
              <>
                <PanelRightClose className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sembunyikan Panel</span>
              </>
            ) : (
              <>
                <PanelRightOpen className="w-3.5 h-3.5" />
                <span>Buka Panel Data</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Asymmetric Split Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        {/* Left / Full-Bleed 3D Stratovolcano Viewport */}
        <div className="relative flex-1 h-[52vh] min-h-[360px] lg:h-full">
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
              setDrawerOpen(true);
              setActiveTab('evakuasi');
            }}
          />
        </div>

        {/* Right Collapsible Real-Time & Actionable Drawer */}
        <AnimatePresence initial={false}>
          {drawerOpen && (
            <motion.aside
              key="telemetry-drawer"
              data-testid="telemetry-drawer"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 24 }}
              transition={{ duration: 0.2 }}
              className="w-full lg:w-[440px] xl:w-[480px] shrink-0 border-t lg:border-t-0 lg:border-l border-slate-800 bg-[#1E293B] flex flex-col lg:h-full overflow-hidden"
            >
              {/* Volcano Status Summary Header */}
              {selectedVolcano && (
                <div className="p-4 border-b border-slate-700/70 bg-[#0F172A]/60 space-y-2.5">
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

                    <Link
                      to={`/gunung/${selectedVolcano.id}`}
                      className="inline-flex items-center gap-1 rounded border border-slate-700 bg-[#1E293B] px-2 py-1 text-[11px] font-medium text-slate-200 hover:border-slate-500 shrink-0"
                    >
                      <span>Detail</span>
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>

                  <p className="text-xs text-slate-200 leading-relaxed rounded border border-slate-700/60 bg-[#1E293B]/60 px-2.5 py-2">
                    {selectedVolcano.recommendation}
                  </p>
                </div>
              )}

              {/* Module Tabs */}
              <div className="grid grid-cols-3 border-b border-slate-700/70 bg-[#0F172A]/40">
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
                          ? 'border-[#F59E0B] text-white bg-[#1E293B]'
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
                  <AnimatePresence mode="wait">
                    {activeTab === 'telemetri' && (
                      <motion.div
                        key="panel-telemetri"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.16 }}
                      >
                        <TelemetryCard
                          telemetry={telemetry}
                          advisory={activeAdvisory}
                          loading={loadingDetail}
                        />
                      </motion.div>
                    )}

                    {activeTab === 'evakuasi' && (
                      <motion.div
                        key="panel-evakuasi"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.16 }}
                      >
                        <EvacuationPanel
                          evacuation={evacuation}
                          selectedShelterId={selectedShelterId}
                          onSelectShelter={setSelectedShelterId}
                          loading={loadingDetail}
                        />
                      </motion.div>
                    )}

                    {activeTab === 'safety' && (
                      <motion.div
                        key="panel-safety"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.16 }}
                        className="space-y-5"
                      >
                        <SafetyChecklist />
                        <div className="border-t border-slate-700/70 pt-4">
                          <h3 className="text-xs font-semibold text-white mb-2.5">
                            Mitos vs Fakta Erupsi
                          </h3>
                          <MythFactDeck />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                )}
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
