"use client";

import React from "react";

interface OscillationChartProps {
  riskScore: number;
  horizonYears: 3 | 4;
}

export function OscillationChart({ riskScore, horizonYears }: OscillationChartProps) {
  // Adjust curve slope subtly based on riskScore so the telemetry reflects the user's real analysis
  const resilienceY = Math.max(24, Math.min(92, 95 - riskScore * 0.65));
  const automationY = Math.max(20, Math.min(95, 25 + riskScore * 0.7));

  return (
    <div className="relative rounded-[4px] border border-[#232426] bg-[#080809] p-4 grid-telemetry">
      <div className="mb-3 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.1em] text-[#6E737B]">
        <span>OSCILLATION.DELTA // {horizonYears}YR HORIZON</span>
        <span className="text-[#17B7C8]">LIVE_SIGNAL: 144HZ</span>
      </div>

      <svg
        viewBox="0 0 420 130"
        className="w-full h-[130px] overflow-visible"
        aria-label="4-year career resilience vs AI automation curve"
      >
        {/* Horizontal axis lines */}
        <line x1="0" y1="25" x2="420" y2="25" stroke="#1B1C1E" strokeWidth="1" />
        <line x1="0" y1="65" x2="420" y2="65" stroke="#232426" strokeWidth="1" strokeDasharray="3 3" />
        <line x1="0" y1="105" x2="420" y2="105" stroke="#1B1C1E" strokeWidth="1" />

        {/* Indigo Dashed Curve: AI Automation Pressure */}
        <path
          d={`M 0 92 C 95 88, 175 ${automationY + 12}, 260 ${automationY} S 360 ${Math.max(18, automationY - 12)}, 420 ${Math.max(15, automationY - 16)}`}
          fill="none"
          stroke="#5E6BFF"
          strokeWidth="2"
          strokeDasharray="5 4"
        />

        {/* Cyan Solid Curve: Human + Upskilled Resilience */}
        <path
          d={`M 0 84 C 90 76, 170 ${resilienceY + 10}, 260 ${resilienceY - 8} S 360 30, 420 22`}
          fill="none"
          stroke="#17B7C8"
          strokeWidth="2.2"
        />

        {/* Peak Callout Dots */}
        <circle cx="260" cy={resilienceY - 8} r="4" fill="#070708" stroke="#17B7C8" strokeWidth="2" />
        <circle cx="420" cy="22" r="4" fill="#17B7C8" />
        <circle cx="260" cy={automationY} r="3.5" fill="#070708" stroke="#5E6BFF" strokeWidth="2" />

        {/* Callout labels */}
        <text x="268" y={resilienceY - 14} fill="#17B7C8" fontSize="9" fontFamily="monospace">
          P_UPSKILL_SYNC
        </text>
        <text x="268" y={automationY + 14} fill="#8E9299" fontSize="9" fontFamily="monospace">
          AI_PRESSURE
        </text>
      </svg>

      <div className="mt-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.08em] text-[#454A51]">
        <span>T_ZERO (NOW)</span>
        <span>YEAR_02</span>
        <span>YEAR_0{horizonYears}</span>
      </div>
    </div>
  );
}

