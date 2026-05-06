import { useEffect, useState } from "react";

export default function App() {
  const [health, setHealth] = useState<string>("loading…");

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((j) => setHealth(JSON.stringify(j)))
      .catch(() => setHealth("error"));
  }, []);

  return (
    <main style={{ fontFamily: "system-ui", padding: "2rem", maxWidth: 720 }}>
      <h1>Call Reporting</h1>
      <p>FUB-backed reporting — foundation phase.</p>
      <pre style={{ background: "#111", color: "#eee", padding: "1rem", borderRadius: 8 }}>
        GET /api/health → {health}
      </pre>
    </main>
  );
}
