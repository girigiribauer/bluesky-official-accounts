import styles from "./Avatar.module.scss";

type Props = { size?: 16 | 20; alt?: string };

export function Avatar({ size = 16, alt }: Props) {
  return (
    <span
      className={styles.avatar}
      data-size={size}
      title={alt}
      {...(alt ? { role: "img", "aria-label": alt } : { "aria-hidden": true })}
    >
      <i className="fa-solid fa-user" aria-hidden="true" />
    </span>
  );
}
