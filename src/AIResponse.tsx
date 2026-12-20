
import { useState } from 'react'
import Editor from '@monaco-editor/react'
import './AIResponse.css'

type WalkthroughGroup = {
  title?: string
  code?: string
  explanation: string

  // Older response compatibility
  line?: string
}

type Lesson = {
  title?: string
  subtitle?: string
  level?: string
  overview?: string

  analogy?: {
    title?: string
    story?: string
    visual?: string
  }

  concepts?: {
    term: string
    meaning: string
    color?: string
  }[]

  codeWalkthrough?: WalkthroughGroup[]

  example?: {
    title?: string
    code?: string
    output?: string
    explanation?: string
  }

  dryRun?: {
    columns?: string[]
    rows?: (string | number)[][]
  }

  keyTakeaways?: string[]

  practiceQuestions?: {
    question: string
    answer: string
    hint?: string
  }[]
}

const colors: Record<string, string> = {
  blue: 'blue',
  purple: 'purple',
  yellow: 'yellow',
  green: 'green',
  orange: 'orange',
  cyan: 'cyan',
}

function parseLesson(answer: string): Lesson | null {
  try {
    const cleaned = answer
      .replace(/```json/gi, '')
      .replace(/```/g, '')
      .trim()

    const start = cleaned.indexOf('{')
    const end = cleaned.lastIndexOf('}')

    if (start === -1 || end === -1) return null

    return JSON.parse(cleaned.slice(start, end + 1)) as Lesson
  } catch {
    return null
  }
}

function getCodeLanguage(code: string) {
  if (
    code.includes('#include') ||
    code.includes('printf(') ||
    code.includes('scanf(')
  ) {
    return code.includes('cout') || code.includes('cin') ? 'cpp' : 'c'
  }

  if (code.includes('public class') || code.includes('System.out')) {
    return 'java'
  }

  if (
    code.includes('def ') ||
    code.includes('print(') ||
    code.includes('elif ')
  ) {
    return 'python'
  }

  if (code.includes('console.log')) return 'javascript'

  return 'cpp'
}

function CodePreview({ code }: { code: string }) {
  return (
    <div
      style={{
        border: '1px solid #29466E',
        borderRadius: '12px',
        overflow: 'hidden',
        marginTop: '14px',
        background: '#0B1220',
      }}
    >
      <Editor
        height={`${Math.min(Math.max(code.split('\n').length * 25 + 35, 120), 520)}px`}
        language={getCodeLanguage(code)}
        value={code}
        theme="vs-dark"
        options={{
          readOnly: true,
          minimap: { enabled: false },
          fontSize: 14,
          lineNumbers: 'on',
          automaticLayout: true,
          scrollBeyondLastLine: false,
          wordWrap: 'on',
          padding: { top: 14, bottom: 14 },
          folding: true,
          renderLineHighlight: 'none',
          scrollbar: {
            vertical: 'auto',
            horizontal: 'auto',
          },
        }}
      />
    </div>
  )
}

