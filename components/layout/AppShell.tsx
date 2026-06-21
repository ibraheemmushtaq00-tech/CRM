"use client";

import { useState } from "react";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="min-h-screen">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />
      <div className={`min-h-screen transition-all duration-300 ${collapsed ? "mr-[84px]" : "mr-[248px]"}`}>
        <div className="p-5 pt-4 max-w-[1400px]">
          <Topbar />
          {children}
        </div>
      </div>
    </div>
  );
}
