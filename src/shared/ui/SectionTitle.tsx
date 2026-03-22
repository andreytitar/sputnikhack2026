import type { ReactNode } from 'react';

type Props = {
  children: ReactNode;
  id?: string;
};

export function SectionTitle({ children, id }: Props) {
  return (
    <h2 className="section-title" id={id}>
      {children}
    </h2>
  );
}
