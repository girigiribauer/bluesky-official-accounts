"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { diffRows, type DiffField, type DiffRowType, type DiffVariant } from "src/lib/reviewDiff";
import { TRANSITION_STATUS_LABELS, type TransitionStatus } from "src/models/TransitionStatus";
import type { Result } from "src/types/result";
import styles from "./ReviewDiffField.module.scss";

export type DiffEdit = {
  initial: string;
  options?: { value: string; label: string }[];
  save: (value: string) => Promise<Result>;
};

type Props = {
  field: DiffField;
  edit?: DiffEdit;
};

const GLYPHS: Record<DiffRowType, string> = { minus: "−", plus: "+", same: "・" };

function AccountIcon({ variant }: { variant: DiffVariant }) {
  if (variant !== "xAccount" && variant !== "blueskyAccount") return null;
  return (
    <span className={styles.accountIcon}>
      <img
        src={variant === "xAccount" ? "/images/icon-x.svg" : "/images/icon-bluesky.svg"}
        width={16}
        height={16}
        alt={variant === "xAccount" ? "X" : "Bluesky"}
      />
    </span>
  );
}

function Value({ variant, value }: { variant: DiffVariant; value: string | null }) {
  switch (variant) {
    case "xAccount":
    case "blueskyAccount":
      return (
        <>
          <AccountIcon variant={variant} />
          <span className={styles.value}>{value ?? ""}</span>
        </>
      );
    case "transition":
      return (
        <span className={styles.chipBox}>
          <span className={["status", styles.status].join(" ")} data-status={value ?? undefined}>
            {value ? TRANSITION_STATUS_LABELS[value as TransitionStatus] ?? value : ""}
          </span>
        </span>
      );
    case "classification":
      return (
        <span className={styles.chipBox}>
          <span className={styles.classificationChip}>{value ?? "未分類"}</span>
        </span>
      );
    default:
      return <span className={styles.value}>{value ?? ""}</span>;
  }
}

function Editor({
  field,
  options,
  value,
  onChange,
  onSave,
  onCancel,
}: {
  field: DiffField;
  options?: DiffEdit["options"];
  value: string;
  onChange: (value: string) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") onCancel();
    if (e.key === "Enter" && field.variant !== "multitext" && !e.nativeEvent.isComposing) onSave();
  };

  if (options) {
    const chipClass = field.variant === "transition" ? ["status", styles.status].join(" ") : styles.classificationChip;
    return (
      <span className={styles.chipBox}>
        <select
          className={[chipClass, styles.select].join(" ")}
          data-status={field.variant === "transition" ? value : undefined}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          autoFocus
          aria-label={field.label}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </span>
    );
  }

  if (field.variant === "multitext") {
    return (
      <textarea
        className={[styles.value, styles.input, styles.textarea].join(" ")}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        rows={3}
        autoFocus
        aria-label={field.label}
      />
    );
  }

  return (
    <>
      <AccountIcon variant={field.variant} />
      <input
        className={[styles.value, styles.input].join(" ")}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        autoFocus
        aria-label={field.label}
      />
    </>
  );
}

export function ReviewDiffField({ field, edit }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const rows = diffRows(field);

  const start = () => {
    setValue(edit?.initial ?? "");
    setError(null);
    setEditing(true);
  };

  const cancel = () => {
    setEditing(false);
    setError(null);
  };

  const save = () => {
    if (!edit) return;
    if (value === edit.initial) {
      cancel();
      return;
    }
    startTransition(async () => {
      const result = await edit.save(value);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setEditing(false);
      setError(null);
      router.refresh();
    });
  };

  return (
    <section className={styles.item}>
      <h4 className={styles.label}>{field.label}</h4>
      <div className={[styles.diff, styles[`${field.variant}Diff`]].join(" ")}>
        {rows.map((row, i) => (
          <div key={row.type} className={[styles.row, styles[row.type]].join(" ")}>
            <span className={styles.mark} aria-hidden="true">{GLYPHS[row.type]}</span>
            <span className={styles.tail}>
              {editing && i === rows.length - 1 ? (
                <Editor
                  field={field}
                  options={edit?.options}
                  value={value}
                  onChange={setValue}
                  onSave={save}
                  onCancel={cancel}
                />
              ) : (
                <Value variant={field.variant} value={row.value} />
              )}
            </span>
          </div>
        ))}
        {edit && (
          <button
            type="button"
            className={styles.edit}
            aria-label={editing ? `${field.label}を保存` : `${field.label}を編集`}
            onClick={editing ? save : start}
            disabled={isPending}
          >
            <i className={`fa-solid ${editing ? "fa-check" : "fa-pen"}`} aria-hidden="true" />
          </button>
        )}
      </div>
      {error && <p className={styles.error}>{error}</p>}
    </section>
  );
}
