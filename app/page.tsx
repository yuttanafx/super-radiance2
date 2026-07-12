"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import GalaxyBackground from "@/components/GalaxyBackground";
import RotorPanel from "@/components/RotorPanel";
import { CATEGORIES, catMap, type Entry } from "@/lib/categories";
import { subscribeToEntries, addEntry, deleteEntry } from "@/lib/entries";

const THEME_KEY = "fess07-theme";

function fmtTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString("th-TH", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}
function fmtNum(x: number, d = 3) {
  return Number.isFinite(x) ? x.toLocaleString(undefined, { maximumFractionDigits: d }) : "—";
}

export default function Page() {
  const router = useRouter();

  // ---- theme ----
  const [isDay, setIsDay] = useState(false);
  useEffect(() => {
    const stored = typeof window !== "undefined" ? window.localStorage.getItem(THEME_KEY) : null;
    if (stored) setIsDay(stored === "day");
    else {
      const hour = new Date().getHours();
      setIsDay(hour >= 6 && hour < 18);
    }
  }, []);
  function toggleDay() {
    setIsDay((prev) => {
      const next = !prev;
      window.localStorage.setItem(THEME_KEY, next ? "day" : "night");
      return next;
    });
  }
  useEffect(() => {
    document.body.classList.toggle("day", isDay);
  }, [isDay]);

  // ---- entries (Firestore) ----
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  useEffect(() => {
    const unsub = subscribeToEntries(setEntries, (err) => {
      console.error(err);
      setLoadError("เชื่อมต่อฐานข้อมูลไม่สำเร็จ ตรวจสอบค่า Firebase config ใน .env.local");
    });
    return () => unsub();
  }, []);

  function latestOf(id: string) {
    const rows = entries.filter((e) => e.categoryId === id);
    return rows.length ? rows[0].value : null;
  }

  // ---- filter chips ----
  const [activeFilter, setActiveFilter] = useState("all");
  const filteredEntries = useMemo(
    () => (activeFilter === "all" ? entries : entries.filter((e) => e.categoryId === activeFilter)),
    [entries, activeFilter]
  );

  // ---- add-measurement form ----
  const [categoryId, setCategoryId] = useState(CATEGORIES[0].id);
  const [valueInput, setValueInput] = useState("");
  const [observerInput, setObserverInput] = useState("");
  const [noteInput, setNoteInput] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const value = parseFloat(valueInput);
    if (Number.isNaN(value)) return;
    setSubmitting(true);
    try {
      await addEntry({
        categoryId,
        value,
        observer: observerInput.trim(),
        note: noteInput.trim(),
        time: new Date().toISOString(),
      });
      setValueInput("");
      setObserverInput("");
      setNoteInput("");
    } catch (err) {
      console.error(err);
      alert("บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await deleteEntry(id);
    } catch (err) {
      console.error(err);
      alert("ลบไม่สำเร็จ ลองใหม่อีกครั้ง");
    }
  }

  // ---- physics calculator ----
  const [dia, setDia] = useState("");
  const [thick, setThick] = useState("");
  const [mass, setMass] = useState("");
  const [rpmCalc, setRpmCalc] = useState("");
  const [cd, setCd] = useState("1.1");
  const [rho, setRho] = useState("1.225");
  const [advOpen, setAdvOpen] = useState(false);

  const rpmFallback = latestOf("rotor");

  const calc = useMemo(() => {
    const D = parseFloat(dia);
    const t = parseFloat(thick);
    const m = parseFloat(mass);
    const rpmField = parseFloat(rpmCalc);
    const N = !Number.isNaN(rpmField) ? rpmField : rpmFallback;
    const Cd = parseFloat(cd) || 1.1;
    const rhoV = parseFloat(rho) || 1.225;

    if (Number.isNaN(D) || Number.isNaN(t) || Number.isNaN(m) || N === null || Number.isNaN(N) || D <= 0 || m <= 0) {
      return null;
    }

    const r = D / 2;
    const omega = (2 * Math.PI * N) / 60;
    const v = omega * r;
    const I = 0.5 * m * r * r;
    const E_J = 0.5 * I * omega * omega;
    const E_kJ = E_J / 1000;
    const E_kWh = E_J / 3600000;
    const F_centrifugal = m * omega * omega * r;
    const A_rim = Math.PI * D * t;
    const A_faces = 2 * Math.PI * r * r;
    const A_total = A_rim + A_faces;
    const F_drag = 0.5 * Cd * rhoV * A_rim * v * v;
    const P_heat_W = F_drag * v;
    const P_heat_kW = P_heat_W / 1000;

    return { D, t, m, N, r, omega, v, I, E_kJ, E_kWh, F_centrifugal, A_rim, A_faces, A_total, P_heat_W, P_heat_kW, Cd, rho: rhoV };
  }, [dia, thick, mass, rpmCalc, cd, rho, rpmFallback]);

  async function saveCalc() {
    if (!calc) {
      alert("กรอกข้อมูลให้ครบก่อนบันทึก");
      return;
    }
    const c = calc;
    const note = `D=${c.D}m t=${c.t}m m=${c.m}kg N=${c.N}RPM | ω=${c.omega.toFixed(2)}rad/s v=${c.v.toFixed(2)}m/s | I=${c.I.toFixed(4)}kg·m² | F=${c.F_centrifugal.toFixed(1)}N | A=${c.A_total.toFixed(3)}m² | ความร้อน=${c.P_heat_W.toFixed(1)}W (Cd=${c.Cd}, ρ=${c.rho})`;
    try {
      await addEntry({
        categoryId: "calc",
        value: Number(c.E_kJ.toFixed(3)),
        observer: "",
        note,
        time: new Date().toISOString(),
      });
    } catch (err) {
      console.error(err);
      alert("บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง");
    }
  }

  async function handleLogout() {
    await fetch("/api/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const currentCat = catMap[categoryId];

  return (
    <>
      <GalaxyBackground dayMode={isDay} />

      <div className="topbar">
        <button className="logout-btn" onClick={handleLogout}>
          ออกจากระบบ
        </button>
      </div>

      <header>
        <div>
          <div className="eyebrow">FESS-07 · Superradiance Unit · Research Log</div>
          <h1>สมุดบันทึกผลการทดลอง</h1>
          <div className="head-video">
            <video src="/movera.mp4" autoPlay loop muted playsInline controls />
          </div>
          <p>
            บันทึกค่าที่วัดได้จากอุปกรณ์กักเก็บพลังงานมู่เหล็ก แยกตามหมวดชิ้นส่วน — ตัวหมุนด้านขวาจะหมุนตามค่า RPM
            ล่าสุดที่บันทึกไว้ในหมวด &quot;โรเตอร์&quot;
          </p>
        </div>
      </header>

      {loadError && (
        <div style={{ margin: "16px 6vw 0", color: "var(--danger)", fontFamily: "IBM Plex Mono, monospace", fontSize: 12.5, position: "relative", zIndex: 2 }}>
          {loadError}
        </div>
      )}

      <div className="wrap">
        <div>
          {/* latest readings */}
          <div className="panel">
            <h2>ค่าล่าสุดของแต่ละหมวด</h2>
            <p className="sub">LATEST READINGS — เทียบกับค่าก่อนหน้า</p>
            <div className="cards">
              {CATEGORIES.map((c) => {
                const rows = entries.filter((e) => e.categoryId === c.id);
                if (rows.length === 0) {
                  return (
                    <div className="card" key={c.id}>
                      <div className="clabel">
                        <span className="cdot" style={{ background: c.color }} />
                        {c.th}
                      </div>
                      <div className="cval" style={{ color: "var(--muted)", fontSize: 14 }}>
                        ไม่มีข้อมูล
                      </div>
                    </div>
                  );
                }
                const latest = rows[0].value;
                const prev = rows[1] ? rows[1].value : null;
                let delta = "";
                let cls = "flat";
                if (prev !== null) {
                  const diff = latest - prev;
                  cls = diff > 0 ? "up" : diff < 0 ? "down" : "flat";
                  const arrow = diff > 0 ? "▲" : diff < 0 ? "▼" : "●";
                  delta = `${arrow} ${diff > 0 ? "+" : ""}${diff.toLocaleString(undefined, { maximumFractionDigits: 2 })} ${c.unit}`;
                }
                return (
                  <div className="card" key={c.id}>
                    <div className="clabel">
                      <span className="cdot" style={{ background: c.color }} />
                      {c.th}
                    </div>
                    <div className="cval">
                      {latest.toLocaleString()} <span style={{ fontSize: 12, color: "var(--muted)" }}>{c.unit}</span>
                    </div>
                    {delta ? (
                      <div className={`cdelta ${cls}`}>{delta}</div>
                    ) : (
                      <div className="cdelta flat">ค่าแรกที่บันทึก</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* physics calculator */}
          <div className="panel">
            <h2>เครื่องคำนวณฟิสิกส์ไฟวีล</h2>
            <p className="sub">FLYWHEEL PHYSICS CALCULATOR — สูตรมาตรฐานสากล (SI units)</p>
            <div className="calc-grid">
              <div>
                <label>เส้นผ่านศูนย์กลางไฟวีล D (m)</label>
                <input type="number" step="any" value={dia} onChange={(e) => setDia(e.target.value)} placeholder="เช่น 0.5" />
              </div>
              <div>
                <label>ความหนาไฟวีล t (m)</label>
                <input type="number" step="any" value={thick} onChange={(e) => setThick(e.target.value)} placeholder="เช่น 0.05" />
              </div>
              <div>
                <label>น้ำหนักไฟวีล m (kg)</label>
                <input type="number" step="any" value={mass} onChange={(e) => setMass(e.target.value)} placeholder="เช่น 25" />
              </div>
              <div>
                <label>ความเร็วรอบ N (RPM)</label>
                <input
                  type="number"
                  step="any"
                  value={rpmCalc}
                  onChange={(e) => setRpmCalc(e.target.value)}
                  placeholder={rpmFallback !== null ? `ล่าสุดในหมวดโรเตอร์ = ${rpmFallback} RPM` : "ดึงจากค่าล่าสุดอัตโนมัติ"}
                />
              </div>
            </div>
            <button type="button" className="adv-toggle" onClick={() => setAdvOpen((v) => !v)}>
              {advOpen ? "▾" : "▸"} ตัวแปรขั้นสูง (ค่าสัมประสิทธิ์แรงต้านอากาศ, ความหนาแน่นอากาศ)
            </button>
            <div className={`adv-box ${advOpen ? "open" : ""}`}>
              <div>
                <label>ค่าสัมประสิทธิ์แรงต้าน Cd</label>
                <input type="number" step="any" value={cd} onChange={(e) => setCd(e.target.value)} />
              </div>
              <div>
                <label>ความหนาแน่นอากาศ ρ (kg/m³)</label>
                <input type="number" step="any" value={rho} onChange={(e) => setRho(e.target.value)} />
              </div>
            </div>

            <div className="results">
              {calc ? (
                <>
                  <div className="rescard">
                    <div className="rlab">ความเร็วเชิงมุม ω</div>
                    <div className="rnum">{fmtNum(calc.omega)} rad/s</div>
                    <div className="rformula">ω = 2πN / 60</div>
                  </div>
                  <div className="rescard">
                    <div className="rlab">ความเร็วที่ขอบ v</div>
                    <div className="rnum">{fmtNum(calc.v)} m/s</div>
                    <div className="rformula">v = ω·r</div>
                  </div>
                  <div className="rescard">
                    <div className="rlab">โมเมนต์ความเฉื่อย I</div>
                    <div className="rnum">{fmtNum(calc.I)} kg·m²</div>
                    <div className="rformula">I = ½·m·r² (จานตัน)</div>
                  </div>
                  <div className="rescard">
                    <div className="rlab">พลังงานจลน์สะสม E</div>
                    <div className="rnum">{fmtNum(calc.E_kJ)} kJ</div>
                    <div className="rformula">E = ½·I·ω² ({fmtNum(calc.E_kWh, 4)} kWh)</div>
                  </div>
                  <div className="rescard">
                    <div className="rlab">แรงเหวี่ยงโดยประมาณ F</div>
                    <div className="rnum">{fmtNum(calc.F_centrifugal)} N</div>
                    <div className="rformula">F = m·ω²·r (มวลรวมที่ขอบ)</div>
                  </div>
                  <div className="rescard">
                    <div className="rlab">พื้นที่ผิวกระทบอากาศ A</div>
                    <div className="rnum">{fmtNum(calc.A_total)} m²</div>
                    <div className="rformula">
                      A = πDt + 2πr² (ขอบ {fmtNum(calc.A_rim)} + หน้า {fmtNum(calc.A_faces)})
                    </div>
                  </div>
                  <div className="rescard">
                    <div className="rlab">ความร้อนจากแรงเสียดทานอากาศ</div>
                    <div className="rnum">{fmtNum(calc.P_heat_kW, 4)} kW</div>
                    <div className="rformula">P = ½·Cd·ρ·A_ขอบ·v³ ({fmtNum(calc.P_heat_W)} W)</div>
                  </div>
                </>
              ) : (
                <div className="rescard" style={{ gridColumn: "1/-1" }}>
                  <div className="rlab">ผลลัพธ์</div>
                  <div className="rnum" style={{ fontSize: 13, color: "var(--muted)" }}>
                    กรอกเส้นผ่านศูนย์กลาง / ความหนา / น้ำหนัก ให้ครบ (และมีค่า RPM จากหมวดโรเตอร์หรือกรอกเอง)
                  </div>
                </div>
              )}
            </div>

            <div className="calc-actions">
              <button type="button" className="savecalc" onClick={saveCalc}>
                ＋ บันทึกผลคำนวณลงประวัติ
              </button>
            </div>
          </div>

          {/* add measurement */}
          <div className="panel">
            <h2>บันทึกค่าใหม่</h2>
            <p className="sub">ADD MEASUREMENT — เลือกหมวด ใส่ค่า แล้วกดบันทึก</p>
            <form onSubmit={handleSubmit}>
              <div className="full">
                <label>หมวด / Category</label>
                <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                  {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.th}
                    </option>
                  ))}
                </select>
                <span className="unit-badge">
                  {currentCat.en} · หน่วย: {currentCat.unit}
                </span>
              </div>
              <div>
                <label>ค่าที่วัดได้ / Value</label>
                <input type="number" step="any" required value={valueInput} onChange={(e) => setValueInput(e.target.value)} placeholder="เช่น 4200" />
              </div>
              <div>
                <label>ผู้บันทึก (ไม่บังคับ)</label>
                <input type="text" value={observerInput} onChange={(e) => setObserverInput(e.target.value)} placeholder="ชื่อผู้ทดลอง" />
              </div>
              <div className="full">
                <label>บันทึกเพิ่มเติม (ไม่บังคับ)</label>
                <textarea rows={2} value={noteInput} onChange={(e) => setNoteInput(e.target.value)} placeholder="สภาพการทดลอง, สังเกตการณ์..." />
              </div>
              <button type="submit" className="submit" disabled={submitting}>
                {submitting ? "กำลังบันทึก…" : "＋ บันทึกค่า"}
              </button>
            </form>
          </div>

          {/* history */}
          <div className="panel">
            <h2>ประวัติการบันทึก</h2>
            <p className="sub">LOG HISTORY — กรองตามหมวด</p>
            <div className="chips">
              <button className={`chip ${activeFilter === "all" ? "active" : ""}`} onClick={() => setActiveFilter("all")}>
                ทั้งหมด
              </button>
              {CATEGORIES.map((c) => (
                <button key={c.id} className={`chip ${activeFilter === c.id ? "active" : ""}`} onClick={() => setActiveFilter(c.id)}>
                  {c.th}
                </button>
              ))}
            </div>
            {filteredEntries.length === 0 ? (
              <div className="empty">ยังไม่มีข้อมูลบันทึกในหมวดนี้</div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>เวลา</th>
                    <th>หมวด</th>
                    <th>ค่า</th>
                    <th>ผู้บันทึก</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEntries.map((en) => {
                    const c = catMap[en.categoryId];
                    return (
                      <tr key={en.id}>
                        <td className="mono" style={{ color: "var(--muted)", fontSize: 12 }}>
                          {fmtTime(en.time)}
                        </td>
                        <td>
                          <span className="tag">
                            <span className="dot" style={{ background: c.color }} />
                            {c.th}
                          </span>
                        </td>
                        <td className="val">
                          {en.value} <span style={{ color: "var(--muted)", fontWeight: 400 }}>{c.unit}</span>
                        </td>
                        <td style={{ color: "var(--muted)", fontSize: 12.5 }}>{en.observer || "—"}</td>
                        <td>
                          <button className="del" onClick={() => handleDelete(en.id)}>
                            ลบ
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <RotorPanel
          rpm={latestOf("rotor")}
          coherence={latestOf("pulse")}
          freq={latestOf("freq")}
          current={latestOf("current")}
          isDay={isDay}
          onToggleDay={toggleDay}
        />
      </div>

      <footer>FESS-07 · Superradiance Research Log · ข้อมูลถูกบันทึกลง Firebase ของโปรเจกต์คุณ</footer>
    </>
  );
}
