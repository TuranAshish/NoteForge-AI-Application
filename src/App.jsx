import { useEffect, useMemo, useRef, useState } from 'react'
import { generateStudySet, isPuterReady, isSignedIn, signInToPuter } from './ai.js'

const STORAGE_KEY = 'noteforge-study-sets-v2'

const sampleText = `Photosynthesis is the process by which green plants, algae, and some bacteria convert light energy into chemical energy. In plants, it mainly occurs in chloroplasts. Chlorophyll absorbs light, especially red and blue wavelengths. The overall process has two major stages: light-dependent reactions and the Calvin cycle. During the light-dependent reactions, water molecules are split, oxygen is released, and ATP and NADPH are produced. The Calvin cycle takes place in the stroma and uses carbon dioxide, ATP, and NADPH to produce carbohydrate molecules. Factors affecting the rate of photosynthesis include light intensity, carbon dioxide concentration, temperature, water availability, and chlorophyll content.`

function Icon({ name, size = 20 }) {
  const paths = {
    spark: <><path d="m12 3 1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3Z"/><path d="m5 15 .8 2.2L8 18l-2.2.8L5 21l-.8-2.2L2 18l2.2-.8L5 15Z"/></>,
    book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v16H6.5A2.5 2.5 0 0 0 4 21.5v-16Z"/><path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H13v16h4.5a2.5 2.5 0 0 1 2.5 2.5v-16Z"/></>,
    upload: <><path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M20 15v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-4"/></>,
    history: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/></>,
    file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h6"/></>,
    cards: <><rect x="3" y="5" width="15" height="14" rx="2"/><path d="m7 5 1-2h13v14l-3 1"/><path d="M7 10h7M7 14h5"/></>,
    quiz: <><circle cx="12" cy="12" r="9"/><path d="M9.6 9a2.5 2.5 0 0 1 4.8 1c0 2-2.4 2.1-2.4 4"/><path d="M12 18h.01"/></>,
    download: <><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></>,
    copy: <><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    close: <><path d="m6 6 12 12M18 6 6 18"/></>,
    menu: <><path d="M4 7h16M4 12h16M4 17h16"/></>,
    trash: <><path d="M3 6h18"/><path d="M8 6V4h8v2M19 6l-1 15H6L5 6"/><path d="M10 11v6M14 11v6"/></>,
    arrow: <><path d="m9 18 6-6-6-6"/></>,
    sun: <><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.66 6.34l1.41-1.41"/></>,
    moon: <path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z"/>
  }
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
}

function loadHistory() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [] } catch { return [] }
}

