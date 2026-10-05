import type { ReactNode } from "react";
import { Avatar } from "./Avatar";
import { StatChip } from "./StatChip";
import styles from "./TeamBlock.module.scss";

type Member = { id: string; name: string };

type Props = {
  title: ReactNode;
  streakDays: string | number;
  memberCount: string | number;
  maintainers: Member[];
  contributors: Member[];
};

export function TeamBlock({
  title,
  streakDays,
  memberCount,
  maintainers,
  contributors,
}: Props) {
  return (
    <section className={styles.block}>
      {title}

      <div className={styles.stats}>
        <StatChip label="連続活動" count={streakDays} unit="日" />
        <StatChip label="参加" count={memberCount} unit="名" />
      </div>

      <div className={styles.roles}>
        <div className={styles.roleRow}>
          <span className={styles.roleLabel}>メンテナー</span>
          <ul className={styles.avatars}>
            {maintainers.map((m) => (
              <li key={m.id}>
                <Avatar size={16} alt={m.name} />
              </li>
            ))}
          </ul>
        </div>
        <div className={styles.roleRow}>
          <span className={styles.roleLabel}>コントリビューター</span>
          <ul className={styles.avatars}>
            {contributors.map((m) => (
              <li key={m.id}>
                <Avatar size={16} alt={m.name} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
