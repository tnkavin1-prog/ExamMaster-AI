"use client";

/**
 * Dramatic animated backdrop: three drifting aurora blobs over a faint grid.
 * Fixed and pointer-events-none, sits behind all app content.
 */
export function AmbientBackground() {
  return (
    <div aria-hidden className="aurora-bg -z-10">
      {/* Champagne moonlight blob */}
      <div
        className="aurora-blob left-[-12rem] top-[-10rem] h-[40rem] w-[40rem] animate-aurora-1"
        style={{
          background:
            "radial-gradient(circle at 30% 30%, hsl(40 30% 88% / 0.32), transparent 70%)",
        }}
      />
      {/* Cool graphite blob, upper right */}
      <div
        className="aurora-blob right-[-14rem] top-[-6rem] h-[38rem] w-[38rem] animate-aurora-2"
        style={{
          background:
            "radial-gradient(circle at 60% 40%, hsl(220 12% 70% / 0.28), transparent 70%)",
        }}
      />
      {/* Soft white blob, lower center — adds depth */}
      <div
        className="aurora-blob bottom-[-16rem] left-1/3 h-[34rem] w-[34rem] animate-aurora-3"
        style={{
          background:
            "radial-gradient(circle at 50% 50%, hsl(0 0% 100% / 0.16), transparent 70%)",
        }}
      />
    </div>
  );
}
