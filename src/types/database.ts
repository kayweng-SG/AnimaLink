import type { CBarqAssessmentResultPayload } from '@/lib/cBarqScoring';

export type UserProfileRow = {
  id: string;
  email: string;
  auth_provider: string;
  line_user_id?: string | null;
  nickname?: string | null;
  address_city?: string | null;
  address_district?: string | null;
  create_date?: string;
  delete_date?: string | null;
};

export type PetProfileRow = {
  id: string;
  user_id: string;
  primary_breed_ids?: string[] | null;
  name: string;
  birth_date?: string | null;
  current_weight?: number | null;
  gender?: string | null;
  is_neutered?: boolean;
  breed_name_zh?: string | null;
  avatar_url?: string | null;
  species?: string | null;
  life_stage?: string | null;
  locale?: string | null;
  create_date?: string;
  delete_date?: string | null;
};

/** 應用層寵物模型（camelCase；帳號與寵物為多對多，透過 pet_user_binding） */
export type PetRow = {
  id: string;
  name: string;
  breedNameZh?: string | null;
  birthDate?: string | null;
  /** Storage path in pet-avatars bucket */
  avatarUrl?: string | null;
  /** 建立此寵物檔案的主帳號（非唯一綁定關係） */
  primaryUserId?: string | null;
  /** 目前帳號在此寵物上的綁定角色 */
  bindingRole?: 'PRIMARY' | 'MEMBER' | string;
  /** 目前帳號對此寵物的主人稱謂，例如「媽媽」→ 顯示「{寵物名}的媽媽」 */
  caregiverTitle?: string | null;
  lifecycleStatus?: 'active' | 'closed' | string;
  closedAt?: string | null;
  closedReason?: string | null;
  closedReasonNote?: string | null;
};

export type PetUserBindingRow = {
  id: string;
  pet_id: string;
  user_id: string;
  role: 'PRIMARY' | 'MEMBER' | string;
  caregiver_title?: string | null;
  create_date?: string;
  delete_date?: string | null;
};

export type PetUserBindingInsert = {
  pet_id: string;
  user_id: string;
  role?: 'PRIMARY' | 'MEMBER';
};

export type PetUserBindingUpdate = {
  role?: 'PRIMARY' | 'MEMBER';
  caregiver_title?: string | null;
  delete_date?: string | null;
};

export type AssessmentSessionRow = {
  id: string;
  pet_id: string;
  framework?: string;
  status?: 'in_progress' | 'completed' | 'abandoned' | string;
  started_at?: string;
  completed_at?: string | null;
  created_by?: string | null;
  create_date?: string;
  delete_date?: string | null;
};

export type AssessmentSessionInsert = {
  pet_id: string;
  framework?: string;
  status?: 'in_progress' | 'completed' | 'abandoned';
  created_by?: string;
};

export type AssessmentSessionUpdate = {
  status?: 'in_progress' | 'completed' | 'abandoned';
  completed_at?: string | null;
};

export type AssessmentResponseRow = {
  id: string;
  session_id: string;
  question_id: string;
  question_framework?: string;
  response_value: number;
  answered_at?: string;
};

export type AssessmentResponseInsert = {
  session_id: string;
  question_id: string;
  question_framework?: string;
  response_value: number;
  answered_at?: string;
};

export type PetMbtiProfileRow = {
  id: string;
  pet_id: string;
  mbti_type: string;
  dimension_scores: Record<string, unknown>;
  derived_from_session_id?: string | null;
  effective_from?: string;
  effective_to?: string | null;
  create_date?: string;
};

export type PetMbtiProfileInsert = {
  pet_id: string;
  mbti_type: string;
  dimension_scores: Record<string, unknown>;
  derived_from_session_id?: string;
  effective_from?: string;
  effective_to?: string | null;
};

export type PetMbtiProfileUpdate = {
  effective_to?: string | null;
};

