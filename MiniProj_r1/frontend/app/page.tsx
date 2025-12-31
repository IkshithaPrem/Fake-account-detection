"use client";

import { useState } from "react";
import { VerificationWidget } from "../components/VerificationWidget";
import { VerificationResult } from "../components/VerificationResult";
import type { VerificationResponse } from "../lib/api";

export default function DashboardPage() {
  const [result, setResult] = useState<VerificationResponse | undefined>();

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-10 md:flex-row">
      <section className="md:w-1/3">
        <VerificationWidget onComplete={setResult} />
      </section>
      <section className="md:w-2/3">
        <VerificationResult data={result} />
      </section>
    </main>
  );
}

