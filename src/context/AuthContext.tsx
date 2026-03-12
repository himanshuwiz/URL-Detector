import React, { createContext, useContext, useState, useEffect } from 'react'

import { User } from '../types'
import { api } from '../services/api'

interface AuthContextType {
    user: User | null
    token: string | null
    login: (token: string, user: User) => void
    logout: () => void
    isLoading: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(() => {
        const stored = localStorage.getItem('user')
        return stored ? JSON.parse(stored) : null
    })
    const [token, setToken] = useState<string | null>(localStorage.getItem('token'))
    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        const loadUser = async () => {
            if (token) {
                try {
                    // Always fetch fresh user data from backend
                    // This ensures owner tier overrides and other server-side changes are reflected
                    const freshUser = await api.getMe()
                    setUser(freshUser)
                    localStorage.setItem('user', JSON.stringify(freshUser))
                } catch (err: any) {
                    // Only clear auth if it's an explicit unauthorized error, 
                    // not a temporary network failure
                    if (err.message && err.message.includes('401')) {
                        setToken(null)
                        setUser(null)
                        localStorage.removeItem('token')
                        localStorage.removeItem('user')
                    }
                }
            }
            setIsLoading(false)
        }
        loadUser()
    }, [token])

    const login = (newToken: string, newUser: User) => {
        setToken(newToken)
        setUser(newUser)
        localStorage.setItem('token', newToken)
        localStorage.setItem('user', JSON.stringify(newUser))
    }

    const logout = () => {
        setToken(null)
        setUser(null)
        localStorage.removeItem('token')
        localStorage.removeItem('user')
    }

    return (
        <AuthContext.Provider value={{ user, token, login, logout, isLoading }}>
            {children}
        </AuthContext.Provider>
    )
}

export const useAuth = () => {
    const context = useContext(AuthContext)
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider')
    }
    return context
}
