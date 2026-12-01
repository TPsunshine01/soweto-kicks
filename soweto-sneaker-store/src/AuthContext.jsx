import { createContext, useContext, useState, useEffect } from 'react'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('soweto_user')
      return saved ? JSON.parse(saved) : null
    } catch { return null }
  })

  useEffect(() => {
    if (user) localStorage.setItem('soweto_user', JSON.stringify(user))
    else localStorage.removeItem('soweto_user')
  }, [user])

  // Register: role = 'customer' or 'admin'
  function register({ name, email, password, role, adminCode }) {
    if (!name || !email || !password) return { error: 'Please fill in all fields' }
    if (role === 'admin' && adminCode !== 'SOWETO-ADMIN-2026') {
      return { error: 'Wrong Admin Code! Ask the owner for the code.' }
    }
    // Check if user already exists
    const users = JSON.parse(localStorage.getItem('soweto_users') || '[]')
    if (users.find(u => u.email === email)) return { error: 'This email is already registered. Please Login.' }

    const newUser = { name, email, password, role, isAdmin: role === 'admin' }
    users.push(newUser)
    localStorage.setItem('soweto_users', JSON.stringify(users))
    setUser({ name, email, role, isAdmin: role === 'admin' })
    return { success: true }
  }

  function login({ email, password }) {
    const users = JSON.parse(localStorage.getItem('soweto_users') || '[]')
    const found = users.find(u => u.email === email && u.password === password)
    if (!found) return { error: 'Wrong email or password. Register first if you are new.' }
    setUser({ name: found.name, email: found.email, role: found.role, isAdmin: found.isAdmin })
    return { success: true }
  }

  function logout() { setUser(null) }

  return (
    <AuthContext.Provider value={{ user, register, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}