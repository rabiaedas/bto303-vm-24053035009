"use client";

import React from "react";
import { OSProvider, useOS } from "@/context/OSContext";
import { BootAndLogin } from "@/components/os/BootAndLogin";
import { Desktop } from "@/components/os/Desktop";
import { APPS_REGISTRY } from "@/lib/app-registry";

function WebOSShell() {
  const { bootPhase } = useOS();

  if (bootPhase === "booting" || bootPhase === "login") {
    return <BootAndLogin />;
  }

  return <Desktop apps={APPS_REGISTRY} />;
}

export function WebOSApp() {
  return (
    <OSProvider>
      <WebOSShell />
    </OSProvider>
  );
}
