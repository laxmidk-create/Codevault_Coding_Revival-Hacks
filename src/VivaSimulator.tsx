
import { useState } from 'react'
import './VivaSimulator.css'

type Props = {
  notebookTitle: string
  language: string
  notebookContent: string
  onClose?: () => void
}

type VivaQuestion = {
  question: string
  topic: string
  expected_answer: string
  explanation: string
  difficulty: string
}

type Evaluation = {
  verdict: 'Correct' | 'Partially Correct' | 'Incorrect'
  score: number
  max_score: number
  feedback: string
  correct_points: string[]
  missing_points: string[]
  ideal_answer: string
  improvement_tip: string
}

export default function VivaSimulator({
  notebookTitle,
  language,
  notebookContent,
  onClose,
}: Props) {
  const [difficulty, setDifficulty] = useState('Medium')
  const [question, setQuestion] = useState<VivaQuestion | null>(null)
  const [answer, setAnswer] = useState('')
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null)

  const [loading, setLoading] = useState(false)
  const [evaluating, setEvaluating] = useState(false)
  const [error, setError] = useState('')

  const [questionCount, setQuestionCount] = useState(0)
  const [totalScore, setTotalScore] = useState(0)
  const [sessionFinished, setSessionFinished] = useState(false)

  const API = 'http://127.0.0.1:8001'

  async function generateQuestion() {
    if (!notebookContent.trim()) {
      setError('This notebook has no code or notes to create viva questions from.')
      return
    }

    setLoading(true)
    setError('')
    setQuestion(null)
    setEvaluation(null)
    setAnswer('')

    try {
      const response = await fetch(`${API}/api/ai/viva`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language,
          notebook_title: notebookTitle,
          notebook_content: notebookContent,
          difficulty,
        }),
      })

      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(data.detail || 'Could not generate a question.')
      }

      setQuestion(data.viva_question)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  async function submitAnswer() {
    if (!question || !answer.trim()) {
      setError('Please write your answer before submitting.')
      return
    }

    setEvaluating(true)
    setError('')

    try {
      const response = await fetch(`${API}/api/ai/viva/evaluate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language,
          notebook_title: notebookTitle,
          notebook_content: notebookContent,
          question: question.question,
          expected_answer: question.expected_answer,
          user_answer: answer,
        }),
      })

      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(data.detail || 'Could not evaluate your answer.')
      }

      setEvaluation(data.evaluation)
      setQuestionCount((previous) => previous + 1)
      setTotalScore((previous) => previous + data.evaluation.score)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setEvaluating(false)
    }
  }

  function finishSession() {
    setSessionFinished(true)
    setQuestion(null)
    setEvaluation(null)
  }

  function restartSession() {
    setQuestionCount(0)
    setTotalScore(0)
    setSessionFinished(false)
    setAnswer('')
    setQuestion(null)
    setEvaluation(null)
    setError('')
  }

  const averageScore =
    questionCount > 0
      ? (totalScore / questionCount).toFixed(1)
      : '0.0'

  return (
    <div className="viva-page">
      <div className="viva-header">
        <div>
          <div className="viva-eyebrow">CODEVAULT AI EXAMINER</div>
          <h2>Viva Simulator</h2>
          <p>Test how well you understand your own code.</p>
        </div>

        {onClose && (
          <button className="viva-close" onClick={onClose}>
            ✕ Close
          </button>
        )}
      </div>

      <div className="viva-info-row">
        <div className="viva-info-card">
          <span>NOTEBOOK</span>
          <strong>{notebookTitle}</strong>
        </div>
        <div className="viva-info-card">
          <span>LANGUAGE</span>
          <strong>{language}</strong>
        </div>
        <div className="viva-info-card">
          <span>QUESTIONS ANSWERED</span>
          <strong>{questionCount}</strong>
        </div>
        <div className="viva-info-card">
          <span>AVERAGE SCORE</span>
          <strong>{averageScore}/10</strong>
        </div>
      </div>

      {error && <div className="viva-error">{error}</div>}

      {sessionFinished ? (
        <div className="viva-panel viva-summary">
          <div className="viva-success-icon">✓</div>
          <h3>Viva Session Completed!</h3>
          <p>Great effort. Here's your performance summary.</p>

          <div className="viva-final-stats">
            <div>
              <strong>{questionCount}</strong>
              <span>Questions answered</span>
            </div>
            <div>
              <strong>{totalScore}/{questionCount * 10}</strong>
              <span>Total marks</span>
            </div>
            <div>
              <strong>{averageScore}/10</strong>
              <span>Average score</span>
            </div>
          </div>

          <button className="viva-primary-button" onClick={restartSession}>
            Start New Viva
          </button>
        </div>
      ) : !question ? (
        <div className="viva-panel viva-start-panel">
          <div className="viva-icon">🎓</div>
          <h3>Ready for your viva?</h3>
          <p>
            Your AI examiner will study your notebook and ask questions
            based on the code and concepts you've saved.
          </p>

          <label htmlFor="viva-difficulty">Choose difficulty</label>
          <select
            id="viva-difficulty"
            value={difficulty}
            onChange={(event) => setDifficulty(event.target.value)}
          >
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>

          <button
            className="viva-primary-button"
            onClick={generateQuestion}
            disabled={loading}
          >
            {loading ? 'Preparing your question...' : 'Start Viva →'}
          </button>
        </div>
      ) : (
        <div className="viva-panel">
          <div className="viva-question-top">
            <span>QUESTION {questionCount + 1}</span>
            <span className="viva-topic">{question.topic}</span>
            <span className="viva-difficulty">{question.difficulty}</span>
          </div>

          <h3 className="viva-question">{question.question}</h3>

          {!evaluation ? (
            <>
              <label htmlFor="viva-answer">Your answer</label>
              <textarea
                id="viva-answer"
                className="viva-answer-input"
                placeholder="Explain your answer in your own words..."
                value={answer}
                onChange={(event) => setAnswer(event.target.value)}
                rows={7}
              />

              <div className="viva-actions">
                <button
                  className="viva-primary-button"
                  onClick={submitAnswer}
                  disabled={evaluating || !answer.trim()}
                >
                  {evaluating ? 'Evaluating...' : 'Submit Answer'}
                </button>
                <button
                  className="viva-secondary-button"
                  onClick={finishSession}
                >
                  End Viva
                </button>
              </div>
            </>
          ) : (
            <div className="viva-evaluation">
              <div className="viva-score-row">
                <div>
                  <span>YOUR RESULT</span>
                  <h3>{evaluation.verdict}</h3>
                </div>
                <div className="viva-score">
                  {evaluation.score}<small>/10</small>
                </div>
              </div>

              <p className="viva-feedback">{evaluation.feedback}</p>

              <div className="viva-feedback-section">
                <h4>✓ What you got right</h4>
                {evaluation.correct_points.map((point, index) => (
                  <p key={index}>{point}</p>
                ))}
              </div>

              <div className="viva-feedback-section">
                <h4>↗ What you missed</h4>
                {evaluation.missing_points.map((point, index) => (
                  <p key={index}>{point}</p>
                ))}
              </div>

              <div className="viva-ideal-answer">
                <h4>Ideal answer</h4>
                <p>{evaluation.ideal_answer}</p>
              </div>

              <div className="viva-tip">
                <strong>Improvement tip:</strong> {evaluation.improvement_tip}
              </div>

              <p className="viva-explanation">
                <strong>Examiner's explanation:</strong> {question.explanation}
              </p>

              <div className="viva-actions">
                <button
                  className="viva-primary-button"
                  onClick={generateQuestion}
                  disabled={loading}
                >
                  {loading ? 'Preparing next question...' : 'Next Question →'}
                </button>
                <button
                  className="viva-secondary-button"
                  onClick={finishSession}
                >
                  Finish Viva
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="viva-footer">
        <span>✦ Powered by CodeVault AI</span>
        <span>Your Code. Your Memory. Your Growth.</span>
      </div>
    </div>
  )
}
