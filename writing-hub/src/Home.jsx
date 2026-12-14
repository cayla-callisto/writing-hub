// im adding a bunch of space to be able to track things better
// sorry if its annoying
//-------------------------------------------------------------------------------------------


// imports
import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { onAuthStateChanged, signOut } from 'firebase/auth'
import { auth } from './firebase'
import WordLookup from './WordLookup'
import './App.css'
//-------------------------------------------------------------------------------------------


// helpers
const makeId = () => crypto.randomUUID()
const storageKey = (uid) => `writing-hub:${uid}`
//-------------------------------------------------------------------------------------------


// main
function Home() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [folders, setFolders] = useState([])
  const [documents, setDocuments] = useState([])
  const [activeFolderId, setActiveFolderId] = useState('')
  const [activeDocumentId, setActiveDocumentId] = useState('')
  const [showTrash, setShowTrash] = useState(false)
  //-------------------------------------------------------------------------------------------


  // set up auth state, load for current user
  useEffect(() => onAuthStateChanged(auth, (currentUser) => {
    setUser(currentUser)


    // load saved data from localStorage for the current user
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
  //-------------------------------------------------------------------------------------------


  // save data when something changes
  useEffect(() => {
    if (!user || loading) return
    localStorage.setItem(
      storageKey(user.uid),
      JSON.stringify({ folders, documents }),
    )
  }, [user, loading, folders, documents])
  //-------------------------------------------------------------------------------------------


  // filter documents, active folder and trash
  const visibleDocuments = documents.filter((document) =>
    showTrash
      ? Boolean(document.deletedAt)
      : document.folderId === activeFolderId && 
       !document.deletedAt && 
        folders.some(
          (folder) => folder.id === activeFolderId && !folder.deletedAt,
        ),
      )
  //-------------------------------------------------------------------------------------------


  // find active document based on id, make sure it's not deleted
  const activeDocument = documents.find(
    (document) => 
      document.id === activeDocumentId &&
      (showTrash ? Boolean(document.deletedAt) : !document.deletedAt),
  )
  //-------------------------------------------------------------------------------------------


  // add a new folder, set as active, clear current active folder
  function addFolder() {
    const name = window.prompt('Folder name')
    if (!name?.trim()) return

    const folder = { id: makeId(), name: name.trim() }
    setFolders((current) => [...current, folder])
    setActiveFolderId(folder.id)
    setShowTrash(false)
    setActiveDocumentId('')
  }
  //-------------------------------------------------------------------------------------------


  // add a new doc, set as active, clear current active doc
  function addDocument(kind) {
    if (!activeFolderId) return

    const document = {
      id: makeId(),
      folderId: activeFolderId,
      title: 'Untitled',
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
  //-------------------------------------------------------------------------------------------


  // update doc by id, merge changes into exising doc
  function updateDocument(id, changes) {
    setDocuments((current) =>
      current.map((document) =>
        document.id === id ? { ...document, ...changes } : document,
      ),
    )
  }
  //-------------------------------------------------------------------------------------------


  // rename folder by id
  function renameFolder(id) {
    const folder = folders.find((item) => item.id === id)
    if (!folder) return

    const name = window.prompt('Rename folder', folder.name)
    if (name === null || !name.trim()) return

    setFolders((current) =>
      current.map((item) =>
        item.id === id ? { ...item, name: name.trim() } : item,
      ),
    )
  }
  //-------------------------------------------------------------------------------------------


  // rename doc by id
  function renameDocument(id) {
    const document = documents.find((item) => item.id === id)
    if (!document) return

    const name = window.prompt(
      document.kind === 'short' ? 'Rename quick note' : 'Rename document',
      document.title,
    )
    if (name === null || !name.trim()) return
    updateDocument(id, { title: name.trim() })
  }
  //-------------------------------------------------------------------------------------------


  // move folder to trash by id
  function moveFolderToTrash(id) {
    setFolders((current) =>
      current.map((folder) =>
        folder.id === id ? { ...folder, deletedAt: Date.now() } : folder,
      ),
    )

    if (activeFolderId === id) {
      setActiveFolderId('')
      setActiveDocumentId('')
    }

    setShowTrash(true)
  }
  //-------------------------------------------------------------------------------------------


  // restore folder by id
  function restoreFolder(id) {
    setFolders((current) =>
      current.map((folder) =>
      folder.id === id ? { ...folder, deletedAt: null } : folder,
      ),
    )
    setActiveFolderId(id)
    setActiveDocumentId('')
    setShowTrash(false)
  }
  //-------------------------------------------------------------------------------------------


  // move doc to trash by id
  function moveToTrash(id) {
    updateDocument(id, { deletedAt: Date.now() })
    setActiveDocumentId('')
  }
  //-------------------------------------------------------------------------------------------
  

  // restore doc by id??

  //-------------------------------------------------------------------------------------------


  // permanently delete folder by id
  function permanentlyDeleteFolder(id) {
    const folder = folders.find((item) => item.id === id)
    if (!folder) return
    if (!window.confirm(`Permanently delete "${folder.name}" and all its documents?`,
    )) { return }

    setFolders((current) => current.filter((item) => item.id !== id))
    setDocuments((current) => current.filter((document) => document.folderId !== id),
    )
    if (activeFolderId === id) {
      setActiveFolderId('')
      setActiveDocumentId('')
    }
  }
  //-------------------------------------------------------------------------------------------


  // permanently delete doc by id
  function permanentlyDeleteDocument(id) {
    const document = documents.find((item) => item.id === id)
    if (!document) return

    const name = document.title || 'Untitled'
    if (!window.confirm(`Permanently delete "${name}"?`)) {
      return
    }

    setDocuments((current) => current.filter((item) => item.id !== id))
    if (activeDocumentId === id) setActiveDocumentId('')
  }
  //-------------------------------------------------------------------------------------------



  // rendering
  if (loading) return <p className="loading">Loading…</p>
  if (!user) return <Navigate to="/login" replace />
  //-------------------------------------------------------------------------------------------


  // main render
  return (
    // main container
    <div className="hub">


      {/* ---------------------------------------------------------------------------------- */}
      {/* sidebar */}
      <aside className="sidebar">
        <div className="brand">Draftroom</div>
        <button onClick={addFolder}>＋ New folder</button>

        <p className="sidebar-label">YOUR FOLDERS</p>
        {folders
          .filter((folder) => !folder.deletedAt)
          .map((folder) =>
            <div className="folder-row" key={folder.id}>
              <button
                className={folder.id === activeFolderId && !showTrash ? 'selected' : ''}
                onClick={() => {
                setActiveFolderId(folder.id)
                  setActiveDocumentId('')
                  setShowTrash(false)
              }}
              >
                {folder.name}
              </button>
              <div className="folder-actions">
                <button onClick={() => renameFolder(folder.id)}>Rename</button>
                <button onClick={() => moveFolderToTrash(folder.id)}>Trash</button>
              </div>
            </div>
        )}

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
      {/* end of sidebar */}
      {/* ---------------------------------------------------------------------------------- */}


      {/* ---------------------------------------------------------------------------------- */}
      {/* main workspace */}
      <main className="workspace">


        {/* topbar */}
        <header className="topbar">
          
          
          {/* ---------------------------------------------------------------------------------- */}
          {/* TRASH PAGE : MAIN PAGE */}
          <div>
            <p className="eyebrow">{showTrash ? 'RECOVER YOUR WORK' : 'WRITING SPACE'}</p>
            <h1>{showTrash ? 'Trash' : 'Your documents'}</h1>
          </div>
          {/*  */}
          {/* ---------------------------------------------------------------------------------- */}


          {/* MAIN PAGE BUTTONS - New Doc or Note */}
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
        {/* end of topbar */}


        {/* ---------------------------------------------------------------------------------- */}
        {/* Columns - List and Editor */}
        <div className="columns">
          
          {/* DOCUMENT LIST */}
          <nav className="document-list">
            {showTrash && folders
              .filter((folder) => folder.deletedAt)
              .map((folder) => (
                <div className="document-list-item" key={`folder-${folder.id}`}>
                  <div className="document-list-entry">
                    <strong>{folder.name}</strong>
                    <span className="document-kind">Folder</span>
                  </div>
                  <div className="document-list-actions">
                    <button onClick={() => restoreFolder(folder.id)}>Restore</button>
                    <button onClick={() => permanentlyDeleteFolder(folder.id)}>Delete Forever</button>
                  </div>
                </div>
              ))
            }

            {visibleDocuments.map((document) => (
              <div className="document-list-item" key={document.id}>
                <button
                  className={`document-list-entry ${
                    document.id === activeDocumentId ? 'selected' : ''
                  }`}
                  onClick={() => setActiveDocumentId(document.id)}
                >
                  <strong>{document.title || 'Untitled'}</strong>
                  <span className={`document-kind document-kind--${document.kind}`}>
                    {document.kind === 'short' ? 'Quick note' : 'Document'}
                  </span>
                </button>

                <div className="document-list-actions">
                  {!showTrash && (
                    <button onClick={() => renameDocument(document.id)}>Rename</button>
                  )}
                  {showTrash && (
                    <>
                      <button
                        disabled={folders.some(
                          (folder) =>
                            folder.id === document.folderId && folder.deletedAt,
                        )}
                        onClick={() => updateDocument(document.id, { deletedAt: null })}
                        title="Restore folder"
                      >
                        Restore
                      </button>
                      <button onClick={() => permanentlyDeleteDocument(document.id)}>
                        Delete Forever
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </nav>
          {/* ---------------------------------------------------------------------------------- */}


          {/* DOCUMENT EDITOR */}
          <section className="editor">
            {activeDocument ? (
              <>
              {!showTrash && (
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
                )}

                <input
                  className="document-title"
                  readOnly={showTrash}
                  style={{ fontSize: activeDocument.titleSize }}
                  value={activeDocument.title || 'Untitled'}
                  onChange={(event) =>
                    updateDocument(activeDocument.id, { title: event.target.value })
                  }
                  aria-label="Document title"
                />

                {activeDocument.kind === 'short' ? (
                  <textarea
                    className="short-note"
                    readOnly={showTrash}
                    value={activeDocument.body}
                    style={{
                      fontWeight: activeDocument.bold ? 'bold' : 'normal',
                      fontStyle: activeDocument.italic ? 'italic' : 'normal',
                    }}
                    onChange={(event) =>
                      updateDocument(activeDocument.id, { body: event.target.value })
                    }
                    placeholder="Capture a word or sentence…"
                    aria-label="Quick note"
                  />
                ) : (
                  <textarea
                    className="document-body"
                    readOnly={showTrash}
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
                <h2>{showTrash
                      ? 'Nothing selected'
                      : 'Choose a document'}
                </h2>
                <p>
                  {showTrash
                    ? "Either nothing is in the trash, or you haven't selected a document or quick note."
                    : 'Create a folder, then add a document or quick note.'}
                </p>
              </div>
            )}
          </section>
          {/* END OF DOCUMENT EDITOR */}
          {/* ---------------------------------------------------------------------------------- */}



        </div>
        {/* WORD LOOKUP */}
        <WordLookup />
      </main>
      {/* end of main workspace */}
      {/* ---------------------------------------------------------------------------------- */}
    </div>
  )
}

export default Home