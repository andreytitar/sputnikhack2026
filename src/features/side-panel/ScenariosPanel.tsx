import { memo } from 'react';
import { SectionTitle } from '@/shared/ui/SectionTitle';
import { REGION_PRESETS, SCENARIO_META } from './useCaseScenarios';

type Props = {
  onNavigateToCatalog?: () => void;
};

export const ScenariosPanel = memo(function ScenariosPanel({ onNavigateToCatalog }: Props) {
  return (
    <div className="panel panel-scenarios" role="region" aria-labelledby="sec-scenarios-title">
      <SectionTitle id="sec-scenarios-title">Практические сценарии</SectionTitle>
      {SCENARIO_META.map((sc) => (
        <article key={sc.id} className="scenario-card">
          <h3 className="scenario-card-title">{sc.title}</h3>
          <p className="scenario-card-desc">{sc.summary}</p>
          <ol className="scenario-steps">
            {sc.steps.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
          <div className="scenario-actions">
            <button
              type="button"
              className="btn primary scenario-apply"
              onClick={() => {
                sc.apply();
                onNavigateToCatalog?.();
              }}
            >
              Настроить сценарий
            </button>
          </div>
          <div className="scenario-regions" role="group" aria-label="Центр интереса на карте">
            {REGION_PRESETS.map((r) => (
              <button
                key={r.id}
                type="button"
                className="scenario-region-chip"
                onClick={() => {
                  sc.apply({ lat: r.lat, lon: r.lon });
                  onNavigateToCatalog?.();
                }}
              >
                {r.label}
              </button>
            ))}
          </div>
        </article>
      ))}
    </div>
  );
});
