
import { useState } from 'react'
import './ActiveRecall.css'

type Props = {
  notebookTitle: string
  language: string
  notebookContent: string
}

type QuestionType =
  | 'predict_output'
  | 'fill_blanks'
  | 'find_bug'
  | 'explain_code'
  | 'coding_challenge'

type Question = {
  question: string
  answer: string
  explanation: string
}

type Evaluation = {
  verdict: 'Correct' | 'Partially Correct' | 'Incorrect'
  score: number
  max_score: number
  feedback: string
  correct_points: string[]
  missing_points: string[]
  improved_answer: string
  explanation: string
}

const questionTypes: { value: QuestionType; label: string }[] = [
  { value: 'predict_output', label: 'Predict the Output' },
  { value: 'fill_blanks', label: 'Fill in the Blanks' },
  { value: 'find_bug', label: 'Find the Bug' },
  { value: 'explain_code', label: 'Explain the Code' },
  { value: 'coding_challenge', label: 'Coding Challenge' },
]

function parseQuestions(raw: unknown): Question[] {
  if (Array.isArray(raw)) return raw as Question[]

  if (typeof raw !== 'string') {
    throw new Error('The AI returned an unexpected response.')
  }

  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim()

  try {
    const parsed = JSON.parse(cleaned)
    const items = Array.isArray(parsed) ? parsed : parsed.questions

    if (Array.isArray(items)) return items as Question[]
  } catch {
    // The AI may return ordinary text instead of JSON.
  }

  throw new Error(
    'The AI response could not be formatted into questions. Please generate again.'
  )
}

