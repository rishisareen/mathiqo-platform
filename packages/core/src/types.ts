// Shared contract types. Field names follow the design docs:
// core design §2.2 (template/instance), §5.3 (bank), student-model §9 (attempt event).

export type Tier = 'easy' | 'medium' | 'hard';
export type QuestionType = 'mcq_4' | 'numeric_entry';
export type AttemptContext = 'placement' | 'practice' | 'review' | 'probe' | 'lesson';

export interface SkillNode {
  skill_id: string;
  name: string;
  description: string;
  strand: string;
  canonical_stage: number;
  prerequisites: string[];
  misconceptions: string[];
}

export interface Scene {
  component: 'fraction_bars' | 'fraction_circles' | 'number_line' | 'callout';
  props: Record<string, unknown>;
  narration_i18n: Record<string, string>;
}

export interface Misconception {
  misconception_id: string;
  belief: string;
  signature_error: string;
  remediation_target: string;
  remediation_title: string;
  remediation_scenes: Scene[];
  parent_summary_i18n: Record<string, string>;
}

export interface McqOption {
  key: string;
  text: string;
  correct: boolean;
  misconception_id: string | null;
  unsimplified?: boolean;
}

/** Stored with every instance so wrong numeric entries can be tagged too (§2.7, §5.1). */
export interface DistractorRecord {
  text: string;
  misconception_id: string;
  unsimplified?: boolean;
}

export interface ItemInstance {
  instance_id: string;
  template_id: string;
  template_version: string;
  skill_ids: string[];
  question_type: QuestionType;
  tier: Tier;
  /** Difficulty scalar D ∈ [0,1] (§2.3) — the b the student model reads. */
  difficulty: number;
  stem: string;
  options: McqOption[] | null;
  distractor_set: DistractorRecord[];
  answer_text: string;
  solution_steps: string[];
  hints: string[];
  estimated_time_sec: number;
  variables: Record<string, number>;
  language: string;
  locale: string;
}

export type FadingStep = 'full' | 'hide_last_step';

export interface LessonSegment {
  type: 'hook' | 'concept' | 'worked_example' | 'guided_practice';
  scenes?: Scene[];
  watch_out?: string[];
  template_ref?: string;
  tier?: Tier;
  fading?: FadingStep[];
  count?: number;
  hints?: 'pre_opened';
}

export interface Lesson {
  lesson_id: string;
  skill_id: string;
  pedagogy_variant: string;
  segments: LessonSegment[];
  review_status: 'approved' | 'draft';
}

export interface TemplateTierSummary {
  tier: Tier;
  difficulty: number;
  combos_valid: number;
  pool_size: number;
}

export interface TemplateSummary {
  template_id: string;
  template_version: string;
  skill_ids: string[];
  question_type: QuestionType;
  tiers: TemplateTierSummary[];
}

export interface Bank {
  bank_version: string;
  graph_version: string;
  built_at: string;
  skills: SkillNode[];
  misconceptions: Misconception[];
  templates: TemplateSummary[];
  instances: ItemInstance[];
  lessons: Lesson[];
}

export interface AttemptEvent {
  event_id: string;
  session_id: string;
  timestamp: string;
  item_instance_id: string;
  template_id: string;
  template_version: string;
  bank_version: string;
  graph_version: string;
  skill_ids: string[];
  question_type: QuestionType;
  tier: Tier;
  b: number;
  context: AttemptContext;
  response_raw: string;
  correct: boolean;
  misconception_id: string | null;
  hints_used: number;
  hint_auto_offered: boolean;
  time_taken_sec: number;
  theta_before: number;
  theta_after: number;
  n_before: number;
}
