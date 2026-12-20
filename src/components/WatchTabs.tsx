'use client';

import { useId, useState, type ReactNode } from 'react';

type Tab = { id: string; label: string; content: ReactNode };

export default function WatchTabs({ tabs }: { tabs: Tab[] }) {
  const [active, setActive] = useState(tabs[0]?.id);
  const uid = useId();
  if (tabs.length === 0) return null;

  return (
    <div className="watch-tabs">
      <div role="tablist" aria-label="Title information">
        {tabs.map(tab => (
          <button key={tab.id} type="button" role="tab" id={`${uid}-${tab.id}`} aria-selected={active === tab.id}
            aria-controls={`${uid}-${tab.id}-panel`} onClick={() => setActive(tab.id)}>
            {tab.label}
          </button>
        ))}
      </div>
      {tabs.map(tab => (
        <div key={tab.id} role="tabpanel" id={`${uid}-${tab.id}-panel`} aria-labelledby={`${uid}-${tab.id}`} hidden={active !== tab.id}>
          {tab.content}
        </div>
      ))}
    </div>
  );
}
