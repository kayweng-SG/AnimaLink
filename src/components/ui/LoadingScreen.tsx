export default function LoadingScreen() {
  return (
    <div
      className="flex h-full min-h-[12rem] flex-1 flex-col items-center justify-center gap-4 px-6"
      aria-busy="true"
      aria-label="載入中"
    >
      <div className="h-12 w-12 animate-pulse rounded-2xl bg-orange-100" />
      <div className="h-4 w-32 animate-pulse rounded-lg bg-gray-200" />
      <p className="text-xs font-medium text-gray-400">載入中…</p>
    </div>
  );
}
