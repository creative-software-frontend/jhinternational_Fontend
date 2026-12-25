"use client"

import React, { createContext, useContext, useState, useEffect } from "react"
import { STORAGE_KEYS } from "@/lib/storageKeys"

const LEGACY_AUTH_USER_KEY = "tech_core_user"
const LEGACY_AUTH_TOKEN_KEY = "tech_core_token"

export type User = {
  id: string
  name: string
  identifier: string // mobile or email
  role?: string
}

type AuthModalMode = "login" | "register"

type LoginOptions = {
  keepModalOpen?: boolean
}

type AuthContextType = {
  user: User | null
  isLoading: boolean
  isLoginModalOpen: boolean
  modalMode: AuthModalMode
  openLoginModal: (mode?: AuthModalMode) => void
  closeLoginModal: () => void
  login: (userData: User, token: string, options?: LoginOptions) => void
  logout: () => void
  updateUser: (userData: Partial<User>) => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

/**
 * Reads the persisted user from the current storage key. If only the legacy
 * `tech_core_*` keys exist, they are migrated to the namespaced keys once and
 * removed so the app has a single source of truth.
 */
function readStoredUser(): User | null {
  const storedUser = localStorage.getItem(STORAGE_KEYS.AUTH_USER)
  if (storedUser) return JSON.parse(storedUser) as User

  const legacyUser = localStorage.getItem(LEGACY_AUTH_USER_KEY)
  if (!legacyUser) return null

  const legacyToken = localStorage.getItem(LEGACY_AUTH_TOKEN_KEY)
  localStorage.setItem(STORAGE_KEYS.AUTH_USER, legacyUser)
  if (legacyToken) {
    localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, legacyToken)
  }
  localStorage.removeItem(LEGACY_AUTH_USER_KEY)
  localStorage.removeItem(LEGACY_AUTH_TOKEN_KEY)

  return JSON.parse(legacyUser) as User
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)

  // মডালের স্টেট ও মোড (login / register) কন্ট্রোল করার জন্য
  const [isLoginModalOpen, setIsLoginModalOpen] = useState<boolean>(false)
  const [modalMode, setModalMode] = useState<AuthModalMode>("login")

  useEffect(() => {
    const checkAuthUser = () => {
      try {
        const storedUser = readStoredUser()
        if (storedUser) {
          setUser(storedUser)
        }
      } catch (error) {
        console.error("Failed to parse user from localStorage", error)
      } finally {
        setIsLoading(false)
      }
    }

    checkAuthUser()
  }, [])

  // মডাল ওপেন করার সময় মোড সেট করে দেওয়া (ডিফল্ট "login")
  const openLoginModal = (mode: AuthModalMode = "login") => {
    setModalMode(mode)
    setIsLoginModalOpen(true)
  }

  const closeLoginModal = () => setIsLoginModalOpen(false)

  const login = (userData: User, token: string, options?: LoginOptions) => {
    setUser(userData)
    localStorage.setItem(STORAGE_KEYS.AUTH_USER, JSON.stringify(userData))
    localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, token)
    localStorage.removeItem(LEGACY_AUTH_USER_KEY)
    localStorage.removeItem(LEGACY_AUTH_TOKEN_KEY)
    if (!options?.keepModalOpen) {
      closeLoginModal() // সফলভাবে লগইন হলে মডাল বন্ধ হয়ে যাবে
    }
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem(STORAGE_KEYS.AUTH_USER)
    localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN)
    localStorage.removeItem(LEGACY_AUTH_USER_KEY)
    localStorage.removeItem(LEGACY_AUTH_TOKEN_KEY)
  }

  const updateUser = (userData: Partial<User>) => {
    setUser((prev) => {
      if (!prev) return null
      const updated = { ...prev, ...userData }
      localStorage.setItem(STORAGE_KEYS.AUTH_USER, JSON.stringify(updated))
      return updated
    })
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isLoginModalOpen,
        modalMode,
        openLoginModal,
        closeLoginModal,
        login,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
