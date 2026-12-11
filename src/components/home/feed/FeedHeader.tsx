"use client";

import React from "react";
import { Package, Rocket, ArrowUpRight } from "lucide-react";

export type FeedTabType = "all" | "upcoming";

interface FeedHeaderProps {
  activeFeedTab: string;
  setActiveFeedTab: (tab: FeedTabType) => void;
  onTabChangeReset: () => void;
}

export default function FeedHeader({
  activeFeedTab,
  setActiveFeedTab,
  onTabChangeReset,
}: FeedHeaderProps) {
  const tabs = [
    {
      id: "all" as FeedTabType,
      label: "Products",
      icon: <Package className="w-4 h-4" />,
      desc: "Latest submissions",
    },
  ];

  return (
    <div className="flex items-center justify-between gap-4 pb-1 mb-2 w-full">
      <div className="flex items-center gap-6">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => {
              setActiveFeedTab(tab.id);
              onTabChangeReset();
            }}
            className={`py-1.5 text-base font-medium border-b-2 transition-all cursor-pointer focus:outline-none flex items-center gap-1.5 ${
              activeFeedTab === tab.id
                ? "border-[#ff5733] text-[#ff5733]"
                : "border-transparent text-foreground/80 hover:text-orange-500"
            }`}
            title={tab.desc}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>
      <a
        href="https://new.indihunt.in"
        className="py-1.5 text-base font-medium border-b-2 border-transparent text-foreground/80 hover:text-[#ff5733] hover:border-[#ff5733]/50 transition-all cursor-pointer focus:outline-none flex items-center gap-1.5 shrink-0 group"
        title="Try New IndiHunt"
      >
        <Rocket className="w-4 h-4 text-[#ff5733] group-hover:-translate-y-0.5 transition-transform" />
        <span>New IndiHunt</span>
        <ArrowUpRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-[#ff5733] transition-colors" />
      </a>
    </div>
  );
}
