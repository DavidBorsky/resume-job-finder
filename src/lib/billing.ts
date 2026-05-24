import type { Plan } from "@/types";

export function getPlanLimits(plan: Plan) {
  switch (plan) {
    case "pro":
      return { weeklyScans: Infinity, exports: Infinity, coverLetters: Infinity };
    case "team":
      return { weeklyScans: Infinity, exports: Infinity, coverLetters: Infinity };
    default:
      return { weeklyScans: 1, exports: 1, coverLetters: 1 };
  }
}

export function canAccessPremium(plan: Plan) {
  return plan === "pro" || plan === "team";
}
