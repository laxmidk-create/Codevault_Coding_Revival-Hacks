import WinterAtmosphere from './WinterAtmosphere'
import CodeRevival from './CodeRevival'
import { useEffect, useRef, useState } from 'react'
import MyNotebooks from './MyNotebooks'
import PracticeArena from './PracticeArena'
import Editor from '@monaco-editor/react'
import 'aws-amplify/auth/enable-oauth-listener'
import './App.css'
import AIResponse from './AIResponse'

import {
  fetchAuthSession,
  signOut,
  signInWithRedirect
} from 'aws-amplify/auth'

import { Hub } from 'aws-amplify/utils'
type Page =
  | 'Dashboard'
  | 'My Code Library'
  | 'AI Coding Teacher'
  | 'Practice Arena'
  | 'My Notebooks'
  | 'Winter Code Revival'
  

type SavedFile = {
  name: string
  language: string
  size: string
  content: string
}
type RevivalCell = {
  id: string
  type: 'markdown' | 'code'
  source: string
}

type RevivalNotebook = {
  id: string
  title: string
  language: string
  cells: RevivalCell[]
  tags?: string
}

type RevivalSubject = {
  id: string
  name: string
  notebooks: RevivalNotebook[]
}

const navItems: { name: Page; icon: string }[] = [
  { name: 'Dashboard', icon: '⌂' },
  { name: 'My Code Library', icon: '▤' },
  { name: 'AI Coding Teacher', icon: '✧' },
  
  { name: 'Practice Arena', icon: '⌘' },
  { name: 'My Notebooks', icon: '▧' },
  
  
]

const getLanguage = (name: string) => {
  const ext = name.split('.').pop()?.toLowerCase()

  const languages: Record<string, string> = {
    c: 'C',
    cpp: 'C++',
    h: 'C',
    hpp: 'C++',
    py: 'Python',
    java: 'Java',
    js: 'JavaScript',
    jsx: 'React JSX',
    ts: 'TypeScript',
    tsx: 'React TSX',
  }

  return languages[ext || ''] || 'Code'
}

const getEditorLanguage = (language: string) => {
  const languages: Record<string, string> = {
    C: 'c',
    'C++': 'cpp',
    Python: 'python',
    Java: 'java',
    JavaScript: 'javascript',
    'React JSX': 'javascript',
    TypeScript: 'typescript',
    'React TSX': 'typescript',
    Code: 'plaintext',
  }

  return languages[language] || 'plaintext'
}

