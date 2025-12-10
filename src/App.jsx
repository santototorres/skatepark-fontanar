import { Routes, Route, Navigate } from 'react-router-dom'
import { useState, useEffect, createContext } from 'react'

// Pages
import Login from './pages/Login'
import Register from './pages/Register'
import Reserva from './pages/Reserva'
import Scanner from './pages/Scanner'
import Admin from './pages/Admin'

// Create auth context
export const AuthContext = createContext(null)

function App() {
    const [user, setUser] = useState(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        // Check for stored user on mount
        const storedUser = localStorage.getItem('skatepark_user')
        const storedToken = localStorage.getItem('skatepark_token')
        if (storedUser && storedToken) {
            setUser(JSON.parse(storedUser))
        }
        setLoading(false)
    }, [])

    const login = (userData, token) => {
        localStorage.setItem('skatepark_user', JSON.stringify(userData))
        localStorage.setItem('skatepark_token', token)
        setUser(userData)
    }

    const logout = () => {
        localStorage.removeItem('skatepark_user')
        localStorage.removeItem('skatepark_token')
        setUser(null)
    }

    if (loading) {
        return (
            <div className="loading">
                <div className="spinner"></div>
            </div>
        )
    }

    return (
        <AuthContext.Provider value={{ user, login, logout }}>
            <Routes>
                {/* Public routes */}
                <Route path="/login" element={user ? <Navigate to="/reserva" /> : <Login />} />
                <Route path="/register" element={user ? <Navigate to="/reserva" /> : <Register />} />

                {/* Protected user route */}
                <Route path="/reserva" element={user ? <Reserva /> : <Navigate to="/login" />} />

                {/* Special access routes */}
                <Route path="/scanner" element={<Scanner />} />
                <Route path="/admin" element={<Admin />} />

                {/* Default redirect */}
                <Route path="/" element={<Navigate to={user ? "/reserva" : "/login"} />} />
                <Route path="*" element={<Navigate to="/" />} />
            </Routes>
        </AuthContext.Provider>
    )
}

export default App
