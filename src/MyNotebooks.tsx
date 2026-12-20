import CodeRevival from './CodeRevival'
import { useEffect, useMemo, useState, type ChangeEvent } from 'react'
import ActiveRecall from './ActiveRecall'
import ConceptDetection from './ConceptDetection'
import JSZip from 'jszip'
import Editor from '@monaco-editor/react'
import './MyNotebooks.css'
import VivaSimulator from './VivaSimulator'
type BugRecord = {
  originalCode: string
  error: string
  fixedCode: string
  explanation: string
  savedAt: string
}
type Cell = {
  id: string
  type: 'markdown' | 'code'
  source: string
  output?: string

  status?: 'idle' | 'running' | 'success' | 'error'
  fileName?: string
  bug?: BugRecord
}


type RevisionRecord = {
  lastReviewedAt: string | null
  nextReviewAt: string | null
  reviewCount: number
  difficulty: 'Easy' | 'Medium' | 'Hard' | null
}

type TopicNotebook = {
  id: string
  title: string
  language: string
  cells: Cell[]
  updatedAt: string
  tags: string
  revision?: RevisionRecord
}



type Subject = {
  id: string
  name: string
  notebooks: TopicNotebook[]
}

type OldNotebookFile = {
  id: string
  name: string
  language: string
  code: string
  notes: string
  tags: string
  updatedAt: string
}

const STORAGE_KEY = 'codevault-notebooks-v2'
const OLD_STORAGE_KEY = 'codevault-notebooks-v1'

const languages: Record<string, string> = {
  C: 'c',
  'C++': 'cpp',
  Python: 'python',
  Java: 'java',
  JavaScript: 'javascript',
  TypeScript: 'typescript',
  'React JSX': 'javascript',
  'React TSX': 'typescript',
  HTML: 'html',
  CSS: 'css',
  SQL: 'sql',
  Other: 'plaintext',
}

