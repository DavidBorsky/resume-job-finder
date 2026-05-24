import type { JobProvider } from "@/lib/jobProviders/types";

export const indeedProvider: JobProvider = {
  id: "indeed",
  label: "Indeed",
  async search() {
    return [];
  },
};