export type AssessmentRecordRow = {
  id: string;
  pet_id: string;
  session_id?: string | null;
  test_date?: string;
  framework?: string;
  strangeraggr?: number | null;
  owneraggr?: number | null;
  dogaggr?: number | null;
  dogfear?: number | null;
  sepprobs?: number | null;
  excitability?: number | null;
  attachatten?: number | null;
  assessment_result?: CBarqAssessmentResultPayload | null;
  score_sociability?: number | null;
  score_trainability?: number | null;
  score_energy?: number | null;
  score_alertness?: number | null;
  score_anxiety?: number | null;
  pet_mbti_type?: string | null;
  ai_report_status?: 'pending' | 'streaming' | 'completed' | 'failed' | string | null;
  create_date?: string;
  delete_date?: string | null;
};

export type AssessmentRecordUpdate = {
  test_date?: string;
  strangeraggr?: number;
  owneraggr?: number;
  dogaggr?: number;
  dogfear?: number;
  sepprobs?: number;
  excitability?: number;
  attachatten?: number;
  assessment_result?: CBarqAssessmentResultPayload;
  score_sociability?: number;
  score_trainability?: number;
  score_energy?: number;
  score_alertness?: number;
  score_anxiety?: number;
  pet_mbti_type?: string;
  ai_report_status?: 'pending' | 'streaming' | 'completed' | 'failed';
};

export type AssessmentRecordInsert = {
  id?: string;
  pet_id: string;
  session_id?: string;
  framework?: string;
};

export type BehaviorObservationRow = {
  id: string;
  pet_id: string;
  observed_at?: string;
  record_hour: string;
  record_date: string;
  metric_key: string;
  category: string;
  sub_category: string;
  value_numeric?: number | null;
  value_rating?: number | null;
  value_json?: Record<string, unknown> | null;
  visual_tag?: string | null;
  emotion_tag?: string | null;
  memo?: string | null;
  data_source?: 'manual' | 'iot' | 'assessment' | 'ai_inferred' | string;
  verification_status?: 'raw' | 'human_verified' | 'superseded' | string;
  source_metadata?: Record<string, unknown> | null;
  created_by?: string | null;
  status?: string;
  create_date?: string;
  delete_date?: string | null;
};

export type BehaviorObservationInsert = {
  pet_id: string;
  observed_at?: string;
  record_hour: string;
  record_date: string;
  metric_key: string;
  category: string;
  sub_category: string;
  value_numeric?: number;
  value_rating?: number;
  value_json?: Record<string, unknown>;
  visual_tag?: string;
  emotion_tag?: string;
  memo?: string;
  data_source?: 'manual' | 'iot' | 'assessment' | 'ai_inferred';
  verification_status?: 'raw' | 'human_verified' | 'superseded';
  source_metadata?: Record<string, unknown>;
  created_by?: string;
  status?: string;
};

export type StreakMilestoneRow = {
  id: string;
  pet_id: string;
  milestone_type: string;
  unlocked_at?: string;
  reward_content_id?: string | null;
  expires_at?: string | null;
};

export type StreakMilestoneInsert = {
  pet_id: string;
  milestone_type: string;
  reward_content_id?: string;
  expires_at?: string;
};

export type BehaviorOverrideRow = {
  id: string;
  pet_id: string;
  observation_id?: string | null;
  override_observation_id?: string | null;
  metric_key: string;
  record_hour: string;
  original_value: Record<string, unknown>;
  override_value: Record<string, unknown>;
  override_reason?: string | null;
  overridden_by: string;
  overridden_at?: string;
};

export type BehaviorOverrideInsert = {
  pet_id: string;
  observation_id?: string;
  override_observation_id?: string;
  metric_key: string;
  record_hour: string;
  original_value: Record<string, unknown>;
  override_value: Record<string, unknown>;
  override_reason?: string;
  overridden_by: string;
};

