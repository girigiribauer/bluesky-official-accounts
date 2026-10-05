"use client";

import { useState, useTransition } from "react";
import { REJECT_REASON_LABELS, type RejectReason } from "src/lib/schemas/moderation";
import type { Result } from "src/types/result";
import styles from "./RejectDialog.module.scss";

type Props = {
  reject: (input: { reason: string; note: string }) => Promise<Result>;
  onSuccess: () => void;
};

export function RejectDialog({ reject, onSuccess }: Props) {
  const [reason, setReason] = useState<RejectReason | "">("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = () => {
    startTransition(async () => {
      const result = await reject({ reason, note });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onSuccess();
    });
  };

  return (
    <div className={styles.dialog}>
      <h2 className={styles.title}>申請を却下する</h2>
      <fieldset className={styles.reasons}>
        <legend className={styles.legend}>却下の理由</legend>
        {(Object.keys(REJECT_REASON_LABELS) as RejectReason[]).map((key) => (
          <label key={key} className={styles.reason}>
            <input type="radio" name="reject-reason" value={key} checked={reason === key} onChange={() => setReason(key)} />
            {REJECT_REASON_LABELS[key]}
          </label>
        ))}
      </fieldset>
      <textarea
        className={styles.note}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder={reason === "other" ? "補足（必須）" : "補足（任意）"}
        rows={3}
        aria-label="補足"
      />
      {error && <p className={styles.error}>{error}</p>}
      <button type="button" className={styles.submit} onClick={handleSubmit} disabled={isPending || !reason}>
        {isPending ? "処理中..." : "却下する"}
      </button>
    </div>
  );
}
