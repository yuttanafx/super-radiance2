"use client";

type Props = {
  rpm: number | null;
  coherence: number | null;
  freq: number | null;
  current: number | null;
  isDay: boolean;
  onToggleDay: () => void;
};

export default function RotorPanel({ rpm, coherence, freq, current, isDay, onToggleDay }: Props) {
  const active = rpm !== null;
  const dur = active ? Math.min(8, Math.max(0.25, 9000 / Math.max(rpm as number, 1))) : 6;

  return (
    <>
      <div className="panel rotor-panel">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
          <div>
            <h2>ANIMATION — สถานะโรเตอร์</h2>
            <p className="sub">ROTOR VISUAL FRAME · หมุนตามค่า RPM ล่าสุด</p>
          </div>
          <div className="daynight" style={{ flexShrink: 0 }}>
            <div className="toggle" onClick={onToggleDay} role="button" aria-label="สลับกลางวัน/กลางคืน">
              <div className="knob">{isDay ? "☀" : "☾"}</div>
            </div>
          </div>
        </div>

        <div className="sky">
          <div
            className="body-el sun"
            style={{ left: isDay ? "55%" : "-30%", opacity: isDay ? 1 : 0 }}
          />
          <div
            className="body-el moon"
            style={{ left: isDay ? "-30%" : "55%", opacity: isDay ? 0 : 1 }}
          />
        </div>

        <div className="rotor-frame">
          <div className="ring ring-outer" />
          <div
            className="spin-group"
            style={{
              animation: `spin ${dur}s linear infinite`,
              opacity: active ? 1 : 0.35,
            }}
          >
            <div className="ring ring-flux" />
            <div className="ring ring-flux r2" />
            <div className="ring ring-flux r3" />
          </div>
          <div className="hub" />
          <div className="pulse" style={{ animation: "shoot 2.2s linear infinite" }} />
          <div className="pulse" style={{ animation: "shoot 2.2s linear infinite 1.1s" }} />
        </div>

        <div className="readout">
          <div>
            <div className="rlabel">ROTOR SPEED</div>
            <div className="rval amber">{rpm === null ? "— RPM" : `${rpm.toLocaleString()} RPM`}</div>
          </div>
          <div>
            <div className="rlabel">COHERENCE</div>
            <div className="rval cyan">{coherence === null ? "— %" : `${coherence}%`}</div>
          </div>
          <div>
            <div className="rlabel">FREQ</div>
            <div className="rval">{freq === null ? "— Hz" : `${freq} Hz`}</div>
          </div>
          <div>
            <div className="rlabel">CURRENT</div>
            <div className="rval">{current === null ? "— A" : `${current} A`}</div>
          </div>
        </div>

        <div className={`status-line ${active ? "" : "idle"}`}>
          {active ? `● ACTIVE — หมุนตามค่าล่าสุด ${(rpm as number).toLocaleString()} RPM` : "● STANDBY — รอข้อมูล RPM ชุดแรก"}
        </div>
        <div className="hint">
          หมายเหตุ: แอนิเมชันนี้จำลองจากภาพวิดีโออ้างอิงด้วย CSS สดจากค่าที่บันทึก ไม่ใช่การฝังไฟล์วิดีโอโดยตรง
        </div>
      </div>
    </>
  );
}
