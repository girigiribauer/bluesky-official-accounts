import styles from "./TabContentsHead.module.scss";

export function TabContentsHead({ children }: { children: React.ReactNode }) {
  return <h3 className={styles.head}>{children}</h3>;
}
