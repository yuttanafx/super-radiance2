export type Category = {
  id: string;
  th: string;
  en: string;
  unit: string;
  color: string;
};

export const CATEGORIES: Category[] = [
  { id: "rotor", th: "โรเตอร์ (ความเร็วรอบ)", en: "ROTOR — HIGH-SPEED ROTATION", unit: "RPM", color: "#F0A83C" },
  { id: "stator", th: "สเตเตอร์ (แรงดันเหนี่ยวนำ)", en: "STATOR — ENERGY HARVESTING ARRAY", unit: "V", color: "#52D3EC" },
  { id: "flux", th: "ฟลักซ์แม่เหล็กสอดคล้อง", en: "COHERENT MAGNETIC FLUX", unit: "mT", color: "#52D3EC" },
  { id: "field", th: "ความเข้มข้นสนามแม่เหล็ก", en: "MAGNETIC FIELD INTENSITY", unit: "G", color: "#8AA6FF" },
  { id: "freq", th: "ความถี่การสั่นพ้อง", en: "RESONANT FREQUENCY", unit: "Hz", color: "#C792EA" },
  { id: "pulse", th: "ความสอดคล้องของพัลส์", en: "PULSE COHERENCE", unit: "%", color: "#6FCB9F" },
  { id: "current", th: "กระแสไฟฟ้าที่ผลิตได้", en: "GENERATED CURRENT", unit: "A", color: "#F0A83C" },
  { id: "temp", th: "อุณหภูมิชุดโรเตอร์", en: "ROTOR ASSEMBLY TEMPERATURE", unit: "°C", color: "#e2716b" },
  { id: "vacuum", th: "สุญญากาศภายในห้อง", en: "CHAMBER VACUUM LEVEL", unit: "Pa", color: "#8394AD" },
  { id: "calc", th: "ผลคำนวณฟิสิกส์ไฟวีล", en: "FLYWHEEL PHYSICS CALCULATION", unit: "kJ", color: "#52D3EC" },
];

export const catMap = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

export type Entry = {
  id: string;
  categoryId: string;
  value: number;
  observer: string;
  note: string;
  time: string; // ISO string
};
