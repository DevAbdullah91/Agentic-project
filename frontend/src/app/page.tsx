import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { BackendWarmup } from "@/components/BackendWarmup";
import { OscillationChart, WireframeFigures } from "@/components/TelemetryChart";

const TIMELINE_STEPS = [
  {
    tag: "STATUS: ACTIVE",
    title: "Profile ingestion",
    desc: "Capture current degree, skills, and 3–4 year horizon.",
    metric: "SCHEMA: PYDANTIC_V2",
    active: true,
  },
  {
    tag: "REF: 0X21_B",
    title: "Live web search",
    desc: "Query real-time market reports and AI impact studies.",
    metric: "GROUNDING: LIVE_URL",
    active: false,
  },
  {
    tag: "DELTA: VAR_S",
    title: "Risk & pivot map",
    desc: "Separate automatable tasks from resilient human roles.",
    metric: "HORIZON: 2027–2030",
    active: false,
  },
  {
    tag: "LOOP: STABLE",
    title: "Course roadmap",
    desc: "Surface verified courses and platforms with real links.",
    metric: "LINKS: VERIFIED",
    active: false,
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#070708] text-[#F0F1F2]">
      <BackendWarmup />
      <Navbar />

      {/* Section 1: Hero & Telemetry Showcase (redirects to /playground for action) */}
      <section className="mx-auto max-w-[1360px] px-6 pt-16 pb-20 lg:px-10 lg:pt-24">
        <div className="max-w-[780px]">
          <h1 className="font-display text-[44px] sm:text-[60px] lg:text-[72px] font-medium leading-[1.04] tracking-[-0.048em] text-[#F0F1F2]">
            The career command layer for the AI era.
          </h1>
          <p className="mt-6 max-w-[600px] text-[18px] leading-[1.6] text-[#8E9299]">
            Analyze your degree, current role, and skills against 2027–2030 market shifts.
            Get an honest automation breakdown, pivot options, and live-searched courses.
          </p>
        </div>

        <div className="mt-9 mb-14 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/playground"
              className="inline-flex items-center justify-center gap-2 rounded-[4px] bg-[#EDEEF0] px-6 py-3 text-[14px] font-medium text-[#070708] transition-colors hover:bg-white"
            >
              Open Playground
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#architecture"
              className="inline-flex items-center justify-center rounded-[4px] border border-[#232426] bg-[#151617] px-6 py-3 text-[14px] font-medium text-[#F0F1F2] transition-colors hover:border-[#3A3C40] hover:bg-[#191A1C]"
            >
              View methodology
            </a>
          </div>

          <Link
            href="/playground"
            className="inline-flex items-center gap-2 font-mono text-[12px] text-[#8E9299] transition-colors hover:text-[#F0F1F2]"
          >
            <span>Live operating layer</span>
            <span className="text-[#454A51]">/</span>
            <span className="text-[#17B7C8]">romer-outlook.app/playground</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Landing Telemetry Preview Panel (matches Stitch Hero Dashboard) */}
        <div className="border border-[#232426] bg-[#0D0E0F] shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#232426] bg-[#080809] px-5 py-3">
            <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.1em] text-[#8E9299]">
              <span className="h-2 w-2 rounded-full bg-[#17B7C8]" />
              <span>SYSTEM_HASH 0xAF92_ALPHA</span>
              <span className="hidden sm:inline text-[#454A51]">|</span>
              <span className="hidden sm:inline text-[#6E737B]">
                LIVE_TELEMETRY_PREVIEW
              </span>
            </div>
            <Link
              href="/playground"
              className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#17B7C8] hover:underline"
            >
              Launch interactive analyzer →
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left Metric Stack */}
            <div className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-[#232426] p-5 space-y-4">
              <div className="border border-[#232426] bg-[#080809] p-4">
                <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#6E737B]">
                  ROLES_TRACKED
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="font-display text-[28px] font-medium text-[#F0F1F2]">
                    4,291
                  </span>
                  <span className="font-mono text-[10px] text-[#17B7C8]">ACTV</span>
                </div>
              </div>
              <div className="border border-[#232426] bg-[#080809] p-4">
                <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#6E737B]">
                  GROUNDING_ACCURACY
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="font-display text-[28px] font-medium text-[#F0F1F2]">
                    98.4%
                  </span>
                  <span className="font-mono text-[10px] text-[#5E6BFF]">LIVE_URL</span>
                </div>
              </div>
              <div className="border border-[#232426] bg-[#080809] p-4">
                <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#6E737B]">
                  FORECAST_HORIZON
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="font-display text-[28px] font-medium text-[#F0F1F2]">
                    3–4 YR
                  </span>
                  <span className="font-mono text-[10px] text-[#8E9299]">2027–2030</span>
                </div>
              </div>
            </div>

            {/* Center Chart */}
            <div className="lg:col-span-6 border-b lg:border-b-0 lg:border-r border-[#232426] p-5 flex flex-col justify-between bg-[#101112]">
              <OscillationChart riskScore={38} horizonYears={4} />
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border border-[#232426] bg-[#080809] px-4 py-3">
                <span className="font-mono text-[11px] text-[#8E9299]">
                  Test your own degree, job, and skills in the live Playground.
                </span>
                <Link
                  href="/playground"
                  className="rounded-[4px] bg-[#EDEEF0] px-3.5 py-1.5 text-[12px] font-medium text-[#070708] hover:bg-white"
                >
                  Try Playground →
                </Link>
              </div>
            </div>

            {/* Right Signal Summary */}
            <div className="lg:col-span-3 p-5 space-y-4">
              <div className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#6E737B]">
                SIGNAL_SUMMARY
              </div>
              <div className="space-y-2.5 font-mono text-[11px]">
                <div className="border border-[#232426] bg-[#080809] p-3 flex items-center justify-between">
                  <span className="text-[#8E9299]">WEB_SEARCH_TOOL</span>
                  <span className="text-[#31C875]">OK // LIVE</span>
                </div>
                <div className="border border-[#232426] bg-[#080809] p-3 flex items-center justify-between">
                  <span className="text-[#8E9299]">9ROUTER_GATEWAY</span>
                  <span className="text-[#17B7C8]">ACTIVE</span>
                </div>
                <div className="border border-[#232426] bg-[#080809] p-3 flex items-center justify-between">
                  <span className="text-[#8E9299]">STREAMING_STEPS</span>
                  <span className="text-[#5E6BFF]">SSE_READY</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Architecture Simplified (3 Wireframe Figures) */}
      <section
        id="architecture"
        className="border-t border-[#232426] bg-[#080809] py-24"
      >
        <div className="mx-auto max-w-[1360px] px-6 lg:px-10">
          <div className="mx-auto mb-14 max-w-[700px] text-center">
            <h2 className="font-display text-[36px] sm:text-[48px] font-medium leading-[1.08] tracking-[-0.045em] text-[#F0F1F2]">
              Career clarity, simplified.
              <br />
              Signal over noise.
            </h2>
          </div>

          <WireframeFigures />
        </div>
      </section>

      {/* Section 3: 4-Column Horizontal Timeline */}
      <section id="timeline" className="border-t border-[#232426] bg-[#070708] py-24">
        <div className="mx-auto max-w-[1360px] px-6 lg:px-10">
          <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#6E737B]">
                AGENT_PIPELINE // 4-STAGE EXECUTION
              </span>
              <h2 className="mt-2 font-display text-[34px] sm:text-[44px] font-medium leading-[1.1] tracking-[-0.04em] text-[#F0F1F2]">
                Guide every decision forward
              </h2>
            </div>
            <p className="max-w-[400px] text-[14px] leading-relaxed text-[#8E9299]">
              Watch every reasoning and web-search step stream live in the Playground—just
              like ChatGPT or Claude—backed by verified URLs.
            </p>
          </div>

          <div className="relative pt-6">
            <div className="hidden md:block absolute top-[30px] left-0 right-0 h-[1px] bg-[#242528]" />
            <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
              {TIMELINE_STEPS.map((step) => (
                <div key={step.tag} className="relative">
                  <div className="mb-6 flex items-center gap-3">
                    <span
                      className={`relative z-10 h-3 w-3 rounded-full border ${
                        step.active
                          ? "border-[#17B7C8] bg-[#17B7C8] shadow-[0_0_12px_rgba(23,183,200,0.6)]"
                          : "border-[#3A3C40] bg-[#070708]"
                      }`}
                    />
                    <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#6E737B]">
                      {step.tag}
                    </span>
                  </div>
                  <h3 className="font-display text-[19px] font-medium text-[#F0F1F2]">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-[#8E9299]">
                    {step.desc}
                  </p>
                  <div className="mt-4 inline-block rounded-[3px] border border-[#232426] bg-[#0D0E0F] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[#17B7C8]">
                    {step.metric}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Asymmetric High-Contrast Insight Cards */}
      <section id="signals" className="border-t border-[#232426] bg-[#080809] py-20">
        <div className="mx-auto max-w-[1360px] px-6 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 rounded-xl bg-[#DCEAFF] p-8 lg:p-10 text-[#070708] flex flex-col justify-between min-h-[220px]">
              <p className="font-display text-[22px] sm:text-[28px] font-medium leading-[1.25] tracking-[-0.03em]">
                &ldquo;Knowing which 40% of my tasks AI would automate gave me a clear
                3-year plan instead of panic.&rdquo;
              </p>
              <div className="mt-6 flex items-center justify-between font-mono text-[12px] uppercase tracking-[0.06em]">
                <span className="font-semibold">Mara Chen — Product & CS Graduate</span>
                <span className="opacity-60">HORIZON: 4YR</span>
              </div>
            </div>

            <div className="rounded-xl bg-[#E5FD17] p-8 lg:p-10 text-[#070708] flex flex-col justify-between min-h-[220px]">
              <p className="font-display text-[20px] sm:text-[22px] font-medium leading-[1.28] tracking-[-0.03em]">
                &ldquo;Real course links and a concrete pivot path in 10 seconds.&rdquo;
              </p>
              <div className="mt-6 font-mono text-[12px] uppercase tracking-[0.06em]">
                <span className="font-semibold">Ivo Patel</span>
                <span className="block opacity-70">Operations Analyst</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 5: Final CTA */}
      <section className="border-t border-[#232426] bg-[#070708] py-24">
        <div className="mx-auto max-w-[820px] px-6 text-center">
          <h2 className="font-display text-[40px] sm:text-[56px] font-medium leading-[1.06] tracking-[-0.045em] text-[#F0F1F2]">
            Plan with clarity.
            <br />
            Move ahead of the shift.
          </h2>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/playground"
              className="inline-flex items-center justify-center gap-2 rounded-[4px] bg-[#EDEEF0] px-6 py-3 text-[14px] font-medium text-[#070708] transition-colors hover:bg-white"
            >
              Open Playground
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#architecture"
              className="inline-flex items-center justify-center rounded-[4px] border border-[#232426] bg-[#151617] px-6 py-3 text-[14px] font-medium text-[#F0F1F2] transition-colors hover:border-[#3A3C40]"
            >
              Inspect architecture
            </a>
          </div>
        </div>
      </section>

      {/* Section 6: Technical Footer */}
      <footer className="border-t border-[#232426] bg-[#070708] py-12">
        <div className="mx-auto max-w-[1360px] px-6 lg:px-10">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex h-6 w-6 items-center justify-center rounded-full border border-[#F0F1F2] text-[11px] font-semibold">
                R
              </span>
              <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#6E737B]">
                © 2026 ROMER CAREER OUTLOOK // BUILT WITH FASTAPI + OPENAI AGENTS SDK
              </span>
            </div>

            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-[#8E9299]">
              <span className="h-2 w-2 rounded-full bg-[#17B7C8]" />
              <span>SYSTEM STATUS: OPTIMAL</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
