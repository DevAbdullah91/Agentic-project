export type CurrentStatus = "student" | "working" | "career_switcher" | "freelancer";

export type RegionCode = "global" | "pakistan" | "usa" | "uk" | "uae" | "india" | "eu";

export interface UserProfileRequest {
  current_status: CurrentStatus;
  current_role_or_field: string;
  degree_pursuing_or_completed?: string | null;
  current_skills: string[];
  horizon_years: number;
  region: RegionCode;
  goal?: string | null;
}

export interface FollowUpTurn {
  role: "user" | "assistant";
  content: string;
}

export interface TaskAutomationBreakdown {
  tasks_ai_will_automate: string[];
  tasks_staying_human: string[];
}

export interface PivotOption {
  role_title: string;
  why_it_fits: string;
  demand_outlook: "high_growth" | "steady_growth" | "emerging";
  skills_to_add: string[];
}

export interface CourseRecommendation {
  title: string;
  platform: string;
  url: string;
  level: "beginner" | "intermediate" | "advanced";
  why_recommended: string;
}

export interface NewsArticle {
  title: string;
  source: string;
  url: string;
  snippet: string;
  published_date?: string | null;
}

export interface RoadmapPhase {
  weeks: string;
  title: string;
  focus_skills: string[];
  deliverable: string;
  hours_per_week: number;
}

export interface CareerAnalysisReport {
  summary: string;
  ai_disruption_risk_score: number;
  risk_level: "low" | "moderate" | "high" | "critical";
  task_breakdown: TaskAutomationBreakdown;
  future_scope_outlook: string;
  worth_it_verdict: "worth_it_double_down" | "worth_it_with_upskilling" | "consider_pivoting";
  verdict_explanation: string;
  pivot_options: PivotOption[];
  recommended_courses: CourseRecommendation[];
  execution_roadmap?: RoadmapPhase[];
  related_articles?: NewsArticle[];
  sources_used: string[];
  active_integrations?: string[];
}
