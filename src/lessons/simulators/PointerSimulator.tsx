
import React, { useState } from "react";

const PointerSimulator: React.FC = () => {
  const [x, setX] = useState(10);
  const [y, setY] = useState(20);
  const [target, setTarget] = useState<"x" | "y">("x");

  const address = target === "x" ? "0x1000" : "0x1004";
  const pointedValue = target === "x" ? x : y;

  const panel: React.CSSProperties = {
    background: "#10244A",
    border: "1px solid #24518A",
    borderRadius: 14,
    padding: 18,
    color: "white",
  };

  const button = (active: boolean): React.CSSProperties => ({
    padding: "10px 18px",
    borderRadius: 8,
    border: "1px solid #00CFFF",
    background: active ? "#075BFF" : "#07132F",
    color: "white",
    cursor: "pointer",
    fontWeight: "bold",
  });

  return (
    <div style={{
      background: "#07132F",
      color: "white",
      padding: 24,
      borderRadius: 18,
      fontFamily: "Arial, sans-serif",
    }}>
      <div style={{ color: "#00CFFF", fontWeight: "bold" }}>
        CODEVAULT · INTERACTIVE CLASSROOM
      </div>

      <h1 style={{ fontSize: 30 }}>
        Understand C++ Pointers
      </h1>

      <p style={{ color: "#BBD7FF", lineHeight: 1.6 }}>
        A pointer stores the memory address of another variable.
        Experiment below to understand how it works.
      </p>

      {/* CODE */}
      <div style={{ ...panel, marginTop: 22 }}>
        <h3 style={{ color: "#00CFFF" }}>Your C++ code</h3>

        <pre style={{
          background: "#050D20",
          padding: 16,
          borderRadius: 10,
          color: "#8BE9FD",
          lineHeight: 1.9,
          fontSize: 16,
          overflowX: "auto",
        }}>
{`int x = ${x};
int y = ${y};
int *p = &${target};

cout << *p;`}
        </pre>
      </div>

      {/* POINTER */}
      <div style={{ ...panel, marginTop: 22 }}>
        <h3 style={{ color: "#00CFFF" }}>
          1. Pointer variable
        </h3>

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          gap: 12,
        }}>
          <div style={{
            background: "#07132F",
            padding: 16,
            borderRadius: 10,
            textAlign: "center",
          }}>
            <div style={{ color: "#00CFFF", fontSize: 24 }}>
              p
            </div>
            <strong>{address}</strong>
            <div style={{ color: "#BBD7FF", fontSize: 13 }}>
              Value stored in pointer
            </div>
          </div>

          <div style={{
            background: "#07132F",
            padding: 16,
            borderRadius: 10,
            textAlign: "center",
          }}>
            <div style={{ color: "#00CFFF", fontSize: 24 }}>
              *p
            </div>
            <strong>{pointedValue}</strong>
            <div style={{ color: "#BBD7FF", fontSize: 13 }}>
              Value at target address
            </div>
          </div>
        </div>
      </div>

      {/* MEMORY */}
      <div style={{ ...panel, marginTop: 22 }}>
        <h3 style={{ color: "#00CFFF" }}>
          2. Explore memory
        </h3>

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          gap: 14,
        }}>
          {[
            { name: "x", value: x, address: "0x1000" },
            { name: "y", value: y, address: "0x1004" },
          ].map((item) => (
            <div key={item.name} style={{
              background: target === item.name ? "#123C75" : "#07132F",
              border: `2px solid ${
                target === item.name ? "#00CFFF" : "#315078"
              }`,
              borderRadius: 12,
              padding: 16,
              textAlign: "center",
            }}>
              <div style={{
                fontSize: 25,
                color: "#00CFFF",
                fontWeight: "bold",
              }}>
                {item.name}
              </div>

              <div style={{ fontSize: 32, margin: "10px 0" }}>
                {item.value}
              </div>

              <div style={{ color: "#BBD7FF", fontSize: 13 }}>
                Address: {item.address}
              </div>

              {target === item.name && (
                <div style={{
                  color: "#00FFB2",
                  marginTop: 10,
                  fontWeight: "bold",
                }}>
                  ← p points here
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* EXPERIMENT */}
      <div style={{ ...panel, marginTop: 22 }}>
        <h3 style={{ color: "#00CFFF" }}>
          3. Experiment with the pointer
        </h3>

        <p>Choose which variable the pointer should point to:</p>

        <div style={{ display: "flex", gap: 12 }}>
          <button
            style={button(target === "x")}
            onClick={() => setTarget("x")}
          >
            Point to x
          </button>

          <button
            style={button(target === "y")}
            onClick={() => setTarget("y")}
          >
            Point to y
          </button>
        </div>

        <div style={{ marginTop: 24 }}>
          <p>Change the value of {target}:</p>

          <input
            type="range"
            min="0"
            max="100"
            value={target === "x" ? x : y}
            onChange={(e) => {
              const value = Number(e.target.value);

              if (target === "x") {
                setX(value);
              } else {
                setY(value);
              }
            }}
            style={{ width: "100%", accentColor: "#00CFFF" }}
          />

          <div style={{
            display: "flex",
            justifyContent: "space-between",
            color: "#BBD7FF",
          }}>
            <span>0</span>
            <strong>{pointedValue}</strong>
            <span>100</span>
          </div>
        </div>

        <div style={{
          background: "#07132F",
          padding: 16,
          borderRadius: 10,
          marginTop: 18,
        }}>
          <div style={{ color: "#00CFFF", fontWeight: "bold" }}>
            LIVE RESULT
          </div>

          <h2 style={{ color: "#00FFB2" }}>
            *p = {pointedValue}
          </h2>

          <p style={{ lineHeight: 1.6 }}>
            Pointer p stores address {address}, which belongs
            to variable {target}. Therefore, *p reads its current
            value: {pointedValue}.
          </p>
        </div>

        <button
          style={{ ...button(false), marginTop: 18 }}
          onClick={() => {
            setX(10);
            setY(20);
            setTarget("x");
          }}
        >
          Reset Experiment
        </button>
      </div>
    </div>
  );
};

export default PointerSimulator;
