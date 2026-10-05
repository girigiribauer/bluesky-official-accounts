import styles from "./StatChip.module.scss";

type Props = {
  label: string;
  count: string | number;
  unit: string;
};

export function StatChip({ label, count, unit }: Props) {
  return (
    <span className={styles.chip}>
      <span className={styles.label}>{label}</span>
      <span className={styles.count}>{count}</span>
      <span className={styles.unit}>{unit}</span>
    </span>
  );
}
