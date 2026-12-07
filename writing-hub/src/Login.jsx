import { useState } from 'react'
import { signInWithEmailAndPassword } from 'firebase/auth'
import { Link, useNavigate } from 'react-router-dom'
import { auth } from './firebase'
import './Auth.css'

function Login() {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const navigate = useNavigate()

    async function handleSubmit(event) {
        event.preventDefault()
        setError('')

        try {
            await signInWithEmailAndPassword(auth, email, password)
            navigate('/')
        } catch (e) {
            console.error('Error logging in:', e)
            setError(e.message)
        }
    }

    return (
        <main className="auth-page">
            <h1>Log in</h1>
            <form className='auth-form' onSubmit={handleSubmit}>
                <label htmlFor='login-email'>Email:</label>
                <input
                    id='login-email'
                    type='email'
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                />

                <label htmlFor='login-password'>Password:</label>
                <input
                    id='login-password'
                    type='password'
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                />

                {error && <p className='auth-error'>{error}</p>}
                <button type='submit'>Log in</button>
            </form>
            <p><Link to='/signup'>New user? Sign up here</Link></p>
            {/* CHANGE SO THAT ONLY HERE IS LINKED */}
        </main>
    )
}

export default Login