
import React from "react";
import { useCurrentFrame, interpolate } from "remotion";
import type { LessonScene } from "./types";

interface Props {
  scene: LessonScene;
}

const SceneRenderer: React.FC<Props> = ({ scene }) => {
  const frame = useCurrentFrame();
  const visual = scene.visualData;

  const headingStyle: React.CSSProperties = {
    color: "#00CFFF",
    fontSize: 30,
    marginBottom: 20,
  };

  const cardStyle: React.CSSProperties = {
    background: "#10244A",
    border: "1px solid #176BFF",
    borderRadius: 18,
    padding: 28,
    color: "#FFFFFF",
    width: "100%",
    boxSizing: "border-box",
    boxShadow: "0 10px 35px rgba(0, 91, 255, 0.15)",
  };

  const items = Array.isArray(visual.items)
    ? visual.items.map(String)
    : [];

  const appear = (index: number) =>
    interpolate(
      frame - index * 12,
      [0, 15],
      [0, 1],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      }
    );

  const getSide = (side: unknown) => {
    if (!side || typeof side !== "object") {
      return { title: "Concept", items: [] as string[] };
    }

    const data = side as Record<string, unknown>;

    return {
      title: String(data.title ?? "Concept"),
      items: Array.isArray(data.items)
        ? data.items.map(String)
        : data.description
          ? [String(data.description)]
          : [],
    };
  };

  switch (scene.type) {

    // 1. CONCEPT VISUALIZATION
    case "concept":
      return (
        <div style={cardStyle}>
          <h2 style={headingStyle}>{scene.title}</h2>

          <p style={{
            fontSize: 22,
            lineHeight: 1.7,
            color: "#DCEAFF",
          }}>
            {scene.explanation}
          </p>

          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
            gap: 14,
            marginTop: 25,
          }}>
            {items.map((item, index) => (
              <div
                key={index}
                style={{
                  background: "#07132F",
                  border: "1px solid #176BFF",
                  borderRadius: 12,
                  padding: 18,
                  textAlign: "center",
                  opacity: appear(index),
                  transform: `translateY(${interpolate(
                    appear(index),
                    [0, 1],
                    [20, 0]
                  )}px)`,
                }}
              >
                <div style={{
                  fontSize: 25,
                  color: "#00CFFF",
                  marginBottom: 8,
                }}>
                  {index + 1}
                </div>

                <div style={{ fontSize: 17 }}>
                  {item}
                </div>
              </div>
            ))}
          </div>
        </div>
      );

    // 2. CODE VISUALIZATION
    case "code": {
      const code = String(visual.code ?? "// No code provided");
      const lines = code.split("\n");

      const activeLine = Math.min(
        lines.length - 1,
        Math.floor(frame / 25)
      );

      return (
        <div style={cardStyle}>
          <h2 style={headingStyle}>{scene.title}</h2>

          <div style={{
            background: "#050D20",
            borderRadius: 12,
            padding: 18,
            overflow: "hidden",
          }}>
            {lines.map((line, index) => (
              <div
                key={index}
                style={{
                  display: "flex",
                  gap: 18,
                  padding: "7px 10px",
                  borderRadius: 5,
                  background:
                    index === activeLine
                      ? "rgba(0, 207, 255, 0.18)"
                      : "transparent",
                  borderLeft:
                    index === activeLine
                      ? "3px solid #00CFFF"
                      : "3px solid transparent",
                  color:
                    index === activeLine
                      ? "#FFFFFF"
                      : "#8BA8CC",
                  fontSize: 17,
                  fontFamily: "monospace",
                  opacity: appear(index),
                }}
              >
                <span style={{ color: "#53769E" }}>
                  {index + 1}
                </span>
                <span>{line || " "}</span>
              </div>
            ))}
          </div>

          <p style={{ fontSize: 18, lineHeight: 1.6 }}>
            {scene.explanation}
          </p>

          <p style={{ color: "#00CFFF" }}>
            Currently explaining line {activeLine + 1}
          </p>
        </div>
      );
    }

    // 3. CONNECTED DIAGRAM
    case "diagram":
      return (
        <div style={cardStyle}>
          <h2 style={headingStyle}>{scene.title}</h2>

          <div style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 8,
            padding: "35px 5px",
            background: "#07132F",
            borderRadius: 14,
            marginBottom: 20,
          }}>
            {items.map((item, index) => (
              <React.Fragment key={index}>
                <div style={{
                  minWidth: 110,
                  padding: "20px 15px",
                  background: "#102F68",
                  border: "2px solid #00CFFF",
                  borderRadius: 12,
                  textAlign: "center",
                  fontSize: 18,
                  fontWeight: "bold",
                  opacity: appear(index),
                  transform: `scale(${interpolate(
                    appear(index),
                    [0, 1],
                    [0.8, 1]
                  )})`,
                  boxShadow: `0 0 ${
                    frame >= index * 12 ? 18 : 0
                  }px rgba(0,207,255,0.3)`,
                }}>
                  {item}
                </div>

                {index < items.length - 1 && (
                  <div style={{
                    color: "#00CFFF",
                    fontSize: 30,
                    opacity: appear(index + 1),
                  }}>
                    →
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>

          <p style={{ fontSize: 19, lineHeight: 1.7 }}>
            {scene.explanation}
          </p>
        </div>
      );

    // 4. STEP-BY-STEP FLOW
    case "flow":
      return (
        <div style={cardStyle}>
          <h2 style={headingStyle}>{scene.title}</h2>

          <div style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 7,
          }}>
            {items.map((item, index) => {
              const active = Math.floor(frame / 25) % Math.max(1, items.length);
              const isActive = index === active;

              return (
                <React.Fragment key={index}>
                  <div style={{
                    width: "75%",
                    padding: 15,
                    textAlign: "center",
                    background: isActive ? "#075BFF" : "#14264B",
                    border: `2px solid ${
                      isActive ? "#00CFFF" : "#315078"
                    }`,
                    borderRadius: 12,
                    fontSize: 19,
                    opacity: appear(index),
                    transform: isActive ? "scale(1.04)" : "scale(1)",
                    boxShadow: isActive
                      ? "0 0 22px rgba(0,207,255,0.35)"
                      : "none",
                  }}>
                    <span style={{ color: "#00CFFF" }}>
                      STEP {index + 1}
                    </span>
                    <div style={{ marginTop: 5 }}>
                      {item}
                    </div>
                  </div>

                  {index < items.length - 1 && (
                    <div style={{
                      color: "#00CFFF",
                      fontSize: 25,
                      opacity: appear(index),
                    }}>
                      ↓
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>

          <p style={{ fontSize: 18, lineHeight: 1.6 }}>
            {scene.explanation}
          </p>
        </div>
      );

    // 5. ANIMATED GRAPH
    case "graph": {
      const values = Array.isArray(visual.values)
        ? visual.values.filter(
            (value): value is number =>
              typeof value === "number" &&
              Number.isFinite(value)
          )
        : [];

      const labels = Array.isArray(visual.labels)
        ? visual.labels.map(String)
        : [];

      const max = Math.max(1, ...values);

      return (
        <div style={cardStyle}>
          <h2 style={headingStyle}>{scene.title}</h2>

          <div style={{
            display: "flex",
            height: 260,
            alignItems: "flex-end",
            gap: 18,
            padding: 25,
            background: "#07132F",
            borderRadius: 12,
          }}>
            {values.map((value, index) => {
              const progress = interpolate(
                frame - index * 12,
                [0, 35],
                [0, 1],
                {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                }
              );

              return (
                <div
                  key={index}
                  style={{
                    flex: 1,
                    height: `${Math.max(
                      1,
                      (value / max) * 100 * progress
                    )}%`,
                    background: "linear-gradient(180deg, #00CFFF, #075BFF)",
                    borderRadius: "9px 9px 0 0",
                    position: "relative",
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "flex-start",
                    paddingTop: 8,
                    color: "white",
                    fontWeight: "bold",
                  }}
                >
                  {progress > 0.8 ? value : ""}

                  <span style={{
                    position: "absolute",
                    bottom: -27,
                    fontSize: 13,
                    color: "#BBD7FF",
                    whiteSpace: "nowrap",
                  }}>
                    {labels[index] ?? `Item ${index + 1}`}
                  </span>
                </div>
              );
            })}
          </div>

          <p style={{ marginTop: 40, fontSize: 18, lineHeight: 1.6 }}>
            {scene.explanation}
          </p>
        </div>
      );
    }

    // 6. COMPARISON VISUALIZATION
    case "comparison": {
      const sides = [
        getSide(visual.left),
        getSide(visual.right),
      ];

      return (
        <div style={cardStyle}>
          <h2 style={headingStyle}>{scene.title}</h2>

          <div style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 18,
          }}>
            {sides.map((side, index) => (
              <div
                key={index}
                style={{
                  background: "#07132F",
                  border: "1px solid #176BFF",
                  borderRadius: 12,
                  padding: 18,
                  opacity: appear(index),
                }}
              >
                <h3 style={{
                  color: "#00CFFF",
                  fontSize: 21,
                }}>
                  {side.title}
                </h3>

                {side.items.map((item, i) => (
                  <p key={i} style={{
                    lineHeight: 1.6,
                    borderBottom: "1px solid #243C65",
                    paddingBottom: 8,
                  }}>
                    <span style={{ color: "#00CFFF" }}>✓ </span>
                    {item}
                  </p>
                ))}
              </div>
            ))}
          </div>

          <p style={{ fontSize: 18, lineHeight: 1.6 }}>
            {scene.explanation}
          </p>
        </div>
      );
    }

    default:
      return (
        <div style={cardStyle}>
          <h2 style={headingStyle}>{scene.title}</h2>
          <p>{scene.explanation}</p>
        </div>
      );
  }
};

export default SceneRenderer;