const createId = () =>
  `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

const starterCode: Record<string, string> = {
  C: '#include <stdio.h>\n\nint main() {\n    printf("Hello, CodeVault!");\n    return 0;\n}',
  'C++': '#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Hello, CodeVault!";\n    return 0;\n}',
  Python: 'print("Hello, CodeVault!")',
  Java: 'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, CodeVault!");\n    }\n}',
  JavaScript: 'console.log("Hello, CodeVault!");',
  TypeScript: 'console.log("Hello, CodeVault!");',
}

const getLanguageFromFile = (name: string) => {
  const extension = name.split('.').pop()?.toLowerCase()

  const extensions: Record<string, string> = {
    c: 'C',
    h: 'C',
    cpp: 'C++',
    cc: 'C++',
    hpp: 'C++',
    py: 'Python',
    java: 'Java',
    js: 'JavaScript',
    jsx: 'React JSX',
    ts: 'TypeScript',
    tsx: 'React TSX',
    html: 'HTML',
    css: 'CSS',
    sql: 'SQL',
  }

  return extensions[extension || ''] || 'Other'
}

const getFileTitle = (name: string) =>
  name.replace(/\.[^/.]+$/, '')

const createCell = (
  type: Cell['type'],
  source = ''
): Cell => ({
  id: createId(),
  type,
  source,
  status: 'idle',
})

const migrateOldFiles = (): Subject[] => {
  try {
    const oldData = localStorage.getItem(OLD_STORAGE_KEY)
    if (!oldData) return []

    const oldFiles: OldNotebookFile[] = JSON.parse(oldData)
    if (!Array.isArray(oldFiles) || oldFiles.length === 0) return []

    return [{
      id: createId(),
      name: 'Imported Programs',
      notebooks: oldFiles.map((file) => ({
        id: file.id || createId(),
        title: getFileTitle(file.name),
        language: file.language || 'Other',
        tags: file.tags || '',
        updatedAt: file.updatedAt || new Date().toISOString(),
        cells: [
          ...(file.notes?.trim()
            ? [createCell('markdown', file.notes)]
            : []),
          {
            ...createCell('code', file.code || ''),
            fileName: file.name,
          },
        ],
      })),
    }]
  } catch {
    return []
  }
}

const loadNotebooks = (): Subject[] => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)

    if (saved) {
      const parsed = JSON.parse(saved)
      if (Array.isArray(parsed)) return parsed
    }
  } catch {
    // Try migrating the previous version.
  }

  return migrateOldFiles()
}

export default function MyNotebooks() {
  const [subjects, setSubjects] = useState<Subject[]>(loadNotebooks)
  
  const [showCodeRevival, setShowCodeRevival] = useState(false)

  const [activeSubjectId, setActiveSubjectId] = useState<string | null>(
    () => subjects[0]?.id || null
  )

  const [activeNotebookId, setActiveNotebookId] = useState<string | null>(
    () => subjects[0]?.notebooks[0]?.id || null
  )
  const [showActiveRecall, setShowActiveRecall] = useState(false)
  const [showConceptDetection, setShowConceptDetection] = useState(false)
  const [showVivaSimulator, setShowVivaSimulator] = useState(false)
  const [showSpacedRepetition, setShowSpacedRepetition] = useState(false)
  const [showRevisionQueue, setShowRevisionQueue] = useState(true)
  const [search, setSearch] = useState('')
  const [saveStatus, setSaveStatus] = useState('All changes saved')
  const [cloudBackupStatus, setCloudBackupStatus] = useState('Waiting for changes')
  const [message, setMessage] = useState('')
  const [revisionMode, setRevisionMode] = useState(false)
  
  const [showSubjectForm, setShowSubjectForm] = useState(false)
  const [showNotebookForm, setShowNotebookForm] = useState(false)
  const [subjectName, setSubjectName] = useState('')
  const [notebookName, setNotebookName] = useState('')
  const [notebookLanguage, setNotebookLanguage] = useState('C++')
  
  const [showMarkdownEditor, setShowMarkdownEditor] = useState<string | null>(null)
  
  const activeSubject =
  subjects.find((subject) => subject.id === activeSubjectId) || null
  
  const [zipImporting, setZipImporting] = useState(false)
  const importZipFile = async (
  event: ChangeEvent<HTMLInputElement>
) => {
  const file = event.target.files?.[0]

  if (!file) return

  if (!activeSubjectId) {
    setMessage('Create or select a subject before importing a ZIP.')
    event.target.value = ''
    return
  }

  setZipImporting(true)
  setMessage('Extracting your lab files...')

  try {
    const zip = await JSZip.loadAsync(file)

    const supportedExtensions = [
      'c', 'h', 'cpp', 'cc', 'hpp',
      'py', 'java', 'js', 'jsx', 'ts', 'tsx',
      'html', 'css', 'sql',
    ]

    const groups = new Map<string, {
      title: string
      language: string
      files: Cell[]
    }>()

    let skippedFiles = 0

    const entries = Object.values(zip.files)
      .filter((entry) => !entry.dir)
      .sort((a, b) => a.name.localeCompare(b.name))

    for (const entry of entries) {
      const path = entry.name.replace(/\\/g, '/')
      const fileName = path.split('/').pop() || ''
      const extension = fileName.split('.').pop()?.toLowerCase() || ''

      if (
        !supportedExtensions.includes(extension) ||
        fileName.startsWith('.')
      ) {
        skippedFiles++
        continue
      }

      try {
        const source = await entry.async('string')
        const language = getLanguageFromFile(fileName)

        const folderPath = path.includes('/')
          ? path.substring(0, path.lastIndexOf('/'))
          : 'Root'

        const groupKey = `${folderPath}::${language}`

        if (!groups.has(groupKey)) {
          const folderTitle = folderPath === 'Root'
            ? `${language} Programs`
            : folderPath

          groups.set(groupKey, {
            title: `${folderTitle} (${language})`,
            language,
            files: [],
          })
        }

        groups.get(groupKey)!.files.push({
          ...createCell('code', source),
          fileName: path,
        })
      } catch {
        skippedFiles++
      }
    }

    if (groups.size === 0) {
      setMessage('No supported programming files were found in this ZIP.')
      return
    }

    const importedNotebooks: TopicNotebook[] = Array.from(
      groups.values()
    ).map((group) => ({
      id: createId(),
      title: group.title,
      language: group.language,
      tags: 'zip import, practicals',
      updatedAt: new Date().toISOString(),
      cells: [
        createCell(
          'markdown',
          `# ${group.title}\n\nImported from: ${file.name}\n\nFiles in this notebook: ${group.files.length}`
        ),
        ...group.files,
      ],
    }))

    setSubjects((previous) =>
      previous.map((subject) =>
        subject.id === activeSubjectId
          ? {
              ...subject,
              notebooks: [
                ...importedNotebooks,
                ...subject.notebooks,
              ],
            }
          : subject
      )
    )

    setActiveSubjectId(activeSubjectId)
    setActiveNotebookId(importedNotebooks[0].id)
    setRevisionMode(false)

    setMessage(
      `Successfully imported ${importedNotebooks.reduce(
        (total, notebook) => total + notebook.cells.length - 1,
        0
      )} files into ${importedNotebooks.length} notebooks. ${
        skippedFiles
      } unsupported or unreadable files skipped.`
    )
  } catch (error) {
    setMessage(
      error instanceof Error
        ? `ZIP import failed: ${error.message}`
        : 'Unable to read this ZIP file.'
    )
  } finally {
    setZipImporting(false)
    event.target.value = ''
  }
}
  const activeNotebook =
    activeSubject?.notebooks.find(
      (notebook) => notebook.id === activeNotebookId
    ) || null

  const allNotebooks = useMemo(
    () => subjects.flatMap((subject) =>
      subject.notebooks.map((notebook) => ({
        ...notebook,
        subjectName: subject.name,
        subjectId: subject.id,
      }))
    ),
    [subjects]
  )
  const revisionQueue = useMemo(() => {
  const now = new Date()
  const todayEnd = new Date(now)
  todayEnd.setHours(23, 59, 59, 999)

  const nextWeek = new Date(now)
  nextWeek.setDate(nextWeek.getDate() + 7)

  const scheduled = allNotebooks
    .filter((notebook) => notebook.revision?.nextReviewAt)
    .map((notebook) => ({
      ...notebook,
      reviewDate: new Date(notebook.revision!.nextReviewAt!),
    }))
    .sort((a, b) => a.reviewDate.getTime() - b.reviewDate.getTime())

  return {
    due: scheduled.filter(
      (notebook) => notebook.reviewDate <= todayEnd
    ),
    upcoming: scheduled.filter(
      (notebook) =>
        notebook.reviewDate > todayEnd &&
        notebook.reviewDate <= nextWeek
    ),
  }
}, [allNotebooks])

  const filteredNotebookIds = useMemo(() => {
    const query = search.toLowerCase().trim()

    if (!query) {
      return new Set(allNotebooks.map((notebook) => notebook.id))
    }

    return new Set(
      allNotebooks
        .filter((notebook) =>
          notebook.title.toLowerCase().includes(query) ||
          notebook.subjectName.toLowerCase().includes(query) ||
          notebook.tags.toLowerCase().includes(query) ||
          notebook.cells.some((cell) =>
            cell.source.toLowerCase().includes(query)
          )
        )
        .map((notebook) => notebook.id)
    )
  }, [allNotebooks, search])

  useEffect(() => {
    setSaveStatus('Saving...')

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(subjects))
      setSaveStatus('All changes saved')
    } catch {
      setSaveStatus('Storage full — export your work')
    }
  }, [subjects])
  // Automatic AWS S3 backup
