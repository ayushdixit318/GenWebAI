function FullScreenLoader({ label = "Loading…" }) {
  return (
    <div className="h-screen flex flex-col items-center justify-center gap-4 bg-[#050505] text-zinc-400">
      <div className="h-8 w-8 rounded-full border-2 border-white/15 border-t-white animate-spin" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

export default FullScreenLoader;
