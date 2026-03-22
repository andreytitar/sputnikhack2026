import type { ReactNode } from 'react';

type Props = {
  id: string;
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
  className?: string;
  titleId?: string;
};

export function CollapsibleSection({ id, title, children, defaultOpen = false, className = '', titleId }: Props) {
  const tid = titleId ?? `${id}-title`;
  return (
    <details className={`collapsible-section ${className}`.trim()} id={id} defaultOpen={defaultOpen}>
      <summary className="collapsible-section-summary">
        <span className="collapsible-section-title" id={tid}>
          {title}
        </span>
      </summary>
      <div className="collapsible-section-body">{children}</div>
    </details>
  );
}
