import type { CBarqAssessmentResultPayload } from '@/lib/cBarqScoring';

export type UserProfileRow = {
  id: string;
  email: string;
  auth_provider: string;
  line_user_id?: string | null;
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
  create_date?: string;
  delete_date?: string | null;
};

/** 應用層寵物模型（user_id 對外以 owner_id 呈現） */
export type PetRow = {
  id: string;
  owner_id: string;
  name: string;
};

export type AssessmentRecordRow = {
  id: string;
  pet_id: string;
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
  create_date?: string;
  delete_date?: string | null;
};

export type AssessmentRecordUpdate = {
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
};

export type AssessmentRecordInsert = {
  id?: string;
  pet_id: string;
  framework?: string;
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
  data_source?: 'MANUAL' | 'IOT' | string;
  status?: string;
  create_date?: string;
  delete_date?: string | null;
};

export type DailyBehaviorRecordInsert = {
  pet_id: string;
  category: string;
  sub_category: string;
  value_numeric?: number;
  value_rating?: number;
  visual_tag?: string;
  emotion_tag?: string;
  memo?: string;
  data_source?: 'MANUAL' | 'IOT';
};

export type UserProfileInsert = {
  id: string;
  email: string;
  auth_provider: string;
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
      assessment_record: {
        Row: AssessmentRecordRow;
        Insert: AssessmentRecordInsert;
        Update: AssessmentRecordUpdate;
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
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
