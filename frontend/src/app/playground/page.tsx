import React from "react";
import { Navbar } from "@/components/Navbar";
import { CareerCommandPanel } from "@/components/CareerCommandPanel";
import { BackendWarmup } from "@/components/BackendWarmup";

export default function PlaygroundPage() {
  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col bg-[#070708] text-[#F0F1F2]">
      <BackendWarmup />
      <Navbar />

      <main className="flex-1 min-h-0 mx-auto w-full max-w-[1440px] px-4 py-4 lg:px-8 lg:py-4 flex flex-col">
        <CareerCommandPanel />
      </main>
    </div>
  );
}
