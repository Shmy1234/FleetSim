import type { ReactNode } from "react";

export function PageHeader({ title, description, actions, simulated = false }: { title: string; description?: ReactNode; actions?: ReactNode; simulated?: boolean }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-3xl">
        <h1 className="font-display text-4xl font-semibold">{title}</h1>
        {description && <p className="mt-2 text-text-2">{description}</p>}
        {simulated && <p className="mt-2 text-sm text-text-2">Simulated data from seeded FleetSim engine runs.</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
