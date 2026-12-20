
import { useEffect, useState } from 'react'
import Editor from '@monaco-editor/react'
import './PracticeArena.css'

type PracticeArenaProps = {
  onWorkspaceChange: (isOpen: boolean) => void
  onBackToDashboard: () => void
}

type Problem = {
  id: number
  title: string
  difficulty: 'Easy' | 'Medium' | 'Hard'
  topic: string
  description: string
  input: string
  output: string
  explanation: string
  constraints: string[]
  hint: string
}

type SubmissionResult = {
  verdict?: string
  passed?: number
  total?: number
  compiler_message?: string
  compile_output?: string
  results?: {
    test_case: number
    passed: boolean
    status: string
    expected_output: string
    actual_output: string
    execution_time?: string | number
    time?: string | number
    memory_used?: string | number
    memory?: string | number
    message?: string
  }[]
}

const problems: Problem[] = [
  {
    id: 1,
    title: 'Sum of Two Numbers',
    difficulty: 'Easy',
    topic: 'Basic Math',
    description: 'Given two integers A and B, calculate and print their sum.',
    input: 'Two space-separated integers A and B.',
    output: 'Print a single integer representing their sum.',
    explanation: 'A = 10 and B = 20. Their sum is 10 + 20 = 30.',
    constraints: ['-1000 ≤ A ≤ 1000', '-1000 ≤ B ≤ 1000'],
    hint: 'Use the addition (+) operator to add both numbers.',
  },
  {
    id: 2,
    title: 'Find the Largest Element',
    difficulty: 'Easy',
    topic: 'Arrays',
    description: 'Given an array of N integers, find and print the largest element.',
    input: 'First line contains N. Second line contains N integers.',
    output: 'Print the largest element in the array.',
    explanation: 'For [4, 9, 2, 7], the largest element is 9.',
    constraints: ['1 ≤ N ≤ 1000', '-10000 ≤ arr[i] ≤ 10000'],
    hint: 'Assume the first element is maximum, then compare every other element.',
  },
  {
    id: 3,
    title: 'Reverse a String',
    difficulty: 'Easy',
    topic: 'Strings',
    description: 'Given a string S, reverse it and print the reversed string.',
    input: 'A single string S.',
    output: 'Print the reversed string.',
    explanation: 'For the string "hello", the reversed string is "olleh".',
    constraints: ['1 ≤ length of S ≤ 1000'],
    hint: 'You can traverse the string from its last character to its first.',
  },
  {
    id: 4,
    title: 'Check for Palindrome',
    difficulty: 'Medium',
    topic: 'Strings',
    description: 'Given a string S, determine whether it reads the same forward and backward.',
    input: 'A single string S.',
    output: 'Print YES if it is a palindrome, otherwise print NO.',
    explanation: '"madam" reads the same in both directions, so the answer is YES.',
    constraints: ['1 ≤ length of S ≤ 1000'],
    hint: 'Compare characters from both ends and move towards the centre.',
  },
  {
    id: 5,
    title: 'Two Sum',
    difficulty: 'Medium',
    topic: 'Arrays',
    description: 'Given an array of integers and a target value, find two distinct elements whose sum equals the target.',
    input: 'First line contains N and target. Second line contains N integers.',
    output: 'Print the indices of the two elements.',
    explanation: 'For [2, 7, 11, 15] and target 9, indices 0 and 1 are the answer.',
    constraints: ['2 ≤ N ≤ 10000', 'Each valid input has one solution.'],
    hint: 'Think about using a hash map to remember previously seen values.',
  },
  {
    id: 6,
    title: 'Binary Search',
    difficulty: 'Hard',
    topic: 'Searching',
    description: 'Given a sorted array and a target value, find the target index using binary search. Return -1 if it is not present.',
    input: 'First line contains N and target. Second line contains N sorted integers.',
    output: 'Print the index of the target, or -1.',
    explanation: 'For [1, 3, 5, 7, 9] and target 7, the answer is index 3.',
    constraints: ['1 ≤ N ≤ 100000', 'Array is sorted in ascending order.'],
    hint: 'Maintain low and high boundaries and repeatedly check the middle element.',
  },
]