useEffect(() => {
  // Do not overwrite an existing cloud backup with an empty workspace.
  if (subjects.length === 0) {
    setCloudBackupStatus('No notebooks to back up')
    return
  }

  setCloudBackupStatus('Backup scheduled...')

  const timeoutId = window.setTimeout(async () => {
    setCloudBackupStatus('Uploading to AWS...')

    try {
      const response = await fetch(
        'http://127.0.0.1:8001/api/aws/backup',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            data: {
              project: 'CodeVault',
              subjects,
            },
          }),
        }
      )

      const result = await response.json()

      if (!response.ok) {
        throw new Error(
          result.detail || 'AWS backup failed'
        )
      }

      setCloudBackupStatus('✓ Backed up to AWS')
    } catch (error) {
      console.error('AWS backup error:', error)

      setCloudBackupStatus(
        error instanceof Error
          ? `Backup failed: ${error.message}`
          : 'Backup failed'
      )
    }
  }, 3000)

  return () => window.clearTimeout(timeoutId)
}, [subjects])

  const updateNotebook = (
    notebookId: string,
    changes: Partial<TopicNotebook>
  ) => {
    setSubjects((previous) =>
      previous.map((subject) => ({
        ...subject,
        notebooks: subject.notebooks.map((notebook) =>
          notebook.id === notebookId
            ? {
                ...notebook,
                ...changes,
                updatedAt: new Date().toISOString(),
              }
            : notebook
        ),
      }))
    )
  }

const markNotebookReviewed = (
  notebookId: string,
  difficulty: 'Easy' | 'Medium' | 'Hard'
) => {
  const reviewDays = {
    Easy: 7,
    Medium: 3,
    Hard: 1,
  }

  const now = new Date()
  const nextReview = new Date(now)

  nextReview.setDate(
    nextReview.getDate() + reviewDays[difficulty]
  )

  const notebook = subjects
    .flatMap((subject) => subject.notebooks)
    .find((item) => item.id === notebookId)

  updateNotebook(notebookId, {
    revision: {
      lastReviewedAt: now.toISOString(),
      nextReviewAt: nextReview.toISOString(),
      reviewCount: (notebook?.revision?.reviewCount || 0) + 1,
      difficulty,
    },
  })

  setMessage(
    `✓ Review saved! Your next revision is scheduled in ${reviewDays[difficulty]} day(s).`
  )
}

