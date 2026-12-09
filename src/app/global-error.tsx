"use client";

/** Last-resort fallback if the root layout itself fails. Kept dependency-free on purpose. */
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ background: "#07070a", color: "#f4f4f5", fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0, textAlign: "center", padding: 24 }}>
        <div>
          <h1 style={{ fontSize: 24, marginBottom: 8 }}>Couldn&apos;t load Wise SFL</h1>
          <p style={{ color: "#a1a1aa", fontSize: 14 }}>Check your connection and try again.</p>
          <button onClick={() => (reset ? reset() : window.location.reload())} style={{ marginTop: 16, padding: "10px 18px", borderRadius: 12, border: 0, background: "#facc15", color: "#000", fontWeight: 600 }}>
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
