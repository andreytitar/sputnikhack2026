import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { flushSync } from 'react-dom';
import { VirtualSatelliteList } from './VirtualSatelliteList';
import {
  CAPABILITY_LABELS,
  capabilityFromName,
  parseNoradCapabilityJson,
  type CapabilityCategory,
} from '../../orbit/capabilityHeuristics';
import { CELESTRAK_CATALOG_GROUPS, CELESTRAK_CATALOGS, CELESTRAK_CATALOGS_LOCAL, SPACETRACK_PROXY_CATALOGS } from '../../orbit/catalogs';
import { ORBIT_REGIME_LABELS, orbitRegimeFromTle, type OrbitRegime } from '../../orbit/orbitRegime';
import { parseTleCatalog } from '../../orbit/tle';
import { sanitizeTleCatalog } from '../../orbit/tleSanitize';
import {
  getCountryFilterOptions,
  getCountryForTle,
  getSatInfo,
  launchYearFromLine1,
  matchesCountryFilter,
} from '../../orbit/satInfo';
import type { SatelliteListSortMode } from '../../store/useAppStore';
import type { TleEntry } from '../../orbit/types';
import { useAppStore, loadCatalogFromUrl } from '../../store/useAppStore';
import { GroupCompare } from '@/features/overlays/GroupCompare';
import { Legend } from '@/features/overlays/Legend';
import { SectionTitle } from '@/shared/ui/SectionTitle';
import { useDesktopSidePanels } from '../../hooks/useDesktopSidePanels';
import { EarthPointPassesPanel } from './EarthPointPassesPanel';
import { MapDisplaySection } from './MapDisplaySection';
import { PanelResizeHandle } from './PanelResizeHandle';
import { ScenariosPanel } from './ScenariosPanel';

export type SidePanelTabId = 'catalog' | 'list' | 'map' | 'scenarios' | 'legend' | 'compare';

const SIDE_TABS: { id: SidePanelTabId; label: string }[] = [
  { id: 'catalog', label: 'Каталог' },
  { id: 'list', label: 'Список' },
  { id: 'map', label: 'Карта' },
  { id: 'scenarios', label: 'Сценарии' },
  { id: 'legend', label: 'Легенда' },
  { id: 'compare', label: 'Сравнение' },
];

