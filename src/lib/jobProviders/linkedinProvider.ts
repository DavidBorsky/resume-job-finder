import type { JobProvider } from "@/lib/jobProviders/types";

export const linkedinProvider: JobProvider = {
  id: "linkedin",
  label: "LinkedIn",
  async search() {
    return [];
  },
};
