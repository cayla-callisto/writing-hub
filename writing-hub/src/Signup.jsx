import { useState } from 'react'
import { createUserWithEmailAndPassword } from 'firebase/auth'
import { Link, useNavigate } from 'react-router-dom'
import { auth } from './firebase'
import './Auth.css'

function Signup() {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const navigate = useNavigate()

    async function handleSubmit(event) {
        event.preventDefault()
        setError('')

        try {
            await createUserWithEmailAndPassword(auth, email, password)
            navigate('/')
        } catch (e) {
            console.error('Error signing up:', e)
            setError(e.message)
        }
    }

    return (
        <main className='auth-page'>
            <h1>Sign up</h1>
            <form className='auth-form' onSubmit={handleSubmit}>
                <label htmlFor='signup-email'>Email:</label>
                <input
                    id='signup-email'
                    type='email'
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                />

                <label htmlFor='signup-password'>Password:</label>
                <input
                    id='signup-password'
                    type='password'
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                />

                {error && <p className='auth-error'>{error}</p>}
                <button type='submit'>Sign up</button>
            </form>
            <p>Already have an account? Log in <Link to="login">here</Link>.</p>
        </main>
    )
}

export default Signup