export default function ActiveRecall({
  notebookTitle,
  language,
  notebookContent,
}: Props) {

  const [questionType, setQuestionType] =
    useState<QuestionType>('predict_output')
  const [difficulty, setDifficulty] = useState('Easy')
  const [questionCount, setQuestionCount] = useState(5)
  const [questions, setQuestions] = useState<Question[]>([])
  const [attempts, setAttempts] = useState<Record<number, string>>({})
  const [revealed, setRevealed] = useState<number[]>([])
  const [evaluations, setEvaluations] = useState<Record<number, Evaluation>>({})
  const [evaluating, setEvaluating] = useState<number | null>(null)
  const [evaluationErrors, setEvaluationErrors] =
    useState<Record<number, string>>({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const generateQuestions = async () => {
    if (!notebookContent.trim()) {
      setError('Add some code or notes to your notebook first.')
      
      return
    }

    setLoading(true)
    setError('')
    setQuestions([])
    setAttempts({})
    setRevealed([])
    setEvaluations({})
    setEvaluationErrors({})

    try {
      const response = await fetch(
        'http://127.0.0.1:8001/api/ai/active-recall',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            language,
            notebook_title: notebookTitle,
            notebook_content: notebookContent,
            question_type: questionType,
            difficulty,
            question_count: questionCount,
          }),
        }
      )

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.detail || 'Question generation failed.')
      }

      setQuestions(parseQuestions(result.questions))
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not connect to CodeVault AI.'
      )
    } finally {
      setLoading(false)
    }
  }

  const evaluateAnswer = async (index: number) => {
    const question = questions[index]
    const userAnswer = attempts[index]?.trim()

    if (!userAnswer) {
      setEvaluationErrors((previous) => ({
        ...previous,
        [index]: 'Write your answer before submitting it.',
      }))
      return
    }

    setEvaluating(index)
    setEvaluationErrors((previous) => ({
      ...previous,
      [index]: '',
    }))

    try {
      const response = await fetch(
        'http://127.0.0.1:8001/api/ai/evaluate-answer',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            language,
            notebook_title: notebookTitle,
            notebook_content: notebookContent,
            question: question.question,
            expected_answer: question.answer,
            explanation: question.explanation,
            user_answer: userAnswer,
          }),
        }
      )

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.detail || 'Answer evaluation failed.')
      }

      if (!result.evaluation) {
        throw new Error('The AI returned an invalid evaluation.')
      }

      setEvaluations((previous) => ({
        ...previous,
        [index]: result.evaluation as Evaluation,
      }))
    } catch (err) {
      setEvaluationErrors((previous) => ({
        ...previous,
        [index]:
          err instanceof Error
            ? err.message
            : 'Could not evaluate your answer. Please try again.',
      }))
    } finally {
      setEvaluating(null)
    }
  }

  const toggleAnswer = (index: number) => {
    setRevealed((previous) =>
      previous.includes(index)
        ? previous.filter((item) => item !== index)
        : [...previous, index]
    )
  }

  return (
    <section className="active-recall">
      <div className="recall-heading">
        <span className="recall-eyebrow">CODEVAULT · LEARNING STUDIO</span>
        <h2>Active Recall <span>Studio</span></h2>
        <p>Test your understanding using your own saved programs.</p>
      </div>

      <div className="recall-source">
        <div>
          <span className="recall-source-label">PRACTISING FROM</span>
          <strong>{notebookTitle}</strong>
        </div>
        <span className="recall-language">{language}</span>
      </div>

      <div className="recall-settings">
        <label>
          QUESTION TYPE
          <select
            value={questionType}
            onChange={(e) => setQuestionType(e.target.value as QuestionType)}
          >
            {questionTypes.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </label>

        <label>
          DIFFICULTY
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
          >
            <option>Easy</option>
            <option>Medium</option>
            <option>Hard</option>
          </select>
        </label>

        <label>
          QUESTIONS
          <select
            value={questionCount}
            onChange={(e) => setQuestionCount(Number(e.target.value))}
          >
            <option value={3}>3 Questions</option>
            <option value={5}>5 Questions</option>
            <option value={10}>10 Questions</option>
          </select>
        </label>
      </div>

      <button
        className="recall-generate"
        onClick={generateQuestions}
        disabled={loading}
      >
        {loading ? 'Generating questions...' : 'Generate Practice Questions'}
      </button>

      {error && <div className="recall-error">{error}</div>}

      {questions.length > 0 && (
        <div className="recall-results">
          <div className="recall-results-heading">
            <div>
              <span className="recall-eyebrow">YOUR PRACTICE SESSION</span>
              <h3>Test your knowledge</h3>
              <p>{questions.length} questions · {difficulty} level</p>
            </div>
            <span className="recall-count">
              {questions.length} QUESTIONS
            </span>
          </div>

          {questions.map((question, index) => {
            const evaluation = evaluations[index]
            const isRevealed = revealed.includes(index)

            return (
              <article className="recall-question-card" key={index}>
                <div className="recall-question-top">
                  <span>QUESTION {String(index + 1).padStart(2, '0')}</span>
                  <span>{difficulty.toUpperCase()}</span>
                </div>

                <h4>{question.question}</h4>

                <label className="recall-answer-label">
                  YOUR ANSWER
                </label>

                <textarea
                  value={attempts[index] || ''}
                  onChange={(e) => {
                    setAttempts((previous) => ({
                      ...previous,
                      [index]: e.target.value,
                    }))
                    setEvaluations((previous) => {
                      const updated = { ...previous }
                      delete updated[index]
                      return updated
                    })
                  }}
                  placeholder="Think about the question and write your answer here..."
                  disabled={isRevealed || evaluating === index}
                />

                <button
                  className="recall-evaluate"
                  onClick={() => evaluateAnswer(index)}
                  disabled={
                    !attempts[index]?.trim() ||
                    evaluating === index ||
                    isRevealed
                  }
                >
                  {evaluating === index
                    ? 'Evaluating your answer...'
                    : 'Check My Answer'}
                </button>

                {evaluationErrors[index] && (
                  <div className="recall-error">
                    {evaluationErrors[index]}
                  </div>
                )}

                {evaluation && (
                  <div className="recall-evaluation">
                    <div className="recall-evaluation-header">
                      <div>
                        <span className="recall-eyebrow">
                          AI EVALUATION
                        </span>
                        <h4>{evaluation.verdict}</h4>
                      </div>

                      <div className="recall-score">
                        <strong>{evaluation.score}</strong>
                        <span> / {evaluation.max_score}</span>
                      </div>
                    </div>

                    <p className="recall-evaluation-feedback">
                      {evaluation.feedback}
                    </p>

                    {evaluation.correct_points?.length > 0 && (
                      <div className="recall-feedback-block">
                        <span>WHAT YOU GOT RIGHT</span>
                        <ul>
                          {evaluation.correct_points.map((point, i) => (
                            <li key={i}>{point}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {evaluation.missing_points?.length > 0 && (
                      <div className="recall-feedback-block">
                        <span>WHAT YOU MISSED</span>
                        <ul>
                          {evaluation.missing_points.map((point, i) => (
                            <li key={i}>{point}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="recall-feedback-block">
                      <span>IMPROVED ANSWER</span>
                      <p>{evaluation.improved_answer}</p>
                    </div>

                    <div className="recall-feedback-block">
                      <span>UNDERSTAND WHY</span>
                      <p>{evaluation.explanation}</p>
                    </div>
                  </div>
                )}

                <button
                  className="recall-reveal"
                  onClick={() => toggleAnswer(index)}
                >
                  {isRevealed
                    ? 'Hide Answer'
                    : 'Reveal Answer & Explanation'}
                </button>

                {isRevealed && (
                  <div className="recall-solution">
                    <div className="recall-solution-block">
                      <span>EXPECTED ANSWER</span>
                      <p>{question.answer}</p>
                    </div>

                    <div className="recall-solution-block">
                      <span>UNDERSTAND WHY</span>
                      <p>{question.explanation}</p>
                    </div>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
