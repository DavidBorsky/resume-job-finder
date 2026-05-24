import type { JobProvider } from "@/lib/jobProviders/types";

export const zipRecruiterProvider: JobProvider = {
  id: "ziprecruiter",
  label: "ZipRecruiter",
  async search() {
    return [];
  },
};
