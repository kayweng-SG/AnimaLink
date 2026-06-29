/** Phase 1 漏斗分析事件名稱（對齊 PRD Sprint 1） */
export const AnalyticsEvents = {
  AUTH_SIGNUP_COMPLETED: 'auth_signup_completed',
  AUTH_LOGIN_COMPLETED: 'auth_login_completed',
  DASHBOARD_VIEWED: 'dashboard_viewed',
  ASSESSMENT_STARTED: 'assessment_started',
  ASSESSMENT_COMPLETED: 'assessment_completed',
  ASSESSMENT_SCORES_SAVED: 'assessment_scores_saved',
  TRACK_RECORD_SAVED: 'track_record_saved',
  TRACK_RECORD_FAILED: 'track_record_failed',
} as const;

export type AnalyticsEventName =
  (typeof AnalyticsEvents)[keyof typeof AnalyticsEvents];
