"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Loader2,
  MessageSquare,
  Newspaper,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import type {
  CareerAnalysisReport,
  CurrentStatus,
  FollowUpTurn,
  RegionCode,
  UserProfileRequest,
} from "@/types/career";
import { downloadCalendarICS, downloadMarkdownReport } from "@/lib/exportUtils";

interface StreamStep {
  step: string;
  label: string;
  elapsed: number;
}

type ResultTab = "overview" | "tasks" | "pivots" | "roadmap" | "courses" | "news" | "followup";

const REGION_OPTIONS: Array<{ id: RegionCode; label: string }> = [
  { id: "global", label: "Global" },
  { id: "pakistan", label: "Pakistan" },
  { id: "usa", label: "USA" },
  { id: "uk", label: "UK" },
  { id: "uae", label: "UAE" },
  { id: "india", label: "India" },
  { id: "eu", label: "EU" },
];

const SUGGESTED_SKILLS = [
  // Tech & Engineering
  "Python", "JavaScript", "TypeScript", "React", "Next.js", "Node.js", "SQL", "PostgreSQL",
  "FastAPI", "Django", "Java", "C++", "Go", "Rust", "Docker", "Kubernetes", "AWS", "Azure",
  "Git", "HTML", "CSS", "Tailwind CSS", "Machine Learning", "Deep Learning", "PyTorch",
  "TensorFlow", "LLM Engineering", "Data Analysis", "Power BI", "Tableau", "Cybersecurity",
  "DevOps", "Cloud Architecture", "Mobile Development", "Flutter", "Swift",
  // Design & Creative
  "Figma", "UI/UX Design", "Photoshop", "Illustrator", "After Effects", "Premiere Pro",
  "Brand Identity", "3D Modeling", "Blender", "Motion Graphics", "Copywriting", "Video Editing",
  // Business, Finance & Marketing
  "Excel", "Financial Modeling", "Accounting", "Bookkeeping", "Taxation", "Auditing",
  "SAP", "QuickBooks", "Project Management", "Agile", "Scrum", "Product Management",
  "Digital Marketing", "SEO", "Google Ads", "Content Strategy", "Social Media Marketing",
  "Sales", "CRM", "Salesforce", "Business Analysis", "Supply Chain", "HR Management",
  // Healthcare, Law & Education
  "Clinical Research", "Medical Coding", "Patient Care", "Pharmacology", "Healthcare IT",
  "Legal Research", "Contract Drafting", "Compliance", "Teaching", "Curriculum Design",
  "Technical Writing", "Public Speaking", "Research", "AutoCAD", "SolidWorks", "MATLAB",
];

const QUICK_FOLLOWUPS = [
  "How many hours per week will this plan take?",
  "Are there free alternatives to these courses?",
  "What portfolio project should I build first?",
];

const PRESETS: Array<{ label: string; data: UserProfileRequest }> = [
  {
    label: "BS CS",
    data: {
      current_status: "student",
      current_role_or_field: "Computer Science",
      degree_pursuing_or_completed: "BS Computer Science",
      current_skills: ["Python", "HTML", "CSS", "Git"],
      horizon_years: 4,
      region: "global",
      goal: "Avoid entry-level AI displacement and target high-growth engineering roles.",
    },
  },
  {
    label: "Designer",
    data: {
      current_status: "working",
      current_role_or_field: "Graphic Designer",
      degree_pursuing_or_completed: "BFA Visual Communication",
      current_skills: ["Photoshop", "Illustrator", "Brand Identity", "Figma"],
      horizon_years: 3,
      region: "global",
      goal: "See which design work AI replaces and how to pivot into higher-value roles.",
    },
  },
  {
    label: "Finance",
    data: {
      current_status: "student",
      current_role_or_field: "Accounting & Finance",
      degree_pursuing_or_completed: "B.Com (Hons)",
      current_skills: ["Excel", "Financial Accounting", "Bookkeeping"],
      horizon_years: 4,
      region: "global",
      goal: "Find out if traditional accounting is worth it or if I should pivot.",
    },
  },
];

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://127.0.0.1:8000";

