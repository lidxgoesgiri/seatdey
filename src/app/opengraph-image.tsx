import { ImageResponse } from "next/og";

// One generic card for every page: /r#… keeps the profile in the fragment, so a shared link never shows it (PRD §5.5.7).
export const alt = "SeatDey — check your course before JAMB registration closes";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// 10 × 5 seats, about half empty, one highlighted: the landing seat map in miniature (PRD §6.2).
const SEATS = Array.from({ length: 50 }, (_, i) => (i === 27 ? "yours" : (i * 37) % 50 < 24 ? "filled" : "empty"));

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", gap: 64, padding: 72, background: "#f8f6f1" }}>
        <div style={{ display: "flex", flexWrap: "wrap", width: 410, gap: 10 }}>
          {SEATS.map((seat, i) => (
            <div
              key={i}
              style={{
                width: 32,
                height: 32,
                borderRadius: "10px 10px 4px 4px",
                background: seat === "yours" ? "#1a7f45" : seat === "filled" ? "#1f3f96" : "transparent",
                border: seat === "empty" ? "3px solid #8f887b" : "3px solid transparent",
              }}
            />
          ))}
        </div>
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ fontSize: 36, fontWeight: 700, color: "#1f3f96" }}>SeatDey</div>
          <div style={{ marginTop: 20, fontSize: 60, fontWeight: 700, lineHeight: 1.1, color: "#18202f" }}>
            Check your course before JAMB registration closes
          </div>
          <div style={{ marginTop: 24, fontSize: 28, color: "#4e5768" }}>UTME subjects, O&apos;level grades and score, checked against official sources</div>
        </div>
      </div>
    ),
    { ...size },
  );
}