export default function AIResponse({ answer }: { answer: string }) {
  const lesson = parseLesson(answer)
  const [revealed, setRevealed] = useState<number[]>([])

  const toggleAnswer = (index: number) => {
    setRevealed((old) =>
      old.includes(index)
        ? old.filter((item) => item !== index)
        : [...old, index]
    )
  }

  if (!lesson) {
    return (
      <div className="ai-fallback">
        <h2>✧ CodeVault AI Explanation</h2>
        <pre>{answer}</pre>
      </div>
    )
  }

  return (
    <div className="lesson-response">

      {/* LESSON INTRO */}

      <div className="lesson-hero">
        <div className="lesson-hero-glow" />
        <span className="lesson-eyebrow">
          ✦ YOUR PERSONAL AI LESSON
        </span>

        <h1>{lesson.title || 'Let’s understand this!'}</h1>

        <p>
          {lesson.subtitle ||
            'A simple explanation made for you.'}
        </p>

        <span className="level-pill">
          ✧ {lesson.level || 'BEGINNER FRIENDLY'}
        </span>
      </div>

      {/* MAIN IDEA */}

      {lesson.overview && (
        <section className="lesson-section">
          <div className="lesson-section-title">
            <span className="section-icon blue-icon">💡</span>
            <div>
              <h2>First, understand the idea</h2>
              <p>The big picture in simple words</p>
            </div>
          </div>

          <div className="overview-card">
            {lesson.overview}
          </div>
        </section>
      )}

      {/* REAL LIFE ANALOGY */}

      {lesson.analogy && (
        <section className="lesson-section">
          <div className="lesson-section-title">
            <span className="section-icon purple-icon">🌍</span>
            <div>
              <h2>Imagine this in real life</h2>
              <p>Connect the concept with something familiar</p>
            </div>
          </div>

          <div className="analogy-card">
            <div className="analogy-visual">
              {lesson.analogy.visual || '🧠 → 💡 → 🚀'}
            </div>

            <div>
              <h3>
                {lesson.analogy.title || 'A real-life connection'}
              </h3>
              <p>{lesson.analogy.story}</p>
            </div>
          </div>
        </section>
      )}

      {/* IMPORTANT CONCEPTS */}

      {!!lesson.concepts?.length && (
        <section className="lesson-section">
          <div className="lesson-section-title">
            <span className="section-icon yellow-icon">🧩</span>
            <div>
              <h2>Important concepts</h2>
              <p>Only the concepts you really need to know</p>
            </div>
          </div>

          <div className="concept-grid">
            {lesson.concepts.map((item, index) => (
              <div
                className={`concept-card ${
                  colors[item.color || 'blue'] || 'blue'
                }`}
                key={`${item.term}-${index}`}
              >
                <span className="concept-number">
                  0{index + 1}
                </span>

                <h3>{item.term}</h3>
                <p>{item.meaning}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* GROUPED CODE EXPLANATION */}

      {!!lesson.codeWalkthrough?.length && (
        <section className="lesson-section">
          <div className="lesson-section-title">
            <span className="section-icon cyan-icon">⌘</span>
            <div>
              <h2>Understand the important code</h2>
              <p>Related lines explained together, without unnecessary details</p>
            </div>
          </div>

          <div className="walkthrough-list">
            {lesson.codeWalkthrough.map((item, index) => {
              const code = item.code || item.line || ''

              return (
                <div
                  className="walkthrough-item"
                  key={`${item.title || 'group'}-${index}`}
                  style={{
                    border: '1px solid #29466E',
                    borderRadius: '13px',
                    overflow: 'hidden',
                    marginBottom: '16px',
                    background: '#101D36',
                  }}
                >
                  <div
                    style={{
                      padding: '15px 18px 0',
                      color: '#8FCFFF',
                      fontWeight: 700,
                      fontSize: '15px',
                    }}
                  >
                    {item.title || `Important concept ${index + 1}`}
                  </div>

                  {code && <CodePreview code={code} />}

                  <div
                    className="walkthrough-explanation"
                    style={{
                      padding: '16px 18px 18px',
                      background: '#101D36',
                    }}
                  >
                    <p
                      style={{
                        color: '#D8E5F8',
                        lineHeight: 1.8,
                        margin: 0,
                      }}
                    >
                      {item.explanation}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* PRACTICAL EXAMPLE */}

      {lesson.example && (
        <section className="lesson-section">
          <div className="lesson-section-title">
            <span className="section-icon green-icon">🚀</span>
            <div>
              <h2>See it in action</h2>
              <p>One practical example to make it clear</p>
            </div>
          </div>

          <div className="example-card">
            <h3>
              {lesson.example.title || 'Example program'}
            </h3>

            {lesson.example.code && (
              <CodePreview code={lesson.example.code} />
            )}

            {lesson.example.output && (
              <div className="output-box">
                <span>▶ EXPECTED OUTPUT</span>
                <pre>{lesson.example.output}</pre>
              </div>
            )}

            {lesson.example.explanation && (
              <p className="example-explanation">
                💡 {lesson.example.explanation}
              </p>
            )}
          </div>
        </section>
      )}

      {/* DRY RUN */}

      {lesson.dryRun && (
        <section className="lesson-section">
          <div className="lesson-section-title">
            <span className="section-icon orange-icon">🔍</span>
            <div>
              <h2>Watch the dry run</h2>
              <p>Follow how values change during execution</p>
            </div>
          </div>

          <div className="dry-run-card">
            <div className="dry-run-label">
              STEP-BY-STEP EXECUTION
            </div>

            <div className="dry-run-table-wrap">
              <table className="dry-run-table">
                <thead>
                  <tr>
                    {lesson.dryRun.columns?.map((column, index) => (
                      <th key={index}>{column}</th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {lesson.dryRun.rows?.map((row, index) => (
                    <tr key={index}>
                      {row.map((cell, cellIndex) => (
                        <td key={cellIndex}>{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* QUICK REVISION */}

      {!!lesson.keyTakeaways?.length && (
        <section className="lesson-section">
          <div className="lesson-section-title">
            <span className="section-icon green-icon">⭐</span>
            <div>
              <h2>Remember this!</h2>
              <p>Your quick revision notes</p>
            </div>
          </div>

          <div className="takeaway-card">
            {lesson.keyTakeaways.map((item, index) => (
              <div className="takeaway-item" key={index}>
                <span>✓</span>
                <p>{item}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* PRACTICE QUESTIONS */}

      {!!lesson.practiceQuestions?.length && (
        <section className="lesson-section">
          <div className="lesson-section-title">
            <span className="section-icon purple-icon">🎯</span>
            <div>
              <h2>Check your understanding</h2>
              <p>Try answering before revealing the solution</p>
            </div>
          </div>

          <div className="practice-list">
            {lesson.practiceQuestions.map((item, index) => (
              <div className="practice-card" key={index}>
                <span className="practice-number">
                  QUESTION 0{index + 1}
                </span>

                <h3>{item.question}</h3>

                {item.hint && (
                  <p className="practice-hint">
                    💡 Hint: {item.hint}
                  </p>
                )}

                <button onClick={() => toggleAnswer(index)}>
                  {revealed.includes(index)
                    ? 'Hide answer ↑'
                    : 'Reveal answer ↓'}
                </button>

                {revealed.includes(index) && (
                  <div className="practice-answer">
                    {item.answer}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* COMPLETION */}

      <div className="lesson-finish">
        <span>✦</span>
        <div>
          <strong>Lesson complete!</strong>
          <p>
            You just made one more concept yours. Keep going!
          </p>
        </div>
      </div>
    </div>
  )
}