export type BehaviorEffectiveHourlyRow = {
  pet_id: string;
  record_hour: string;
  record_date: string;
  metric_key: string;
  effective_value_numeric?: number | null;
  effective_value_rating?: number | null;
  winning_source: string;
  winning_observation_id?: string | null;
  updated_at?: string;
};

export type BehaviorEffectiveHourlyInsert = {
  pet_id: string;
  record_hour: string;
  record_date: string;
  metric_key: string;
  effective_value_numeric?: number | null;
  effective_value_rating?: number | null;
  winning_source: string;
  winning_observation_id?: string;
  updated_at?: string;
};

export type PetMetricBaselineRow = {
  id: string;
  pet_id: string;
  metric_key: string;
  window_days: number;
  baseline_mean: number;
  baseline_std?: number | null;
  sample_count: number;
  computed_at?: string;
};

export type PetMetricBaselineInsert = {
  pet_id: string;
  metric_key: string;
  window_days?: number;
  baseline_mean: number;
  baseline_std?: number;
  sample_count: number;
  computed_at?: string;
};

export type PetExternalEventType =
  | 'vet_visit'
  | 'fireworks'
  | 'guest'
  | 'travel'
  | 'grooming'
  | 'other';

export type PetExternalEventRow = {
  id: string;
  pet_id: string;
  event_date: string;
  event_type: PetExternalEventType;
  note: string | null;
  created_by: string | null;
  create_date: string;
  delete_date: string | null;
};

export type PetExternalEventInsert = {
  pet_id: string;
  event_date: string;
  event_type: PetExternalEventType;
  note?: string | null;
  created_by?: string | null;
  delete_date?: string | null;
};

export type AlertThresholdConfigRow = {
  id: string;
  metric_key: string;
  life_stage?: string | null;
  breed_group?: string | null;
  drop_percent_threshold: number;
  rise_percent_threshold?: number | null;
  is_active?: boolean;
};

export type AlertEventRow = {
  id: string;
  pet_id: string;
  metric_key: string;
  triggered_at?: string;
  severity: 'info' | 'warning' | 'critical' | string;
  baseline_value: number;
  current_value: number;
  delta_percent: number;
  threshold_config_id?: string | null;
  knowledge_article_id?: string | null;
  guidance_title?: string | null;
  guidance_body?: string | null;
  status: 'open' | 'acknowledged' | 'dismissed' | string;
  acknowledged_at?: string | null;
  create_date?: string;
};

export type AlertEventInsert = {
  pet_id: string;
  metric_key: string;
  severity?: 'info' | 'warning' | 'critical';
  baseline_value: number;
  current_value: number;
  delta_percent: number;
  threshold_config_id?: string;
  knowledge_article_id?: string;
  guidance_title?: string;
  guidance_body?: string;
  status?: 'open' | 'acknowledged' | 'dismissed';
};

export type AlertEventUpdate = {
  status?: 'open' | 'acknowledged' | 'dismissed';
  acknowledged_at?: string | null;
};

export type KnowledgeDocumentRow = {
  id: string;
  source: string;
  locale: string;
  title: string;
  body: string;
  topic: string;
  species?: string;
};

/** Anima-RAG-Lab 語料模組：A 急症 / B 行為 / C 育養 */
export type KnowledgeChunkModule = 'A' | 'B' | 'C';

/**
 * 語料切塊。RLS 不開放飼主直讀，寫入僅 service_role（Lab 灌料腳本）；
 * 應用層一律經 match_knowledge_chunks 取回 top-k。
 */
export type KnowledgeChunkRow = {
  id: string;
  content: string;
  metadata: Record<string, unknown>;
  embedding: number[];
  module: KnowledgeChunkModule;
  source: string | null;
  create_date: string | null;
  update_date: string | null;
};

/** match_knowledge_chunks 回傳列（不含 embedding） */
export type KnowledgeChunkMatch = {
  id: string;
  content: string;
  metadata: Record<string, unknown>;
  module: KnowledgeChunkModule;
  source: string | null;
  similarity: number;
};

