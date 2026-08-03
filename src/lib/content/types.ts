/**
 * Shared content types used by both the public site and the admin panel.
 * These mirror the Supabase tables but stay framework-agnostic.
 */

export interface SiteSettings {
  id?: string;
  content_initialized?: boolean;
  name: string;
  subtitle: string | null;
  location: string | null;
  summary: string | null;
  description: string | null;
  email: string | null;
  github_url: string | null;
  linkedin_url: string | null;
  instagram_url: string | null;
  availability_text: string | null;
  profile_image_url: string | null;
  about_title: string | null;
  about_subtitle: string | null;
  about_p1: string | null;
  about_p2: string | null;
  skills: SkillGroup[];
  uses_title: string | null;
  uses_subtitle: string | null;
  uses_image_url: string | null;
  resume_url: string | null;
  resume_phone: string | null;
  resume_target_role: string | null;
  resume_headline: string | null;
  resume_summary: string | null;
  resume_education: ResumeEducation;
  resume_skill_groups: SkillGroup[];
  resume_ats_keywords: string[];
  resume_linkedin_about: string | null;
  resume_github_suggestions: string | null;
  resume_sections: ResumeSection[];
  resume_profiles: ResumeProfile[];
}

export type {
  AiChatbotSettingsRow,
  AiChatbotSettingsView,
  AiProvider,
} from '@/lib/ai/types';

export interface SkillGroup {
  category: string;
  details: string;
}

export type ResumeSectionKind =
  | 'summary'
  | 'skills'
  | 'projects'
  | 'experience'
  | 'education'
  | 'achievements'
  | 'custom';

export interface ResumeEducation {
  campus: string | null;
  program: string | null;
  period: string | null;
  gpa: string | null;
  coursework: string | null;
}

export interface ResumeCustomItem {
  id: string;
  title: string;
  subtitle: string | null;
  meta: string | null;
  bullets: string[];
}

export interface ResumeSection {
  id: string;
  kind: ResumeSectionKind;
  title: string;
  enabled: boolean;
  sort_order: number;
  limit: number | null;
  content: string | null;
  items: ResumeCustomItem[];
}

export interface ResumeItemOverride {
  id: string;
  bullets: string[];
  impact: string | null;
}

export interface ResumeProfile {
  id: string;
  slug: string;
  name: string;
  target_role: string;
  job_description: string | null;
  headline: string | null;
  summary: string | null;
  phone: string | null;
  education: ResumeEducation;
  skill_groups: SkillGroup[];
  ats_keywords: string[];
  linkedin_about: string | null;
  github_suggestions: string | null;
  sections: ResumeSection[];
  selected_project_ids: string[];
  selected_experience_ids: string[];
  selected_achievement_ids: string[];
  project_overrides: Record<string, ResumeItemOverride>;
  experience_overrides: Record<string, ResumeItemOverride>;
  one_page_limit: boolean;
  updated_at?: string;
}

export interface StackItem {
  id: string;
  label: string;
  sort_order: number;
  published: boolean;
}

export interface Experience {
  id: string;
  company: string;
  role: string | null;
  status: string | null;
  date_label: string | null;
  description: string | null;
  responsibilities: string[];
  sort_order: number;
  is_featured: boolean;
  published: boolean;
}

export interface Project {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  body_markdown: string | null;
  date: string | null;
  category: string | null;
  role: string | null;
  tags: string[];
  image_url: string | null;
  github_url: string | null;
  live_url: string | null;
  featured: boolean;
  sort_order: number;
  published: boolean;
  view_count?: number;
  updated_at?: string;
}

export interface ProjectImage {
  id: string;
  project_id: string;
  image_url: string;
  caption: string | null;
  sort_order: number;
}

export interface ProjectTranslation {
  id: string;
  project_id: string;
  locale: 'id';
  title: string | null;
  description: string | null;
  body_markdown: string | null;
  category: string | null;
  role: string | null;
  tags: string[];
  created_at?: string;
  updated_at?: string;
}

export interface Writing {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  body_markdown: string | null;
  date: string | null;
  tags: string[];
  featured: boolean;
  published: boolean;
  view_count?: number;
  updated_at?: string;
}

export interface WritingTranslation {
  id: string;
  writing_id: string;
  locale: 'id';
  title: string | null;
  description: string | null;
  body_markdown: string | null;
  tags: string[];
  created_at?: string;
  updated_at?: string;
}

export interface Achievement {
  id: string;
  title: string;
  issuer: string | null;
  image_url: string | null;
  issued_at: string | null;
  description: string | null;
  skills: string[];
  verify_url: string | null;
  cert_number: string | null;
  type: string | null;
  category: string | null;
  sort_order: number;
  published: boolean;
}

export interface UsesGroup {
  id: string;
  category: string;
  icon: string | null;
  sort_order: number;
  items: UsesItem[];
}

export interface UsesItem {
  id: string;
  group_id: string;
  name: string;
  description: string | null;
  sort_order: number;
  published: boolean;
}

export interface MediaAsset {
  id: string;
  file_name: string;
  url: string;
  bucket: string;
  path: string;
  mime_type: string | null;
  created_at: string;
}

export interface Comment {
  id: string;
  writing_id: string | null;
  writing_slug: string;
  writing?: {
    slug: string | null;
    title: string | null;
  } | null;
  author_name: string;
  author_email: string | null;
  body: string;
  approved: boolean;
  created_at: string;
}

export interface Message {
  id: string;
  name: string;
  email: string;
  subject: string | null;
  message: string;
  is_read: boolean;
  ip_hash: string | null;
  user_agent: string | null;
  created_at: string;
}
