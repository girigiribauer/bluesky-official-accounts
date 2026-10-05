import styles from "./ModerationTabs.module.scss";

type ModerationTab = {
  id: string;
  label: string;
  icon: string;
  active: boolean;
};

type Props = {
  tabs: ModerationTab[];
  onSelect: (id: string) => void;
};

export function ModerationTabs({ tabs, onSelect }: Props) {
  return (
    <div className={styles.tabs} role="tablist">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={tab.active}
          className={[styles.tab, tab.active ? styles.tabActive : styles.tabInactive].join(" ")}
          onClick={() => onSelect(tab.id)}
        >
          <i className={["fa-solid", tab.icon, styles.tabIcon].join(" ")} aria-hidden="true" />
          <span className={styles.tabLabel}>{tab.label}</span>
        </button>
      ))}
    </div>
  );
}
