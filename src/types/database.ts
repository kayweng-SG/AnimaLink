import type { CBarqAssessmentResultPayload } from '@/lib/cBarqScoring';

export type PetSource = 'pets' | 'pet_profile';

export type DbPetRow = {
  id: string;
  owner_id: string;
  name: string;
  created_at?: string;
};

export type PetRow = DbPetRow & {
  source: PetSource;
  pets_table_id?: string;
};

export type PetProfileRow = {
  id: string;
  user_id: string;
  name: string;
};

export type PetMbtiAssessmentRow = {
  id: string;
  pet_id: string;
  strangeraggr: number;
  owneraggr: number;
  dogaggr: number;
  dogfear: number;
  sepprobs: number;
  excitability: number;
  attachatten: number;
  assessment_result: CBarqAssessmentResultPayload | null;
  created_at?: string;
};

export type PetMbtiAssessmentUpdate = {
  strangeraggr?: number;
  owneraggr?: number;
  dogaggr?: number;
  dogfear?: number;
  sepprobs?: number;
  excitability?: number;
  attachatten?: number;
  assessment_result?: CBarqAssessmentResultPayload;
};

export type PetInsert = {
  id?: string;
  owner_id: string;
  name: string;
  created_at?: string;
};

export type OwnerInsert = {
  id: string;
  email: string;
};

export type PetMbtiAssessmentInsert = {
  id?: string;
  pet_id: string;
};

export type Database = {
  public: {
    Tables: {
      pets: {
        Row: DbPetRow;
        Insert: PetInsert;
        Update: Partial<PetInsert>;
        Relationships: [];
      };
      owners: {
        Row: { id: string; email: string };
        Insert: OwnerInsert;
        Update: Partial<OwnerInsert>;
        Relationships: [];
      };
      pet_profile: {
        Row: PetProfileRow;
        Insert: Partial<PetProfileRow>;
        Update: Partial<PetProfileRow>;
        Relationships: [];
      };
      user_profile: {
        Row: { id: string; email: string; auth_provider: string };
        Insert: { id: string; email: string; auth_provider: string };
        Update: Partial<{ id: string; email: string; auth_provider: string }>;
        Relationships: [];
      };
      pet_mbti_assessments: {
        Row: PetMbtiAssessmentRow;
        Insert: PetMbtiAssessmentInsert;
        Update: PetMbtiAssessmentUpdate;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
