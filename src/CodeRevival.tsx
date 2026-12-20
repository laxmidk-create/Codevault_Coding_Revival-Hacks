
import { useEffect, useState } from 'react'
import Editor from '@monaco-editor/react'
import './CodeRevival.css'

type ChallengeType =
  | 'predict_output'
  | 'fill_blanks'
  | 'find_bug'
  | 'rebuild_program'
type RevivalAttempt = {
  id: string
  notebookTitle: string
  topic: string
  challengeType: ChallengeType
  difficulty: string
  passed: boolean
  score: number | null
  attemptedAt: string
}
type Props = {
  notebookTitle: string
  language: string
  notebookContent: string
  onClose?: () => void
}

type Challenge = {
  title: string
  topic: string
  question: string
  instructions: string
  challenge_code: string
  starter_code: string
  expected_answer: string
  explanation: string
  test_cases: {
    input: string
    expected_output: string
  }[]
}

const challengeOptions: {
  value: ChallengeType
  label: string
  description: string
}[] = [
  {
    value: 'predict_output',
    label: 'Predict Output',
    description: 'Understand what your code prints.'
  },
  {
    value: 'fill_blanks',
    label: 'Fill Missing Code',
    description: 'Complete the missing statements.'
  },
  {
    value: 'find_bug',
    label: 'Find the Bug',
    description: 'Identify and correct the error.'
  },
  {
    value: 'rebuild_program',
    label: 'Rebuild Program',
    description: 'Write a program from scratch.'
  }
]

export default function CodeRevival({
  notebookTitle,
  language,
  notebookContent,
  onClose
}: Props) {
  const [challengeType, setChallengeType] =
    useState<ChallengeType>('predict_output')

  const [difficulty, setDifficulty] =
    useState<'Easy' | 'Medium' | 'Hard'>('Easy')

  const [challenge, setChallenge] =
    useState<Challenge | null>(null)

  const [userAnswer, setUserAnswer] = useState('')
  const [loading, setLoading] = useState(false)
  const [evaluating, setEvaluating] = useState(false)
  const [feedback, setFeedback] = useState<any>(null)
  const [compilerResult, setCompilerResult] = useState<any>(null)
  const [attemptHistory, setAttemptHistory] =
  useState<RevivalAttempt[]>(() => {
    try {
      return JSON.parse(
        localStorage.getItem('codevault-revival-history') || '[]'
      )
    } catch {
      return []
    }
  })

useEffect(() => {
  localStorage.setItem(
    'codevault-revival-history',
    JSON.stringify(attemptHistory)
  )
}, [attemptHistory])
  const [error, setError] = useState('')

  const generateChallenge = async () => {
    if (!notebookContent.trim()) {
      setError('This notebook does not contain any code yet.')
      return
    }

    setLoading(true)
    setError('')
    setChallenge(null)
    setFeedback(null)
    setUserAnswer('')

    try {
      const response = await fetch(
        'http://127.0.0.1:8001/api/ai/code-revival',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            language,
            notebook_title: notebookTitle,
            notebook_content: notebookContent,
            challenge_type: challengeType,
            difficulty
          })
        }
      )

      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(
          data.detail || 'Could not generate the challenge.'
        )
      }

      setChallenge(data.challenge)

      if (
        challengeType === 'rebuild_program'
      ) {
        setUserAnswer(data.challenge.starter_code || '')
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong.'
      )
    } finally {
      setLoading(false)
    }
  }

 
const submitAnswer = async () => {
  if (!challenge || !userAnswer.trim()) {
    setError('Please enter your answer first.')
    return
  }

  setEvaluating(true)
  setError('')
  setFeedback(null)
  setCompilerResult(null)

  try {
    // Coding challenges must pass real compiler test cases.
    if (
      challengeType === 'find_bug' ||
      challengeType === 'rebuild_program'
    ) {
      if (!challenge.test_cases?.length) {
        throw new Error(
          'No test cases were generated for this challenge. Generate another challenge.'
        )
      }

      const languageMap: Record<string, string> = {
        'C': 'c',
        'C++': 'cpp',
        'Python': 'python',
        'Java': 'java'
      }

      const compilerLanguage =
        languageMap[language] || language.toLowerCase()

      const response = await fetch(
        'http://127.0.0.1:8001/api/code/submit',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            language: compilerLanguage,
            source_code: userAnswer,
            test_cases: challenge.test_cases
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.detail || 'Code submission failed.'
        )
      }

      setCompilerResult(data)
      setAttemptHistory((prev) => [
  {
    id: crypto.randomUUID(),
    notebookTitle,
    topic: challenge.topic,
    challengeType,
    difficulty,
    passed: data.verdict === 'Accepted',
    score: null,
    attemptedAt: new Date().toISOString()
  },
  ...prev
])
    } else {
      // Conceptual challenges are evaluated by AI.
      const response = await fetch(
        'http://127.0.0.1:8001/api/ai/evaluate-answer',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            language,
            notebook_title: notebookTitle,
            notebook_content: notebookContent,
            question: challenge.question,
            expected_answer: challenge.expected_answer,
            explanation: challenge.explanation,
            user_answer: userAnswer
          })
        }
      )

      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(
          data.detail || 'Answer evaluation failed.'
        )
      }

      setFeedback(data.evaluation || data)
      const evaluation = data.evaluation || data

