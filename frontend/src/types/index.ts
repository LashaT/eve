// Common types used across the application

export interface Message {
  id: number
  message: string
  sender: 'user' | 'companion'
  created_at: string
}

export interface User {
  id: number
  username: string
  email: string
  created_at: string
}

export interface Companion {
  id: number
  name: string
  personality_type: string
  personality_traits: object
  avatar_style: string
  created_at: string
  updated_at: string
}

export interface ChatSession {
  id: number
  user_id: number
  companion_id: number
  messages: Message[]
  created_at: string
  updated_at: string
}

// Avatar-related types
export type EmotionType = 'happy' | 'sad' | 'neutral' | 'excited'

export interface Avatar3DProps {
  isThinking?: boolean
  emotion?: EmotionType
  className?: string
}

// API Response types
export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

// Component prop types
export interface BaseComponentProps {
  className?: string
  children?: React.ReactNode
}

// Form types
export interface LoginForm {
  username: string
  password: string
}

export interface RegisterForm {
  username: string
  email: string
  password: string
  confirmPassword: string
}

// WebSocket types
export interface WebSocketMessage {
  type: 'message' | 'typing' | 'emotion' | 'thinking'
  data: any
  timestamp: string
}