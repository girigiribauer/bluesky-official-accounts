import { Avatar } from "./Avatar";
import { StatChip } from "./StatChip";
import styles from "./UserBlock.module.scss";

type Props = {
  name: string;
  handle: string;
  joinDate: string;
  role: string;
  reviewCount: string | number;
  streakDays: string | number;
  postCount: string | number;
  patrolCount: string | number;
};

export function UserBlock({
  name,
  handle,
  joinDate,
  role,
  reviewCount,
  streakDays,
  postCount,
  patrolCount,
}: Props) {
  return (
    <section className={styles.block}>
      <div className={styles.profileRow}>
        <Avatar size={20} />
        <div className={styles.profile}>
          <div className={styles.user}>
            <span className={styles.name}>{name}</span>
            <span className={styles.handle}>{handle}</span>
          </div>
          <div className={styles.border} />
          <div className={styles.dateAndPosition}>
            <span className={styles.meta}>参加日: {joinDate}</span>
            <span className={styles.meta}>{role}</span>
          </div>
        </div>
      </div>

      <div className={styles.stats}>
        <StatChip label="レビュー" count={reviewCount} unit="回" />
        <StatChip label="連続活動" count={streakDays} unit="日" />
        <StatChip label="投稿" count={postCount} unit="回" />
        <StatChip label="見回り" count={patrolCount} unit="回" />
      </div>
    </section>
  );
}
