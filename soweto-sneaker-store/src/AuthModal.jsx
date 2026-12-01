import { useState } from 'react'
import { useAuth } from './AuthContext'

function AuthModal({ onClose }) {
  const { register, login } = useAuth()
  const [mode, setMode] = useState('register') // 'register' or 'login'
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('customer') // customer or admin
  const [adminCode, setAdminCode] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const inputStyle = { width: '100%', padding: 12, borderRadius: 10, border: '1px solid #ddd', boxSizing: 'border-box' }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSuccess('')
    let result
    if (mode === 'register') {
      result = register({ name, email, password, role, adminCode })
    } else {
      result = login({ email, password })
    }
    if (result.error) setError(result.error)
    else {
      setSuccess(mode === 'register' ? `Registered as ${role}! Welcome ${name} 🎉` : `Welcome back!`)
      setTimeout(() => onClose(), 800)
    }
  }

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: 16 }}>
      <div style={{ background: 'white', borderRadius: 16, padding: 20, width: '100%', maxWidth: 380, position: 'relative' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 10, right: 12, border: 'none', background: 'none', fontSize: 20, cursor: 'pointer' }}>✖️</button>
        <h2 style={{ margin: '0 0 4px', textAlign: 'center' }}>👟 Soweto Kicks</h2>
        <p style={{ textAlign: 'center', color: '#666', margin: '0 0 16px', fontSize: 13 }}>{mode === 'register' ? 'Create your account' : 'Login to your account'}</p>

        <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
          <button onClick={() => setMode('register')} style={{ flex: 1, padding: 10, borderRadius: 10, border: 'none', background: mode === 'register' ? '#111' : '#eee', color: mode === 'register' ? 'white' : '#111', fontWeight: 700, cursor: 'pointer' }}>Register</button>
          <button onClick={() => setMode('login')} style={{ flex: 1, padding: 10, borderRadius: 10, border: 'none', background: mode === 'login' ? '#111' : '#eee', color: mode === 'login' ? 'white' : '#111', fontWeight: 700, cursor: 'pointer' }}>Login</button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {mode === 'register' && <input style={inputStyle} placeholder="Full Name" value={name} onChange={e => setName(e.target.value)} />}
          <input style={inputStyle} placeholder="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} />
          <input style={inputStyle} placeholder="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} />

          {mode === 'register' && (
            <>
              <div style={{ fontSize: 13, fontWeight: 700 }}>I am a:</div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" onClick={() => setRole('customer')} style={{ flex: 1, padding: 12, borderRadius: 10, border: role === 'customer' ? '2px solid #111' : '1px solid #ddd', background: role === 'customer' ? '#e6f7ff' : 'white', cursor: 'pointer', fontWeight: 700 }}>🛍️ Customer</button>
                <button type="button" onClick={() => setRole('admin')} style={{ flex: 1, padding: 12, borderRadius: 10, border: role === 'admin' ? '2px solid #111' : '1px solid #ddd', background: role === 'admin' ? '#fff3cd' : 'white', cursor: 'pointer', fontWeight: 700 }}>👑 Admin</button>
              </div>
              {role === 'admin' && (
                <input style={{ ...inputStyle, borderColor: '#f0ad4e', background: '#fff8e1' }} placeholder="Enter Admin Code" type="password" value={adminCode} onChange={e => setAdminCode(e.target.value)} />
              )}
            </>
          )}

          {error && <p style={{ color: 'red', fontSize: 13, margin: 0 }}>{error}</p>}
          {success && <p style={{ color: 'green', fontSize: 13, margin: 0 }}>{success}</p>}

          <button type="submit" style={{ padding: 12, borderRadius: 10, border: 'none', background: '#111', color: 'white', fontWeight: 700, cursor: 'pointer' }}>
            {mode === 'register' ? `Register as ${role === 'admin' ? 'Admin 👑' : 'Customer 🛍️'}` : 'Login'}
          </button>
        </form>

        {mode === 'register' && role === 'admin' && <p style={{ fontSize: 11, color: '#888', textAlign: 'center', margin: '8px 0 0' }}>Test Admin Code: SOWETO-ADMIN-2026</p>}
      </div>
    </div>
  )
}

export default AuthModal