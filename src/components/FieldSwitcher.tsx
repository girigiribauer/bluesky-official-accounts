"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FIELD_ID_LABELS } from "src/constants/fields";
import styles from "./FieldSwitcher.module.scss";

type Props = {
  currentField?: string;
  fieldIds: string[];
  showAll: boolean;
};

export function FieldSwitcher({ currentField, fieldIds, showAll }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <div className={styles.fieldSelectorWrapper} ref={ref}>
      <button className={styles.fieldSelector} onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <span className={styles.fieldIcon} aria-hidden="true">
          <i className="fa-solid fa-flag" />
        </span>
        <span>{currentField ? `${FIELD_ID_LABELS[currentField] ?? currentField} チーム` : "すべての分野"}</span>
        <i className={["fa-solid", open ? "fa-chevron-up" : "fa-chevron-down"].join(" ")} />
      </button>
      {open && (
        <div className={styles.fieldMenu}>
          {fieldIds.map((id) => (
            <Link
              key={id}
              href={`/moderation_beta?field=${encodeURIComponent(id)}`}
              className={[styles.fieldMenuItem, currentField === id ? styles.fieldMenuItemActive : ""].join(" ")}
              onClick={() => setOpen(false)}
            >
              {FIELD_ID_LABELS[id] ?? id}
            </Link>
          ))}
          {showAll && (
            <>
              <div className={styles.fieldMenuSeparator} />
              <Link
                href="/moderation_beta"
                className={[styles.fieldMenuItem, !currentField ? styles.fieldMenuItemActive : ""].join(" ")}
                onClick={() => setOpen(false)}
              >
                すべての分野
              </Link>
            </>
          )}
          <div className={styles.fieldMenuSeparator} />
          <Link href="/moderation_beta/onboard" className={styles.fieldMenuItemAdd} onClick={() => setOpen(false)}>
            <i className="fa-solid fa-plus" aria-hidden="true" />
            分野を追加
          </Link>
        </div>
      )}
    </div>
  );
}
