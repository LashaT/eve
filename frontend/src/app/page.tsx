'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Avatar3D from '@/components/Avatar3D'
import ChatInterface from '@/components/ChatInterface'
import { useStore } from '@/store/useStore'
import { authAPI, companionsAPI, chatAPI, extractErrorMessage } from '@/lib/api'

export default function Home() {
  const router = useRouter()
  const { 
    isAuthenticated, 
    currentCompanion, 
    messages, 
    isLoading,
    setAuthenticated,
    setCurrentCompanion,
    setMessages,
    addMessage,
    setLoading
  } = useStore()
  
  const [avatarEmotion, setAvatarEmotion] = useState<'happy' | 'sad' | 'neutral' | 'excited'>('neutral')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // Check if user is authenticated
    const isAuth = authAPI.isAuthenticated()
    setAuthenticated(isAuth)
    
    if (!isAuth) {
      router.push('/login')
      return
    }

    // Load user's companion and chat history
    loadCompanionData()
  }, [])

  const loadCompanionData = async () => {
    try {
      setLoading(true)
      setError(null)
      
      console.log('Loading companions...')
      const companions = await companionsAPI.getAll()
      console.log('Companions response:', companions)
      
      // Validate response structure
      if (!companions || !Array.isArray(companions)) {
        throw new Error('Invalid companions response format')
      }
      
      if (companions.length > 0) {
        const companion = companions[0]
        console.log('Selected companion:', companion)
        
        // Validate companion structure
        if (!companion || typeof companion !== 'object') {
          throw new Error('Invalid companion data structure')
        }
        
        if (!companion.id || !companion.name || !companion.personality_type) {
          throw new Error('Missing required companion fields')
        }
        
        setCurrentCompanion(companion)
        
        // Load chat history
        console.log('Loading chat history for companion:', companion.id)
        const history = await chatAPI.getChatHistory(companion.id)
        console.log('Chat history response:', history)
        
        // Validate history structure
        if (!Array.isArray(history)) {
          console.warn('Invalid chat history format, using empty array')
          setMessages([])
        } else {
          setMessages(history)
        }
      } else {
        // Create a default companion if none exists
        console.log('Creating default companion...')
        const newCompanion = await companionsAPI.create({
          name: 'Eve',
          personality_type: 'friendly',
          personality_traits: {
            warmth: 0.8,
            humor: 0.6,
            empathy: 0.9
          },
          avatar_style: 'sphere'
        })
        console.log('Created companion:', newCompanion)
        
        // Validate created companion structure
        if (!newCompanion || typeof newCompanion !== 'object') {
          throw new Error('Invalid created companion data structure')
        }
        
        if (!newCompanion.id || !newCompanion.name || !newCompanion.personality_type) {
          throw new Error('Missing required fields in created companion')
        }
        
        setCurrentCompanion(newCompanion)
        setMessages([])
      }
    } catch (error: any) {
      console.error('Error loading companion data:', error)
      setError(extractErrorMessage(error))
    } finally {
      setLoading(false)
    }
  }

  const handleSendMessage = async (message: string) => {
    if (!currentCompanion) return

    try {
      setLoading(true)
      setAvatarEmotion('excited')
      
      const response = await chatAPI.sendMessage(currentCompanion.id, message)
      
      // Add both user message and companion response
      addMessage({
        id: response.user_message.id,
        message: response.user_message.message,
        sender: 'user',
        created_at: response.user_message.created_at
      })
      
      addMessage({
        id: response.companion_response.id,
        message: response.companion_response.message,
        sender: 'companion',
        created_at: response.companion_response.created_at
      })
      
      // Set emotion based on response sentiment (simple implementation)
      const responseText = response.companion_response.message.toLowerCase()
      if (responseText.includes('happy') || responseText.includes('great') || responseText.includes('wonderful')) {
        setAvatarEmotion('happy')
      } else if (responseText.includes('sad') || responseText.includes('sorry') || responseText.includes('difficult')) {
        setAvatarEmotion('sad')
      } else {
        setAvatarEmotion('neutral')
      }
      
    } catch (error) {
      console.error('Error sending message:', error)
    } finally {
      setLoading(false)
    }
  }

  if (!isAuthenticated) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500"></div>
      </div>
    )
  }

  // Show error if there's one
  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md">
          <div className="text-center">
            <div className="text-red-500 mb-4">
              <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.232 15.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-red-800 mb-2">Error Loading Data</h3>
            <p className="text-sm text-red-600 mb-4">{error}</p>
            <button
              onClick={loadCompanionData}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50">
      <div className="container mx-auto px-4 py-8 h-screen">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 h-full max-w-7xl mx-auto">
          
          {/* Left Panel - 3D Avatar */}
          <div className="lg:col-span-1 flex flex-col">
            <div className="bg-white rounded-lg shadow-lg p-6 flex-1">
              <h1 className="text-2xl font-bold text-gray-800 mb-4 text-center">
                💖 HeartSync AI
              </h1>
              
              {/* 3D Avatar Container */}
              <div className="h-80 lg:h-96 mb-6">
                <Avatar3D 
                  isThinking={isLoading}
                  emotion={avatarEmotion}
                  className="w-full h-full"
                />
              </div>
              
              {/* Companion Info */}
              {currentCompanion && (
                <div className="text-center">
                  <h2 className="text-xl font-semibold text-gray-800 mb-2">
                    {typeof currentCompanion.name === 'string' ? currentCompanion.name : 'Your Companion'}
                  </h2>
                  <p className="text-gray-600 capitalize mb-4">
                    {typeof currentCompanion.personality_type === 'string' ? currentCompanion.personality_type : 'friendly'} companion
                  </p>
                  
                  {/* Status indicators */}
                  <div className="flex justify-center space-x-4 text-sm">
                    <div className="flex items-center">
                      <div className={`w-2 h-2 rounded-full mr-2 ${
                        isLoading ? 'bg-yellow-400 animate-pulse' : 'bg-green-400'
                      }`}></div>
                      {isLoading ? 'Thinking...' : 'Ready to chat'}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Panel - Chat Interface */}
          <div className="lg:col-span-2 flex flex-col h-full">
            <ChatInterface
              messages={messages}
              onSendMessage={handleSendMessage}
              isLoading={isLoading}
              companionName={typeof currentCompanion?.name === 'string' ? currentCompanion.name : 'Your Companion'}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
