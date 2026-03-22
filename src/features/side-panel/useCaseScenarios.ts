import { CELESTRAK_CATALOGS_REMOTE } from '@/orbit/catalogs';
import { useAppStore, loadCatalogFromUrl } from '@/store/useAppStore';

export const REGION_PRESETS = [
  { id: 'msk', label: 'Москва', lat: 55.7558, lon: 37.6176 },
  { id: 'spb', label: 'Санкт-Петербург', lat: 59.9343, lon: 30.3351 },
  { id: 'nsk', label: 'Новосибирск', lat: 55.0084, lon: 82.9357 },
  { id: 'vvo', label: 'Владивосток', lat: 43.1155, lon: 131.8855 },
] as const;

function catalogUrlById(id: (typeof CELESTRAK_CATALOGS_REMOTE)[number]['id']): string {
  return CELESTRAK_CATALOGS_REMOTE.find((c) => c.id === id)?.url ?? '';
}

function baseAnalysisSetup(): void {
  const s = useAppStore.getState();
  s.setPlaying(false);
  s.setSearch('');
  s.setCountryFilter('all');
}

export function applyEoRegionScenario(region: { lat: number; lon: number } = REGION_PRESETS[0]): void {
  baseAnalysisSetup();
  const s = useAppStore.getState();
  const url = catalogUrlById('active');
  s.setCatalogUrl(url);
  s.setCapabilityFilter('remote_sensing');
  s.setOrbitRegimeFilter('LEO');
  s.setPick(region.lat, region.lon);
  s.setShowFootprint(true);
  s.setShowConstellationCoverage(false);
  s.setShowOrbits(true);
  s.setOrbitPathMode('ecef');
  loadCatalogFromUrl(url);
}

export function applyWeatherOpsScenario(region: { lat: number; lon: number } = REGION_PRESETS[0]): void {
  baseAnalysisSetup();
  const s = useAppStore.getState();
  const url = catalogUrlById('weather');
  s.setCatalogUrl(url);
  s.setCapabilityFilter('weather');
  s.setOrbitRegimeFilter('all');
  s.setPick(region.lat, region.lon);
  s.setShowFootprint(true);
  s.setShowConstellationCoverage(false);
  s.setShowOrbits(true);
  loadCatalogFromUrl(url);
}

export function applyCommCoverageScenario(region: { lat: number; lon: number } = REGION_PRESETS[0]): void {
  baseAnalysisSetup();
  const s = useAppStore.getState();
  const url = catalogUrlById('starlink');
  s.setCatalogUrl(url);
  s.setCapabilityFilter('communication');
  s.setOrbitRegimeFilter('LEO');
  s.setPick(region.lat, region.lon);
  s.setShowFootprint(false);
  s.setShowConstellationCoverage(true);
  s.setShowOrbits(false);
  loadCatalogFromUrl(url);
}

export const SCENARIO_META: {
  id: 'eo-region' | 'weather-ops' | 'comm-coverage';
  title: string;
  summary: string;
  steps: string[];
  apply: (region?: { lat: number; lon: number }) => void;
}[] = [
  {
    id: 'eo-region',
    title: 'Анализ пролётов ДЗЗ над регионом',
    summary:
      'Каталог «активные», фильтр «дистанционное зондирование», LEO — оценка ближайших проходов над выбранной точкой (Landsat, Sentinel и др. по имени в TLE). Точка задаёт центр интереса; полоса съёмки в модели не считается. Цвет точек на карте сценарий не переключает — режим раскраски в «Легенде».',
    steps: [
      'Нажмите «Настроить сценарий» или выберите город — TLE загрузится автоматически.',
      'В блоке «Спутники» нажмите «Все по фильтру», чтобы отметить видимые на карте.',
      'Откройте «Точка на Земле» — таблица пролётов обновится; при необходимости включите радиовидимость выбранного спутника (ТЗ п.1) на вкладке «Карта».',
      'Режим цвета точек при необходимости задайте на вкладке «Легенда».',
    ],
    apply: applyEoRegionScenario,
  },
  {
    id: 'weather-ops',
    title: 'Метеоспутники над регионом',
    summary:
      'Каталог метео, фильтр по назначению «Метео» — пролёты NOAA, Metop, Himawari и аналогов над точкой для задач планирования приёма или обучения. Раскраска точек остаётся выбранной в «Легенде».',
    steps: [
      'Нажмите «Настроить сценарий» или выберите город — TLE метео загрузится автоматически.',
      'Проверить пролёты внизу панели и при необходимости сдвинуть время симуляции.',
      'Режим цвета точек при необходимости задайте на вкладке «Легенда».',
    ],
    apply: applyWeatherOpsScenario,
  },
  {
    id: 'comm-coverage',
    title: 'Покрытие низкоорбитальной связи',
    summary:
      'Starlink, фильтр «связь», покрытие созвездия на карте (ТЗ п.2: упрощённый контур по мин. углу места, не луч) — наглядно, как активные спутники перекрывают точку в течение суток. Цвет точек сценарий не меняет — см. «Легенда».',
    steps: [
      'Нажмите «Настроить сценарий» или выберите город — TLE Starlink загрузится автоматически.',
      'Слой покрытия (ТЗ п.2) сценарий включает сам; при необходимости скорректируйте на вкладке «Карта».',
      'Режим цвета точек при необходимости задайте на вкладке «Легенда».',
    ],
    apply: applyCommCoverageScenario,
  },
];