function App() {
  const [activePage, setActivePage] = useState<Page>('Dashboard')
  const [user, setUser] = useState<{
  name: string
  email: string
} | null>(null)



  // Read the Cognito profile after Amplify completes the OAuth callback.
  const loadUserProfile = async () => {
    try {
      const session = await fetchAuthSession()
      const payload = session.tokens?.idToken?.payload

      console.log('CodeVault auth session:', session)
      console.log('CodeVault ID token payload:', payload)

      if (!payload) {
        setUser(null)
        return
      }

      const getString = (value: unknown) =>
        typeof value === 'string' ? value : ''

      const email = getString(payload.email)
      const name =
        getString(payload.name) ||
        getString(payload.given_name) ||
        email.split('@')[0] ||
        getString(payload['cognito:username']) ||
        'Student'

      setUser({ name, email })
    } catch (error) {
      console.error('Profile loading failed:', error)
      setUser(null)
    }
  }

  useEffect(() => {
  const cancelListener = Hub.listen('auth', ({ payload }) => {
    console.log('Amplify auth event:', payload.event)

    if (
      payload.event === 'signedIn' ||
      payload.event === 'signInWithRedirect'
    ) {
      void loadUserProfile()
    }

    if (payload.event === 'signedOut') {
      setUser(null)
    }
  })

  // After Cognito logout, open the Cognito Hosted Login Page.
  const shouldOpenLogin = sessionStorage.getItem(
    'codevault-open-cognito-login'
  )

  if (shouldOpenLogin === '1') {
    sessionStorage.removeItem('codevault-open-cognito-login')

    const loginUrl =
      'https://ap-southeast-2bpya6o5xr.auth.ap-southeast-2.amazoncognito.com/login?client_id=75ot2soq36smpc2a6puc0d2hi7&response_type=code&scope=openid+email+profile&redirect_uri=' +
      encodeURIComponent('https://codevault-dfg.pages.dev/')

    window.location.replace(loginUrl)
  } else {
    void loadUserProfile()
  }

  return () => {
    cancelListener()
  }
}, [])

  const handleGoogleLogin = async () => {
    try {
      await signInWithRedirect({ provider: 'Google' })
    } catch (error) {
      console.error('Google login failed:', error)
    }
  }

  
const handleSignOut = async () => {
  try {
    await signOut({ global: true })

    setUser(null)
    setShowProfileMenu(false)

    // Remember to open Cognito login after logout.
    sessionStorage.setItem('codevault-open-cognito-login', '1')

    const cognitoLogoutUrl =
      'https://ap-southeast-2bpya6o5xr.auth.ap-southeast-2.amazoncognito.com/logout?client_id=75ot2soq36smpc2a6puc0d2hi7&logout_uri=' +
      encodeURIComponent('https://codevault-dfg.pages.dev/')

    window.location.replace(cognitoLogoutUrl)

  } catch (error) {
    console.error('Sign out failed:', error)
    alert('Sign out failed. Please try again.')
  }
}


  const [practiceWorkspaceOpen, setPracticeWorkspaceOpen] = useState(false)
  const [files, setFiles] = useState<SavedFile[]>(() => {
  try {
    const saved = localStorage.getItem('codevault-files-v1')
    return saved ? JSON.parse(saved) : []
  } catch (error) {
    console.error('File loading failed:', error)
    return []
  }
})
  const [selectedFile, setSelectedFile] = useState<SavedFile | null>(null)
  const [search, setSearch] = useState('')
  const [message, setMessage] = useState('')
const [showProfileMenu, setShowProfileMenu] = useState(false)



  const [teacherFile, setTeacherFile] = useState('')
  const [aiPrompt, setAiPrompt] = useState(
    'Explain this code line by line in simple language.'
  )
  const [aiAnswer, setAiAnswer] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState('')
const [revivalSubjects, setRevivalSubjects] =
  useState<RevivalSubject[]>([])

const [selectedRevivalSubject, setSelectedRevivalSubject] =
  useState('')

const [selectedRevivalNotebook, setSelectedRevivalNotebook] =
  useState('')

useEffect(() => {
  
  if (activePage !== 'Winter Code Revival') return

  const saved = localStorage.getItem('codevault-notebooks-v2')

  console.log('Saved notebook data:', saved)

  try {
    const parsed = saved ? JSON.parse(saved) : []

    console.log('Parsed notebook data:', parsed)

    setRevivalSubjects(Array.isArray(parsed) ? parsed : [])
    setSelectedRevivalSubject('')
    setSelectedRevivalNotebook('')
  } catch (error) {
    console.error('Notebook loading failed:', error)
    setRevivalSubjects([])
  }
}, [activePage])

const currentRevivalSubject = revivalSubjects.find(
  (subject) => subject.id === selectedRevivalSubject
)

const currentRevivalNotebook =
  currentRevivalSubject?.notebooks.find(
    (notebook) => notebook.id === selectedRevivalNotebook
  )
  const fileInput = useRef<HTMLInputElement>(null)

  const uploadFiles = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const selected = Array.from(event.target.files || [])

    const uploaded: SavedFile[] = await Promise.all(
      selected.map(async (file) => ({
        name: file.name,
        language: getLanguage(file.name),
        size: `${(file.size / 1024).toFixed(1)} KB`,
        content: await file.text(),
      }))
    )

    setFiles((previous) => [...previous, ...uploaded])

    if (uploaded.length) {
      setMessage(`${uploaded.length} file(s) added to your library.`)
      setTimeout(() => setMessage(''), 3500)
    }

    event.target.value = ''
  }
