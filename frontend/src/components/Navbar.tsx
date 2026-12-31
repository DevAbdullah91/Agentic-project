"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function Navbar() {
  const pathname = usePathname();
  const isPlayground = pathname?.startsWith("/playground");

  return (
    <header className="sticky top-0 z-40 h-20 w-full bg-[#070708]/95 backdrop-blur-sm border-b border-[#232426]">
      <div className="mx-auto flex h-full max-w-[1360px] items-center justify-between px-6 lg:px-10">
        {/* Logo Mark + Wordmark */}
        <Link href="/" className="flex items-center gap-3 group">
          <span className="flex h-7 w-7 items-center justify-center rounded-full border-[1.5px] border-[#F0F1F2] text-[14px] font-semibold leading-none text-[#F0F1F2] transition-colors group-hover:border-[#5E6BFF]">
            R
          </span>
          <span className="font-display text-[23px] font-semibold tracking-[-0.03em] text-[#F0F1F2]">
            Romer
          </span>
          <span className="hidden sm:inline-block ml-1 rounded border border-[#232426] bg-[#101112] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[#6E737B]">
            OUTLOOK_OS
          </span>
        </Link>

        {/* Navigation */}
        <nav className="hidden md:flex items-center gap-8 text-[14px]">
          <Link
            href="/"
            className={`relative py-2 transition-colors ${
              !isPlayground
                ? "text-[#F0F1F2] font-medium after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:bg-[#5E6BFF]"
                : "text-[#8E9299] hover:text-[#F0F1F2]"
            }`}
          >
            Overview
          </Link>
          <Link
            href="/playground"
            className={`relative py-2 transition-colors ${
              isPlayground
                ? "text-[#F0F1F2] font-medium after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:bg-[#5E6BFF]"
                : "text-[#8E9299] hover:text-[#F0F1F2]"
            }`}
          >
            Playground
          </Link>
          <Link
            href="/#architecture"
            className="text-[#8E9299] transition-colors hover:text-[#F0F1F2]"
          >
            Methodology
          </Link>
          <Link
            href="/#timeline"
            className="text-[#8E9299] transition-colors hover:text-[#F0F1F2]"
          >
            Pipeline
          </Link>
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-3">
          {isPlayground ? (
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-[4px] border border-[#232426] bg-[#151617] px-4 py-2 text-[13px] font-medium text-[#F0F1F2] transition-colors hover:border-[#3A3C40] hover:bg-[#191A1C]"
            >
              Back to overview
            </Link>
          ) : (
            <>
              <Link
                href="/#architecture"
                className="hidden sm:inline-flex items-center justify-center rounded-[4px] border border-[#232426] bg-[#151617] px-4 py-2 text-[13px] font-medium text-[#F0F1F2] transition-colors hover:border-[#3A3C40] hover:bg-[#191A1C]"
              >
                How it works
              </Link>
              <Link
                href="/playground"
                className="inline-flex items-center justify-center rounded-[4px] bg-[#EDEEF0] px-4 py-2 text-[13px] font-medium text-[#070708] transition-colors hover:bg-white"
              >
                Open Playground
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
