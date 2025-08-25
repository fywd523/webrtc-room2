"use client";

import { Suspense } from "react";
import { LobbyContent } from "@/components/Lobby";

export default function LobbyPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <LobbyContent />
    </Suspense>
  )
}
