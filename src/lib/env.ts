function normalizeAppUrl(url: string | undefined) {
  if (!url) return undefined;
  return url.startsWith("http") ? url : `https://${url}`;
}

export const env = {
  appUrl:
    normalizeAppUrl(process.env.NEXT_PUBLIC_APP_URL) ||
    normalizeAppUrl(process.env.VERCEL_PROJECT_PRODUCTION_URL) ||
    normalizeAppUrl(process.env.VERCEL_URL) ||
    "http://localhost:3000",
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
};
