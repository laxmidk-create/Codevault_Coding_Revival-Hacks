
import { useState } from 'react'
import './ConceptDetection.css'

type Concept = {
  name: string
  category: string
  explanation: string
  evidence: string
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced'
}

type ConceptAnalysis = {
  concepts: Concept[]
  suggested_tags: string[]
  related_concepts: string[]
  summary: string
}

type Props = {
  notebookTitle: string
  language: string
  notebookContent: string
  onApplyTags: (tags: string[]) => void
}

export default function ConceptDetection({
  notebookTitle,
  language,
  notebookContent,
  onApplyTags
}: Props) {
  const [analysis, setAnalysis] = useState<ConceptAnalysis | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [tagsApplied, setTagsApplied] = useState(false)

  const detectConcepts = async () => {
    if (!notebookContent.trim()) {
      setError('This notebook does not contain any code or notes yet.')
      return
    }

    setLoading(true)
    setError('')
    setAnalysis(null)
    setTagsApplied(false)

    try {
      const response = await fetch(
        'http://127.0.0.1:8001/api/ai/detect-concepts',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            language,
            notebook_title: notebookTitle,
            notebook_content: notebookContent
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Concept detection failed.')
      }

      if (!data.success || !data.analysis) {
        throw new Error('The AI returned an invalid response.')
      }

      setAnalysis(data.analysis)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  const applyTags = () => {
    if (!analysis?.suggested_tags?.length) return

    onApplyTags(analysis.suggested_tags)
    setTagsApplied(true)
  }

  return (
    <section className="concept-detection">
      <div className="concept-header">
        <div>
          <span className="concept-eyebrow">AI NOTEBOOK ANALYSIS</span>
          <h2>Discover What You've Learned</h2>
          <p>
            Let AI identify the programming concepts hidden in your own code.
          </p>
        </div>

        <button
          className="concept-analyze-btn"
          onClick={detectConcepts}
          disabled={loading}
        >
          {loading ? 'Analysing...' : '✦ Detect Concepts'}
        </button>
      </div>

      {loading && (
        <div className="concept-loading">
          <div className="concept-loader" />
          <p>Reading your notebook and identifying concepts...</p>
        </div>
      )}

      {error && (
        <div className="concept-error">
          {error}
        </div>
      )}

      {analysis && (
        <div className="concept-results">
          <div className="concept-summary">
            <span className="concept-section-label">NOTEBOOK SUMMARY</span>
            <p>{analysis.summary}</p>
          </div>

          <div className="concept-section-heading">
            <div>
              <span className="concept-section-label">WHAT YOU HAVE LEARNED</span>
              <h3>Detected Concepts</h3>
            </div>
            <span className="concept-count">
              {analysis.concepts.length} concepts
            </span>
          </div>

          {analysis.concepts.length === 0 ? (
            <p className="concept-empty">
              No clear programming concepts were detected. Add some code or
              notes and try again.
            </p>
          ) : (
            <div className="concept-grid">
              {analysis.concepts.map((concept, index) => (
                <article
                  className="concept-card"
                  key={`${concept.name}-${index}`}
                >
                  <div className="concept-card-top">
                    <span className="concept-number">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className={`concept-level ${concept.difficulty.toLowerCase()}`}>
                      {concept.difficulty}
                    </span>
                  </div>

                  <h4>{concept.name}</h4>
                  <span className="concept-category">
                    {concept.category}
                  </span>

                  <p className="concept-explanation">
                    {concept.explanation}
                  </p>

                  <div className="concept-evidence">
                    <span>FOUND IN YOUR CODE</span>
                    <code>{concept.evidence}</code>
                  </div>
                </article>
              ))}
            </div>
          )}

          <div className="concept-tags-panel">
            <div>
              <span className="concept-section-label">SMART ORGANISATION</span>
              <h3>Suggested Notebook Tags</h3>
              <div className="concept-tags">
                {analysis.suggested_tags.map((tag, index) => (
                  <span className="concept-tag" key={`${tag}-${index}`}>
                    #{tag}
                  </span>
                ))}
              </div>
            </div>

            <button
              className="concept-apply-btn"
              onClick={applyTags}
              disabled={!analysis.suggested_tags.length || tagsApplied}
            >
              {tagsApplied ? '✓ Tags Applied' : 'Apply Tags to Notebook'}
            </button>
          </div>

          {analysis.related_concepts.length > 0 && (
            <div className="concept-next-panel">
              <span className="concept-section-label">YOUR NEXT LEARNING STEPS</span>
              <h3>Concepts to Explore Next</h3>
              <div className="concept-next-list">
                {analysis.related_concepts.map((item, index) => (
                  <div className="concept-next-item" key={`${item}-${index}`}>
                    <span>{String(index + 1).padStart(2, '0')}</span>
                    <p>{item}</p>
                    <span className="concept-next-arrow">→</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
