// src/WordLookup.jsx
import { useState } from 'react'

async function getJson(url) {
  const response = await fetch(url)
  if (!response.ok) throw new Error('Lookup failed')
  return response.json()
}

function WordLookup() {
  const [word, setWord] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  async function search(event) {
    event.preventDefault()
    const term = word.trim()
    if (!term) return

    setError('')
    setResult(null)

    const encoded = encodeURIComponent(term)
    const [dictionary, synonyms, antonyms] = await Promise.allSettled([
      getJson(`https://api.dictionaryapi.dev/api/v2/entries/en/${encoded}`),
      getJson(`https://api.datamuse.com/words?rel_syn=${encoded}&max=8`),
      getJson(`https://api.datamuse.com/words?rel_ant=${encoded}&max=8`),
    ])

    const definitions = dictionary.status === 'fulfilled'
      ? dictionary.value.flatMap((entry) =>
          entry.meanings.flatMap((meaning) =>
            meaning.definitions.map((item) => item.definition),
          ),
        ).slice(0, 4)
      : []

    const synonymsList = synonyms.status === 'fulfilled'
      ? synonyms.value.map((item) => item.word)
      : []
    const antonymsList = antonyms.status === 'fulfilled'
      ? antonyms.value.map((item) => item.word)
      : []

    if (!definitions.length && !synonymsList.length && !antonymsList.length) {
      setError('No results found. Try another word.')
    } else {
      setResult({ definitions, synonyms: synonymsList, antonyms: antonymsList })
    }
  }

  return (
    <section className="word-lookup">
      <h2>Word finder</h2>
      <form onSubmit={search}>
        <input value={word} onChange={(event) => setWord(event.target.value)} placeholder="Look up a word" />
        <button type="submit">Search</button>
      </form>
      {error && <p role="status">{error}</p>}
      {result && (
        <div>
          <p><strong>Definitions:</strong> {result.definitions.join('; ') || 'None found'}</p>
          <p><strong>Synonyms:</strong> {result.synonyms.join(', ') || 'None found'}</p>
          <p><strong>Antonyms:</strong> {result.antonyms.join(', ') || 'None found'}</p>
        </div>
      )}
    </section>
  )
}

export default WordLookup