useEffect(() => {
  try {
    localStorage.setItem('codevault-files-v1', JSON.stringify(files))
  } catch (error) {
    console.error('File saving failed:', error)
  }
}, [files])
  const askAI = async () => {
    if (!aiPrompt.trim()) {
      setAiError('Please enter a question first.')
      return
    }

    const chosenFile = files.find(
      (file) => file.name === teacherFile
    )

    if (!chosenFile && files.length > 0) {
      setAiError('Please select a program from your library.')
      return
    }

    setAiLoading(true)
    setAiError('')
    setAiAnswer('')

    let prompt = `
The student is asking a programming question:

${aiPrompt}

Teach the topic using the CodeVault visual lesson format.
Use beginner-friendly language, a practical example, a relatable analogy,
important concepts, a dry run and practice questions.
`

    if (chosenFile) {
      prompt = `
The student uploaded this program:

Filename: ${chosenFile.name}
Language: ${chosenFile.language}

UPLOADED CODE:
${chosenFile.content}

STUDENT'S REQUEST:
${aiPrompt}

Teach this program using the CodeVault visual lesson format.

Explain the actual code line by line.
Identify possible bugs and explain why they occur.
Include a real-life analogy.
Give a separate practical code example with expected output.
Include a correct step-by-step dry run.
Add important concepts, key takeaways and practice questions.
`
    }

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_BASE ?? 'http://127.0.0.1:8000'}/api/ai/explain`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ prompt }),
        }
      )

      if (!response.ok) {
        throw new Error(`Server error: ${response.status}`)
      }

      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error || 'AI request failed.')
      }

      setAiAnswer(data.answer)
    } catch (error) {
      console.error('AI Error:', error)

      setAiError(
        error instanceof Error
          ? error.message
          : 'Unable to connect to CodeVault AI.'
      )
    } finally {
      setAiLoading(false)
    }
  }

  const filteredFiles = files.filter((file) =>
    file.name.toLowerCase().includes(search.toLowerCase())
  )

  const openLibrary = () => setActivePage('My Code Library')

  return (
   <div className={`app-shell ${
  practiceWorkspaceOpen ? 'practice-mode' :
  activePage !== 'Dashboard' && activePage !== 'Practice Arena' ? 'section-mode' : ''
}`}>

      <WinterAtmosphere />
      {activePage === 'Dashboard' && (
  <aside className={`sidebar ${
  activePage !== 'Dashboard' ? 'sidebar-hidden' : ''
}`}>
        <div className="brand">
          <div className="brand-mark">C</div>
          <div>
            <h2>CodeVault<span>.</span></h2>
            <small>YOUR PERSONAL CODING TEACHER</small>
          </div>
        </div>

        <div className="workspace-label">WORKSPACE</div>

        <nav className="navigation">
          {navItems.map((item) => (
            <button
              key={item.name}
              className={`nav-item ${
                activePage === item.name ? 'active' : ''
              }`}
              onClick={() => setActivePage(item.name)}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.name}
              {item.name === 'Winter Code Revival' && (
                <span className="new-dot" />
              )}
            </button>
          ))}
        </nav>

<div className="sidebar-bottom">
  <div className="winter-mini">
    <div className="winter-icon">❄</div>
    <strong>Winter Code Revival</strong>
    <p>Don't let your coding skills freeze this winter.</p>
    <button onClick={() => setActivePage('Winter Code Revival')}>
      View missions →
    </button>
  </div>

  <div className="profile-wrapper">
    <button
      type="button"
      className="profile"
      onClick={() => setShowProfileMenu(prev => !prev)}
      aria-expanded={showProfileMenu}
    >
      <div className="avatar">
        {(user?.name || user?.email || 'U')
          .charAt(0).toUpperCase()}
      </div>

      <div className="profile-info">
        <strong>
          {user?.name || user?.email?.split('@')[0] || 'Student'}
        </strong>
        <small>{user?.email || 'Personal account'}</small>
      </div>

      <span className="profile-menu">
        {showProfileMenu ? '⌃' : '•••'}
      </span>
    </button>

   {showProfileMenu && (
  <div className="profile-dropdown">
    <div className="profile-dropdown-header">
      <div className="profile-dropdown-avatar">
        {(user?.name || user?.email || 'U')
          .charAt(0).toUpperCase()}
      </div>

      <div>
        <strong>{user?.name || 'Name not available'}</strong>
        <small>CodeVault Account</small>
      </div>
    </div>

    <div className="profile-detail">
      <span>ACCOUNT NAME</span>
      <strong>{user?.name || 'Not available'}</strong>
    </div>

    <div className="profile-detail">
      <span>EMAIL ADDRESS</span>
      <strong>{user?.email || 'Not available'}</strong>
    </div>

    <button
      type="button"
      className="profile-logout"
      onClick={handleSignOut}
    >
      ↪ Sign Out
    </button>
  </div>
)}
  </div>
</div>
</aside>
)}


      <main className="main-area">
        <header className="topbar">
  <div className="breadcrumb">
    {activePage !== 'Dashboard' && (
  <button
    className="back-dashboard-button"
    onClick={() => {
      setPracticeWorkspaceOpen(false)
      setActivePage('Dashboard')
    }}
  >
    ← Dashboard
  </button>
)}
    <span>Workspace</span>
    <span>/</span>
    <strong>{activePage}</strong>
  </div>

  <div className="topbar-right">
    <span className="season-tag">❄ WINTER EDITION 2026</span>
    {user ? (
      <div className="top-avatar">
        {user.name.charAt(0).toUpperCase()}
      </div>
    ) : (
      <button
        type="button"
        className="primary-button"
        onClick={handleGoogleLogin}
      >
        Continue with Google
      </button>
    )}
  </div>
</header>
      

        <div className="page-content">
  
          {/* DASHBOARD */}

          {activePage === 'Dashboard' && (
            <>
              <section className="welcome-row">
                <div>
                  <div className="eyebrow">YOUR CODING JOURNEY STARTS HERE</div>
                 <h1>
  Welcome back, <span>{user?.name || 'Coder'}.</span> 👋
</h1>
                  <p className="subheading">
                    Your old code has a lot more to teach you.
                    Let's get started.
                  </p>
                </div>
                <div className="date-chip">❄ December 2026</div>
              </section>

              <section className="hero-banner">
                <div className="hero-glow" />
                <div className="hero-copy">
                  <span className="hero-label">❄ THE WINTER CHALLENGE IS ON</span>
                  <h2>
                    Don't let your coding<br />
                    skills <span>freeze</span> this winter.
                  </h2>
                  <p>
                    Revise your old code. Learn new concepts.
                    Solve coding challenges. Make this winter productive.
                  </p>
                  <button
                    className="primary-button"
                    onClick={() => setActivePage('Winter Code Revival')}
                  >
                    Explore your missions <span>→</span>
                  </button>
                </div>

                <div className="hero-art">
                  <div className="orbit orbit-one" />
                  <div className="orbit orbit-two" />
                  <div className="code-symbol">&lt;/&gt;</div>
                  <span className="float-snow snow-one">✳</span>
                  <span className="float-snow snow-two">✦</span>
                  <span className="float-snow snow-three">❄</span>
                  <span className="float-label">LEARN · REVISE · BUILD</span>
                </div>
              </section>

              <section className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon blue">▤</div>
                  <span>Saved programs</span>
                  <strong>{files.length}</strong>
                  <small>Your personal code library</small>
                </div>

                <div className="stat-card">
                  <div className="stat-icon cyan">✧</div>
                  <span>Learning sessions</span>
                  <strong>0</strong>
                  <small>Start your first session</small>
                </div>

                <div className="stat-card">
                  <div className="stat-icon purple">⌘</div>
                  <span>Challenges solved</span>
                  <strong>0</strong>
                  <small>Practice makes progress</small>
                </div>

                <div className="stat-card">
                  <div className="stat-icon orange">♨</div>
                  <span>Current streak</span>
                  <strong>0 <small>days</small></strong>
                  <small>Start a new streak today</small>
                </div>
              </section>

              <section className="section-heading">
                <div>
                  <h2>Your learning space</h2>
                  <p>Everything you need to keep growing.</p>
                </div>
              </section>

              <section className="feature-grid">
                <button className="feature-card" onClick={openLibrary}>
                  <div className="feature-icon">▤</div>
                  <span className="feature-arrow">↗</span>
                  <h3>My Code Library</h3>
                  <p>Upload and organise your programs. Your code, all in one place.</p>
                  <small>OPEN LIBRARY →</small>
                </button>

                <button
                  className="feature-card"
                  onClick={() => setActivePage('AI Coding Teacher')}
                >
                  <div className="feature-icon cyan">✧</div>
                  <span className="feature-arrow">↗</span>
                  <h3>AI Coding Teacher</h3>
                  <p>Understand your code with explanations, dry runs and questions.</p>
                  <small>START LEARNING →</small>
                </button>

                <button
                  className="feature-card"
                  onClick={() => setActivePage('Practice Arena')}
                >
                  <div className="feature-icon purple">⌘</div>
                  <span className="feature-arrow">↗</span>
                  <h3>Practice Arena</h3>
                  <p>Test your understanding with coding problems and challenges.</p>
                  <small>SOLVE CHALLENGES →</small>
                </button>

              
              </section>

              <section className="bottom-grid">
                <div className="panel recent-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Recent programs</h3>
                      <p>Your recently added code files</p>
                    </div>
                    <button onClick={openLibrary}>View all →</button>
                  </div>

                  {files.length === 0 ? (
                    <div className="empty-state">
                      <span>▤</span>
                      <strong>No programs yet</strong>
                      <p>Upload your first code file to begin.</p>
                      <button className="text-button" onClick={openLibrary}>
                        Go to Code Library →
                      </button>
                    </div>
                  ) : (
                    files.slice(-3).reverse().map((file, index) => (
                      <div className="recent-file" key={`${file.name}-${index}`}>
                        <span className="file-symbol">{'</>'}</span>
                        <div>
                          <strong>{file.name}</strong>
                          <small>{file.language} · {file.size}</small>
                        </div>
                        <span className="file-status">ADDED</span>
                      </div>
                    ))
                  )}
                </div>

                <div className="panel mission-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Today's mission</h3>
                      <p>A little progress goes a long way.</p>
                    </div>
                    <span className="mission-snow">❄</span>
                  </div>
                  <div className="mission-number">MISSION 01</div>
                  <h3>Bring back an old program</h3>
                  <p>
                    Find a program you wrote earlier and upload it to your Code Library.
                  </p>
                  <button className="secondary-button" onClick={openLibrary}>
                    Start mission →
                  </button>
                </div>
              </section>
            </>
          )}

          {/* MY CODE LIBRARY */}

          {activePage === 'My Code Library' && (
            <>
              <div className="page-title-row">
                <div>
                  <div className="eyebrow">YOUR PERSONAL COLLECTION</div>
                  <h1>My Code <span>Library.</span></h1>
                  <p className="subheading">
                    Every program you've written deserves a second look.
                  </p>
                </div>

                <button
                  className="primary-button"
                  onClick={() => fileInput.current?.click()}
                >
                  ＋ Upload code
                </button>
              </div>

              <input
                ref={fileInput}
                type="file"
                multiple
                accept=".c,.cpp,.h,.hpp,.py,.java,.js,.jsx,.ts,.tsx,.txt"
                hidden
                onChange={uploadFiles}
              />

              <div className="library-toolbar">
                <div className="search-box">
                  ⌕
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search your programs..."
                  />
                </div>
                <span>{files.length} saved programs</span>
              </div>

              {message && (
                <div className="success-message">✓ {message}</div>
              )}

              {selectedFile ? (
                <div className="panel code-preview">
                  <div className="panel-heading">
                    <div>
                      <h3>{selectedFile.name}</h3>
                      <p>{selectedFile.language} · {selectedFile.size}</p>
                    </div>
                    <button onClick={() => setSelectedFile(null)}>
                      ← Back to library
                    </button>
                  </div>

                  <div
                    style={{
                      marginTop: '18px',
                      border: '1px solid #263D62',
                      borderRadius: '10px',
                      overflow: 'hidden',
                    }}
                  >
                    <Editor
                      height="500px"
                      language={getEditorLanguage(selectedFile.language)}
                      value={selectedFile.content}
                      theme="vs-dark"
                      options={{
                        readOnly: true,
                        minimap: { enabled: false },
                        fontSize: 15,
                        lineNumbers: 'on',
                        automaticLayout: true,
                        scrollBeyondLastLine: false,
                        wordWrap: 'on',
                        padding: { top: 16 },
                        renderLineHighlight: 'line',
                        folding: true,
                        smoothScrolling: true,
                      }}
                    />
                  </div>
                </div>
              ) : filteredFiles.length === 0 ? (
                <div className="upload-area">
                  <div className="upload-icon">↑</div>
                  <h2>
                    {files.length ? 'No matching programs' : 'Your code library is waiting.'}
                  </h2>
                  <p>
                    {files.length
                      ? 'Try another search term.'
                      : 'Bring your saved programs here. Upload code files directly from your computer.'}
                  </p>
                  <button
                    className="primary-button"
                    onClick={() => fileInput.current?.click()}
                  >
                    ＋ Choose code files
                  </button>
                  <small>
                    Supported: C, C++, Python, Java, JavaScript, TypeScript and text files
                  </small>
                </div>
              ) : (
                <div className="file-grid">
                  {filteredFiles.map((file, index) => (
                    <button
                      className="library-file"
                      key={`${file.name}-${index}`}
                      onClick={() => setSelectedFile(file)}
                    >
                      <div className="file-top">
                        <span className="file-symbol">{'</>'}</span>
                        <span>•••</span>
                      </div>
                      <h3>{file.name}</h3>
                      <p>{file.language} · {file.size}</p>
                      <div className="file-bottom">
                        <span>LOCAL PREVIEW</span>
                        <span>Open →</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              
            </>
          )}

          {/* AI CODING TEACHER */}

          {activePage === 'AI Coding Teacher' && (
            <div className="placeholder-page">
              <div className="large-feature-icon">✧</div>
              <div className="eyebrow">YOUR PERSONAL AI MENTOR</div>
              <h1>AI Coding <span>Teacher.</span></h1>
              <p>
                Learn from your own code. Get line-by-line explanations,
                dry runs, output questions and viva practice.
              </p>

              <div
                className="panel placeholder-panel"
                style={{ textAlign: 'left', width: '100%', maxWidth: '850px' }}
              >
                <h3>Choose a program to learn from</h3>

                {files.length > 0 ? (
                  <div style={{ marginTop: '18px' }}>
                    <label
                      htmlFor="teacher-file"
                      style={{ display: 'block', marginBottom: '9px' }}
                    >
                      Select your code file
                    </label>
                    <select
                      id="teacher-file"
                      value={teacherFile}
                      onChange={(e) => setTeacherFile(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '13px',
                        borderRadius: '8px',
                        background: '#14264B',
                        color: '#FFFFFF',
                        border: '1px solid #31517C',
                        marginBottom: '20px',
                      }}
                    >
                      <option value="">Choose a program...</option>
                      {files.map((file, index) => (
                        <option key={`${file.name}-${index}`} value={file.name}>
                          {file.name} ({file.language})
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <p style={{ marginTop: '12px' }}>
                    No programs uploaded yet. You can still ask general programming questions,
                    or upload a program to learn from your own code.
                  </p>
                )}

                <label
                  htmlFor="ai-prompt"
                  style={{ display: 'block', marginBottom: '9px' }}
                >
                  What would you like to learn?
                </label>
                <textarea
                  id="ai-prompt"
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="Ask anything about your code..."
                  rows={4}
                  style={{
                    width: '100%',
                    padding: '14px',
                    borderRadius: '8px',
                    background: '#0B1935',
                    color: '#FFFFFF',
                    border: '1px solid #31517C',
                    resize: 'vertical',
                    font: 'inherit',
                    marginBottom: '16px',
                  }}
                />

                <button
                  className="primary-button"
                  onClick={askAI}
                  disabled={aiLoading}
                  style={{
                    opacity: aiLoading ? 0.65 : 1,
                    cursor: aiLoading ? 'wait' : 'pointer',
                  }}
                >
                  {aiLoading ? '✧ Thinking...' : '✧ Ask CodeVault AI'}
                </button>

                {aiError && (
                  <div
                    style={{
                      marginTop: '18px',
                      padding: '14px',
                      borderRadius: '8px',
                      color: '#FF9B9B',
                      background: 'rgba(255, 70, 70, 0.10)',
                      border: '1px solid rgba(255, 70, 70, 0.3)',
                    }}
                  >
                    <strong>Something went wrong</strong>
                    <p>{aiError}</p>
                  </div>
                )}

                {aiLoading && (
                  <p style={{ marginTop: '18px', color: '#70CFFF' }}>
                    CodeVault AI is preparing your visual lesson...
                  </p>
                )}

                {aiAnswer && <AIResponse answer={aiAnswer} />}
              </div>
            </div>
          )}

          

          

          {/* PRACTICE ARENA */}

{activePage === 'Practice Arena' && (
  <PracticeArena
  onWorkspaceChange={setPracticeWorkspaceOpen}
  onBackToDashboard={() => {
    setPracticeWorkspaceOpen(false)
    setActivePage('Dashboard')
  }}
/>
)}
          {/* MY NOTEBOOKS */}


{activePage === 'My Notebooks' && <MyNotebooks />}


          
{/* WINTER CODE REVIVAL */}

{activePage === 'Winter Code Revival' && (
  <div className="placeholder-page">
    <div className="large-feature-icon">❄</div>

    <div className="eyebrow">WINTER EDITION 2026</div>

    <h1>
      Winter Code <span>Revival.</span>
    </h1>

    <p>
      Don't let your coding skills freeze this winter.
      Rediscover your old programs and strengthen your coding skills.
    </p>

    <div
      className="panel placeholder-panel"
      style={{
        textAlign: 'left',
        width: '100%',
        maxWidth: '900px',
      }}
    >
      <div className="mission-number">
        YOUR FIRST MISSION
      </div>

      <h3>Choose a program from your notebooks.</h3>

      <p>
        Select a subject and topic notebook. Code Revival
        will create personalized coding challenges from your code.
      </p>

      {revivalSubjects.length === 0 ? (
        <div style={{ marginTop: '24px' }}>
          <h3>No notebooks found yet.</h3>

          <p>
            Create a subject and notebook in My Notebooks first.
          </p>

          <button
            className="primary-button"
            onClick={() => setActivePage('My Notebooks')}
          >
            Open My Notebooks →
          </button>
        </div>
      ) : (
        <>
          <div style={{ marginTop: '24px' }}>
            <label
              htmlFor="revival-subject"
              style={{
                display: 'block',
                marginBottom: '10px',
              }}
            >
              Select Subject
            </label>

            <select
              id="revival-subject"
              value={selectedRevivalSubject}
              onChange={(e) => {
                setSelectedRevivalSubject(e.target.value)
                setSelectedRevivalNotebook('')
              }}
              style={{
                width: '100%',
                padding: '13px',
                borderRadius: '8px',
                background: '#14264B',
                color: '#FFFFFF',
                border: '1px solid #31517C',
                marginBottom: '20px',
              }}
            >
              <option value="">Choose a subject...</option>

              {revivalSubjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
          </div>

          {currentRevivalSubject && (
            <div>
              <label
                htmlFor="revival-notebook"
                style={{
                  display: 'block',
                  marginBottom: '10px',
                }}
              >
                Select Topic Notebook
              </label>

              <select
                id="revival-notebook"
                value={selectedRevivalNotebook}
                onChange={(e) =>
                  setSelectedRevivalNotebook(e.target.value)
                }
                style={{
                  width: '100%',
                  padding: '13px',
                  borderRadius: '8px',
                  background: '#14264B',
                  color: '#FFFFFF',
                  border: '1px solid #31517C',
                  marginBottom: '20px',
                }}
              >
                <option value="">Choose a notebook...</option>

                {currentRevivalSubject.notebooks.map((notebook) => (
                  <option key={notebook.id} value={notebook.id}>
                    {notebook.title} ({notebook.language})
                  </option>
                ))}
              </select>
            </div>
          )}

          {currentRevivalNotebook && (
            <div
              style={{
                marginTop: '15px',
                padding: '18px',
                border: '1px solid #31517C',
                borderRadius: '10px',
                background: '#0B1935',
              }}
            >
              <h3>{currentRevivalNotebook.title}</h3>

              <p>
                Language: {currentRevivalNotebook.language}
              </p>

              <p>
                Total cells: {currentRevivalNotebook.cells.length}
              </p>

              {currentRevivalNotebook.cells.some(
                (cell) =>
                  cell.type === 'code' && cell.source.trim().length > 0
              ) ? (
                <CodeRevival
                  notebookTitle={currentRevivalNotebook.title}
                  language={currentRevivalNotebook.language}
                  notebookContent={currentRevivalNotebook.cells
                    .map((cell) => cell.source)
                    .filter((source) => source.trim().length > 0)
                    .join('\n\n')}
                />
              ) : (
                <p>
                  This notebook does not contain any code cells yet.
                  Add some code in My Notebooks to start your revival.
                </p>
              )}
            </div>
          )}
        </>
      )}
    </div>
  </div>
)}


        </div>

        <footer className="footer">
          <span>© 2026 CodeVault</span>
          <span>
            Built to keep your coding skills alive. <b>❄</b>
          </span>
        </footer>
      </main>
    </div>
  )
}

export default App