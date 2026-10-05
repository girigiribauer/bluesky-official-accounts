"use client";

import { useState } from "react";
import { activityUsers, filterActivities } from "src/lib/activityFilters";
import { activityDetails, activityKindLabel, activitySentence, activitySubject } from "src/lib/activityFormat";
import { formatDateTime } from "src/lib/formatDateTime";
import type { Activity } from "src/types/moderation";
import styles from "./ActivityList.module.scss";

type Props = {
  activities: Activity[];
};

const NOTICE =
  "基本的に参加してくださった方を信頼するシステムになっていますが、まれにそうでない方が参加して荒らし行為をされていく可能性もゼロではありません。ログにすべての履歴が残るようになっていますので、もし問題のある履歴を見つけたら、報告を上げてください。";

export function ActivityList({ activities }: Props) {
  const [text, setText] = useState("");
  const [user, setUser] = useState("");
  const [openIds, setOpenIds] = useState<Set<string>>(new Set());

  const users = activityUsers(activities);

  const visible = filterActivities(activities, { text, user });

  const toggle = (id: string) =>
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className={styles.activity}>
      <p className={styles.notice}>{NOTICE}</p>
      <div className={styles.viewer}>
        <div className={styles.filters}>
          <label className={styles.filter}>
            <span className={styles.filterLabel}>文字列でフィルター:</span>
            <input className={styles.textInput} value={text} onChange={(e) => setText(e.target.value)} />
          </label>
          <hr className={styles.separator} />
          <label className={styles.filter}>
            <span className={styles.filterLabel}>ユーザー名でフィルター:</span>
            <span className={styles.selectBox}>
              <select className={styles.select} value={user} onChange={(e) => setUser(e.target.value)}>
                <option value="">-</option>
                {users.map(({ handle, name }) => (
                  <option key={handle} value={handle}>
                    {name}（@{handle}）
                  </option>
                ))}
              </select>
              <i className={["fa-solid fa-angle-down", styles.selectArrow].join(" ")} aria-hidden="true" />
            </span>
          </label>
          <hr className={styles.separator} />
          <div className={styles.clearRow}>
            <button
              type="button"
              className={styles.clear}
              onClick={() => {
                setText("");
                setUser("");
              }}
            >
              条件をクリア
            </button>
          </div>
        </div>
        {visible.length === 0 ? (
          <p className={styles.empty}>
            {activities.length === 0 ? "操作の記録はまだありません" : "条件に合う記録はありません"}
          </p>
        ) : (
          <ul className={styles.list}>
            {visible.map((a) => {
              const open = openIds.has(a.id);
              return (
                <li key={a.id} className={[styles.item, open ? styles.itemOpen : ""].join(" ")}>
                  <div className={styles.content}>
                    <p className={styles.head}>
                      [{formatDateTime(a.created_at)}][{activityKindLabel(a)}]
                    </p>
                    <button
                      type="button"
                      className={styles.outline}
                      aria-expanded={open}
                      onClick={() => toggle(a.id)}
                    >
                      <span>
                        <strong>@{a.moderators?.handle ?? "不明"}</strong> さんが{" "}
                        <strong>{activitySubject(a)}</strong> {activitySentence(a)}
                      </span>
                      <span className={[styles.arrow, open ? styles.arrowUp : ""].join(" ")} aria-hidden="true" />
                    </button>
                    {open && (
                      <p className={styles.details}>{activityDetails(a).join("\n")}</p>
                    )}
                  </div>
                  <button type="button" className={styles.report}>
                    報告
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