export type BenchmarkExternalRow = {
  id: string;
  species: string;
  breed_group: string;
  life_stage: string;
  weight_band: string;
  metric_key: string;
  percentile_25?: number | null;
  percentile_50: number;
  percentile_75?: number | null;
  sample_label?: string | null;
};

export type ShareLinkRow = {
  id: string;
  pet_id: string;
  share_token: string;
  expires_at: string;
  scope: Record<string, unknown>;
  created_by: string;
  create_date?: string;
  revoked_at?: string | null;
};

export type ShareLinkInsert = {
  pet_id: string;
  share_token: string;
  expires_at: string;
  scope: Record<string, unknown>;
  created_by: string;
};

export type ShareSnapshotRow = {
  id: string;
  share_link_id: string;
  payload: Record<string, unknown>;
  generated_at?: string;
};

export type ShareSnapshotInsert = {
  share_link_id: string;
  payload: Record<string, unknown>;
};

export type RagConversationRow = {
  id: string;
  pet_id: string;
  user_id: string;
  title?: string | null;
  create_date?: string;
  delete_date?: string | null;
};

export type RagConversationInsert = {
  pet_id: string;
  user_id: string;
  title?: string;
};

export type RagMessageRow = {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant' | 'system' | string;
  content: string;
  citations: RagCitationJson[];
  locale: string;
  create_date?: string;
};

export type RagCitationJson = {
  source: string;
  title: string;
  excerpt: string;
  locale: string;
  chunkId?: string;
};

export type RagMessageInsert = {
  conversation_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  citations?: RagCitationJson[];
  locale?: string;
};

export type RagFeedbackRow = {
  id: string;
  message_id: string;
  user_id: string;
  rating: 'up' | 'down';
  correction_note?: string | null;
  citation_chunk_ids?: string[];
  create_date?: string;
};

export type RagFeedbackInsert = {
  message_id: string;
  user_id: string;
  rating: 'up' | 'down';
  correction_note?: string | null;
  citation_chunk_ids?: string[];
};

export type AnalyticsEventRow = {
  id: string;
  user_id: string;
  pet_id?: string | null;
  event_name: string;
  payload: Record<string, string | number | boolean | null>;
  create_date?: string;
};

export type AnalyticsEventInsert = {
  user_id: string;
  pet_id?: string | null;
  event_name: string;
  payload?: Record<string, string | number | boolean | null>;
};

export type RagChunkFeedbackStatRow = {
  chunk_id: string;
  user_up: number;
  user_down: number;
  global_up: number;
  global_down: number;
};

export type DailyBehaviorRecordRow = {
  id: string;
  pet_id: string;
  record_time?: string;
  category: 'ROUTINE' | 'EMOTION' | 'PHYSIO' | string;
  sub_category: string;
  value_numeric?: number | null;
  value_rating?: number | null;
  visual_tag?: string | null;
  emotion_tag?: string | null;
  memo?: string | null;
  data_source?: 'MANUAL' | 'IOT' | 'manual' | 'iot' | string;
  record_hour?: string | null;
  record_date?: string | null;
  metric_key?: string | null;
  verification_status?: string | null;
  value_json?: Record<string, unknown> | null;
  source_metadata?: Record<string, unknown> | null;
  created_by?: string | null;
  status?: string;
  create_date?: string;
  delete_date?: string | null;
};

export type DailyBehaviorRecordInsert = {
  pet_id: string;
  category: string;
  sub_category: string;
  record_time?: string;
  value_numeric?: number;
  value_rating?: number;
  value_json?: Record<string, unknown>;
  visual_tag?: string;
  emotion_tag?: string;
  memo?: string;
  data_source?: 'MANUAL' | 'IOT' | 'manual' | 'iot';
  record_hour?: string;
  record_date?: string;
  metric_key?: string;
  verification_status?: string;
  source_metadata?: Record<string, unknown>;
  created_by?: string;
};

