// src/Home.jsx
import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { onAuthStateChanged, signOut } from 'firebase/auth'
import { auth } from './firebase'
import WordLookup from './WordLookup'
import './App.css'

const makeId = () => crypto.randomUUID()
const storageKey = (uid) => `writing-hub:${uid}`

function Home() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [folders, setFolders] = useState([])
  const [documents, setDocuments] = useState([])
  const [activeFolderId, setActiveFolderId] = useState('')
  const [activeDocumentId, setActiveDocumentId] = useState('')
  const [showTrash, setShowTrash] = useState(false)

  useEffect(() => onAuthStateChanged(auth, (currentUser) => {
    setUser(currentUser)

    if (currentUser) {
      const saved = localStorage.getItem(storageKey(currentUser.uid))
      if (saved) {
        try {
          const data = JSON.parse(saved)
          setFolders(data.folders ?? [])
          setDocuments(data.documents ?? [])
        } catch {
          setFolders([])
          setDocuments([])
        }
      } else {
        setFolders([])
        setDocuments([])
      }
    }

    setLoading(false)
  }), [])

  useEffect(() => {
    if (!user || loading) return
    localStorage.setItem(
      storageKey(user.uid),
      JSON.stringify({ folders, documents }),
    )
  }, [user, loading, folders, documents])

  const visibleDocuments = documents.filter((document) =>
    showTrash
      ? Boolean(document.deletedAt)
      : document.folderId === activeFolderId && !document.deletedAt,
  )
  const activeDocument = documents.find(
    (document) => document.id === activeDocumentId && !document.deletedAt,
  )

  function addFolder() {
    const name = window.prompt('Folder name')
    if (!name?.trim()) return

    const folder = { id: makeId(), name: name.trim() }
    setFolders((current) => [...current, folder])
    setActiveFolderId(folder.id)
    setShowTrash(false)
    setActiveDocumentId('')
  }

  function addDocument(kind) {
    if (!activeFolderId) return

    const document = {
      id: makeId(),
      folderId: activeFolderId,
      title: '',
      body: '',
      kind,
      titleSize: '28px',
      bold: false,
      italic: false,
    }
    setDocuments((current) => [...current, document])
    setActiveDocumentId(document.id)
    setShowTrash(false)
  }

  function updateDocument(id, changes) {
    setDocuments((current) =>
      current.map((document) =>
        document.id === id ? { ...document, ...changes } : document,
      ),
    )
  }

  function moveToTrash(id) {
    updateDocument(id, { deletedAt: Date.now() })
    setActiveDocumentId('')
  }

  if (loading) return <p className="loading">Loading…</p>
  if (!user) return <Navigate to="/login" replace />

  return (
    <div className="hub">
      <aside className="sidebar">
        <div className="brand">Draftroom</div>
        <button onClick={addFolder}>＋ New folder</button>

        <p className="sidebar-label">YOUR FOLDERS</p>
        {folders.map((folder) => (
          <button
            className={folder.id === activeFolderId && !showTrash ? 'selected' : ''}
            key={folder.id}
            onClick={() => {
              setActiveFolderId(folder.id)
              setActiveDocumentId('')
              setShowTrash(false)
            }}
          >
            {folder.name}
          </button>
        ))}

        <button
          className={showTrash ? 'selected' : ''}
          onClick={() => {
            setShowTrash(true)
            setActiveDocumentId('')
          }}
        >
          Trash
        </button>
        <button className="sign-out" onClick={() => signOut(auth)}>Sign out</button>
      </aside>

      <main className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">{showTrash ? 'RECOVER YOUR WORK' : 'WRITING SPACE'}</p>
            <h1>{showTrash ? 'Trash' : 'Your documents'}</h1>
          </div>
          {!showTrash && (
            <div className="toolbar">
              <button disabled={!activeFolderId} onClick={() => addDocument('long')}>
                New document
              </button>
              <button disabled={!activeFolderId} onClick={() => addDocument('short')}>
                Quick note
              </button>
            </div>
          )}
        </header>

        <div className="columns">
          <nav className="document-list">
            {visibleDocuments.map((document) => (
              <button
                className={document.id === activeDocumentId ? 'selected' : ''}
                key={document.id}
                onClick={() => setActiveDocumentId(document.id)}>

                <strong>{document.title || 'Untitled'}</strong>
                <span className={`document-kind document-kind--${activeDocument.kind}`}>
                  {activeDocument.kind === 'short' ? 'Quick note' : 'Document'}
                </span>
                {showTrash && (
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(event) => {
                      event.stopPropagation()
                      updateDocument(document.id, { deletedAt: null })
                    }}
                  >
                    Restore
                  </span>
                )}
              </button>
            ))}
          </nav>

          <section className="editor">
            {activeDocument && !showTrash ? (
              <>
                <div className="style-controls">
                  <label>
                    Title size
                    <select
                      value={activeDocument.titleSize}
                      onChange={(event) =>
                        updateDocument(activeDocument.id, { titleSize: event.target.value })
                      }
                    >
                      <option value="24px">Small</option>
                      <option value="32px">Medium</option>
                      <option value="42px">Large</option>
                    </select>
                  </label>
                  <button
                    className={activeDocument.bold ? 'active' : ''}
                    onClick={() => updateDocument(activeDocument.id, { bold: !activeDocument.bold })}
                  >
                    Bold
                  </button>
                  <button
                    className={activeDocument.italic ? 'active' : ''}
                    onClick={() => updateDocument(activeDocument.id, { italic: !activeDocument.italic })}
                  >
                    Italic
                  </button>
                  <button className="delete-button" onClick={() => moveToTrash(activeDocument.id)}>
                    Delete
                  </button>
                </div>

                <input
                  className="document-title"
                  style={{ fontSize: activeDocument.titleSize }}
                  value={activeDocument.title}
                  onChange={(event) =>
                    updateDocument(activeDocument.id, { title: event.target.value })
                  }
                  aria-label="Document title"
                />

                {activeDocument.kind === 'short' ? (
                  <input
                    className="short-note"
                    value={activeDocument.body}
                    onChange={(event) =>
                      updateDocument(activeDocument.id, { body: event.target.value })
                    }
                    placeholder="Capture a word or sentence…"
                    aria-label="Quick note"
                  />
                ) : (
                  <textarea
                    className="document-body"
                    value={activeDocument.body}
                    style={{
                      fontWeight: activeDocument.bold ? 'bold' : 'normal',
                      fontStyle: activeDocument.italic ? 'italic' : 'normal',
                    }}
                    onChange={(event) =>
                      updateDocument(activeDocument.id, { body: event.target.value })
                    }
                    placeholder="Start writing…"
                    aria-label="Document text"
                  />
                )}
              </>
            ) : (
              <div className="empty-state">
                <h2>{showTrash ? 'Nothing in the trash' : 'Choose a document'}</h2>
                <p>Create a folder, then add a document or quick note.</p>
              </div>
            )}
          </section>
        </div>

        <WordLookup />
      </main>
    </div>
  )
}

export default Home