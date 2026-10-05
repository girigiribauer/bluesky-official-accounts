"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  approveEntrySubmission,
  approveRequestSubmission,
  rejectEntrySubmission,
  rejectRequestSubmission,
  setSubmissionClassification,
  updateSubmissionBlueskyHandle,
  updateSubmissionEvidence,
  updateSubmissionName,
  updateSubmissionTransitionStatus,
  updateSubmissionTwitterUrl,
} from "src/app/moderation_beta/actions";
import { useModal } from "src/hooks/useModal";
import { entryDiffFields, requestDiffFields, type DiffKey } from "src/lib/reviewDiff";
import { reviewTitle } from "src/lib/submissionKind";
import { extractTwitterHandle, twitterUrlFromHandle } from "src/lib/twitterUrl";
import { TRANSITION_STATUS_LABELS, type TransitionStatus } from "src/models/TransitionStatus";
import type { Classification, ReviewSubmission, RequestSubmission } from "src/types/moderation";
import { RejectDialog } from "./RejectDialog";
import { ReviewDiffField, type DiffEdit } from "./ReviewDiffField";
import { TabContentsHead } from "./TabContentsHead";
import styles from "./ReviewDetail.module.scss";

type Props =
  | { source: "entry"; submission: ReviewSubmission; classifications: Classification[]; backHref: string }
  | { source: "request"; submission: RequestSubmission; backHref: string };

const SUBMISSION_STATUSES: TransitionStatus[] = ["account_created", "dual_active", "migrated"];

function entryEdits(s: ReviewSubmission, classifications: Classification[]): Record<DiffKey, DiffEdit> {
  const twitterHandle = s.twitter_url ? extractTwitterHandle(s.twitter_url) : null;
  return {
    account_name: { initial: s.account_name, save: (v) => updateSubmissionName(s.id, v) },
    bluesky_handle: { initial: s.bluesky_handle, save: (v) => updateSubmissionBlueskyHandle(s.id, v) },
    twitter: {
      initial: twitterHandle ?? "",
      save: (v) => updateSubmissionTwitterUrl(s.id, twitterUrlFromHandle(v)),
    },
    transition_status: {
      initial: s.transition_status,
      options: SUBMISSION_STATUSES.map((status) => ({ value: status, label: TRANSITION_STATUS_LABELS[status] })),
      save: (v) => updateSubmissionTransitionStatus(s.id, v),
    },
    classification: {
      initial: s.classification_id ?? "",
      options: [{ value: "", label: "未分類" }, ...classifications.map((c) => ({ value: c.id, label: c.name }))],
      save: (v) => setSubmissionClassification(s.id, v),
    },
    evidence: { initial: s.evidence ?? "", save: (v) => updateSubmissionEvidence(s.id, v) },
  };
}

export function ReviewDetail(props: Props) {
  const { source, submission, backHref } = props;
  const router = useRouter();
  const { updateModal, clearModal } = useModal();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const title = reviewTitle(source === "entry" ? props.submission.kind : "request_new");
  const fields = source === "entry" ? entryDiffFields(props.submission) : requestDiffFields(props.submission);
  const edits = source === "entry" ? entryEdits(props.submission, props.classifications) : undefined;

  const finish = () => {
    router.push(backHref);
    router.refresh();
  };

  const handleApprove = () => {
    setError(null);
    startTransition(async () => {
      const result =
        source === "entry" ? await approveEntrySubmission(submission.id) : await approveRequestSubmission(submission.id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      finish();
    });
  };

  const handleReject = () => {
    updateModal(
      <RejectDialog
        reject={(input) =>
          source === "entry" ? rejectEntrySubmission(submission.id, input) : rejectRequestSubmission(submission.id, input)
        }
        onSuccess={() => {
          clearModal();
          finish();
        }}
      />,
    );
  };

  return (
    <>
      <hr className={styles.separator} />
      <Link href={backHref} className={styles.back}>
        <svg className={styles.backArrow} width="7" height="10" viewBox="0 0 7 10" aria-hidden="true">
          <path d="M7 0V10L0 5Z" fill="currentColor" />
        </svg>
        レビュー一覧へ戻る
      </Link>
      <div className={styles.contents}>
        <TabContentsHead>{title}</TabContentsHead>
        {fields.map((field) => (
          <ReviewDiffField key={field.key} field={field} edit={edits?.[field.key]} />
        ))}
        <hr className={styles.separator} />
        <div className={styles.submit}>
          <button type="button" className={styles.reject} onClick={handleReject} disabled={isPending}>
            却下する
          </button>
          <button type="button" className={styles.approve} onClick={handleApprove} disabled={isPending}>
            承認・公開する
          </button>
          {error && <p className={styles.error}>{error}</p>}
        </div>
      </div>
    </>
  );
}
