'use client'

import { useEffect, useState, Suspense } from 'react'
import { useRouter } from 'next/navigation'
import { Canvas, useFrame } from '@react-three/fiber'
import { AmmoPhysicsProvider } from '@/components/AmmoPhysicsProvider'
import { SoftBodySphere } from '@/components/SoftBodySphere'
import ChatInterface from '@/components/ChatInterface'
import { useStore } from '@/store/useStore'
import { authAPI, companionsAPI, chatAPI, extractErrorMessage } from '@/lib/api'
import LoadingSpinner from '@/components/LoadingSpinner'

function Floor() {
  return (
    <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -2, 0]}>
      <planeGeometry args={[15, 15]} />
      <meshLambertMaterial color="#f8f9fa" />
    </mesh>
  )
}

function BackgroundWall() {
  return (
    <mesh receiveShadow position={[0, 0, -3]}>
      <planeGeometry args={[20, 15]} />
      <meshLambertMaterial color="#ffffff" />
    </mesh>
  )
}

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
  
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const isAuth = authAPI.isAuthenticated()
    setAuthenticated(isAuth)
    
    if (!isAuth) {
      router.push('/login')
      return
    }

    loadCompanionData()
  }, [setAuthenticated, router])

  const loadCompanionData = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const companions = await companionsAPI.getAll()
      
      if (companions && companions.length > 0) {
        const companion = companions[0]
        setCurrentCompanion(companion)
        const history = await chatAPI.getChatHistory(companion.id)
        setMessages(Array.isArray(history) ? history : [])
      } else {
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
      
      const response = await chatAPI.sendMessage(currentCompanion.id, message)
      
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
      
    } catch (error) {
      console.error('Error sending message:', error)
    } finally {
      setLoading(false)
    }
  }

  if (!isAuthenticated) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner />
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md text-center">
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
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50">
      <div className="container mx-auto px-4 py-8 h-screen">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 h-full max-w-7xl mx-auto">
          
          <div className="lg:col-span-1 flex flex-col">
            <div className="bg-white rounded-lg shadow-lg p-6 flex-1">
              <h1 className="text-2xl font-bold text-gray-800 mb-4 text-center">
                💖 HeartSync AI
              </h1>
              
              <div className="h-80 lg:h-96 mb-6">
                <Suspense fallback={<LoadingSpinner />}>
                  <AmmoPhysicsProvider>
                    <Canvas shadows camera={{ position: [0, 0, 5], fov: 50 }}>
                      <ambientLight intensity={0.6} color="#ffffff" />
                      <directionalLight 
                        position={[5, 8, 5]} 
                        intensity={1.0}
                        castShadow
                        shadow-mapSize-width={1024}
                        shadow-mapSize-height={1024}
                        shadow-camera-far={20}
                        shadow-camera-left={-8}
                        shadow-camera-right={8}
                        shadow-camera-top={8}
                        shadow-camera-bottom={-8}
                        shadow-bias={-0.0001}
                      />
                      <directionalLight 
                        position={[-3, 3, 3]} 
                        intensity={0.3}
                        color="#f8f9fa"
                      />
                      <BackgroundWall />
                      <Floor />
                      <group position={[0, 0, -1]}>
                        <SoftBodySphere />
                      </group>
                    </Canvas>
                  </AmmoPhysicsProvider>
                </Suspense>
              </div>
              
              {currentCompanion && (
                <div className="text-center">
                  <h2 className="text-xl font-semibold text-gray-800 mb-2">
                    {currentCompanion.name}
                  </h2>
                  <p className="text-gray-600 capitalize mb-4">
                    {currentCompanion.personality_type} companion
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-2 flex flex-col h-full">
            <ChatInterface
              messages={messages}
              onSendMessage={handleSendMessage}
              isLoading={isLoading}
              companionName={currentCompanion?.name || 'Your Companion'}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