function formatVerdict(verdict: CareerAnalysisReport["worth_it_verdict"]) {
  switch (verdict) {
    case "worth_it_double_down":
      return {
        label: "Worth Pursuing",
        color: "text-[#31C875] border-[#31C875]/40 bg-[#31C875]/10",
      };
    case "worth_it_with_upskilling":
      return {
        label: "Worth It (With Upskilling)",
        color: "text-[#17B7C8] border-[#17B7C8]/40 bg-[#17B7C8]/10",
      };
    case "consider_pivoting":
      return {
        label: "Consider Pivoting",
        color: "text-[#E45B5B] border-[#E45B5B]/40 bg-[#E45B5B]/10",
      };
  }
}

function formatDuration(seconds: number): string {
  if (seconds < 60) {
    return `${seconds.toFixed(1)}s`;
  }
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}m ${secs}s`;
}

export function CareerCommandPanel() {
  const [status, setStatus] = useState<CurrentStatus>("student");
  const [roleOrField, setRoleOrField] = useState("Computer Science");
  const [degree, setDegree] = useState("BS Computer Science");
  const [skills, setSkills] = useState<string[]>(["Python", "HTML", "CSS", "Git"]);
  const [skillInput, setSkillInput] = useState("");
  const [horizon, setHorizon] = useState<number>(4);
  const [customHorizon, setCustomHorizon] = useState(false);
  const [region, setRegion] = useState<RegionCode>("global");
  const [goal, setGoal] = useState(
    "Avoid entry-level AI displacement and target high-growth engineering roles."
  );

  const [report, setReport] = useState<CareerAnalysisReport | null>(null);
  const [activeTab, setActiveTab] = useState<ResultTab>("overview");
  const [loading, setLoading] = useState(false);
  const [steps, setSteps] = useState<StreamStep[]>([]);
  const [stepsOpen, setStepsOpen] = useState(true);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [finalDuration, setFinalDuration] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [qaHistory, setQaHistory] = useState<FollowUpTurn[]>([]);
  const [qaInput, setQaInput] = useState("");
  const [qaLoading, setQaLoading] = useState(false);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (loading) {
      const start = Date.now();
      setElapsedSeconds(0);
      timerRef.current = setInterval(() => {
        setElapsedSeconds((Date.now() - start) / 1000);
      }, 100);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [loading]);

  const addSkill = (value?: string) => {
    const raw = value ?? skillInput;
    const cleaned = raw
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && !skills.includes(s));
    if (cleaned.length > 0) {
      setSkills((prev) => [...prev, ...cleaned].slice(0, 20));
    }
    setSkillInput("");
  };

  const filteredSuggestions =
    skillInput.trim().length > 0
      ? SUGGESTED_SKILLS.filter(
          (s) =>
            s.toLowerCase().includes(skillInput.trim().toLowerCase()) &&
            !skills.includes(s)
        ).slice(0, 6)
      : [];

  const removeSkill = (target: string) => {
    setSkills((prev) => prev.filter((s) => s !== target));
  };

  const applyPreset = (preset: UserProfileRequest) => {
    setStatus(preset.current_status);
    setRoleOrField(preset.current_role_or_field);
    setDegree(preset.degree_pursuing_or_completed || "");
    setSkills(preset.current_skills);
    setHorizon(preset.horizon_years);
    setRegion(preset.region);
    setGoal(preset.goal || "");
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (roleOrField.trim().length < 2) {
      setError("Please enter your current role or field of study.");
      return;
    }
    if (skills.length === 0) {
      setError("Please add at least one current skill.");
      return;
    }

    setLoading(true);
    setSteps([]);
    setStepsOpen(true);
    setFinalDuration(null);
    setQaHistory([]);

    try {
      const payload: UserProfileRequest = {
        current_status: status,
        current_role_or_field: roleOrField.trim(),
        degree_pursuing_or_completed: degree.trim() || null,
        current_skills: skills,
        horizon_years: horizon,
        region,
        goal: goal.trim() || null,
      };

      const res = await fetch(`${API_BASE}/api/analyze/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok || !res.body) {
        const text = await res.text();
        throw new Error(text || `Request failed with status ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() || "";

        for (const rawEvent of events) {
          const line = rawEvent
            .split("\n")
            .find((l) => l.startsWith("data: "));
          if (!line) continue;

          const parsed = JSON.parse(line.slice(6));
          if (parsed.type === "step") {
            setSteps((prev) => [
              ...prev,
              {
                step: parsed.step,
                label: parsed.label,
                elapsed: parsed.elapsed ?? 0,
              },
            ]);
          } else if (parsed.type === "result") {
            setReport(parsed.data as CareerAnalysisReport);
            setActiveTab("overview");
            setStepsOpen(false);
            setFinalDuration(parsed.elapsed ?? null);
          } else if (parsed.type === "error") {
            throw new Error(parsed.detail || "Agent execution failed.");
          }
        }
      }
    } catch {
      setError("We couldn't complete your analysis right now. Please try again in a moment.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopySummary = async () => {
    if (!report) return;
    const text = [
      `Romer 2030 Career Outlook — ${roleOrField}`,
      `AI Disruption Risk: ${report.ai_disruption_risk_score}/100 (${report.risk_level})`,
      `Verdict: ${formatVerdict(report.worth_it_verdict).label}`,
      `Summary: ${report.summary}`,
      report.recommended_courses.length > 0
        ? `Top Course: ${report.recommended_courses[0].title} (${report.recommended_courses[0].url})`
        : "",
    ]
      .filter(Boolean)
      .join("\n");

    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFollowUp = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!report || !trimmed || qaLoading) return;

    const nextHistory: FollowUpTurn[] = [
      ...qaHistory,
      { role: "user", content: trimmed },
    ];
    setQaHistory(nextHistory);
    setQaInput("");
    setQaLoading(true);

    try {
      const res = await fetch(`${API_BASE}/api/analyze/followup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile: {
            current_status: status,
            current_role_or_field: roleOrField.trim(),
            degree_pursuing_or_completed: degree.trim() || null,
            current_skills: skills,
            horizon_years: horizon,
            region,
            goal: goal.trim() || null,
          },
          report,
          question: trimmed,
          history: qaHistory,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.detail || "Follow-up request failed");
      }
      setQaHistory([...nextHistory, { role: "assistant", content: data.answer }]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not get answer.";
      setQaHistory([
        ...nextHistory,
        { role: "assistant", content: `Error: ${msg}` },
      ]);
    } finally {
      setQaLoading(false);
    }
  };

  const verdictStyle = report ? formatVerdict(report.worth_it_verdict) : null;
  const articles = report?.related_articles ?? [];
  const roadmap = report?.execution_roadmap ?? [];

  return (
    <div
      id="command-panel"
      className="flex-1 min-h-0 flex flex-col border border-[#232426] bg-[#0D0E0F] shadow-[0_24px_80px_rgba(0,0,0,0.65)]"
    >
      {/* Clean Top Bar */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-b border-[#232426] bg-[#080809] px-5 py-3">
        <div className="flex items-center gap-2.5 text-[13px] font-medium text-[#F0F1F2]">
          <span
            className={`h-2 w-2 rounded-full ${
              loading ? "bg-[#E5FD17] animate-pulse" : "bg-[#17B7C8]"
            }`}
          />
          <span>Career &amp; Future Outlook Analyzer</span>
        </div>

        <span
          className={`rounded-[4px] border px-2.5 py-0.5 text-[12px] font-medium ${
            loading
              ? "border-[#E5FD17]/40 bg-[#E5FD17]/10 text-[#E5FD17]"
              : report
              ? "border-[#31C875]/40 bg-[#31C875]/10 text-[#31C875]"
              : "border-[#232426] bg-[#151617] text-[#8E9299]"
          }`}
        >
          {loading
            ? `Analyzing (${formatDuration(elapsedSeconds)})`
            : report
            ? "Report Ready"
            : "Ready"}
        </span>
      </div>

      {/* Main 12-Col Single-Screen Split */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
        {/* LEFT: Profile Intake Form (4 cols) */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-4 lg:overflow-y-auto border-b lg:border-b-0 lg:border-r border-[#232426] p-4 lg:p-5 space-y-3.5 bg-[#0D0E0F] flex flex-col justify-between"
        >
          <div className="space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-medium text-[#F0F1F2]">
                Your Profile
              </span>
              <div className="flex gap-1.5">
                {PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => applyPreset(p.data)}
                    className="rounded-[4px] border border-[#232426] bg-[#151617] px-2.5 py-1 text-[11px] text-[#8E9299] transition-colors hover:border-[#3A3C40] hover:text-[#F0F1F2]"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Status */}
            <div>
              <label className="block text-[12px] text-[#8E9299] mb-1.5">
                Current status
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {(
                  [
                    { id: "student", label: "Student" },
                    { id: "working", label: "Working" },
                    { id: "freelancer", label: "Freelance" },
                    { id: "career_switcher", label: "Switch" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setStatus(opt.id)}
                    className={`rounded-[4px] border px-2 py-1.5 text-center text-[12px] transition-colors ${
                      status === opt.id
                        ? "border-[#5E6BFF] bg-[#5E6BFF]/10 text-[#F0F1F2]"
                        : "border-[#232426] bg-[#151617] text-[#8E9299] hover:text-[#F0F1F2]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Role / Field & Degree */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
              <div>
                <label className="block text-[12px] text-[#8E9299] mb-1">
                  Role or field of study
                </label>
                <input
                  type="text"
                  value={roleOrField}
                  onChange={(e) => setRoleOrField(e.target.value)}
                  placeholder="e.g., Computer Science, BBA"
                  className="w-full rounded-[4px] border border-[#232426] bg-[#151617] px-3 py-1.5 text-[13px] text-[#F0F1F2] placeholder-[#454A51] focus:border-[#5E6BFF] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12px] text-[#8E9299] mb-1">
                  Degree pursuing or completed
                </label>
                <input
                  type="text"
                  value={degree}
                  onChange={(e) => setDegree(e.target.value)}
                  placeholder="e.g., BS CS, B.Com"
                  className="w-full rounded-[4px] border border-[#232426] bg-[#151617] px-3 py-1.5 text-[13px] text-[#F0F1F2] placeholder-[#454A51] focus:border-[#5E6BFF] focus:outline-none"
                />
              </div>
            </div>

            {/* Skills */}
            <div className="relative">
              <label className="block text-[12px] text-[#8E9299] mb-1">
                Current skills
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addSkill();
                    }
                  }}
                  placeholder="Type any skill (e.g. Python, Excel, Figma)..."
                  className="flex-1 rounded-[4px] border border-[#232426] bg-[#151617] px-3 py-1.5 text-[13px] text-[#F0F1F2] placeholder-[#454A51] focus:border-[#5E6BFF] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => addSkill()}
                  className="inline-flex items-center justify-center rounded-[4px] border border-[#232426] bg-[#151617] px-2.5 text-[#F0F1F2] hover:bg-[#191A1C]"
                  aria-label="Add skill"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              {filteredSuggestions.length > 0 && (
                <div className="absolute z-20 mt-1 w-full rounded-[4px] border border-[#232426] bg-[#151617] shadow-lg">
                  {filteredSuggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => addSkill(s)}
                      className="flex w-full items-center justify-between px-3 py-1.5 text-left text-[12px] text-[#F0F1F2] hover:bg-[#191A1C]"
                    >
                      <span>{s}</span>
                      <span className="text-[11px] text-[#6E737B]">+ Add</span>
                    </button>
                  ))}
                </div>
              )}
              <div className="mt-2 flex flex-wrap gap-1.5">
                {skills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1 rounded-[4px] border border-[#232426] bg-[#191A1C] px-2.5 py-0.5 text-[12px] text-[#F0F1F2]"
                  >
                    {skill}
                    <button
                      type="button"
                      onClick={() => removeSkill(skill)}
                      className="text-[#6E737B] hover:text-[#E45B5B]"
                      aria-label={`Remove ${skill}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Horizon & Region */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[12px] text-[#8E9299] mb-1">
                  Horizon (Years)
                </label>
                <div className="grid grid-cols-3 gap-1">
                  {([3, 4] as const).map((yr) => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => {
                        setCustomHorizon(false);
                        setHorizon(yr);
                      }}
                      className={`rounded-[4px] border px-1.5 py-1.5 text-[12px] font-medium transition-colors ${
                        !customHorizon && horizon === yr
                          ? "border-[#17B7C8] bg-[#17B7C8]/10 text-[#17B7C8]"
                          : "border-[#232426] bg-[#151617] text-[#8E9299] hover:text-[#F0F1F2]"
                      }`}
                    >
                      {yr}Y
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setCustomHorizon(true)}
                    className={`rounded-[4px] border px-1.5 py-1.5 text-[11px] font-medium transition-colors ${
                      customHorizon
                        ? "border-[#17B7C8] bg-[#17B7C8]/10 text-[#17B7C8]"
                        : "border-[#232426] bg-[#151617] text-[#8E9299] hover:text-[#F0F1F2]"
                    }`}
                  >
                    Custom
                  </button>
                </div>
                {customHorizon && (
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={horizon}
                    onChange={(e) => {
                      const val = Math.max(1, Math.min(10, Number(e.target.value) || 1));
                      setHorizon(val);
                    }}
                    placeholder="1–10"
                    className="mt-1.5 w-full rounded-[4px] border border-[#17B7C8]/60 bg-[#151617] px-2.5 py-1 text-[12px] text-[#F0F1F2] focus:outline-none"
                  />
                )}
              </div>

              <div>
                <label className="block text-[12px] text-[#8E9299] mb-1">
                  Region
                </label>
                <select
                  value={region}
                  onChange={(e) => setRegion(e.target.value as RegionCode)}
                  className="w-full rounded-[4px] border border-[#232426] bg-[#151617] px-2.5 py-1.5 text-[12px] text-[#F0F1F2] focus:border-[#5E6BFF] focus:outline-none"
                >
                  {REGION_OPTIONS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Goal */}
            <div>
              <label className="block text-[12px] text-[#8E9299] mb-1">
                Primary goal or concern
              </label>
              <textarea
                rows={2}
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                placeholder="What do you want to optimize for?"
                className="w-full rounded-[4px] border border-[#232426] bg-[#151617] px-3 py-1.5 text-[13px] text-[#F0F1F2] placeholder-[#454A51] focus:border-[#5E6BFF] focus:outline-none resize-none"
              />
            </div>

            {error && (
              <div className="rounded-[4px] border border-[#E45B5B]/40 bg-[#E45B5B]/10 p-2.5 text-[12px] text-[#F0F1F2]">
                {error}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-[4px] bg-[#EDEEF0] px-4 py-2.5 text-[13px] font-medium text-[#070708] transition-colors hover:bg-white disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Working ({formatDuration(elapsedSeconds)})...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Analyze My {horizon}-Year Outlook
              </>
            )}
          </button>
        </form>

        {/* RIGHT: Single-Screen Tabbed Workspace (8 cols) */}
        <div className="lg:col-span-8 flex flex-col min-h-0 bg-[#101112]">
          {/* Live Agent Execution Trace */}
          {(loading || steps.length > 0) && (
            <div className="shrink-0 border-b border-[#232426] bg-[#080809]">
              <button
                type="button"
                onClick={() => setStepsOpen((o) => !o)}
                className="flex w-full items-center justify-between px-5 py-2.5 text-left transition-colors hover:bg-[#0D0E0F]"
              >
                <div className="flex items-center gap-2.5">
                  {loading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#17B7C8]" />
                  ) : (
                    <Check className="h-3.5 w-3.5 text-[#31C875]" />
                  )}
                  <span className="text-[12px] font-medium text-[#F0F1F2]">
                    {loading
                      ? `Working for ${formatDuration(elapsedSeconds)}...`
                      : `Completed in ${formatDuration(
                          finalDuration ?? elapsedSeconds
                        )} (${steps.length} steps)`}
                  </span>
                </div>
                {stepsOpen ? (
                  <ChevronUp className="h-4 w-4 text-[#6E737B]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[#6E737B]" />
                )}
              </button>

              {stepsOpen && (
                <div className="border-t border-[#232426] px-5 py-2.5 space-y-1.5 bg-[#070708]/60">
                  {steps.map((s, idx) => {
                    const isLastActive = loading && idx === steps.length - 1;
                    return (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-3 text-[12px]"
                      >
                        <div className="flex items-center gap-2">
                          {isLastActive ? (
                            <span className="h-2 w-2 shrink-0 rounded-full bg-[#17B7C8] animate-pulse" />
                          ) : (
                            <Check className="h-3 w-3 shrink-0 text-[#31C875]" />
                          )}
                          <span
                            className={
                              isLastActive ? "text-[#F0F1F2]" : "text-[#8E9299]"
                            }
                          >
                            {s.label}
                          </span>
                        </div>
                        <span className="shrink-0 text-[11px] text-[#6E737B]">
                          +{s.elapsed.toFixed(1)}s
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Tab Bar (shown when report exists) */}
          {report && (
            <div className="shrink-0 flex flex-wrap items-center gap-1 border-b border-[#232426] bg-[#080809] px-5 pt-2">
              {(
                [
                  { id: "overview", label: "Overview" },
                  { id: "tasks", label: "Tasks & Scope" },
                  {
                    id: "pivots",
                    label: `Pivot Paths (${report.pivot_options.length})`,
                  },
                  {
                    id: "roadmap",
                    label: `12-Week Plan (${roadmap.length})`,
                  },
                  {
                    id: "courses",
                    label: `Courses (${report.recommended_courses.length})`,
                  },
                  {
                    id: "news",
                    label: `News (${articles.length})`,
                  },
                  {
                    id: "followup",
                    label: "Ask AI",
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative px-3.5 py-2 text-[13px] font-medium transition-colors ${
                    activeTab === tab.id
                      ? "text-[#F0F1F2] after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:bg-[#5E6BFF]"
                      : "text-[#8E9299] hover:text-[#F0F1F2]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}

          {/* Scrollable Tab Content Area */}
          <div className="flex-1 min-h-0 overflow-y-auto p-5 lg:p-6">
            {!report && !loading && (
              <div className="h-full min-h-[340px] flex flex-col items-center justify-center rounded-[4px] border border-dashed border-[#232426] bg-[#080809] p-8 text-center">
                <h3 className="font-display text-[22px] font-medium tracking-[-0.03em] text-[#F0F1F2]">
                  Ready to analyze your {horizon}-year outlook
                </h3>
                <p className="mt-2 max-w-[440px] text-[14px] leading-relaxed text-[#8E9299]">
                  Fill in your current role or degree and skills on the left, then click{" "}
                  <span className="text-[#F0F1F2]">Analyze My {horizon}-Year Outlook</span>{" "}
                  to get live market trends, news, pivot options, and verified courses.
                </p>
              </div>
            )}

            {report && verdictStyle && activeTab === "overview" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="rounded-[4px] border border-[#232426] bg-[#080809] p-5">
                    <div className="text-[12px] font-medium text-[#8E9299]">
                      AI Disruption Risk
                    </div>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="font-display text-[36px] font-medium tracking-[-0.04em] text-[#F0F1F2]">
                        {report.ai_disruption_risk_score}
                      </span>
                      <span className="text-[13px] text-[#6E737B]">/ 100</span>
                      <span className="ml-auto text-[12px] font-medium capitalize text-[#17B7C8]">
                        {report.risk_level}
                      </span>
                    </div>
                    <div className="mt-3 h-1.5 w-full bg-[#1B1C1E]">
                      <div
                        className="h-full bg-[#5E6BFF] transition-all duration-500"
                        style={{ width: `${report.ai_disruption_risk_score}%` }}
                      />
                    </div>
                  </div>

                  <div className="md:col-span-2 rounded-[4px] border border-[#232426] bg-[#080809] p-5 flex flex-col justify-between">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[12px] font-medium text-[#8E9299]">
                        Strategic Verdict
                      </span>
                      <span
                        className={`rounded-[4px] border px-2.5 py-0.5 text-[12px] font-medium ${verdictStyle.color}`}
                      >
                        {verdictStyle.label}
                      </span>
                    </div>
                    <p className="mt-2.5 text-[14px] leading-relaxed text-[#F0F1F2]">
                      {report.summary}
                    </p>
                  </div>
                </div>

                <div className="rounded-[4px] border border-[#232426] bg-[#080809] p-5 space-y-2.5">
                  <div className="text-[12px] font-medium text-[#8E9299]">
                    {horizon}-Year Scope &amp; Recommendation
                  </div>
                  <p className="text-[14px] leading-relaxed text-[#F0F1F2]">
                    {report.future_scope_outlook}
                  </p>
                  <p className="text-[13px] leading-relaxed text-[#8E9299]">
                    {report.verdict_explanation}
                  </p>
                </div>
              </div>
            )}

            {report && activeTab === "tasks" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-[4px] border border-[#232426] bg-[#080809] p-5">
                  <div className="mb-3 flex items-center justify-between text-[13px] font-medium text-[#E45B5B]">
                    <span>Tasks AI Will Automate</span>
                    <span className="text-[12px] text-[#8E9299]">High Exposure</span>
                  </div>
                  <ul className="space-y-2.5 text-[13px] text-[#9A9DA3]">
                    {report.task_breakdown.tasks_ai_will_automate.map((t, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#E45B5B]" />
                        <span>{t}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-[4px] border border-[#232426] bg-[#080809] p-5">
                  <div className="mb-3 flex items-center justify-between text-[13px] font-medium text-[#31C875]">
                    <span>Human-Led Tasks</span>
                    <span className="text-[12px] text-[#8E9299]">Resilient</span>
                  </div>
                  <ul className="space-y-2.5 text-[13px] text-[#F0F1F2]">
                    {report.task_breakdown.tasks_staying_human.map((t, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#31C875]" />
                        <span>{t}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {report && activeTab === "pivots" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {report.pivot_options.map((opt, idx) => (
                  <div
                    key={idx}
                    className="rounded-[4px] border border-[#232426] bg-[#080809] p-5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-display text-[16px] font-medium text-[#F0F1F2]">
                        {opt.role_title}
                      </h4>
                      <span className="text-[12px] font-medium capitalize text-[#17B7C8]">
                        {opt.demand_outlook.replace("_", " ")}
                      </span>
                    </div>
                    <p className="text-[13px] leading-relaxed text-[#8E9299]">
                      {opt.why_it_fits}
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {opt.skills_to_add.map((s) => (
                        <span
                          key={s}
                          className="rounded-[4px] border border-[#232426] bg-[#151617] px-2.5 py-0.5 text-[12px] text-[#F0F1F2]"
                        >
                          + {s}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {report && activeTab === "roadmap" && (
              <div className="space-y-3">
                {roadmap.length === 0 ? (
                  <div className="rounded-[4px] border border-[#232426] bg-[#080809] p-6 text-center text-[13px] text-[#8E9299]">
                    No roadmap phases were generated for this query.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {roadmap.map((phase, idx) => (
                      <div
                        key={idx}
                        className="rounded-[4px] border border-[#232426] bg-[#080809] p-5 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[12px] font-medium text-[#17B7C8]">
                            {phase.weeks}
                          </span>
                          <span className="text-[12px] text-[#8E9299]">
                            {phase.hours_per_week} hrs/week
                          </span>
                        </div>
                        <h4 className="font-display text-[16px] font-medium text-[#F0F1F2]">
                          {phase.title}
                        </h4>
                        <p className="text-[13px] leading-relaxed text-[#9A9DA3]">
                          <span className="text-[#F0F1F2] font-medium">Deliverable:</span>{" "}
                          {phase.deliverable}
                        </p>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {phase.focus_skills.map((s) => (
                            <span
                              key={s}
                              className="rounded-[4px] border border-[#232426] bg-[#151617] px-2.5 py-0.5 text-[12px] text-[#F0F1F2]"
                            >
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {report && activeTab === "courses" && (
              <div className="space-y-2.5">
                {report.recommended_courses.map((course, idx) => (
                  <a
                    key={idx}
                    href={course.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-start justify-between gap-4 rounded-[4px] border border-[#232426] bg-[#080809] p-4 transition-colors hover:border-[#5E6BFF]"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-[15px] font-medium text-[#F0F1F2] group-hover:text-[#5E6BFF]">
                          {course.title}
                        </span>
                        <span className="rounded-[4px] border border-[#232426] bg-[#151617] px-2 py-0.5 text-[11px] text-[#8E9299]">
                          {course.platform}
                        </span>
                        <span className="text-[12px] capitalize text-[#17B7C8]">
                          {course.level}
                        </span>
                      </div>
                      <p className="mt-1 text-[13px] text-[#8E9299]">
                        {course.why_recommended}
                      </p>
                    </div>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-[#6E737B] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#F0F1F2]" />
                  </a>
                ))}
              </div>
            )}

            {report && activeTab === "news" && (
              <div className="space-y-2.5">
                {articles.length === 0 ? (
                  <div className="rounded-[4px] border border-[#232426] bg-[#080809] p-6 text-center text-[13px] text-[#8E9299]">
                    No related news articles were returned for this query.
                  </div>
                ) : (
                  articles.map((article, idx) => (
                    <a
                      key={idx}
                      href={article.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-start justify-between gap-4 rounded-[4px] border border-[#232426] bg-[#080809] p-4 transition-colors hover:border-[#5E6BFF]"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Newspaper className="h-3.5 w-3.5 text-[#17B7C8]" />
                          <span className="font-display text-[15px] font-medium text-[#F0F1F2] group-hover:text-[#5E6BFF]">
                            {article.title}
                          </span>
                          <span className="rounded-[4px] border border-[#232426] bg-[#151617] px-2 py-0.5 text-[11px] text-[#8E9299]">
                            {article.source}
                          </span>
                          {article.published_date && (
                            <span className="text-[11px] text-[#6E737B]">
                              {article.published_date}
                            </span>
                          )}
                        </div>
                        {article.snippet && (
                          <p className="mt-1.5 text-[13px] leading-relaxed text-[#8E9299]">
                            {article.snippet}
                          </p>
                        )}
                      </div>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-[#6E737B] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#F0F1F2]" />
                    </a>
                  ))
                )}
              </div>
            )}

            {report && activeTab === "followup" && (
              <div className="flex flex-col h-full min-h-[300px] justify-between gap-4">
                <div className="space-y-3">
                  {qaHistory.length === 0 && (
                    <div className="rounded-[4px] border border-[#232426] bg-[#080809] p-4 space-y-3">
                      <div className="flex items-center gap-2 text-[13px] font-medium text-[#F0F1F2]">
                        <MessageSquare className="h-4 w-4 text-[#17B7C8]" />
                        <span>Ask a follow-up question about your report</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {QUICK_FOLLOWUPS.map((q) => (
                          <button
                            key={q}
                            type="button"
                            onClick={() => handleFollowUp(q)}
                            className="rounded-[4px] border border-[#232426] bg-[#151617] px-3 py-1.5 text-[12px] text-[#8E9299] transition-colors hover:border-[#5E6BFF] hover:text-[#F0F1F2]"
                          >
                            {q}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {qaHistory.map((turn, idx) => (
                    <div
                      key={idx}
                      className={`rounded-[4px] border p-3.5 text-[13px] leading-relaxed ${
                        turn.role === "user"
                          ? "border-[#5E6BFF]/40 bg-[#5E6BFF]/10 text-[#F0F1F2]"
                          : "border-[#232426] bg-[#080809] text-[#F0F1F2]"
                      }`}
                    >
                      <div className="mb-1 text-[11px] font-medium text-[#8E9299]">
                        {turn.role === "user" ? "You" : "Career Advisor"}
                      </div>
                      <div className="whitespace-pre-wrap">{turn.content}</div>
                    </div>
                  ))}

                  {qaLoading && (
                    <div className="flex items-center gap-2 text-[12px] text-[#8E9299]">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#17B7C8]" />
                      <span>Thinking...</span>
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={qaInput}
                    onChange={(e) => setQaInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleFollowUp(qaInput);
                      }
                    }}
                    placeholder="Ask about hours/week, free alternatives, projects..."
                    className="flex-1 rounded-[4px] border border-[#232426] bg-[#151617] px-3 py-2 text-[13px] text-[#F0F1F2] placeholder-[#454A51] focus:border-[#5E6BFF] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={qaLoading || !qaInput.trim()}
                    onClick={() => handleFollowUp(qaInput)}
                    className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#EDEEF0] px-4 py-2 text-[13px] font-medium text-[#070708] hover:bg-white disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Ask
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Pinned Bottom Action Bar */}
          {report && (
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-t border-[#232426] bg-[#080809] px-5 py-3">
              <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#8E9299]">
                <span>{report.sources_used.length} verified sources</span>
                {report.active_integrations && report.active_integrations.length > 0 && (
                  <>
                    <span className="text-[#454A51]">·</span>
                    <span className="text-[#17B7C8]">
                      {report.active_integrations.join(", ")}
                    </span>
                  </>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setReport(null);
                    setSteps([]);
                    setFinalDuration(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#232426] bg-[#151617] px-3 py-1.5 text-[12px] text-[#8E9299] hover:text-[#F0F1F2]"
                >
                  <RotateCcw className="h-3 w-3" />
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => downloadMarkdownReport(report, roleOrField, horizon)}
                  className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#232426] bg-[#151617] px-3 py-1.5 text-[12px] text-[#F0F1F2] hover:border-[#3A3C40]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export .md
                </button>
                <button
                  type="button"
                  onClick={() => downloadCalendarICS(report, roleOrField)}
                  className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#232426] bg-[#151617] px-3 py-1.5 text-[12px] text-[#F0F1F2] hover:border-[#3A3C40]"
                >
                  <Calendar className="h-3.5 w-3.5" />
                  Calendar .ics
                </button>
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#232426] bg-[#151617] px-3 py-1.5 text-[12px] text-[#F0F1F2] hover:border-[#3A3C40]"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#31C875]" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Share summary
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
