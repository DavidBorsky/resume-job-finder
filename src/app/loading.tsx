export default function Loading() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-7xl items-center px-6">
      <div className="space-y-4">
        <div className="h-3 w-32 animate-pulse rounded-full bg-cyan-400/40" />
        <div className="h-10 w-80 animate-pulse rounded-full bg-white/10" />
        <div className="h-32 w-[min(36rem,90vw)] animate-pulse rounded-[2rem] bg-white/5" />
      </div>
    </div>
  );
}