export function WireframeFigures() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-0 border border-[#232426] bg-[#0D0E0F]">
      {/* FIG 0.1 */}
      <div className="border-b md:border-b-0 md:border-r border-[#232426] p-7 dot-matrix flex flex-col justify-between min-h-[270px]">
        <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.1em] text-[#6E737B]">
          <span>FIG 0.1 / TASK_SPLIT</span>
          <span className="text-[#5E6BFF]">LAYER_0</span>
        </div>

        <div className="my-6 grid grid-cols-2 gap-2.5">
          <div className="border border-[#232426] bg-[#080809]/90 p-3">
            <div className="font-mono text-[10px] text-[#6E737B]">SEC_ALPHA</div>
            <div className="mt-2 h-1.5 w-3/4 bg-[#232426]" />
            <div className="mt-1.5 h-1.5 w-1/2 bg-[#1B1C1E]" />
          </div>
          <div className="border border-[#5E6BFF] bg-[#5E6BFF]/10 p-3">
            <div className="font-mono text-[10px] text-[#5E6BFF]">HUMAN_CORE</div>
            <div className="mt-2 h-1.5 w-4/5 bg-[#5E6BFF]" />
            <div className="mt-1.5 h-1.5 w-2/3 bg-[#5E6BFF]/50" />
          </div>
        </div>

        <div>
          <h3 className="font-display text-[18px] font-medium tracking-[-0.02em] text-[#F0F1F2]">
            Task-level risk dissection
          </h3>
          <p className="mt-1.5 text-[13px] leading-relaxed text-[#8E9299]">
            Separates routine workflows AI automates from high-judgment human responsibilities.
          </p>
        </div>
      </div>

      {/* FIG 0.2 */}
      <div className="border-b md:border-b-0 md:border-r border-[#232426] p-7 dot-matrix flex flex-col justify-between min-h-[270px]">
        <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.1em] text-[#6E737B]">
          <span>FIG 0.2 / PIVOT_GRAPH</span>
          <span className="text-[#17B7C8]">REL_MAP: SYNC</span>
        </div>

        <div className="my-5 flex items-center justify-center">
          <svg viewBox="0 0 180 96" className="w-[180px] h-[96px]">
            <circle cx="90" cy="48" r="36" fill="none" stroke="#232426" strokeDasharray="3 3" />
            <line x1="90" y1="48" x2="40" y2="26" stroke="#17B7C8" strokeWidth="1.2" />
            <line x1="90" y1="48" x2="142" y2="26" stroke="#17B7C8" strokeWidth="1.2" />
            <line x1="90" y1="48" x2="136" y2="74" stroke="#5E6BFF" strokeWidth="1.2" />
            <circle cx="90" cy="48" r="6" fill="#070708" stroke="#17B7C8" strokeWidth="2" />
            <circle cx="40" cy="26" r="4" fill="#17B7C8" />
            <circle cx="142" cy="26" r="4" fill="#17B7C8" />
            <circle cx="136" cy="74" r="4" fill="#5E6BFF" />
            <text x="16" y="18" fill="#6E737B" fontSize="8" fontFamily="monospace">
              ND_01
            </text>
            <text x="134" y="18" fill="#6E737B" fontSize="8" fontFamily="monospace">
              ND_02
            </text>
          </svg>
        </div>

        <div>
          <h3 className="font-display text-[18px] font-medium tracking-[-0.02em] text-[#F0F1F2]">
            Adjacent pivot mapping
          </h3>
          <p className="mt-1.5 text-[13px] leading-relaxed text-[#8E9299]">
            Identifies resilient roles that reuse your existing degree and skills with minimal friction.
          </p>
        </div>
      </div>

      {/* FIG 0.3 */}
      <div className="p-7 dot-matrix flex flex-col justify-between min-h-[270px]">
        <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.1em] text-[#6E737B]">
          <span>FIG 0.3 / LIVE_COURSES</span>
          <span className="text-[#E5FD17]">GROUNDED_URL</span>
        </div>

        <div className="my-5 flex items-center justify-center">
          <svg viewBox="0 0 200 84" className="w-full h-[84px]">
            <path
              d="M 10 54 Q 45 14, 80 44 T 150 38 T 190 22"
              fill="none"
              stroke="#E5FD17"
              strokeWidth="2"
            />
            <rect x="92" y="34" width="16" height="16" fill="#070708" stroke="#E5FD17" strokeWidth="1.5" />
            <text x="114" y="45" fill="#E5FD17" fontSize="8" fontFamily="monospace">
              SYNC_EVENT
            </text>
          </svg>
        </div>

        <div>
          <h3 className="font-display text-[18px] font-medium tracking-[-0.02em] text-[#F0F1F2]">
            Verified learning roadmap
          </h3>
          <p className="mt-1.5 text-[13px] leading-relaxed text-[#8E9299]">
            Searches the live web for real, current courses and platforms—never hallucinated links.
          </p>
        </div>
      </div>
    </div>
  );
}
