"use client";

import { useEffect } from "react";
import { saveResumes, setActiveResumeId } from "@/lib/browser-store";
import type { ResumeRecord } from "@/types/resume";

type ResumeSessionBridgeProps = {
  resumes: ResumeRecord[];
  activeResumeId: string;
};

export function ResumeSessionBridge({ resumes, activeResumeId }: ResumeSessionBridgeProps) {
  useEffect(() => {
    saveResumes(resumes);
    setActiveResumeId(activeResumeId || resumes[0]?.id || "");
  }, [activeResumeId, resumes]);

  return null;
}