const openRevisionNotebook = (
  subjectId: string,
  notebookId: string
) => {
  setActiveSubjectId(subjectId)
  setActiveNotebookId(notebookId)
  setRevisionMode(false)
  setShowRevisionQueue(false)
  setShowSpacedRepetition(true)
}
  const updateCell = (
    notebookId: string,
    cellId: string,
    changes: Partial<Cell>
  ) => {
    setSubjects((previous) =>
      previous.map((subject) => ({
        ...subject,
        notebooks: subject.notebooks.map((notebook) =>
          notebook.id === notebookId
            ? {
                ...notebook,
                updatedAt: new Date().toISOString(),
                cells: notebook.cells.map((cell) =>
                  cell.id === cellId
                    ? { ...cell, ...changes }
                    : cell
                ),
              }
            : notebook
        ),
      }))
    )
  }

  const createSubject = () => {
    const name = subjectName.trim()
    if (!name) return

    const subject: Subject = {
      id: createId(),
      name,
      notebooks: [],
    }

    setSubjects((previous) => [...previous, subject])
    setActiveSubjectId(subject.id)
    setActiveNotebookId(null)
    setSubjectName('')
    setShowSubjectForm(false)
    setMessage(`Subject "${name}" created.`)
  }

  const createNotebook = () => {
    const title = notebookName.trim()
    if (!title || !activeSubjectId) return

    const notebook: TopicNotebook = {
      id: createId(),
      title,
      language: notebookLanguage,
      tags: '',
      updatedAt: new Date().toISOString(),
      cells: [
        createCell(
          'markdown',
          `# ${title}\n\nWrite your concept, explanation and important points here.`
        ),
        createCell(
          'code',
          starterCode[notebookLanguage] || '// Start writing your code here...'
        ),
      ],
    }

    setSubjects((previous) =>
      previous.map((subject) =>
        subject.id === activeSubjectId
          ? { ...subject, notebooks: [notebook, ...subject.notebooks] }
          : subject
      )
    )

    setActiveNotebookId(notebook.id)
    setNotebookName('')
    setShowNotebookForm(false)
    setRevisionMode(false)
    setMessage(`Notebook "${title}" created.`)
  }

  const addCell = (type: Cell['type']) => {
    if (!activeNotebook) return

    const newCell = createCell(
      type,
      type === 'markdown'
        ? '## New section\n\nWrite your notes here...'
        : ''
    )

    updateNotebook(activeNotebook.id, {
      cells: [...activeNotebook.cells, newCell],
    })

    if (type === 'markdown') {
      setShowMarkdownEditor(newCell.id)
    }
  }

  const deleteCell = (cellId: string) => {
    if (!activeNotebook) return

    updateNotebook(activeNotebook.id, {
      cells: activeNotebook.cells.filter((cell) => cell.id !== cellId),
    })
  }

  const moveCell = (cellId: string, direction: -1 | 1) => {
    if (!activeNotebook) return

    const cells = [...activeNotebook.cells]
    const index = cells.findIndex((cell) => cell.id === cellId)
    const target = index + direction

    if (index < 0 || target < 0 || target >= cells.length) return

    ;[cells[index], cells[target]] = [cells[target], cells[index]]

    updateNotebook(activeNotebook.id, { cells })
  }

  const uploadCodeFiles = async (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const selectedFiles = Array.from(event.target.files || [])

    if (!activeNotebook) {
      setMessage('Create or select a topic notebook before uploading files.')
      event.target.value = ''
      return
    }

    const uploadedCells: Cell[] = []
    const detectedLanguages = new Set<string>()

    for (const file of selectedFiles) {
      try {
        const source = await file.text()
        const detectedLanguage = getLanguageFromFile(file.name)

        detectedLanguages.add(detectedLanguage)

        uploadedCells.push({
          ...createCell('code', source),
          fileName: file.name,
        })
      } catch {
        // Skip files that cannot be read.
      }
    }

    if (uploadedCells.length > 0) {
      const updatedLanguage =
        detectedLanguages.size === 1
          ? Array.from(detectedLanguages)[0]
          : activeNotebook.language

      updateNotebook(activeNotebook.id, {
        cells: [...activeNotebook.cells, ...uploadedCells],
        language: updatedLanguage,
      })

      setMessage(
        `${uploadedCells.length} file(s) added. Detected language: ${
          detectedLanguages.size === 1
            ? updatedLanguage
            : 'Multiple languages'
        }.`
      )
    } else if (selectedFiles.length > 0) {
      setMessage('Unable to read the selected files.')
    }

    event.target.value = ''
  }

  const runCell = async (cell: Cell) => {
    if (!activeNotebook) return

    const language = activeNotebook.language

    if (!['C', 'C++', 'Python', 'Java'].includes(language)) {
      updateCell(activeNotebook.id, cell.id, {
        status: 'error',
        output: `Execution for ${language} is not connected to the backend yet.`,
      })
      return
    }

    updateCell(activeNotebook.id, cell.id, {
      status: 'running',
      output: 'Running your code...',
    })

    try {
      const response = await fetch('http://127.0.0.1:8001/api/code/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language,
          source_code: cell.source,
          stdin: '',
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(
          result.detail || result.error || 'Execution failed.'
        )
      }

      const output =
        result.output ??
        result.stdout ??
        result.actual_output ??
        result.message ??
        JSON.stringify(result, null, 2)

      updateCell(activeNotebook.id, cell.id, {
        status: result.error || result.stderr ? 'error' : 'success',
        output: String(output) +
          (result.stderr ? `\n\nError:\n${result.stderr}` : ''),
      })
    } catch (error) {
      updateCell(activeNotebook.id, cell.id, {
        status: 'error',
        output: error instanceof Error
          ? error.message
          : 'Could not connect to the code execution server.',
      })
    }
  }

  const runAllCells = async () => {
    if (!activeNotebook) return

    for (const cell of activeNotebook.cells) {
      if (cell.type === 'code') {
        await runCell(cell)
      }
    }
  }

  const deleteNotebook = () => {
    if (!activeNotebook || !activeSubject) return

    if (!window.confirm(`Delete notebook "${activeNotebook.title}" and all its cells?`)) {
      return
    }

    const remaining = activeSubject.notebooks.filter(
      (notebook) => notebook.id !== activeNotebook.id
    )

    setSubjects((previous) =>
      previous.map((subject) =>
        subject.id === activeSubject.id
          ? { ...subject, notebooks: remaining }
          : subject
      )
    )

    setActiveNotebookId(remaining[0]?.id || null)
    setRevisionMode(false)
  }

  const deleteSubject = (subject: Subject) => {
    if (!window.confirm(`Delete "${subject.name}" and all its notebooks?`)) {
      return
    }

    const remaining = subjects.filter((item) => item.id !== subject.id)

    setSubjects(remaining)
    setActiveSubjectId(remaining[0]?.id || null)
    setActiveNotebookId(remaining[0]?.notebooks[0]?.id || null)
    setRevisionMode(false)
  }

  const exportNotebook = () => {
    if (!activeNotebook) return

    const content = activeNotebook.cells.map((cell) => {
      if (cell.type === 'markdown') {
        return cell.source
      }

      return [
        `\`\`\`${languages[activeNotebook.language] || ''}`,
        cell.source,
        '```',
        cell.output ? `Output:\n${cell.output}` : '',
      ].filter(Boolean).join('\n')
    }).join('\n\n---\n\n')

    const blob = new Blob([content], {
      type: 'text/markdown;charset=utf-8',
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${activeNotebook.title}.md`
    link.click()
    URL.revokeObjectURL(url)
  }

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString(undefined, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })

  return (
    <section className="notebooks-page">
      <div className="notebooks-heading">
        <div>
          <div className="notebooks-eyebrow">YOUR PERSONAL CODING WORKSPACE</div>
          <h1>My <span>Notebooks.</span></h1>
          <p>Learn, experiment and revise — one notebook at a time.</p>
        </div>

        <div className="notebook-actions">
          <button
            className="notebook-button upload-notebook-button"
            onClick={() => setShowSubjectForm(true)}
          >
            + New subject
          </button>
          <button
            className="notebook-button create-notebook-button"
            onClick={() => setShowNotebookForm(true)}
            disabled={!activeSubject}
          >
            + New topic notebook
          </button>
          <label className="notebook-button upload-notebook-button">
  {zipImporting ? '⏳ Importing...' : '📦 Import Lab ZIP'}

  <input
    type="file"
    hidden
    accept=".zip"
    onChange={importZipFile}
    disabled={zipImporting}
  />
</label>
        </div>
      </div>

      {showSubjectForm && (
        <div className="create-notebook-panel">
          <div>
            <label>SUBJECT NAME</label>
            <input
              value={subjectName}
              onChange={(event) => setSubjectName(event.target.value)}
              placeholder="e.g. Data Structures"
              onKeyDown={(event) => {
                if (event.key === 'Enter') createSubject()
              }}
            />
          </div>
          <button
            className="notebook-button create-notebook-button"
            onClick={createSubject}
            disabled={!subjectName.trim()}
          >
            Create subject
          </button>
          <button
            className="notebook-cancel-button"
            onClick={() => setShowSubjectForm(false)}
          >
            Cancel
          </button>
        </div>
      )}

      {showNotebookForm && (
        <div className="create-notebook-panel">
          <div>
            <label>TOPIC / NOTEBOOK NAME</label>
            <input
              value={notebookName}
              onChange={(event) => setNotebookName(event.target.value)}
              placeholder="e.g. Pointers"
              onKeyDown={(event) => {
                if (event.key === 'Enter') createNotebook()
              }}
            />
          </div>
          <div>
            <label>PROGRAMMING LANGUAGE</label>
            <select
              value={notebookLanguage}
              onChange={(event) => setNotebookLanguage(event.target.value)}
            >
              {Object.keys(languages).map((language) => (
                <option key={language} value={language}>{language}</option>
              ))}
            </select>
          </div>
          <button
            className="notebook-button create-notebook-button"
            onClick={createNotebook}
            disabled={!notebookName.trim()}
          >
            Create notebook
          </button>
          <button
            className="notebook-cancel-button"
            onClick={() => setShowNotebookForm(false)}
          >
            Cancel
          </button>
        </div>
      )}

      {message && (
        <div className="notebook-message">
          {message}
          <button onClick={() => setMessage('')}>×</button>
        </div>
      )}
<div className="revision-queue">
  <div className="revision-queue-header">
    <div>
      <span className="revision-queue-eyebrow">
        YOUR LEARNING SCHEDULE
      </span>
      <h2>Daily Revision Queue</h2>
      <p>Keep your previously learned programming concepts fresh.</p>
    </div>

    <div className="revision-queue-count">
      <strong>{revisionQueue.due.length}</strong>
      <span>Topics due</span>
    </div>

    <button
      className="notebook-small-button"
      onClick={() => setShowRevisionQueue(!showRevisionQueue)}
    >
      {showRevisionQueue ? 'Hide ▲' : 'Show ▼'}
    </button>
  </div>

  {showRevisionQueue && (
    <div className="revision-queue-content">

      <div className="revision-queue-section">
        <h3>
          <span>⏰</span> Due today
          <small>{revisionQueue.due.length}</small>
        </h3>

        {revisionQueue.due.length === 0 ? (
          <p className="revision-queue-empty">
            No pending revisions. Great work! Your schedule is clear.
          </p>
        ) : (
          <div className="revision-queue-list">
            {revisionQueue.due.map((notebook) => (
              <div className="revision-queue-item" key={notebook.id}>
                <div className="revision-queue-item-info">
                  <strong>{notebook.title}</strong>
                  <span>
                    {notebook.subjectName} · {notebook.language}
                  </span>
                </div>

                <span className="revision-due-label">Due</span>

                <button
                  onClick={() =>
                    openRevisionNotebook(
                      notebook.subjectId,
                      notebook.id
                    )
                  }
                >
                  Revise →
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="revision-queue-section">
        <h3>
          <span>📅</span> Upcoming (7 days)
          <small>{revisionQueue.upcoming.length}</small>
        </h3>

        {revisionQueue.upcoming.length === 0 ? (
          <p className="revision-queue-empty">
            No upcoming revisions scheduled.
          </p>
        ) : (
          <div className="revision-queue-list">
            {revisionQueue.upcoming.map((notebook) => (
              <div className="revision-queue-item" key={notebook.id}>
                <div className="revision-queue-item-info">
                  <strong>{notebook.title}</strong>
                  <span>
                    {notebook.subjectName} · {notebook.language}
                  </span>
                </div>

                <span className="revision-upcoming-date">
                  {formatDate(notebook.revision!.nextReviewAt!)}
                </span>

                <button
                  onClick={() =>
                    openRevisionNotebook(
                      notebook.subjectId,
                      notebook.id
                    )
                  }
                >
                  Open →
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  )}
</div>
      <div className="notebook-workspace">
        <aside className="notebook-sidebar">
          <div className="notebook-sidebar-title">
            <span>SUBJECTS & TOPICS</span>
            <strong>{allNotebooks.length}</strong>
          </div>

          <div className="notebook-search">
            <span>⌕</span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search subjects, topics..."
            />
          </div>

          <div className="notebook-file-list">
            {subjects.length === 0 ? (
              <div className="notebook-list-empty">
                No subjects yet. Create your first subject to get started.
              </div>
            ) : (
              subjects.map((subject) => (
                <div className="notebook-subject-group" key={subject.id}>
                  <div className="notebook-subject-row">
                    <button
                      className={`notebook-subject-button ${activeSubjectId === subject.id ? 'selected' : ''}`}
                      onClick={() => {
                        setActiveSubjectId(subject.id)
                        setActiveNotebookId(subject.notebooks[0]?.id || null)
                        setRevisionMode(false)
                      }}
                    >
                      <span>▾</span>
                      <strong>{subject.name}</strong>
                      <small>{subject.notebooks.length}</small>
                    </button>

                    <button
                      className="notebook-subject-delete"
                      title="Delete subject"
                      onClick={() => deleteSubject(subject)}
                    >
                      ×
                    </button>
                  </div>

                  {subject.notebooks
                    .filter((notebook) =>
                      filteredNotebookIds.has(notebook.id)
                    )
                    .map((notebook) => (
                      <button
                        key={notebook.id}
                        className={`notebook-file-item notebook-topic-item ${activeNotebookId === notebook.id ? 'selected' : ''}`}
                        onClick={() => {
                          setActiveSubjectId(subject.id)
                          setActiveNotebookId(notebook.id)
                          setRevisionMode(false)
                        }}
                      >
                        <span className="notebook-file-icon">▤</span>
                        <span className="notebook-file-details">
                          <strong>{notebook.title}</strong>
                          <small>{notebook.language} · {notebook.cells.length} cells</small>
                        </span>
                      </button>
                    ))}
                </div>
              ))
            )}
          </div>

          <div className="notebook-storage-note">
  <span>●</span> Local: {saveStatus}
  <br />
  <span>☁</span> Cloud: {cloudBackupStatus}
</div>
        </aside>

        <div className="notebook-editor-area">
          {activeNotebook ? (
            <>
              <div className="notebook-editor-header">
                <div className="notebook-current-file">
                  <span className="notebook-file-icon">▤</span>
                  <div>
                    <h2>{activeNotebook.title}</h2>
                    <p>
                      {activeSubject?.name} · {activeNotebook.language} · Updated {formatDate(activeNotebook.updatedAt)}
                    </p>
                  </div>
                </div>

                <div className="notebook-editor-actions">
                  <span className="notebook-save-status">
  Local: {saveStatus} · Cloud: {cloudBackupStatus}
</span>
                  <button
                    className="notebook-small-button"
                    onClick={exportNotebook}
                  >
                    ↓ Export
                  </button>
                  <button
                    className="notebook-delete-button"
                    onClick={deleteNotebook}
                  >
                    Delete
                  </button>
                </div>
              </div>

              <div className="notebook-toolbar">
                <button
                  className="notebook-small-button"
                  onClick={() => addCell('code')}
                  disabled={revisionMode}
                >
                  + Code
                </button>
                <button
  className="notebook-small-button"
  onClick={() => setShowActiveRecall(!showActiveRecall)}
>
  🧠 Active Recall
</button>
<button
  className="notebook-small-button"
  onClick={() => setShowConceptDetection(!showConceptDetection)}
>
  ✦ AI Concepts
</button>
<button
  className="notebook-small-button"
  onClick={() => setShowCodeRevival(!showCodeRevival)}
>
  ⚡ Code Revival
</button>
<button
  className="notebook-small-button"
  onClick={() => setShowVivaSimulator(!showVivaSimulator)}
>
  🎓 Viva Simulator
</button>

<button
  className="notebook-small-button"
  onClick={() => setShowSpacedRepetition(!showSpacedRepetition)}
>
  📅 Revision Planner
</button>


                <button
                  className="notebook-small-button"
                  onClick={() => addCell('markdown')}
                  disabled={revisionMode}
                >
                  + Markdown
                </button>

                <label className="notebook-small-button notebook-upload-cell">
                  ↑ Upload files
                  <input
                    type="file"
                    hidden
                    multiple
                    accept=".c,.cpp,.cc,.h,.hpp,.py,.java,.js,.jsx,.ts,.tsx,.html,.css,.sql,.txt"
                    onChange={uploadCodeFiles}
                    disabled={revisionMode}
                  />
                </label>

                <button
                  className="notebook-small-button"
                  onClick={runAllCells}
                  disabled={revisionMode}
                >
                  ▶ Run all
                </button>

                <button
                  className={`notebook-small-button ${revisionMode ? 'notebook-mode-active' : ''}`}
                  onClick={() => setRevisionMode(!revisionMode)}
                >
                  {revisionMode ? '✎ Edit mode' : '▤ Revision mode'}
                </button>
              </div>

              {revisionMode && (
                <div className="notebook-revision-banner">
                  <strong>Revision mode</strong>
                  <span>Read your notes, review code and inspect saved outputs together.</span>
                </div>
              )}
            {showActiveRecall && (
  <ActiveRecall
    notebookTitle={activeNotebook.title}
    language={activeNotebook.language}
    notebookContent={activeNotebook.cells
      .map((cell) => cell.source)
      .join('\n\n')}
  />
)}
{showCodeRevival && (
  <CodeRevival
    notebookTitle={activeNotebook.title}
    language={activeNotebook.language}
    notebookContent={activeNotebook.cells
      .map((cell) => cell.source)
      .filter((source) => source.trim().length > 0)
      .join('\n\n')}
    onClose={() => setShowCodeRevival(false)}
  />
)}
{showConceptDetection && (
  <ConceptDetection
    notebookTitle={activeNotebook.title}
    language={activeNotebook.language}
    notebookContent={activeNotebook.cells
      .map((cell) => cell.source)
      .filter((source) => source.trim().length > 0)
      .join('\n\n')}
    onApplyTags={(suggestedTags) => {
      const existingTags = activeNotebook.tags
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean)

      const mergedTags = Array.from(
        new Set([...existingTags, ...suggestedTags])
      )

      updateNotebook(activeNotebook.id, {
        tags: mergedTags.join(', '),
      })

      setMessage('✓ AI suggested tags added to your notebook!')
    }}
  />
)}
{showVivaSimulator && (
  <VivaSimulator
    notebookTitle={activeNotebook.title}
    language={activeNotebook.language}
    notebookContent={activeNotebook.cells
      .map((cell) => cell.source)
      .filter((source) => source.trim().length > 0)
      .join('\n\n')}
    onClose={() => setShowVivaSimulator(false)}
  />
)}

{showSpacedRepetition && (
  <div className="spaced-revision-panel">
    <div className="spaced-revision-header">
      <div>
        <span className="spaced-revision-eyebrow">
          CODEVAULT SMART REVISION
        </span>
        <h3>Revision Planner</h3>
        <p>Build a habit of revisiting your programming knowledge.</p>
      </div>
      <span className="spaced-revision-icon">📅</span>
    </div>

    <div className="spaced-revision-stats">
      <div>
        <span>REVISION COMPLETED</span>
        <strong>{activeNotebook.revision?.reviewCount || 0}</strong>
      </div>

      <div>
        <span>LAST REVIEWED</span>
        <strong>
          {activeNotebook.revision?.lastReviewedAt
            ? formatDate(activeNotebook.revision.lastReviewedAt)
            : 'Not yet'}
        </strong>
      </div>

      <div>
        <span>NEXT REVIEW</span>
        <strong>
          {activeNotebook.revision?.nextReviewAt
            ? formatDate(activeNotebook.revision.nextReviewAt)
            : 'Not scheduled'}
        </strong>
      </div>
    </div>

    {activeNotebook.revision?.nextReviewAt && (
      <div className="spaced-revision-status">
        {new Date(activeNotebook.revision.nextReviewAt).getTime() <= Date.now()
          ? '⏰ This notebook is due for revision!'
          : `✓ Next revision scheduled for ${formatDate(activeNotebook.revision.nextReviewAt)}`}
      </div>
    )}

    <div className="spaced-revision-choice">
      <h4>How well do you remember this topic?</h4>
      <p>Be honest. Your next revision date depends on your answer.</p>

      <div className="spaced-revision-buttons">
        <button
          onClick={() => markNotebookReviewed(activeNotebook.id, 'Hard')}
        >
          <strong>Hard</strong>
          <span>Revise tomorrow</span>
        </button>

        <button
          onClick={() => markNotebookReviewed(activeNotebook.id, 'Medium')}
        >
          <strong>Medium</strong>
          <span>Revise in 3 days</span>
        </button>

        <button
          onClick={() => markNotebookReviewed(activeNotebook.id, 'Easy')}
        >
          <strong>Easy</strong>
          <span>Revise in 7 days</span>
        </button>
      </div>
    </div>
  </div>
)}


              <div className="notebook-cells">
                {activeNotebook.cells.map((cell, index) => (
                  <div className="notebook-cell" key={cell.id}>
                    <div className="notebook-cell-heading">
                      <div>
                        <span className="notebook-cell-number">
                          {String(index + 1).padStart(2, '0')}
                        </span>

                        <strong>
                          {cell.type === 'code' ? 'CODE CELL' : 'MARKDOWN CELL'}
                        </strong>

                        {cell.fileName && (
                          <small>{cell.fileName}</small>
                        )}
                      </div>

                      {!revisionMode && (
                        <div className="notebook-cell-actions">
                          {cell.type === 'code' && (
  <>
    <button
      onClick={() => runCell(cell)}
      disabled={cell.status === 'running'}
    >
      {cell.status === 'running' ? 'Running...' : '▶ Run'}
    </button>

    {cell.status === 'error' && !cell.bug && (
      <button
        onClick={() => {
          updateCell(activeNotebook.id, cell.id, {
            bug: {
              originalCode: cell.source,
              error: cell.output || 'Unknown error',
              fixedCode: '',
              explanation: '',
              savedAt: new Date().toISOString(),
            },
          })
          setMessage('🐛 Bug saved to your Bug Vault!')
        }}
      >
        🐛 Save to Bug Vault
      </button>
    )}

    {cell.bug && (
      <span className="bug-saved-label">✓ Bug saved</span>
    )}
  </>
)}

                          <button
                            onClick={() => moveCell(cell.id, -1)}
                            title="Move up"
                          >
                            ↑
                          </button>

                          <button
                            onClick={() => moveCell(cell.id, 1)}
                            title="Move down"
                          >
                            ↓
                          </button>

                          <button
                            className="notebook-cell-delete"
                            onClick={() => deleteCell(cell.id)}
                            title="Delete cell"
                          >
                            ×
                          </button>
                        </div>
                      )}
                    </div>

                    {cell.type === 'markdown' ? (
                      revisionMode || showMarkdownEditor !== cell.id ? (
                        <div
                          className="notebook-markdown-content"
                          onClick={() => {
                            if (!revisionMode) {
                              setShowMarkdownEditor(cell.id)
                            }
                          }}
                          title={revisionMode ? '' : 'Click to edit this markdown cell'}
                        >
                          {cell.source || 'Empty markdown cell'}
                        </div>
                      ) : (
                        <div className="notebook-markdown-editor">
                          <textarea
                            value={cell.source}
                            onChange={(event) =>
                              updateCell(activeNotebook.id, cell.id, {
                                source: event.target.value,
                              })
                            }
                            placeholder="Write notes using Markdown..."
                          />

                          <button
                            className="notebook-small-button"
                            onClick={() => setShowMarkdownEditor(null)}
                          >
                            Done editing
                          </button>
                        </div>
                      )
                    ) : (
                      <>
                        <div className="notebook-monaco">
                          <Editor
                            height="220px"
                            language={languages[activeNotebook.language] || 'plaintext'}
                            value={cell.source}
                            theme="vs-dark"
                            onChange={(value) =>
                              updateCell(activeNotebook.id, cell.id, {
                                source: value ?? '',
                                status: 'idle',
                              })
                            }
                            options={{
                              readOnly: revisionMode,
                              minimap: { enabled: false },
                              fontSize: 13,
                              lineNumbers: 'on',
                              automaticLayout: true,
                              scrollBeyondLastLine: false,
                              wordWrap: 'on',
                              padding: { top: 12 },
                              folding: true,
                            }}
                          />
                        </div>

                        {cell.output !== undefined && (
                          <div className={`notebook-cell-output ${cell.status || ''}`}>
                            <div className="notebook-output-heading">
                              <strong>OUTPUT</strong>
                              <span>{cell.status || 'idle'}</span>
                            </div>
                            <pre>{cell.output}</pre>
                          </div>
                        )}
                        {cell.bug && (
  <div className="bug-vault-card">
    <div className="bug-vault-header">
      <div>
        <span>🐛 BUG VAULT</span>
        <h3>Learn from this mistake</h3>
      </div>
      <span className="bug-vault-status">Saved</span>
    </div>

    <div className="bug-vault-section">
      <label>ORIGINAL ERROR</label>
      <pre>{cell.bug.error}</pre>
    </div>



    <div className="bug-vault-section">
  <label>ORIGINAL CODE</label>

  <div className="bug-vault-original-editor">
    <Editor
      height="180px"
      language={languages[activeNotebook.language] || 'plaintext'}
      value={cell.bug.originalCode}
      theme="vs-dark"
      options={{
          readOnly: true,
          minimap: { enabled: false },
          fontSize: 13,
          lineNumbers: 'on',
          automaticLayout: true,
          scrollBeyondLastLine: false,
          wordWrap: 'on',
        }}
    />
  </div>
</div>
        <div className="bug-vault-section">
          <label>YOUR CORRECTED CODE</label>
          <textarea
            value={cell.bug.fixedCode}
            onChange={(event) =>
              updateCell(activeNotebook.id, cell.id, {
                bug: {
                  ...cell.bug!,
                  fixedCode: event.target.value,
                },
              })
            }
            placeholder="Write the corrected code here..."
            readOnly={revisionMode}
          />
        </div>

    <div className="bug-vault-footer">
      <span>Saved on {formatDate(cell.bug.savedAt)}</span>
      <span>Your mistake is now part of your revision history.</span>
    </div>
  </div>
)}
                      </>
                    )}
                  </div>
                ))
                }

                {activeNotebook.cells.length === 0 && (
                  <div className="notebook-list-empty">
                    This notebook has no cells yet. Add a code cell or a markdown cell to begin.
                  </div>
                )}
              </div>

              <div className="notebook-tags-area">
                <label htmlFor="notebook-tags">TOPIC TAGS</label>

                <input
                  id="notebook-tags"
                  value={activeNotebook.tags}
                  onChange={(event) =>
                    updateNotebook(activeNotebook.id, {
                      tags: event.target.value,
                    })
                  }
                  placeholder="e.g. pointers, loops, functions"
                  readOnly={revisionMode}
                />

                <small>Separate multiple tags with commas.</small>
              </div>
            </>
          ) : (
            <div className="notebook-welcome">
              <div className="notebook-welcome-icon">▤</div>
              <div className="notebooks-eyebrow">YOUR NOTEBOOK WORKSPACE</div>
              <h2>One topic. One notebook. Everything together.</h2>
              <p>
                Create a subject, open a topic notebook, and add explanations,
                code cells and outputs. Your work is saved in this browser.
              </p>

              <div className="notebook-welcome-actions">
                <button
                  className="notebook-button create-notebook-button"
                  onClick={() => setShowSubjectForm(true)}
                >
                  + Create subject
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
