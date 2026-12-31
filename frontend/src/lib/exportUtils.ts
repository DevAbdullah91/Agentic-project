import type { CareerAnalysisReport } from "@/types/career";

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "career-outlook";
}

export function downloadMarkdownReport(
  report: CareerAnalysisReport,
  roleOrField: string,
  horizonYears: number
) {
  const lines: string[] = [
    `# Career Outlook Report: ${roleOrField} (${horizonYears}-Year Horizon)`,
    "",
    `**AI Disruption Risk:** ${report.ai_disruption_risk_score}/100 (${report.risk_level})`,
    `**Verdict:** ${report.worth_it_verdict.replace(/_/g, " ")}`,
    "",
    "## Executive Summary",
    report.summary,
    "",
    `## ${horizonYears}-Year Market Outlook`,
    report.future_scope_outlook,
    "",
    report.verdict_explanation,
    "",
    "## Tasks AI Will Automate",
    ...report.task_breakdown.tasks_ai_will_automate.map((t) => `- ${t}`),
    "",
    "## Human-Led Tasks",
    ...report.task_breakdown.tasks_staying_human.map((t) => `- ${t}`),
    "",
  ];

  if (report.pivot_options.length > 0) {
    lines.push("## Pivot & Adjacent Roles");
    for (const opt of report.pivot_options) {
      lines.push(`### ${opt.role_title} (${opt.demand_outlook.replace("_", " ")})`);
      lines.push(opt.why_it_fits);
      lines.push(`- Skills to add: ${opt.skills_to_add.join(", ")}`);
      lines.push("");
    }
  }

  if (report.execution_roadmap && report.execution_roadmap.length > 0) {
    lines.push("## 12-Week Execution Roadmap");
    for (const phase of report.execution_roadmap) {
      lines.push(`### ${phase.weeks}: ${phase.title} (${phase.hours_per_week} hrs/week)`);
      lines.push(`- Focus skills: ${phase.focus_skills.join(", ")}`);
      lines.push(`- Deliverable: ${phase.deliverable}`);
      lines.push("");
    }
  }

  if (report.recommended_courses.length > 0) {
    lines.push("## Recommended Courses");
    for (const c of report.recommended_courses) {
      lines.push(`- [${c.title}](${c.url}) (${c.platform}, ${c.level}) — ${c.why_recommended}`);
    }
    lines.push("");
  }

  if (report.related_articles && report.related_articles.length > 0) {
    lines.push("## Related News & Articles");
    for (const a of report.related_articles) {
      const dateStr = a.published_date ? `, ${a.published_date}` : "";
      lines.push(`- [${a.title}](${a.url}) (${a.source}${dateStr})`);
    }
    lines.push("");
  }

  triggerDownload(
    `${slugify(roleOrField)}-career-outlook.md`,
    lines.join("\n"),
    "text/markdown;charset=utf-8"
  );
}

function formatIcsDate(date: Date): string {
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(date.getUTCDate()).padStart(2, "0");
  return `${yyyy}${mm}${dd}`;
}

export function downloadCalendarICS(
  report: CareerAnalysisReport,
  roleOrField: string
) {
  const phases =
    report.execution_roadmap && report.execution_roadmap.length > 0
      ? report.execution_roadmap
      : [
          {
            weeks: "Weeks 1–3",
            title: "Core Skill Foundations",
            focus_skills: report.pivot_options[0]?.skills_to_add.slice(0, 2) || ["Core Foundations"],
            deliverable: "Complete first recommended course & small proof-of-concept.",
            hours_per_week: 6,
          },
          {
            weeks: "Weeks 4–6",
            title: "Applied Project Build",
            focus_skills: report.pivot_options[0]?.skills_to_add || ["Applied Practice"],
            deliverable: "Build & publish a portfolio project on GitHub.",
            hours_per_week: 6,
          },
        ];

  // Start next Monday
  const now = new Date();
  const daysUntilMonday = ((8 - now.getDay()) % 7) || 7;
  const startDate = new Date(
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() + daysUntilMonday)
  );

  const events = phases.map((phase, idx) => {
    const phaseStart = new Date(startDate);
    phaseStart.setUTCDate(startDate.getUTCDate() + idx * 21);
    const phaseEnd = new Date(phaseStart);
    phaseEnd.setUTCDate(phaseStart.getUTCDate() + 21);

    const desc = [
      `Skills: ${phase.focus_skills.join(", ")}`,
      `Deliverable: ${phase.deliverable}`,
      `Target commitment: ${phase.hours_per_week} hrs/week`,
    ]
      .join("\\n")
      .replace(/,/g, "\\,");

    return [
      "BEGIN:VEVENT",
      `UID:romer-${Date.now()}-${idx}@career-outlook`,
      `DTSTAMP:${formatIcsDate(now)}T000000Z`,
      `DTSTART;VALUE=DATE:${formatIcsDate(phaseStart)}`,
      `DTEND;VALUE=DATE:${formatIcsDate(phaseEnd)}`,
      `SUMMARY:${phase.weeks}: ${phase.title} (${roleOrField})`,
      `DESCRIPTION:${desc}`,
      "END:VEVENT",
    ].join("\r\n");
  });

  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Romer Career Outlook//12-Week Roadmap//EN",
    ...events,
    "END:VCALENDAR",
  ].join("\r\n");

  triggerDownload(
    `${slugify(roleOrField)}-12-week-roadmap.ics`,
    ics,
    "text/calendar;charset=utf-8"
  );
}