export type UserProfileInsert = {
  id: string;
  email: string;
  auth_provider: string;
  nickname?: string | null;
  address_city?: string | null;
  address_district?: string | null;
};

export type PetProfileInsert = {
  user_id: string;
  name: string;
  primary_breed_ids?: string[];
  birth_date?: string;
  current_weight?: number;
  gender?: string;
  is_neutered?: boolean;
  breed_name_zh?: string;
  avatar_url?: string | null;
};

export type Database = {
  public: {
    Tables: {
      user_profile: {
        Row: UserProfileRow;
        Insert: UserProfileInsert;
        Update: Partial<UserProfileInsert>;
        Relationships: [];
      };
      pet_profile: {
        Row: PetProfileRow;
        Insert: PetProfileInsert;
        Update: Partial<PetProfileInsert>;
        Relationships: [];
      };
      pet_user_binding: {
        Row: PetUserBindingRow;
        Insert: PetUserBindingInsert;
        Update: PetUserBindingUpdate;
        Relationships: [];
      };
      assessment_session: {
        Row: AssessmentSessionRow;
        Insert: AssessmentSessionInsert;
        Update: AssessmentSessionUpdate;
        Relationships: [];
      };
      assessment_response: {
        Row: AssessmentResponseRow;
        Insert: AssessmentResponseInsert;
        Update: Partial<AssessmentResponseInsert>;
        Relationships: [];
      };
      pet_mbti_profile: {
        Row: PetMbtiProfileRow;
        Insert: PetMbtiProfileInsert;
        Update: PetMbtiProfileUpdate;
        Relationships: [];
      };
      assessment_record: {
        Row: AssessmentRecordRow;
        Insert: AssessmentRecordInsert;
        Update: AssessmentRecordUpdate;
        Relationships: [];
      };
      behavior_observation: {
        Row: BehaviorObservationRow;
        Insert: BehaviorObservationInsert;
        Update: Partial<BehaviorObservationInsert>;
        Relationships: [];
      };
      streak_milestone: {
        Row: StreakMilestoneRow;
        Insert: StreakMilestoneInsert;
        Update: Partial<StreakMilestoneInsert>;
        Relationships: [];
      };
      behavior_override: {
        Row: BehaviorOverrideRow;
        Insert: BehaviorOverrideInsert;
        Update: Partial<BehaviorOverrideInsert>;
        Relationships: [];
      };
      behavior_effective_hourly: {
        Row: BehaviorEffectiveHourlyRow;
        Insert: BehaviorEffectiveHourlyInsert;
        Update: Partial<BehaviorEffectiveHourlyInsert>;
        Relationships: [];
      };
      pet_metric_baseline: {
        Row: PetMetricBaselineRow;
        Insert: PetMetricBaselineInsert;
        Update: Partial<PetMetricBaselineInsert>;
        Relationships: [];
      };
      pet_external_event: {
        Row: PetExternalEventRow;
        Insert: PetExternalEventInsert;
        Update: Partial<PetExternalEventInsert>;
        Relationships: [];
      };
      alert_threshold_config: {
        Row: AlertThresholdConfigRow;
        Insert: Partial<AlertThresholdConfigRow>;
        Update: Partial<AlertThresholdConfigRow>;
        Relationships: [];
      };
      alert_event: {
        Row: AlertEventRow;
        Insert: AlertEventInsert;
        Update: AlertEventUpdate;
        Relationships: [];
      };
      knowledge_document: {
        Row: KnowledgeDocumentRow;
        Insert: Partial<KnowledgeDocumentRow>;
        Update: Partial<KnowledgeDocumentRow>;
        Relationships: [];
      };
      knowledge_chunks: {
        Row: KnowledgeChunkRow;
        Insert: Partial<KnowledgeChunkRow>;
        Update: Partial<KnowledgeChunkRow>;
        Relationships: [];
      };
      benchmark_external: {
        Row: BenchmarkExternalRow;
        Insert: Partial<BenchmarkExternalRow>;
        Update: Partial<BenchmarkExternalRow>;
        Relationships: [];
      };
      share_link: {
        Row: ShareLinkRow;
        Insert: ShareLinkInsert;
        Update: Partial<ShareLinkInsert>;
        Relationships: [];
      };
      share_snapshot: {
        Row: ShareSnapshotRow;
        Insert: ShareSnapshotInsert;
        Update: Partial<ShareSnapshotInsert>;
        Relationships: [];
      };
      rag_conversation: {
        Row: RagConversationRow;
        Insert: RagConversationInsert;
        Update: Partial<RagConversationInsert>;
        Relationships: [];
      };
      rag_message: {
        Row: RagMessageRow;
        Insert: RagMessageInsert;
        Update: Partial<RagMessageInsert>;
        Relationships: [];
      };
      rag_feedback: {
        Row: RagFeedbackRow;
        Insert: RagFeedbackInsert;
        Update: Partial<RagFeedbackInsert>;
        Relationships: [];
      };
      analytics_event: {
        Row: AnalyticsEventRow;
        Insert: AnalyticsEventInsert;
        Update: Partial<AnalyticsEventInsert>;
        Relationships: [];
      };
      daily_behavior_record: {
        Row: DailyBehaviorRecordRow;
        Insert: DailyBehaviorRecordInsert;
        Update: Partial<DailyBehaviorRecordInsert>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      get_share_snapshot: {
        Args: { p_token: string; p_accessor_hash?: string | null };
        Returns: Record<string, unknown>;
      };
      match_knowledge_chunks: {
        Args: {
          query_embedding: number[];
          match_count?: number;
          filter_module?: KnowledgeChunkModule | null;
        };
        Returns: KnowledgeChunkMatch[];
      };
      get_rag_chunk_feedback_stats: {
        Args: { p_user_id: string };
        Returns: RagChunkFeedbackStatRow[];
      };
      list_pet_caregivers: {
        Args: { p_pet_id: string };
        Returns: {
          binding_id: string;
          user_id: string;
          email: string;
          role: string;
          create_date: string | null;
          caregiver_title: string | null;
        }[];
      };
      invite_pet_caregiver: {
        Args: { p_pet_id: string; p_email: string };
        Returns: Record<string, unknown>;
      };
      remove_pet_caregiver: {
        Args: { p_pet_id: string; p_user_id: string };
        Returns: Record<string, unknown>;
      };
      transfer_pet_primary: {
        Args: { p_pet_id: string; p_new_primary_user_id: string };
        Returns: Record<string, unknown>;
      };
      archive_pet_profile: {
        Args: { p_pet_id: string };
        Returns: Record<string, unknown>;
      };
      close_pet_profile: {
        Args: { p_pet_id: string; p_reason: string; p_note?: string | null };
        Returns: Record<string, unknown>;
      };
      reopen_pet_profile: {
        Args: { p_pet_id: string };
        Returns: Record<string, unknown>;
      };
      create_pet_caregiver_invite: {
        Args: { p_pet_id: string };
        Returns: Record<string, unknown>;
      };
      get_caregiver_invite_preview: {
        Args: { p_token: string; p_accessor_hash?: string | null };
        Returns: Record<string, unknown>;
      };
      accept_pet_caregiver_invite: {
        Args: { p_token: string };
        Returns: Record<string, unknown>;
      };
      list_pet_caregiver_invites: {
        Args: { p_pet_id: string };
        Returns: Record<string, unknown>;
      };
      revoke_pet_caregiver_invite: {
        Args: { p_invite_id: string };
        Returns: Record<string, unknown>;
      };
      insert_validated_alert_event: {
        Args: {
          p_pet_id: string;
          p_metric_key: string;
          p_current_value: number;
        };
        Returns: Record<string, unknown>;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