function App() {
  const [sourceText, setSourceText] = useState('')
  const [subject, setSubject] = useState('')
  const [level, setLevel] = useState('College')
  const [outputSize, setOutputSize] = useState('standard')
  const [studySet, setStudySet] = useState(null)
  const [activeTab, setActiveTab] = useState('summary')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [aiReady, setAiReady] = useState(false)
  const [signedIn, setSignedIn] = useState(false)
  const [history, setHistory] = useState(loadHistory)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [dark, setDark] = useState(() => localStorage.getItem('noteforge-theme') !== 'light')
  const [copied, setCopied] = useState(false)
  const fileRef = useRef(null)

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    localStorage.setItem('noteforge-theme', dark ? 'dark' : 'light')
  }, [dark])

  useEffect(() => {
    const updateStatus = () => {
      setAiReady(isPuterReady())
      setSignedIn(isSignedIn())
    }
    updateStatus()
    const timer = window.setInterval(updateStatus, 500)
    return () => window.clearInterval(timer)
  }, [])

  const wordCount = useMemo(() => sourceText.trim() ? sourceText.trim().split(/\s+/).length : 0, [sourceText])
  const charCount = sourceText.length

  async function connectAI() {
    setError('')
    try {
      await signInToPuter()
      setSignedIn(true)
    } catch (err) {
      setError(err?.msg || err?.message || 'Sign-in was cancelled.')
    }
  }

  async function generate() {
    setError('')
    if (sourceText.trim().length < 120) {
      setError('Add at least 120 characters of study material.')
      return
    }
    if (sourceText.length > 50000) {
      setError('Keep the study material under 50,000 characters.')
      return
    }

    setLoading(true)
    try {
      const data = await generateStudySet({ sourceText, subject, level, outputSize })
      setSignedIn(true)
      const result = { ...data.studySet, createdAt: new Date().toISOString(), model: data.model }
      setStudySet(result)
      setActiveTab('summary')
      const nextHistory = [result, ...history].slice(0, 8)
      setHistory(nextHistory)
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextHistory))
      requestAnimationFrame(() => document.querySelector('#results')?.scrollIntoView({ behavior: 'smooth' }))
    } catch (err) {
      setError(err?.msg || err?.message || 'Generation failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  function handleFile(event) {
    const file = event.target.files?.[0]
    if (!file) return
    const allowed = ['text/plain', 'text/markdown', 'text/vtt', 'application/x-subrip']
    const extOk = /\.(txt|md|srt|vtt)$/i.test(file.name)
    if (!allowed.includes(file.type) && !extOk) {
      setError('Use a TXT, MD, SRT, or VTT file. Paste other document text into the editor.')
      return
    }
    if (file.size > 2_000_000) {
      setError('The file is too large. Keep it under 2 MB.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      setSourceText(String(reader.result || '').replace(/^WEBVTT.*$/m, '').replace(/^\d+\s*$/gm, '').replace(/\d{2}:\d{2}:\d{2}[,.]\d{3}\s+-->.*$/gm, ''))
      setError('')
    }
    reader.onerror = () => setError('Could not read that file.')
    reader.readAsText(file)
  }

  function studySetAsMarkdown() {
    if (!studySet) return ''
    const notes = studySet.revisionNotes.map(section => {
      const terms = (section.keyTerms || []).map(t => `- **${t.term}:** ${t.definition}`).join('\n')
      return `## ${section.heading}\n${section.points.map(p => `- ${p}`).join('\n')}\n${terms ? `\n### Key terms\n${terms}` : ''}`
    }).join('\n\n')
    const cards = studySet.flashcards.map((c, i) => `${i + 1}. **${c.front}**\n   ${c.back}`).join('\n')
    const quiz = studySet.quiz.map((q, i) => `${i + 1}. ${q.question}\n${q.options.map((o, j) => `   ${String.fromCharCode(65 + j)}. ${o}`).join('\n')}\n   **Answer:** ${String.fromCharCode(65 + q.correctIndex)} — ${q.explanation}`).join('\n\n')
    return `# ${studySet.title}\n\n${studySet.overview}\n\n## Summary\n${studySet.summary.map(p => `- ${p}`).join('\n')}\n\n# Revision Notes\n${notes}\n\n# Flashcards\n${cards}\n\n# Quiz\n${quiz}\n`
  }

  async function copyAll() {
    await navigator.clipboard.writeText(studySetAsMarkdown())
    setCopied(true)
    setTimeout(() => setCopied(false), 1600)
  }

  function downloadMarkdown() {
    const blob = new Blob([studySetAsMarkdown()], { type: 'text/markdown' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `${(studySet.title || 'study-notes').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`
    link.click()
    URL.revokeObjectURL(link.href)
  }

  function deleteHistory(index) {
    const next = history.filter((_, i) => i !== index)
    setHistory(next)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="NoteForge AI home">
          <span className="brand-mark"><Icon name="book" size={21}/><i><Icon name="spark" size={12}/></i></span>
          <span>NoteForge <b>AI</b></span>
        </a>
        <nav className="top-actions">
          <button className="icon-btn" onClick={() => setDark(!dark)} aria-label="Toggle theme"><Icon name={dark ? 'sun' : 'moon'} /></button>
          <button className="ghost-btn" onClick={() => setHistoryOpen(true)}><Icon name="history"/> History <span>{history.length}</span></button>
        </nav>
      </header>

      <main id="top">
        <section className="hero">
          <div className="eyebrow"><Icon name="spark" size={15}/> Study smarter with OpenAI</div>
          <h1>Turn any lecture into<br/><span>study-ready knowledge.</span></h1>
          <p>Transform transcripts and long-form text into focused summaries, revision notes, flashcards, and interactive quizzes.</p>
          <div className="privacy-row">
            <span className={`status-dot ${aiReady ? 'online' : ''}`}></span>
            {aiReady ? (signedIn ? 'OpenAI is connected' : 'OpenAI is ready — sign in on first use') : 'Loading the AI service…'}
            {aiReady && !signedIn && <button onClick={connectAI}>Connect now</button>}
          </div>
        </section>

        <section className="workspace">
          <div className="editor-card">
            <div className="card-heading">
              <div><span className="step">1</span><div><h2>Add your material</h2><p>Paste notes or upload a transcript.</p></div></div>
              <button className="text-button" onClick={() => setSourceText(sampleText)}>Use example</button>
            </div>

            <div className="input-toolbar">
              <label className="upload-btn">
                <Icon name="upload" size={17}/> Upload file
                <input ref={fileRef} type="file" accept=".txt,.md,.srt,.vtt,text/plain,text/markdown" onChange={handleFile}/>
              </label>
              <span>TXT, MD, SRT or VTT</span>
              {sourceText && <button className="clear-button" onClick={() => setSourceText('')}>Clear</button>}
            </div>

            <textarea
              value={sourceText}
              onChange={(e) => setSourceText(e.target.value.slice(0, 50000))}
              placeholder="Paste a lecture transcript, textbook passage, class notes, or article here…"
              aria-label="Study material"
            />
            <div className="counter"><span>{wordCount.toLocaleString()} words</span><span>{charCount.toLocaleString()} / 50,000 characters</span></div>
          </div>

          <aside className="settings-card">
            <div className="card-heading compact"><div><span className="step">2</span><div><h2>Shape the output</h2><p>Adjust it for your needs.</p></div></div></div>
            <label>Subject <span>optional</span>
              <input value={subject} onChange={e => setSubject(e.target.value)} placeholder="e.g. Biology" maxLength={60}/>
            </label>
            <label>Learning level
              <select value={level} onChange={e => setLevel(e.target.value)}>
                <option>Middle school</option><option>High school</option><option>College</option><option>Professional</option>
              </select>
            </label>
            <fieldset>
              <legend>Output depth</legend>
              <div className="segmented">
                {['compact', 'standard', 'detailed'].map(item => <button type="button" key={item} className={outputSize === item ? 'active' : ''} onClick={() => setOutputSize(item)}>{item}</button>)}
              </div>
            </fieldset>
            <div className="output-list">
              <span><Icon name="file" size={17}/> Summary & notes</span>
              <span><Icon name="cards" size={17}/> Flashcards</span>
              <span><Icon name="quiz" size={17}/> Interactive quiz</span>
            </div>
            <button className="generate-btn" onClick={generate} disabled={loading || sourceText.trim().length < 120}>
              {loading ? <><span className="spinner"></span>Building your study set…</> : <><Icon name="spark"/>Generate study set<Icon name="arrow" size={17}/></>}
            </button>
            <p className="local-note">No developer API key needed. The first use opens a Puter sign-in, and AI usage belongs to the signed-in user.</p>
          </aside>
        </section>

        {error && <div className="error-banner"><Icon name="close" size={17}/><span>{error}</span><button onClick={() => setError('')}>Dismiss</button></div>}

        {studySet && <Results studySet={studySet} activeTab={activeTab} setActiveTab={setActiveTab} copyAll={copyAll} copied={copied} downloadMarkdown={downloadMarkdown}/>} 
      </main>

      <footer><span>NoteForge AI</span><p>Powered by OpenAI models through Puter.js.</p></footer>

      {historyOpen && <div className="modal-backdrop" onMouseDown={() => setHistoryOpen(false)}>
        <aside className="history-panel" onMouseDown={e => e.stopPropagation()}>
          <div className="history-header"><div><h2>Recent study sets</h2><p>Saved only in this browser.</p></div><button className="icon-btn" onClick={() => setHistoryOpen(false)}><Icon name="close"/></button></div>
          <div className="history-list">
            {!history.length && <div className="empty-state"><Icon name="history" size={34}/><h3>No study sets yet</h3><p>Your generated materials will appear here.</p></div>}
            {history.map((item, index) => <div className="history-item" key={`${item.createdAt}-${index}`}>
              <button className="history-open" onClick={() => { setStudySet(item); setHistoryOpen(false); setActiveTab('summary'); setTimeout(() => document.querySelector('#results')?.scrollIntoView({ behavior: 'smooth' }), 100) }}>
                <span className="history-icon"><Icon name="file"/></span><span><b>{item.title || 'Untitled study set'}</b><small>{new Date(item.createdAt).toLocaleString()} · {item.flashcards?.length || 0} cards</small></span>
              </button>
              <button className="delete-button" onClick={() => deleteHistory(index)} aria-label="Delete"><Icon name="trash" size={17}/></button>
            </div>)}
          </div>
        </aside>
      </div>}
    </div>
  )
}

function Results({ studySet, activeTab, setActiveTab, copyAll, copied, downloadMarkdown }) {
  const tabs = [
    ['summary', 'Summary', 'file'], ['notes', 'Revision notes', 'book'], ['flashcards', 'Flashcards', 'cards'], ['quiz', 'Quiz', 'quiz']
  ]
  return <section id="results" className="results-section">
    <div className="results-title-row">
      <div><div className="eyebrow"><Icon name="check" size={15}/> Study set ready</div><h2>{studySet.title}</h2><p>{studySet.overview}</p></div>
      <div className="export-actions"><button className="ghost-btn" onClick={copyAll}><Icon name={copied ? 'check' : 'copy'} size={17}/>{copied ? 'Copied' : 'Copy all'}</button><button className="ghost-btn" onClick={downloadMarkdown}><Icon name="download" size={17}/>Export</button></div>
    </div>
    <div className="result-tabs" role="tablist">
      {tabs.map(([id, label, icon]) => <button key={id} role="tab" aria-selected={activeTab === id} className={activeTab === id ? 'active' : ''} onClick={() => setActiveTab(id)}><Icon name={icon} size={17}/>{label}<span>{id === 'flashcards' ? studySet.flashcards.length : id === 'quiz' ? studySet.quiz.length : ''}</span></button>)}
    </div>
    <div className="result-content">
      {activeTab === 'summary' && <Summary items={studySet.summary}/>} 
      {activeTab === 'notes' && <Notes sections={studySet.revisionNotes}/>} 
      {activeTab === 'flashcards' && <Flashcards cards={studySet.flashcards}/>} 
      {activeTab === 'quiz' && <Quiz questions={studySet.quiz}/>} 
    </div>
  </section>
}

function Summary({ items }) {
  return <div className="summary-grid">
    <article className="content-card"><div className="section-kicker">Key takeaways</div><h3>Essential summary</h3><ol className="summary-list">{items.map((item, index) => <li key={index}><span>{String(index + 1).padStart(2, '0')}</span><p>{item}</p></li>)}</ol></article>
    <aside className="study-tip"><Icon name="spark"/><div><b>Active recall tip</b><p>Hide these points and explain each one aloud in your own words. Reopen them to check what you missed.</p></div></aside>
  </div>
}

function Notes({ sections }) {
  return <div className="notes-list">{sections.map((section, index) => <article className="content-card note-section" key={index}><div className="section-number">{String(index + 1).padStart(2, '0')}</div><div><h3>{section.heading}</h3><ul>{(section.points || []).map((point, i) => <li key={i}>{point}</li>)}</ul>{section.keyTerms?.length > 0 && <div className="terms"><h4>Key terms</h4>{section.keyTerms.map((term, i) => <div key={i}><b>{term.term}</b><span>{term.definition}</span></div>)}</div>}</div></article>)}</div>
}

function Flashcards({ cards }) {
  const [flipped, setFlipped] = useState({})
  return <div><p className="interaction-hint">Click a card to reveal the answer.</p><div className="flashcard-grid">{cards.map((card, index) => <button className={`flashcard ${flipped[index] ? 'flipped' : ''}`} onClick={() => setFlipped(v => ({ ...v, [index]: !v[index] }))} key={index}><span className="card-count">{index + 1}/{cards.length}</span><div className="flashcard-inner"><div className="flash-front"><small>QUESTION</small><h3>{card.front}</h3><span>Tap to reveal</span></div><div className="flash-back"><small>ANSWER</small><p>{card.back}</p><span>Tap to flip back</span></div></div></button>)}</div></div>
}

function Quiz({ questions }) {
  const [answers, setAnswers] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const score = questions.reduce((sum, q, i) => sum + (answers[i] === q.correctIndex ? 1 : 0), 0)
  function reset() { setAnswers({}); setSubmitted(false) }
  return <div className="quiz-wrap">
    {submitted && <div className="score-card"><div className="score-ring"><b>{score}</b><span>/ {questions.length}</span></div><div><h3>{score === questions.length ? 'Perfect score!' : score >= questions.length * .7 ? 'Great work!' : 'Keep revising'}</h3><p>You answered {score} of {questions.length} questions correctly.</p></div><button className="ghost-btn" onClick={reset}>Try again</button></div>}
    {questions.map((q, index) => <article className="content-card question-card" key={index}><div className="question-head"><span>Question {index + 1}</span><small>{answers[index] !== undefined ? 'Answered' : 'Select one answer'}</small></div><h3>{q.question}</h3><div className="options">{q.options.map((option, optionIndex) => {
      let state = answers[index] === optionIndex ? 'selected' : ''
      if (submitted && optionIndex === q.correctIndex) state = 'correct'
      else if (submitted && answers[index] === optionIndex) state = 'wrong'
      return <button disabled={submitted} className={state} key={optionIndex} onClick={() => setAnswers(v => ({ ...v, [index]: optionIndex }))}><span>{String.fromCharCode(65 + optionIndex)}</span>{option}{submitted && optionIndex === q.correctIndex && <Icon name="check" size={16}/>}</button>
    })}</div>{submitted && <div className="explanation"><b>Explanation</b><p>{q.explanation}</p></div>}</article>)}
    <div className="quiz-submit"><button className="generate-btn" disabled={Object.keys(answers).length !== questions.length || submitted} onClick={() => setSubmitted(true)}>{submitted ? 'Quiz submitted' : `Submit quiz (${Object.keys(answers).length}/${questions.length})`}</button></div>
  </div>
}

export default App