export function SidePanel() {
  const catalogUrl = useAppStore((s) => s.catalogUrl);
  const setCatalogUrl = useAppStore((s) => s.setCatalogUrl);
  const tleList = useAppStore((s) => s.tleList);
  const setTleList = useAppStore((s) => s.setTleList);
  const effectiveActiveIds = useAppStore((s) => s.effectiveActiveIds);
  const toggleId = useAppStore((s) => s.toggleId);
  const selectAllVisible = useAppStore((s) => s.selectAllVisible);
  const clearSelection = useAppStore((s) => s.clearSelection);
  const search = useAppStore((s) => s.search);
  const setSearch = useAppStore((s) => s.setSearch);
  const orbitRegimeFilter = useAppStore((s) => s.orbitRegimeFilter);
  const setOrbitRegimeFilter = useAppStore((s) => s.setOrbitRegimeFilter);
  const capabilityFilter = useAppStore((s) => s.capabilityFilter);
  const setCapabilityFilter = useAppStore((s) => s.setCapabilityFilter);
  const noradCapabilityOverrides = useAppStore((s) => s.noradCapabilityOverrides);
  const setNoradCapabilityOverrides = useAppStore((s) => s.setNoradCapabilityOverrides);
  const loading = useAppStore((s) => s.loading);
  const loadError = useAppStore((s) => s.loadError);
  const setLoadState = useAppStore((s) => s.setLoadState);
  const countryFilter = useAppStore((s) => s.countryFilter);
  const setCountryFilter = useAppStore((s) => s.setCountryFilter);
  const setSelectedSatId = useAppStore((s) => s.setSelectedSatId);
  const simTimeMs = useAppStore((s) => s.simTimeMs);
  const listSortMode = useAppStore((s) => s.listSortMode);
  const setListSortMode = useAppStore((s) => s.setListSortMode);
  const altFilterMinKm = useAppStore((s) => s.altFilterMinKm);
  const altFilterMaxKm = useAppStore((s) => s.altFilterMaxKm);
  const setAltFilterMinKm = useAppStore((s) => s.setAltFilterMinKm);
  const setAltFilterMaxKm = useAppStore((s) => s.setAltFilterMaxKm);
  const launchYearMin = useAppStore((s) => s.launchYearMin);
  const launchYearMax = useAppStore((s) => s.launchYearMax);
  const setLaunchYearMin = useAppStore((s) => s.setLaunchYearMin);
  const setLaunchYearMax = useAppStore((s) => s.setLaunchYearMax);

  const tleFileInputRef = useRef<HTMLInputElement>(null);
  const catalogUrlInputRef = useRef<HTMLInputElement>(null);

  const [catalogPickerCustom, setCatalogPickerCustom] = useState(false);
  const [sideTab, setSideTab] = useState<SidePanelTabId>('catalog');
  const [sidePanelOpen, setSidePanelOpen] = useState(true);
  const [launchYearMinDraft, setLaunchYearMinDraft] = useState('');
  const [launchYearMaxDraft, setLaunchYearMaxDraft] = useState('');
  const sideDockToggleRef = useRef<HTMLButtonElement>(null);
  const focusLeftCatalogNonce = useAppStore((s) => s.focusLeftCatalogNonce);
  const requestFocusLeftCatalog = useAppStore((s) => s.requestFocusLeftCatalog);
  const leftPanelWidthPx = useAppStore((s) => s.leftPanelWidthPx);
  const desktopSidePanels = useDesktopSidePanels();

  useEffect(() => {
    if (sidePanelOpen) return;
    const root = document.getElementById('side-panel-root');
    const ae = document.activeElement;
    if (root && ae instanceof Node && root.contains(ae)) {
      sideDockToggleRef.current?.focus();
    }
  }, [sidePanelOpen]);

  useEffect(() => {
    setLaunchYearMinDraft(launchYearMin == null ? '' : String(launchYearMin));
  }, [launchYearMin]);

  useEffect(() => {
    setLaunchYearMaxDraft(launchYearMax == null ? '' : String(launchYearMax));
  }, [launchYearMax]);

  const commitLaunchYearMinDraft = useCallback(() => {
    const t = launchYearMinDraft.trim();
    if (t === '') {
      setLaunchYearMin(null);
      return;
    }
    if (!/^\d+$/.test(t)) {
      setLaunchYearMinDraft(launchYearMin == null ? '' : String(launchYearMin));
      return;
    }
    const n = parseInt(t, 10);
    if (!Number.isFinite(n) || n < 1 || n > 9999) {
      setLaunchYearMinDraft(launchYearMin == null ? '' : String(launchYearMin));
      return;
    }
    setLaunchYearMin(n);
  }, [launchYearMinDraft, launchYearMin, setLaunchYearMin]);

  const commitLaunchYearMaxDraft = useCallback(() => {
    const t = launchYearMaxDraft.trim();
    if (t === '') {
      setLaunchYearMax(null);
      return;
    }
    if (!/^\d+$/.test(t)) {
      setLaunchYearMaxDraft(launchYearMax == null ? '' : String(launchYearMax));
      return;
    }
    const n = parseInt(t, 10);
    if (!Number.isFinite(n) || n < 1 || n > 9999) {
      setLaunchYearMaxDraft(launchYearMax == null ? '' : String(launchYearMax));
      return;
    }
    setLaunchYearMax(n);
  }, [launchYearMaxDraft, launchYearMax, setLaunchYearMax]);

  useEffect(() => {
    if (focusLeftCatalogNonce === 0) return;
    flushSync(() => {
      setSideTab('catalog');
    });
    requestAnimationFrame(() => {
      document.getElementById('sec-catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, [focusLeftCatalogNonce]);

  const catalogPresetMatch = useMemo(
    () => CELESTRAK_CATALOGS.find((c) => c.url === catalogUrl),
    [catalogUrl],
  );

  useEffect(() => {
    if (CELESTRAK_CATALOGS.some((c) => c.url === catalogUrl)) {
      setCatalogPickerCustom(false);
    }
  }, [catalogUrl]);

  const catalogSelectValue = catalogPickerCustom ? 'custom' : (catalogPresetMatch?.id ?? 'custom');

  useEffect(() => {
    let cancelled = false;
    fetch('/tle/norad-capabilities.json')
      .then((r) => (r.ok ? r.json() : {}))
      .then((raw) => {
        if (cancelled) return;
        setNoradCapabilityOverrides(parseNoradCapabilityJson(raw));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [setNoradCapabilityOverrides]);

  const countryFilterOptions = useMemo(() => getCountryFilterOptions(tleList), [tleList]);

  useEffect(() => {
    if (countryFilter === 'all') return;
    if (!countryFilterOptions.includes(countryFilter)) {
      setCountryFilter('all');
    }
  }, [countryFilter, countryFilterOptions, setCountryFilter]);

  const tleMeta = useMemo(() => {
    const m = new Map<
      number,
      {
        avgAltKm: number;
        launchYear: number | null;
        country: string;
        capability: CapabilityCategory;
      }
    >();
    for (const t of tleList) {
      const info = getSatInfo(t.noradId, t.name, t.line1, t.line2);
      m.set(t.noradId, {
        avgAltKm: info.avgAltKm,
        launchYear: launchYearFromLine1(t.line1),
        country: getCountryForTle(t.line1, t.name),
        capability: capabilityFromName(t.name, t.noradId, noradCapabilityOverrides),
      });
    }
    return m;
  }, [tleList, noradCapabilityOverrides]);

  const passesFilters = useCallback(
    (t: TleEntry, q: string): boolean => {
      if (orbitRegimeFilter !== 'all' && orbitRegimeFromTle(t.line1, t.line2) !== orbitRegimeFilter) {
        return false;
      }
      if (capabilityFilter !== 'all' && tleMeta.get(t.noradId)?.capability !== capabilityFilter) {
        return false;
      }
      if (countryFilter !== 'all' && !matchesCountryFilter(t.name, t.line1, countryFilter)) {
        return false;
      }
      const meta = tleMeta.get(t.noradId);
      const alt = meta?.avgAltKm ?? 0;
      if (altFilterMinKm != null && alt < altFilterMinKm) return false;
      if (altFilterMaxKm != null && alt > altFilterMaxKm) return false;
      const y = meta?.launchYear ?? null;
      if (launchYearMin != null && (y == null || y < launchYearMin)) return false;
      if (launchYearMax != null && (y == null || y > launchYearMax)) return false;
      if (q) {
        const hit = t.name.toLowerCase().includes(q) || String(t.noradId).includes(q);
        if (!hit) return false;
      }
      return true;
    },
    [
      orbitRegimeFilter,
      capabilityFilter,
      countryFilter,
      tleMeta,
      altFilterMinKm,
      altFilterMaxKm,
      launchYearMin,
      launchYearMax,
    ],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const out: TleEntry[] = [];
    for (const t of tleList) {
      if (!passesFilters(t, q)) continue;
      out.push(t);
    }
    return out;
  }, [tleList, search, passesFilters]);

  const sortedFiltered = useMemo(() => {
    const arr = [...filtered];
    const meta = tleMeta;
    const cmp = (a: TleEntry, b: TleEntry): number => {
      const ma = meta.get(a.noradId);
      const mb = meta.get(b.noradId);
      switch (listSortMode) {
        case 'catalog':
          return 0;
        case 'name':
          return a.name.localeCompare(b.name, 'ru');
        case 'norad':
          return a.noradId - b.noradId;
        case 'country':
          return (ma?.country ?? '').localeCompare(mb?.country ?? '', 'ru');
        case 'launchYear': {
          const ya = ma?.launchYear ?? -1;
          const yb = mb?.launchYear ?? -1;
          if (ya !== yb) return ya - yb;
          return a.noradId - b.noradId;
        }
        case 'altKm': {
          const aa = ma?.avgAltKm ?? 0;
          const ab = mb?.avgAltKm ?? 0;
          if (aa !== ab) return aa - ab;
          return a.noradId - b.noradId;
        }
        default:
          return 0;
      }
    };
    arr.sort(cmp);
    return arr;
  }, [filtered, listSortMode, tleMeta]);

  const filteredNoradIds = useMemo(() => sortedFiltered.map((t) => t.noradId), [sortedFiltered]);

  const catalogMapNoradIds = useMemo(() => tleList.map((t) => t.noradId), [tleList]);

  const hasActiveListFilters = useMemo(
    () =>
      orbitRegimeFilter !== 'all' ||
      capabilityFilter !== 'all' ||
      countryFilter !== 'all' ||
      search.trim() !== '' ||
      listSortMode !== 'catalog' ||
      altFilterMinKm != null ||
      altFilterMaxKm != null ||
      launchYearMin != null ||
      launchYearMax != null,
    [
      orbitRegimeFilter,
      capabilityFilter,
      countryFilter,
      search,
      listSortMode,
      altFilterMinKm,
      altFilterMaxKm,
      launchYearMin,
      launchYearMax,
    ],
  );

  const clearListFilters = useCallback(() => {
    setOrbitRegimeFilter('all');
    setCapabilityFilter('all');
    setCountryFilter('all');
    setSearch('');
    setListSortMode('catalog');
    setAltFilterMinKm(null);
    setAltFilterMaxKm(null);
    setLaunchYearMin(null);
    setLaunchYearMax(null);
  }, [
    setOrbitRegimeFilter,
    setCapabilityFilter,
    setCountryFilter,
    setSearch,
    setListSortMode,
    setAltFilterMinKm,
    setAltFilterMaxKm,
    setLaunchYearMin,
    setLaunchYearMax,
  ]);

  const onLocalTleFile = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const text = String(reader.result ?? '');
        const parsed = parseTleCatalog(text);
        const all = sanitizeTleCatalog(parsed);
        if (all.length === 0) {
          setLoadState(false, 'Не удалось разобрать локальный TLE (пустой или неподдерживаемый формат).');
          return;
        }
        setTleList(all);
        selectAllVisible(all.map((x) => x.noradId));
        setLoadState(false, null);
      };
      reader.onerror = () => setLoadState(false, 'Ошибка чтения файла TLE.');
      reader.readAsText(file, 'UTF-8');
    },
    [selectAllVisible, setLoadState, setTleList],
  );

  function loadCatalog() {
    loadCatalogFromUrl();
  }

  const catalogPanel = (
    <section className="panel" aria-labelledby="sec-catalog">
      <SectionTitle id="sec-catalog">Каталог CelesTrak</SectionTitle>
      <select
        className="select"
        aria-label="Источник каталога TLE"
        value={catalogSelectValue}
        onChange={(e) => {
          const id = e.target.value;
          if (id === 'custom') {
            setCatalogPickerCustom(true);
            queueMicrotask(() => catalogUrlInputRef.current?.focus());
            return;
          }
          const c = CELESTRAK_CATALOGS.find((x) => x.id === id);
          if (c) {
            setCatalogPickerCustom(false);
            setCatalogUrl(c.url);
          }
        }}
      >
        <optgroup label="Локальные файлы">
          {CELESTRAK_CATALOGS_LOCAL.map((c) => (
            <option key={c.id} value={c.id}>{c.label}</option>
          ))}
        </optgroup>
        <optgroup label="Space-Track (dev-прокси)">
          {SPACETRACK_PROXY_CATALOGS.map((c) => (
            <option key={c.id} value={c.id}>{c.label}</option>
          ))}
        </optgroup>
        {CELESTRAK_CATALOG_GROUPS.map((grp) => (
          <optgroup key={grp.label} label={grp.label}>
            {grp.ids.map((id) => {
              const c = CELESTRAK_CATALOGS.find((x) => x.id === id);
              return c ? <option key={c.id} value={c.id}>{c.label}</option> : null;
            })}
          </optgroup>
        ))}
        <option value="custom">— Свой URL —</option>
      </select>
      <input
        ref={catalogUrlInputRef}
        className="input"
        type="url"
        value={catalogUrl}
        onChange={(e) => setCatalogUrl(e.target.value)}
        placeholder="https://celestrak.org/..."
        aria-label="URL каталога TLE"
      />
      <div className="btn-row">
        <button type="button" className="btn primary" disabled={loading} onClick={loadCatalog}>
          {loading ? 'Загрузка…' : 'Загрузить TLE'}
        </button>
        <input
          ref={tleFileInputRef}
          type="file"
          accept=".txt,.tle,text/plain"
          className="visually-hidden"
          aria-hidden
          onChange={onLocalTleFile}
        />
        <button
          type="button"
          className="btn"
          disabled={loading}
          onClick={() => tleFileInputRef.current?.click()}
        >
          TLE с диска
        </button>
      </div>
      {loadError && <p className="err">{loadError}</p>}
    </section>
  );

  const filtersBlock = (
    <>
      <h3 className="panel-subsection-title">Фильтры списка</h3>
      <div className="btn-row" style={{ marginTop: '0.25rem', marginBottom: '0.35rem' }}>
        <button
          type="button"
          className="btn"
          disabled={!hasActiveListFilters}
          onClick={clearListFilters}
          title="Сбросить режим орбиты, назначение, страну, поиск, сортировку и диапазон высоты (как после загрузки по умолчанию)"
        >
          Сбросить фильтры
        </button>
      </div>
      <label className="field-label">Режим орбиты (из TLE)</label>
      <select
        className="select"
        value={orbitRegimeFilter}
        onChange={(e) => setOrbitRegimeFilter(e.target.value as typeof orbitRegimeFilter)}
      >
        <option value="all">Все</option>
        {(Object.keys(ORBIT_REGIME_LABELS) as OrbitRegime[]).map((r) => (
          <option key={r} value={r}>
            {ORBIT_REGIME_LABELS[r]}
          </option>
        ))}
      </select>
      <label className="field-label">Назначение (эвристика по имени + JSON)</label>
      <select
        className="select"
        value={capabilityFilter}
        onChange={(e) => setCapabilityFilter(e.target.value as typeof capabilityFilter)}
      >
        <option value="all">Все</option>
        {(Object.keys(CAPABILITY_LABELS) as CapabilityCategory[]).map((c) => (
          <option key={c} value={c}>
            {CAPABILITY_LABELS[c]}
          </option>
        ))}
      </select>
      <label className="field-label">Страна/оператор</label>
      <select
        className="select"
        value={countryFilter}
        onChange={(e) => setCountryFilter(e.target.value)}
        disabled={countryFilterOptions.length === 0}
      >
        <option value="all">
          {countryFilterOptions.length === 0 ? 'Загрузите TLE' : 'Все'}
        </option>
        {countryFilterOptions.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>
      <input
        className="input"
        type="search"
        placeholder="Поиск по имени или NORAD…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <label className="field-label">Сортировка списка</label>
      <select
        className="select"
        value={listSortMode}
        onChange={(e) => setListSortMode(e.target.value as SatelliteListSortMode)}
      >
        <option value="catalog">Как в каталоге</option>
        <option value="name">По имени</option>
        <option value="norad">По NORAD</option>
        <option value="country">По стране/оператору</option>
        <option value="launchYear">По году запуска (из TLE)</option>
        <option value="altKm">По высоте орбиты (средн.)</option>
      </select>
      <label className="field-label">Год запуска (из TLE, международный дизигнатор)</label>
      <div className="btn-row" style={{ flexWrap: 'wrap', gap: '0.35rem' }}>
        <input
          className="input"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder="не раньше"
          aria-label="Минимальный год запуска"
          value={launchYearMinDraft}
          onChange={(e) => {
            const x = e.target.value;
            if (x === '') {
              setLaunchYearMinDraft('');
              setLaunchYearMin(null);
              return;
            }
            if (/^\d{0,4}$/.test(x)) setLaunchYearMinDraft(x);
          }}
          onBlur={commitLaunchYearMinDraft}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              (e.target as HTMLInputElement).blur();
            }
          }}
          style={{ minWidth: '5.5rem' }}
        />
        <span className="field-label" style={{ margin: 0 }}>
          —
        </span>
        <input
          className="input"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder="не позже"
          aria-label="Максимальный год запуска"
          value={launchYearMaxDraft}
          onChange={(e) => {
            const x = e.target.value;
            if (x === '') {
              setLaunchYearMaxDraft('');
              setLaunchYearMax(null);
              return;
            }
            if (/^\d{0,4}$/.test(x)) setLaunchYearMaxDraft(x);
          }}
          onBlur={commitLaunchYearMaxDraft}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              (e.target as HTMLInputElement).blur();
            }
          }}
          style={{ minWidth: '5.5rem' }}
        />
      </div>
      <p className="field-hint" style={{ marginTop: '-0.25rem' }}>
        Вводите год целиком (до 4 цифр); фильтр применяется при уходе из поля или по Enter. Пусто — без
        ограничения. Без года в TLE — скрывается, если задан любой предел.
      </p>
      <label className="field-label">Высота орбиты (км), средняя по TLE</label>
      <div className="btn-row" style={{ flexWrap: 'wrap', gap: '0.35rem' }}>
        <input
          className="input"
          type="number"
          placeholder="от"
          aria-label="Минимальная высота км"
          value={altFilterMinKm ?? ''}
          onChange={(e) => {
            const v = e.target.value;
            setAltFilterMinKm(v === '' ? null : Number(v));
          }}
          style={{ minWidth: '5rem' }}
        />
        <span className="field-label" style={{ margin: 0 }}>
          —
        </span>
        <input
          className="input"
          type="number"
          placeholder="до"
          aria-label="Максимальная высота км"
          value={altFilterMaxKm ?? ''}
          onChange={(e) => {
            const v = e.target.value;
            setAltFilterMaxKm(v === '' ? null : Number(v));
          }}
          style={{ minWidth: '5rem' }}
        />
      </div>
      <h3 className="panel-subsection-title">Активные точки на карте</h3>
      <label className="field-label">Кто рисуется на 2D/3D карте</label>
      <div className="btn-row">
        <button
          type="button"
          className="btn primary"
          disabled={filteredNoradIds.length === 0}
          onClick={() => selectAllVisible(filteredNoradIds)}
          title="Все NORAD, подходящие под фильтры и поиск (столько же, сколько строк в списке ниже)"
        >
          Все по фильтру на карте
        </button>
        <button
          type="button"
          className="btn"
          disabled={tleList.length === 0}
          onClick={() => selectAllVisible(catalogMapNoradIds)}
          title="Игнорировать фильтры: каждая запись из загруженного файла TLE"
        >
          Весь каталог TLE на карте
        </button>
        <button type="button" className="btn" onClick={clearSelection} title="Убрать все точки с карты">
          Снять с карты
        </button>
      </div>
    </>
  );

  return (
    <div className={`side-dock${sidePanelOpen ? '' : ' side-dock--collapsed'}`}>
      <aside
        id="side-panel-root"
        className="side"
        aria-hidden={!sidePanelOpen}
        style={
          sidePanelOpen && desktopSidePanels
            ? { width: `${leftPanelWidthPx}px`, maxWidth: 'none' }
            : undefined
        }
      >
      <header className="side-brand">
        <p className="side-brand__eyebrow">Низкая орбита · мониторинг</p>
        <h1 className="side-brand__title">Orbit Monitor</h1>
        <p className="side-brand__meta">TLE · SGP4 · Cesium · worker</p>
      </header>

      <div className="side-tabs-wrap">
        <div className="side-tabs" role="tablist" aria-label="Разделы: каталог, список, карта, сценарии, легенда, сравнение">
          {SIDE_TABS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              role="tab"
              id={`side-tab-${id}`}
              aria-selected={sideTab === id}
              aria-controls={`side-panel-${id}`}
              tabIndex={sideTab === id ? 0 : -1}
              className="side-tab"
              onClick={() => setSideTab(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="side-tabpanels">
        <div
          id="side-panel-catalog"
          role="tabpanel"
          aria-labelledby="side-tab-catalog"
          hidden={sideTab !== 'catalog'}
          className="side-tabpanel"
        >
          {catalogPanel}
        </div>

        <div
          id="side-panel-list"
          role="tabpanel"
          aria-labelledby="side-tab-list"
          hidden={sideTab !== 'list'}
          className="side-tabpanel"
        >
          <section className="panel" aria-labelledby="sec-list-heading">
            <SectionTitle id="sec-list-heading">Фильтры и выбор на карте</SectionTitle>
            {filtersBlock}
          </section>
          <section className="panel" aria-labelledby="sec-sats">
            <SectionTitle id="sec-sats">Спутники ({sortedFiltered.length})</SectionTitle>
            <p className="field-hint" style={{ marginTop: '-0.2rem', marginBottom: '0.4rem' }}>
              Выбор в каталоге сохраняется при смене даты: на карте только уже запущенные к моменту симуляции (год из COSPAR
              в TLE). Сдвиньте время вперёд — они снова появятся на карте без повторного включения. Пока «ещё не
              запущен» — чекбокс неактивен.
            </p>
            <div className="list list-virtual">
              <VirtualSatelliteList
                items={sortedFiltered}
                heightPx={400}
                mapActiveIds={effectiveActiveIds}
                simTimeMs={simTimeMs}
                toggleId={toggleId}
                setSelectedSatId={setSelectedSatId}
              />
            </div>
          </section>
        </div>

        <div
          id="side-panel-map"
          role="tabpanel"
          aria-labelledby="side-tab-map"
          hidden={sideTab !== 'map'}
          className="side-tabpanel"
        >
          <MapDisplaySection />
        </div>

        <div
          id="side-panel-scenarios"
          role="tabpanel"
          aria-labelledby="side-tab-scenarios"
          hidden={sideTab !== 'scenarios'}
          className="side-tabpanel"
        >
          <ScenariosPanel onNavigateToCatalog={requestFocusLeftCatalog} />
          <EarthPointPassesPanel />
        </div>

        <div
          id="side-panel-legend"
          role="tabpanel"
          aria-labelledby="side-tab-legend"
          hidden={sideTab !== 'legend'}
          className="side-tabpanel side-tabpanel--embed-overlays"
        >
          <Legend />
        </div>

        <div
          id="side-panel-compare"
          role="tabpanel"
          aria-labelledby="side-tab-compare"
          hidden={sideTab !== 'compare'}
          className="side-tabpanel side-tabpanel--embed-overlays"
        >
          <GroupCompare />
        </div>
      </div>
      {sidePanelOpen && desktopSidePanels ? (
        <PanelResizeHandle className="panel-resize-handle--embedded" />
      ) : null}
      </aside>
      <button
        ref={sideDockToggleRef}
        type="button"
        className="side-dock-toggle"
        aria-expanded={sidePanelOpen}
        aria-controls="side-panel-root"
        title={sidePanelOpen ? 'Свернуть панель' : 'Развернуть панель'}
        aria-label={sidePanelOpen ? 'Свернуть боковую панель' : 'Развернуть боковую панель'}
        onClick={() => setSidePanelOpen((v) => !v)}
      >
        {sidePanelOpen ? '‹' : '›'}
      </button>
    </div>
  );
}