const starterCode: Record<string, string> = {
  C: `#include <stdio.h>

int main() {
    int a, b;
    scanf("%d %d", &a, &b);

    // Write your code here

    return 0;
}`,
  'C++': `#include <iostream>
using namespace std;

int main() {
    int a, b;
    cin >> a >> b;

    // Write your code here

    return 0;
}`,
  Python: `a, b = map(int, input().split())

# Write your code here
`,
  Java: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);

        int a = sc.nextInt();
        int b = sc.nextInt();

        // Write your code here

    }
}`,
}

export default function PracticeArena({
  onWorkspaceChange,
//   onBackToDashboard,
}: PracticeArenaProps) {
  const [selectedProblem, setSelectedProblem] = useState(problems[0])
  const [workspaceOpen, setWorkspaceOpen] = useState(false)
  const [difficulty, setDifficulty] = useState('All')
  const [language, setLanguage] = useState('C++')
  const [code, setCode] = useState(starterCode['C++'])
  const [activeTab, setActiveTab] = useState('Description')
  const [showHint, setShowHint] = useState(false)
  const [customInput, setCustomInput] = useState('10 20')
  const [result, setResult] = useState('')
  const [resultType, setResultType] = useState<'info' | 'success' | 'error'>('info')
  const [submissionData, setSubmissionData] = useState<SubmissionResult | null>(null)

  const filteredProblems = problems.filter(
    (problem) => difficulty === 'All' || problem.difficulty === difficulty
  )

  const changeProblem = (problem: Problem) => {
    setSelectedProblem(problem)
    onWorkspaceChange(true)
    setWorkspaceOpen(true)
    setShowHint(false)
    setActiveTab('Description')
    setResult('')
    setSubmissionData(null)

    setCustomInput(
      problem.id === 1 ? '10 20' :
      problem.id === 2 ? '4\n4 9 2 7' :
      problem.id === 3 ? 'hello' :
      problem.id === 4 ? 'madam' :
      problem.id === 5 ? '4 9\n2 7 11 15' :
      '5 7\n1 3 5 7 9'
    )

    setCode(starterCode[language])
  }

  const backToProblems = () => {
    setWorkspaceOpen(false)
    onWorkspaceChange(false)
  }

  useEffect(() => {
    return () => {
      onWorkspaceChange(false)
    }
  }, [onWorkspaceChange])

  const changeLanguage = (newLanguage: string) => {
    setLanguage(newLanguage)
    setCode(starterCode[newLanguage])
    setResult('')
    setSubmissionData(null)
  }

  const resetCode = () => {
    setCode(starterCode[language])
    setResult('')
    setSubmissionData(null)
  }

  const runCode = async () => {
    setSubmissionData(null)
    setResultType('info')
    setResult('Running your code...')

    try {
      const response = await fetch('http://127.0.0.1:8001/api/code/run', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          language,
          source_code: code,
          stdin: customInput,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Execution failed.')
      }

      const output = data.output || ''
      const errors = data.compile_output || data.stderr || ''

      setResultType(data.status === 'Accepted' ? 'success' : 'error')

      setResult(
        `Status: ${data.status}\n\nOutput:\n${output || '(No output)'}${
          errors ? `\n\nErrors:\n${errors}` : ''
        }`
      )
    } catch (error) {
      setResultType('error')
      setResult(
        error instanceof Error ? error.message : 'Something went wrong.'
      )
    }
  }

  const submitCode = async () => {
    const testCases = {
      1: [
        { input: '10 20', expected_output: '30' },
        { input: '5 7', expected_output: '12' },
        { input: '-4 9', expected_output: '5' },
      ],
      2: [
        { input: '4\n4 9 2 7', expected_output: '9' },
        { input: '5\n1 8 3 6 2', expected_output: '8' },
      ],
      3: [
        { input: 'hello', expected_output: 'olleh' },
        { input: 'code', expected_output: 'edoc' },
      ],
      4: [
        { input: 'madam', expected_output: 'YES' },
        { input: 'hello', expected_output: 'NO' },
      ],
      5: [
        { input: '4 9\n2 7 11 15', expected_output: '0 1' },
      ],
      6: [
        { input: '5 7\n1 3 5 7 9', expected_output: '3' },
        { input: '5 4\n1 3 5 7 9', expected_output: '-1' },
      ],
    }

    setSubmissionData(null)
    setResultType('info')
    setResult('Submitting your solution...')

    try {
      const response = await fetch('http://127.0.0.1:8001/api/code/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          language,
          source_code: code,
          test_cases: testCases[selectedProblem.id as keyof typeof testCases],
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Submission failed.')
      }

      setSubmissionData(data)
      setResult('')
      setResultType(data.verdict === 'Accepted' ? 'success' : 'error')
    } catch (error) {
      setSubmissionData(null)
      setResultType('error')
      setResult(
        error instanceof Error ? error.message : 'Something went wrong.'
      )
    }
  }

  const editorLanguage: Record<string, string> = {
    C: 'c',
    'C++': 'cpp',
    Python: 'python',
    Java: 'java',
  }

  return (
    <div className={`arena ${workspaceOpen ? 'arena-solving' : 'arena-selection'}`}>
      {!workspaceOpen ? (
        <>
        {/* <button
  className="back-dashboard-button"
  onClick={onBackToDashboard}
>
  ← Dashboard
</button> */}
          <div className="arena-heading">
            <div>
              <div className="arena-eyebrow">THINK · CODE · SOLVE</div>
              <h1>Practice <span>Arena.</span></h1>
              <p>Choose a challenge and put your programming skills to the test.</p>
            </div>

            <div className="arena-progress">
              <span>YOUR PROGRESS</span>
              <strong>0 <small>/ {problems.length}</small></strong>
              <small>Problems solved</small>
            </div>
          </div>

          <div className="arena-stats">
            <div><span>◉</span><strong>{problems.length}</strong><small>Total problems</small></div>
            <div><span>🟢</span><strong>3</strong><small>Easy</small></div>
            <div><span>🟡</span><strong>2</strong><small>Medium</small></div>
            <div><span>🔴</span><strong>1</strong><small>Hard</small></div>
          </div>

          <div className="selection-heading">
            <div>
              <h2>Choose your challenge</h2>
              <p>Select a problem to open your coding workspace.</p>
            </div>

            <div className="difficulty-filters">
              {['All', 'Easy', 'Medium', 'Hard'].map((item) => (
                <button
                  key={item}
                  className={difficulty === item ? 'selected' : ''}
                  onClick={() => setDifficulty(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="challenge-grid">
            {filteredProblems.map((problem) => (
              <button
                key={problem.id}
                className="challenge-card"
                onClick={() => changeProblem(problem)}
              >
                <div className="challenge-card-top">
                  <span className="challenge-number">
                    PROBLEM {String(problem.id).padStart(2, '0')}
                  </span>
                  <span className={`difficulty ${problem.difficulty.toLowerCase()}`}>
                    {problem.difficulty}
                  </span>
                </div>

                <h3>{problem.title}</h3>
                <p>{problem.description}</p>

                <div className="challenge-card-bottom">
                  <span>{problem.topic}</span>
                  <strong>Start solving →</strong>
                </div>
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="workspace-topbar">
            <button className="back-problems" onClick={backToProblems}>
              ← Back to Problems
            </button>

            <div className="workspace-problem-title">
              <span>PROBLEM {String(selectedProblem.id).padStart(2, '0')}</span>
              <strong>{selectedProblem.title}</strong>
            </div>

            <span className={`difficulty ${selectedProblem.difficulty.toLowerCase()}`}>
              {selectedProblem.difficulty}
            </span>
          </div>

          <div className="coding-workspace">
            <section className="problem-details">
              <div className="problem-topic">{selectedProblem.topic}</div>

              <div className="problem-tabs">
                {['Description', 'Hints'].map((tab) => (
                  <button
                    key={tab}
                    className={activeTab === tab ? 'active' : ''}
                    onClick={() => setActiveTab(tab)}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              {activeTab === 'Description' ? (
                <div className="problem-description">
                  <h3>Problem Statement</h3>
                  <p>{selectedProblem.description}</p>

                  <h3>Input Format</h3>
                  <p>{selectedProblem.input}</p>

                  <h3>Output Format</h3>
                  <p>{selectedProblem.output}</p>

                  <h3>Example</h3>
                  <div className="example-box">
                    <strong>Input</strong>
                    <pre>{customInput}</pre>

                    <strong>Expected Output</strong>
                    <pre>
                      {selectedProblem.id === 1 ? '30' :
                       selectedProblem.id === 2 ? '9' :
                       selectedProblem.id === 3 ? 'olleh' :
                       selectedProblem.id === 4 ? 'YES' :
                       selectedProblem.id === 5 ? '0 1' : '3'}
                    </pre>

                    <p>{selectedProblem.explanation}</p>
                  </div>

                  <h3>Constraints</h3>
                  <ul>
                    {selectedProblem.constraints.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>

                  <button
                    className="hint-button"
                    onClick={() => setShowHint(!showHint)}
                  >
                    ✧ {showHint ? 'Hide hint' : 'Show hint'}
                  </button>

                  {showHint && (
                    <div className="hint-box">{selectedProblem.hint}</div>
                  )}
                </div>
              ) : (
                <div className="hint-box full-hint">
                  <strong>Need a little help?</strong>
                  <p>{selectedProblem.hint}</p>
                  <p>Try to solve the problem yourself before checking the hint.</p>
                </div>
              )}
            </section>

            <section className="coding-panel">
              <div className="editor-toolbar">
                <div className="editor-language">
                  <span>CODE EDITOR</span>
                  <select
                    value={language}
                    onChange={(e) => changeLanguage(e.target.value)}
                  >
                    {Object.keys(starterCode).map((item) => (
                      <option key={item} value={item}>{item}</option>
                    ))}
                  </select>
                </div>

                <button onClick={resetCode}>↻ Reset</button>
              </div>

              <div className="editor-container">
                <Editor
                  height="58vh"
                  language={editorLanguage[language]}
                  theme="vs-dark"
                  value={code}
                  onChange={(value) => setCode(value || '')}
                  options={{
                    fontSize: 15,
                    minimap: { enabled: false },
                    automaticLayout: true,
                    scrollBeyondLastLine: false,
                    wordWrap: 'on',
                    padding: { top: 16 },
                    lineNumbers: 'on',
                    tabSize: 4,
                  }}
                />
              </div>

              <div className="custom-test">
                <div className="test-heading">
                  <strong>Custom Input</strong>
                  <span>Test your own input</span>
                </div>

                <textarea
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  placeholder="Enter your test input..."
                  rows={3}
                />
              </div>

              <div className="editor-actions">
                <button className="run-button" onClick={runCode}>
                  ▶ Run Code
                </button>
                <button className="submit-button" onClick={submitCode}>
                  ✓ Submit
                </button>
              </div>

              {submissionData && (
                <div className="gfg-result">
                  <div className="gfg-result-heading">
                    <div>
                      <span className="gfg-eyebrow">CODEVAULT · SUBMISSION REPORT</span>
                      <h2>Result</h2>
                    </div>

                    <span className={`gfg-verdict ${
                      submissionData.verdict === 'Accepted' ? 'accepted' : 'rejected'
                    }`}>
                      {submissionData.verdict === 'Accepted'
                        ? '✓ Accepted'
                        : `✕ ${submissionData.verdict || 'Not Accepted'}`}
                    </span>
                  </div>

                  <div className="gfg-summary">
                    <strong>
                      {submissionData.verdict === 'Accepted'
                        ? 'All test cases passed!'
                        : 'Submission completed'}
                    </strong>

                    <span>
                      {submissionData.passed ?? 0}/
                      {submissionData.total ?? submissionData.results?.length ?? 0}
                      {' '}test cases passed
                    </span>
                  </div>

                  <div className="gfg-compiler">
                    <strong>Compiler Message</strong>
                    <p>
                      {submissionData.compiler_message ||
                        submissionData.compile_output ||
                        'Check the test case results below.'}
                    </p>
                  </div>

                  <div className="gfg-table-wrapper">
                    <table className="gfg-table">
                      <thead>
                        <tr>
                          <th>Testcase</th>
                          <th>Status</th>
                          <th>Execution Time</th>
                          <th>Memory Used</th>
                          <th>Message</th>
                        </tr>
                      </thead>

                      <tbody>
                        {submissionData.results?.map((item) => (
                          <tr key={item.test_case}>
                            <td><strong>{item.test_case}</strong></td>

                            <td>
                              <span className={`gfg-test-status ${
                                item.passed ? 'passed' : 'failed'
                              }`}>
                                {item.passed ? '✓ Passed' : '✕ Failed'}
                              </span>
                            </td>

                            <td>{item.execution_time ?? item.time ?? '—'}</td>

                            <td>{item.memory_used ?? item.memory ?? '—'}</td>

                            <td>{item.message || item.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              
{result && (
  <div className={`run-result-panel ${resultType}`}>
    <div className="run-result-header">
      <div>
        <span className="run-eyebrow">CODEVAULT · CODE EXECUTION</span>
        <h3>
          {resultType === 'info'
            ? '⏳ Executing Code'
            : resultType === 'success'
            ? '✓ Execution Successful'
            : '✕ Execution Failed'}
        </h3>
      </div>

      <span className={`run-status ${resultType}`}>
        {resultType === 'info'
          ? 'RUNNING'
          : resultType === 'success'
          ? 'SUCCESS'
          : 'ERROR'}
      </span>
    </div>

    <div className="run-output-section">
      <div className="run-output-title">
        <span>TERMINAL OUTPUT</span>
        <span>STDOUT / STDERR</span>
      </div>

      <pre className="run-terminal">{result}</pre>
    </div>
  </div>
)}

            </section>
          </div>
        </>
      )}
    </div>
  )
}
