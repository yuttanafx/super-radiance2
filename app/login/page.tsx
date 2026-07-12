"use client";

import { useState, Suspense, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import GalaxyBackground from "@/components/GalaxyBackground";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!data.ok) {
        setError(data.error || "รหัสผ่านไม่ถูกต้อง");
        setLoading(false);
        return;
      }
      const next = params.get("next") || "/";
      router.push(next);
      router.refresh();
    } catch {
      setError("เชื่อมต่อไม่สำเร็จ ลองใหม่อีกครั้ง");
      setLoading(false);
    }
  }

  return (
    <div className="login-wrap">
      <GalaxyBackground />
      <form className="login-card" onSubmit={handleSubmit}>
        <div className="eyebrow">FESS-07 · Superradiance Unit</div>
        <h1>เข้าสู่สมุดบันทึกผลการทดลอง</h1>
        <p className="sub">กรุณาใส่รหัสผ่านเพื่อเข้าใช้งาน</p>
        <input
          type="password"
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="รหัสผ่าน"
        />
        {error && <div className="err">{error}</div>}
        <button type="submit" disabled={loading}>
          {loading ? "กำลังตรวจสอบ…" : "เข้าสู่ระบบ"}
        </button>
      </form>

      <style jsx>{`
        .login-wrap {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          background: #080d16;
          overflow: hidden;
        }
        .login-card {
          position: relative;
          z-index: 2;
          width: min(360px, 88vw);
          background: linear-gradient(180deg, #101a29, #152238);
          border: 1px solid #22304a;
          border-radius: 14px;
          padding: 30px 26px;
          box-shadow: 0 0 40px -10px rgba(240, 168, 60, 0.2);
        }
        .eyebrow {
          font-family: "IBM Plex Mono", monospace;
          font-size: 11px;
          letter-spacing: 0.18em;
          color: #f0a83c;
          text-transform: uppercase;
          margin-bottom: 10px;
        }
        h1 {
          font-family: "Space Grotesk", sans-serif;
          font-size: 21px;
          color: #e9eef5;
          margin: 0 0 6px;
        }
        .sub {
          color: #8394ad;
          font-size: 13px;
          margin: 0 0 18px;
        }
        input {
          width: 100%;
          background: #0c1422;
          border: 1px solid #22304a;
          color: #e9eef5;
          border-radius: 8px;
          padding: 12px 14px;
          font-size: 14px;
          margin-bottom: 12px;
        }
        input:focus {
          outline: none;
          border-color: #f0a83c;
        }
        .err {
          color: #e2716b;
          font-family: "IBM Plex Mono", monospace;
          font-size: 12px;
          margin-bottom: 12px;
        }
        button {
          width: 100%;
          background: #f0a83c;
          color: #1a1206;
          border: none;
          border-radius: 8px;
          padding: 12px;
          font-weight: 600;
          font-family: "Space Grotesk", sans-serif;
          font-size: 14px;
          cursor: pointer;
        }
        button:disabled {
          opacity: 0.6;
          cursor: default;
        }
        button:hover:not(:disabled) {
          filter: brightness(1.08);
        }
      `}</style>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
