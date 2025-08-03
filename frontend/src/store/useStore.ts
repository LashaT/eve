import { create } from 'zustand'

interface User {
  id: number
  username: string
  email: string
  is_active: boolean
}

interface Companion {
  id: number
  name: string
  personality_type: string
  personality_traits: object
  avatar_style: string
  created_at: string
  updated_at: string
}

interface Message {
  id: number
  message: string
  sender: 'user' | 'companion'
  created_at: string
}

interface AppState {
  // Auth state
  user: User | null
  isAuthenticated: boolean
  
  // Companion state
  currentCompanion: Companion | null
  companions: Companion[]
  
  // Chat state
  messages: Message[]
  isLoading: boolean
  
  // Actions
  setUser: (user: User | null) => void
  setAuthenticated: (isAuth: boolean) => void
  setCurrentCompanion: (companion: Companion | null) => void
  setCompanions: (companions: Companion[]) => void
  setMessages: (messages: Message[]) => void
  addMessage: (message: Message) => void
  setLoading: (loading: boolean) => void
  
  // Reset state
  reset: () => void
}

export const useStore = create<AppState>((set, get) => ({
  // Initial state
  user: null,
  isAuthenticated: false,
  currentCompanion: null,
  companions: [],
  messages: [],
  isLoading: false,
  
  // Actions
  setUser: (user) => set({ user }),
  setAuthenticated: (isAuthenticated) => set({ isAuthenticated }),
  setCurrentCompanion: (currentCompanion) => set({ currentCompanion }),
  setCompanions: (companions) => set({ companions }),
  setMessages: (messages) => set({ messages }),
  addMessage: (message) => set((state) => ({ 
    messages: [...state.messages, message] 
  })),
  setLoading: (isLoading) => set({ isLoading }),
  
  reset: () => set({
    user: null,
    isAuthenticated: false,
    currentCompanion: null,
    companions: [],
    messages: [],
    isLoading: false
  })
}))