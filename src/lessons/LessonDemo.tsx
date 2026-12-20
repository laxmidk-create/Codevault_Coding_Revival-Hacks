import PointerSimulator from "./simulators/PointerSimulator";
import React, { useState } from "react";
import LessonPlayer from "./LessonPlayer";
import { sampleLesson } from "./sampleLesson";
import type { UniversalLesson } from "./types";

const LessonDemo: React.FC = () => {
  const [topic, setTopic] = useState("");
  const [subject, setSubject] = useState("Programming");
  const [difficulty, setDifficulty] = useState("beginner");
  const [code, setCode] = useState("");

  const [lesson, setLesson] = useState<UniversalLesson>(sampleLesson);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const generateLesson = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!topic.trim()) {
      setError("Please enter a topic first.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        "http://127.0.0.1:8001/api/ai/visual-lesson",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            topic,
            subject,
            difficulty,
            code: code.trim() || null,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.detail || "Lesson generation failed."
        );
      }

      setLesson(data.lesson);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#07132F",
        color: "#FFFFFF",
        padding: "32px",
        fontFamily: "Arial, sans-serif",
        boxSizing: "border-box",
      }}
    >
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <p style={{ color: "#00CFFF", fontWeight: "bold" }}>
          CODEVAULT · UNIVERSAL LESSON ENGINE
        </p>

        <h1 style={{ fontSize: 34 }}>
          Visual Learning Studio
        </h1>

        <p style={{ color: "#BBD7FF", lineHeight: 1.7 }}>
          Learn difficult concepts through AI-powered animations,
          visual diagrams and step-by-step explanations.
        </p>

        <form
          onSubmit={generateLesson}
          style={{
            background: "#14264B",
            borderRadius: 14,
            padding: 22,
            marginTop: 25,
            marginBottom: 25,
          }}
        >
          <h2 style={{ color: "#00CFFF" }}>
            Generate Your Visual Lesson
          </h2>

          <label>Enter a topic</label>

          <input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Example: Pointers in C++"
            style={inputStyle}
          />

          <label>Subject</label>

          <select
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            style={inputStyle}
          >
            <option value="Programming">Programming</option>
            <option value="Computer Science">Computer Science</option>
            <option value="Artificial Intelligence">AI / ML</option>
          </select>

          <label>Difficulty</label>

          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            style={inputStyle}
          >
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>

          <label>
            Your code (optional)
          </label>

          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Paste your code here if you want an explanation of your own code..."
            rows={5}
            style={{
              ...inputStyle,
              resize: "vertical",
            }}
          />

          <button
            type="submit"
            disabled={loading}
            style={{
              width: "100%",
              padding: 14,
              background: loading ? "#315078" : "#075BFF",
              color: "white",
              border: "none",
              borderRadius: 9,
              fontSize: 16,
              fontWeight: "bold",
              cursor: loading ? "wait" : "pointer",
              marginTop: 10,
            }}
          >
            {loading ? "Generating Your Lesson..." : "Generate Visual Lesson →"}
          </button>

          {loading && (
            <p style={{ color: "#00CFFF" }}>
              AI is creating your lesson. Please wait...
            </p>
          )}

          {error && (
            <p style={{ color: "#FF7777" }}>
              {error}
            </p>
          )}
        </form>

        <div
          style={{
            background: "#14264B",
            borderRadius: 14,
            padding: 22,
            marginBottom: 25,
          }}
        >
          <h2 style={{ color: "#00CFFF" }}>
            {lesson.topic}
          </h2>

          <p>{lesson.introduction}</p>

          <p style={{ color: "#BBD7FF", fontSize: 14 }}>
            {lesson.subject} · {lesson.difficulty}
          </p>
        </div>

        <LessonPlayer lesson={lesson} />
        <div style={{ marginTop: 35 }}>
  <PointerSimulator />
</div>

        <div
          style={{
            marginTop: 30,
            background: "#14264B",
            padding: 22,
            borderRadius: 14,
          }}
        >
          <h2 style={{ color: "#00CFFF" }}>
            What you learned
          </h2>

          <p style={{ lineHeight: 1.7 }}>
            {lesson.summary}
          </p>
        </div>

        <div
          style={{
            marginTop: 25,
            background: "#14264B",
            padding: 22,
            borderRadius: 14,
          }}
        >
          <h2 style={{ color: "#00CFFF" }}>
            Test Your Understanding
          </h2>

          {lesson.practiceQuestions.map((item, index) => (
            <div
              key={index}
              style={{
                background: "#07132F",
                padding: 16,
                borderRadius: 10,
                marginTop: 14,
              }}
            >
              <strong>
                Q{index + 1}. {item.question}
              </strong>

              <details style={{ marginTop: 12 }}>
                <summary
                  style={{ cursor: "pointer", color: "#00CFFF" }}
                >
                  Reveal answer
                </summary>

                <p>{item.answer}</p>
              </details>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const inputStyle: React.CSSProperties = {
  display: "block",
  width: "100%",
  padding: 12,
  marginTop: 8,
  marginBottom: 18,
  background: "#07132F",
  color: "white",
  border: "1px solid #315078",
  borderRadius: 8,
  boxSizing: "border-box",
  fontSize: 15,
};

export default LessonDemo;
