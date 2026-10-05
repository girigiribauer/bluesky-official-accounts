"use client";

import { useEffect, useState } from "react";
import { useSearchParams, useSelectedLayoutSegments } from "next/navigation";
import { Moderator } from "src/lib/auth";
import { FIELD_ID_LABELS, FIELD_DETAILS } from "src/constants/fields";
import { calcReviewCount, calcMemberCount } from "src/lib/moderationStats";
import { selectableFieldIds, teamMembers, moderatorRoleLabel } from "src/lib/fieldMembers";
import { formatDate } from "src/lib/formatDateTime";
import type { ReviewSubmission, RequestSubmission, Activity, FieldMembership, Classification } from "src/types/moderation";
import { TeamBlock } from "./TeamBlock";
import { UserBlock } from "./UserBlock";
import { ModerationTabs } from "./ModerationTabs";
import { IntroText } from "./IntroText";
import { ReviewList } from "./ReviewList";
import { ReviewDetail } from "./ReviewDetail";
import { ActivityList } from "./ActivityList";
import { FieldSwitcher } from "./FieldSwitcher";
import { updateFieldLastActive } from "src/app/moderation_beta/actions";
import styles from "./ModerationDashboard.module.scss";

type Props = {
  entrySubmissions: ReviewSubmission[];
  requestSubmissions: RequestSubmission[];
  moderator: Moderator;
  activities: Activity[];
  moderatorReviewFieldIds: (string | null)[];
  fieldMemberships: FieldMembership[];
  adminCount: number;
  classifications: Classification[];
  postCount: number;
};

export function Dashboard({ entrySubmissions, requestSubmissions, moderator, activities, moderatorReviewFieldIds, fieldMemberships, adminCount, postCount, classifications }: Props) {
  const segments = useSelectedLayoutSegments();
  const searchParams = useSearchParams();

  const currentField = searchParams.get("field") ?? undefined;

  const [activeTab, setActiveTab] = useState("review");

  useEffect(() => {
    if (currentField) {
      updateFieldLastActive(currentField);
    }
  }, [currentField]);

  const [section, first, second] = segments;
  const requestActiveId = section === "review" && first === "request" ? second ?? null : null;
  const entryActiveId = section === "review" && first !== "request" ? first ?? null : null;

  const activeEntry = entryActiveId ? (entrySubmissions.find((s) => s.id === entryActiveId) ?? null) : null;
  const activeRequest = requestActiveId ? (requestSubmissions.find((s) => s.id === requestActiveId) ?? null) : null;

  const displayField = (activeEntry ?? activeRequest)?.field_id ?? currentField;

  const filteredEntries = currentField
    ? entrySubmissions.filter((s) => s.field_id === currentField)
    : entrySubmissions;

  const filteredRequests = currentField
    ? requestSubmissions.filter((s) => s.field_id === currentField)
    : requestSubmissions;

  const reviewCount = calcReviewCount(moderatorReviewFieldIds, displayField);
  const memberCount = calcMemberCount(fieldMemberships, adminCount, displayField);

  const { maintainers, contributors } = teamMembers(fieldMemberships, displayField);

  const withField = (path: string) =>
    currentField ? `${path}?field=${encodeURIComponent(currentField)}` : path;
  const listHref = withField("/moderation_beta");
  const getEntryHref = (submissionId: string) => withField(`/moderation_beta/review/${submissionId}`);
  const getRequestHref = (submissionId: string) => withField(`/moderation_beta/review/request/${submissionId}`);

  return (
    <div className={styles.container}>
      {/* ダッシュボード上部 */}
      <div className={styles.dashboard}>
        <div className={styles.dashboardInner}>
          <div className={styles.topBand}>
            <TeamBlock
              title={
                <FieldSwitcher
                  currentField={displayField}
                  fieldIds={selectableFieldIds(Object.keys(FIELD_ID_LABELS), fieldMemberships, moderator.id, moderator.is_admin)}
                  showAll={moderator.is_admin}
                />
              }
              streakDays="x"
              memberCount={memberCount}
              maintainers={maintainers}
              contributors={contributors}
            />
            <UserBlock
              name={moderator.display_name}
              handle={`@${moderator.handle}`}
              joinDate={formatDate(moderator.created_at)}
              role={moderatorRoleLabel(fieldMemberships, moderator.id, moderator.is_admin, displayField)}
              reviewCount={reviewCount}
              streakDays="x"
              postCount="x"
              patrolCount="x"
            />
          </div>

          <div className={styles.tabArea}>
            <ModerationTabs
              tabs={[
                { id: "review", label: "レビュー", icon: "fa-pen", active: activeTab === "review" },
                { id: "classification", label: "分類", icon: "fa-arrow-down-a-z", active: activeTab === "classification" },
                { id: "activity", label: "活動", icon: "fa-calendar", active: activeTab === "activity" },
              ]}
              onSelect={setActiveTab}
            />
            <div className={styles.tabPanel} role="tabpanel">
              {activeTab === "review" && (
                <>
                  <IntroText
                    fieldLabel={displayField ? FIELD_ID_LABELS[displayField] ?? displayField : undefined}
                    criteria={displayField ? FIELD_DETAILS[displayField]?.criteria : undefined}
                  />
                  {activeEntry ? (
                    <ReviewDetail
                      source="entry"
                      submission={activeEntry}
                      classifications={classifications.filter((c) => c.field_id === activeEntry.field_id)}
                      backHref={listHref}
                    />
                  ) : activeRequest ? (
                    <ReviewDetail source="request" submission={activeRequest} backHref={listHref} />
                  ) : (
                    <ReviewList
                      entries={filteredEntries}
                      requests={filteredRequests}
                      showField={!currentField && moderator.is_admin}
                      getEntryHref={getEntryHref}
                      getRequestHref={getRequestHref}
                    />
                  )}
                </>
              )}
              {activeTab === "classification" && (
                <p className={styles.tabPlaceholder}>分類タブの中身はこれから作ります</p>
              )}
              {activeTab === "activity" && <ActivityList activities={activities} />}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
