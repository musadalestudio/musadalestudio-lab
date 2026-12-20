type Tab<T extends string> = { value: T; label: string };

type Props<T extends string> = {
  tabs: Tab<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  className?: string;
};

/**
 * The app's pill switch, drawn in ink. The chosen tab is a dark grey knob
 * with white text. Used for the lab tabs and inside the auth card.
 */
export function PillTabs<T extends string>({ tabs, value, onChange, label, className = '' }: Props<T>) {
  return (
    <div className={`pill-tabs ${className}`} role="tablist" aria-label={label}>
      {tabs.map((t) => {
        const active = t.value === value;
        return (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={active}
            className={`pill-tab${active ? ' active' : ''}`}
            onClick={() => onChange(t.value)}>
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