setAttemptHistory((prev) => [
  {
    id: crypto.randomUUID(),
    notebookTitle,
    topic: challenge.topic,
    challengeType,
    difficulty,
    passed:
      Number(evaluation.score) >=
      Number(evaluation.max_score || 10) * 0.7,
    score: Number(evaluation.score) || 0,
    attemptedAt: new Date().toISOString()
  },
  ...prev
])
    }
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : 'Could not evaluate your answer.'
    )
  } finally {
    setEvaluating(false)
  }
}


  const isPredictOutput =
    challengeType === 'predict_output'
const totalAttempts = attemptHistory.length

const passedAttempts = attemptHistory.filter(
  (attempt) => attempt.passed
).length

const accuracy =
  totalAttempts > 0
    ? Math.round((passedAttempts / totalAttempts) * 100)
    : 0

const topicStats = attemptHistory.reduce<
  Record<string, { total: number; failed: number }>
>((stats, attempt) => {
  if (!stats[attempt.topic]) {
    stats[attempt.topic] = { total: 0, failed: 0 }
  }

  stats[attempt.topic].total += 1

  if (!attempt.passed) {
    stats[attempt.topic].failed += 1
  }

  return stats
}, {})

const weakTopics = Object.entries(topicStats)
  .filter(([, stats]) => stats.total >= 2 && stats.failed / stats.total >= 0.5)
  .sort((a, b) => b[1].failed / b[1].total - a[1].failed / a[1].total)
  return (
    <section className="revival-container">

      <div className="revival-header">
        <div>
          <span className="revival-eyebrow">
            CODEVAULT / PRACTICE
          </span>

          <h2>⚡ Code Revival Mode</h2>

          <p>
            Bring your old code back to life.
            Practice using your own notebook.
          </p>
        </div>

        {onClose && (
          <button
            className="revival-close"
            onClick={onClose}
          >
            ✕
          </button>
        )}
      </div>

      <div className="revival-source">
        <span>NOTEBOOK</span>
        <strong>{notebookTitle}</strong>
        <span>{language}</span>
      </div>
      <div className="revival-dashboard">
  <h3>Your Learning Progress</h3>

  <div className="revival-stats">
    <div className="revival-stat">
      <strong>{totalAttempts}</strong>
      <span>Attempted</span>
    </div>

    <div className="revival-stat">
      <strong>{passedAttempts}</strong>
      <span>Passed</span>
    </div>

    <div className="revival-stat">
      <strong>{accuracy}%</strong>
      <span>Accuracy</span>
    </div>
  </div>

  <div className="revival-weak-topics">
    <h4>Topics to Revise</h4>

    {weakTopics.length > 0 ? (
      weakTopics.map(([topic, stats]) => (
        <div className="revival-topic-row" key={topic}>
          <span>{topic}</span>
          <span>
            {stats.failed} failed / {stats.total} attempts
          </span>
        </div>
      ))
    ) : (
      <p>
        Keep practising! We'll identify topics that need
        revision after at least two attempts.
      </p>
    )}
  </div>
</div>

      <div className="revival-settings">

        <div className="revival-field">
          <label>Choose your challenge</label>

          <div className="revival-options">
            {challengeOptions.map((option) => (
              <button
                key={option.value}
                className={
                  challengeType === option.value
                    ? 'revival-option active'
                    : 'revival-option'
                }
                onClick={() => {
                  setChallengeType(option.value)
                  setChallenge(null)
                  setFeedback(null)
                  setUserAnswer('')
                  setError('')
                }}
              >
                <strong>{option.label}</strong>
                <small>{option.description}</small>
              </button>
            ))}
          </div>
        </div>

        <div className="revival-field">
          <label>Difficulty</label>

          <div className="revival-difficulty">
            {(['Easy', 'Medium', 'Hard'] as const).map(
              (level) => (
                <button
                  key={level}
                  className={
                    difficulty === level
                      ? 'active'
                      : ''
                  }
                  onClick={() => {
                    setDifficulty(level)
                    setChallenge(null)
                    setFeedback(null)
                  }}
                >
                  {level}
                </button>
              )
            )}
          </div>
        </div>

        <button
          className="revival-generate"
          onClick={generateChallenge}
          disabled={loading || !notebookContent.trim()}
        >
          {loading
            ? 'Generating challenge...'
            : '⚡ Generate Challenge'}
        </button>
      </div>

      {error && (
        <div className="revival-error">
          {error}
        </div>
      )}

      {challenge && (
        <div className="revival-challenge">

          <div className="revival-challenge-heading">
            <div>
              <span>{challenge.topic}</span>
              <h3>{challenge.title}</h3>
            </div>

            <span className="revival-level">
              {difficulty}
            </span>
          </div>

          <h4>{challenge.question}</h4>

          <p className="revival-instructions">
            {challenge.instructions}
          </p>

          {challenge.challenge_code && (
            <div className="revival-code-block">
              <div className="revival-code-label">
                CHALLENGE CODE
              </div>

              <Editor
                height="220px"
                language={
                  language.toLowerCase() === 'c++'
                    ? 'cpp'
                    : language.toLowerCase()
                }
                value={challenge.challenge_code}
                theme="vs-dark"
                options={{
                  readOnly: true,
                  minimap: { enabled: false },
                  fontSize: 14,
                  scrollBeyondLastLine: false,
                  wordWrap: 'on'
                }}
              />
            </div>
          )}

          <div className="revival-answer-area">
            <label>
              {isPredictOutput
                ? 'Your predicted output'
                : 'Your answer / solution'}
            </label>

            {isPredictOutput ? (
              <textarea
                value={userAnswer}
                onChange={(e) =>
                  setUserAnswer(e.target.value)
                }
                placeholder="Write the output you think this code produces..."
                rows={5}
              />
            ) : (
              <Editor
                height="300px"
                language={
                  language.toLowerCase() === 'c++'
                    ? 'cpp'
                    : language.toLowerCase()
                }
                value={userAnswer}
                onChange={(value) =>
                  setUserAnswer(value || '')
                }
                theme="vs-dark"
                options={{
                  minimap: { enabled: false },
                  fontSize: 14,
                  scrollBeyondLastLine: false,
                  wordWrap: 'on',
                  automaticLayout: true
                }}
              />
            )}
          </div>

          <button
            className="revival-submit"
            onClick={submitAnswer}
            disabled={evaluating || !userAnswer.trim()}
          >
            {evaluating
              ? 'Evaluating your answer...'
              : '✓ Submit Answer'}
          </button>

{compilerResult && (
  <div className="revival-feedback">
    <div className="revival-feedback-heading">
      <h3>Compiler Test Results</h3>
      <strong>
        {compilerResult.passed} / {compilerResult.total}
      </strong>
    </div>

    <p>
      <strong>Verdict:</strong> {compilerResult.verdict}
    </p>

    {compilerResult.results?.map(
      (result: any, index: number) => (
        <div key={index}>
          <p>
            <strong>
              Test Case {index + 1}:{' '}
            </strong>
            {result.passed ? 'Passed' : 'Failed'}
          </p>

          {!result.passed && (
            <>
              <p>
                Expected: {result.expected_output}
              </p>
              <p>
                Your output: {result.actual_output}
              </p>
              <p>
                Status: {result.status}
              </p>
            </>
          )}
        </div>
      )
    )}
  </div>
)}

          {feedback && (
            <div className="revival-feedback">
              <div className="revival-feedback-heading">
                <h3>AI Evaluation</h3>

                {feedback.score !== undefined && (
                  <strong>
                    {feedback.score}
                    {feedback.max_score
                      ? ` / ${feedback.max_score}`
                      : ''}
                  </strong>
                )}
              </div>

              {feedback.verdict && (
                <p>
                  <strong>Result:</strong>{' '}
                  {feedback.verdict}
                </p>
              )}

              {feedback.feedback && (
                <p>{feedback.feedback}</p>
              )}

              {feedback.correct_points?.length > 0 && (
                <div>
                  <strong>What you got right</strong>
                  <ul>
                    {feedback.correct_points.map(
                      (point: string, index: number) => (
                        <li key={index}>{point}</li>
                      )
                    )}
                  </ul>
                </div>
              )}

              {feedback.missing_points?.length > 0 && (
                <div>
                  <strong>What you missed</strong>
                  <ul>
                    {feedback.missing_points.map(
                      (point: string, index: number) => (
                        <li key={index}>{point}</li>
                      )
                    )}
                  </ul>
                </div>
              )}

              {feedback.improved_answer && (
                <div>
                  <strong>Improved answer</strong>
                  <p>{feedback.improved_answer}</p>
                </div>
              )}

              {feedback.explanation && (
                <div>
                  <strong>Explanation</strong>
                  <p>{feedback.explanation}</p>
                </div>
              )}

              {feedback.improvement_tip && (
                <p>
                  <strong>Tip:</strong>{' '}
                  {feedback.improvement_tip}
                </p>
              )}
            </div>
          )}
          
        </div>
        
      )}
    </section>
    
  )
}
