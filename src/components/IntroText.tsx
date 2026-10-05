"use client";

import { useState } from "react";
import styles from "./IntroText.module.scss";

type Props = {
  fieldLabel?: string;
  criteria?: string;
};

const NOTICE =
  "モデレーションは、あなた自身の好き嫌いや主義主張から切り離して行ってください。自分と考えが真逆のアカウントであっても、同じ基準で公平・公正に扱うことを心がけてください。あなたの知らないアカウントであっても、きっと誰かの公式アカウントです。";

export function IntroText({ fieldLabel, criteria }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <div className={styles.intro}>
      <p className={styles.introText}>{NOTICE}</p>
      {fieldLabel && (
        <button
          type="button"
          className={styles.criteria}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <span className={styles.criteriaLabel}>{fieldLabel} 分野の判断基準</span>
          <span className={styles.criteriaKnob}>
            <i className={`fa-solid ${open ? "fa-angle-up" : "fa-angle-down"}`} aria-hidden="true" />
          </span>
        </button>
      )}
      {fieldLabel && open && criteria && <p className={styles.criteriaBody}>{criteria}</p>}
    </div>
  );
}
