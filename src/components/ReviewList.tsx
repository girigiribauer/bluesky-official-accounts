import Image from "next/image";
import Link from "next/link";
import { FIELD_ID_LABELS } from "src/constants/fields";
import { TabContentsHead } from "./TabContentsHead";
import { entryRows, requestRows, groupRows, type CategoryGroup, type FieldGroup } from "src/lib/reviewList";
import type { ReviewSubmission, RequestSubmission } from "src/types/moderation";
import styles from "./ReviewList.module.scss";

type Props = {
  entries: ReviewSubmission[];
  requests: RequestSubmission[];
  showField: boolean;
  getEntryHref: (submissionId: string) => string;
  getRequestHref: (submissionId: string) => string;
};

export function ReviewList({ entries, requests, showField, getEntryHref, getRequestHref }: Props) {
  if (entries.length === 0 && requests.length === 0) return null;

  return (
    <>
      <hr className={styles.separator} />
      {entries.length > 0 && (
        <Section title={`登録アカウントの申請一覧（${entries.length}件）`} fields={groupRows(entryRows(entries, getEntryHref))} showField={showField} />
      )}
      {requests.length > 0 && (
        <Section title={`来て欲しいアカウントの申請一覧（${requests.length}件）`} fields={groupRows(requestRows(requests, getRequestHref))} showField={showField} />
      )}
    </>
  );
}

function Section({ title, fields, showField }: { title: string; fields: FieldGroup[]; showField: boolean }) {
  return (
    <section className={styles.section}>
      <TabContentsHead>{title}</TabContentsHead>
      <div className={styles.fields}>
        {fields.map(({ fieldId, groups }) => (
          <div key={fieldId} className={styles.group}>
            {showField && (
              <p className={styles.field}>
                <Image src={`/images/fields/${fieldId}.svg`} alt="" width={16} height={16} className={styles.fieldIcon} />
                {FIELD_ID_LABELS[fieldId] ?? fieldId}
              </p>
            )}
            {groups.map((group) => (
              <Category key={group.label} group={group} />
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

function Category({ group }: { group: CategoryGroup }) {
  return (
    <div className={styles.group}>
      <p className={styles.category}>{group.label}</p>
      <ul className={styles.rows}>
        {group.rows.map((row) => (
          <li key={row.id}>
            <Link href={row.href} className={styles.row}>
              <span className={styles.main}>
                <span className={styles.markCell}>
                  <span className={styles.mark}>{row.mark}</span>
                </span>
                <span className={styles.name} title={row.name}>{row.name}</span>
              </span>
              <span className={styles.socials}>
                <span className={styles.accountCell}>
                  {row.twitterHandle && (
                    <span className={styles.account}>
                      <img className={styles.icon} src="/images/icon-x.svg" width={16} height={16} alt="X" />
                      <span className={styles.handle}>@{row.twitterHandle}</span>
                    </span>
                  )}
                </span>
                {row.blueskyHandle !== undefined && (
                  <span className={styles.accountCell}>
                    <span className={styles.account}>
                      <img className={styles.icon} src="/images/icon-bluesky.svg" width={16} height={16} alt="Bluesky" />
                      <span className={styles.handle}>@{row.blueskyHandle}</span>
                    </span>
                  </span>
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
