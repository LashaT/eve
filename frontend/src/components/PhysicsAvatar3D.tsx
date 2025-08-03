'use client'

import React, { useMemo, Suspense } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Physics, RigidBody, CuboidCollider } from '@react-three/rapier'
import { EmotionType } from '@/types'
import ClientOnly from './ClientOnly'
import LoadingSpinner from './LoadingSpinner'
import MarshmallowBody from './MarshmallowBody'
import { ErrorBoundary } from './ErrorBoundary'

// Simple physics avatar wrapper for the marshmallow body
function PhysicsAvatarWrapper({ 
  isThinking = false, 
  emotion = 'neutral' 
}: { isThinking?: boolean; emotion?: EmotionType }) {
  return (
    <MarshmallowBody 
      emotion={emotion} 
      isThinking={isThinking}
      position={[0, 0, 0]}
    />
  )
}

// Ground plane for physics interactions
function PhysicsGround() {
  return (
    <>
      <RigidBody type="fixed" position={[0, -2, 0]}>
        <CuboidCollider args={[20, 0.1, 20]} />
        <mesh receiveShadow>
          <boxGeometry args={[40, 0.2, 40]} />
          <meshLambertMaterial color="#f8f9fa" transparent opacity={0.8} />
        </mesh>
      </RigidBody>
    </>
  )
}

// Background components (same as original)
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

function BackgroundSetter() {
  useFrame(({ gl }: { gl: any }) => {
    gl.setClearColor(0x000000, 0)
  })
  return null
}

interface PhysicsAvatar3DProps {
  isThinking?: boolean
  emotion?: EmotionType
  className?: string
  enablePhysics?: boolean
}

export default function PhysicsAvatar3D({ 
  isThinking = false, 
  emotion = 'neutral', 
  className = '',
  enablePhysics = true
}: PhysicsAvatar3DProps) {
  const cameraConfig = useMemo(() => ({ 
    position: [0, 1, 4] as [number, number, number], 
    fov: 55
  }), [])

  return (
    <ClientOnly fallback={
      <div className={`w-full ${className} flex items-center justify-center`} style={{ aspectRatio: '16/9' }}>
        <LoadingSpinner size="lg" />
      </div>
    }>
      <ErrorBoundary fallback={
        <div className={`w-full ${className} flex items-center justify-center bg-red-50 border border-red-200 rounded-lg`} style={{ aspectRatio: '16/9' }}>
          <div className="text-center p-4">
            <div className="text-red-500 text-sm mb-2">Physics Engine Error</div>
            <div className="text-red-700 text-xs">Unable to load physics simulation</div>
          </div>
        </div>
      }>
        <div className={`w-full ${className}`} style={{ aspectRatio: '16/9' }}>
          <Canvas 
            camera={cameraConfig}
            shadows
            style={{ 
              background: 'transparent',
              backgroundColor: 'transparent'
            }}
            gl={{ 
              antialias: true, 
              alpha: true,
              preserveDrawingBuffer: false
            }}
            dpr={[1, 2]}
          >
            <Suspense fallback={
              <mesh>
                <sphereGeometry args={[0.5, 16, 16]} />
                <meshBasicMaterial color="#e5e7eb" opacity={0.6} transparent />
              </mesh>
            }>
              <BackgroundSetter />
              
              {/* Enhanced lighting */}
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
              
              {enablePhysics ? (
                <ErrorBoundary fallback={
                  <PhysicsAvatarWrapper 
                    isThinking={isThinking} 
                    emotion={emotion} 
                  />
                }>
                  <Physics 
                    gravity={[0, -9.81, 0]} 
                    debug={process.env.NODE_ENV === 'development'}
                    timeStep={1/60}
                    updateLoop="independent"
                  >
                    <PhysicsGround />
                    <PhysicsAvatarWrapper 
                      isThinking={isThinking} 
                      emotion={emotion} 
                    />
                  </Physics>
                </ErrorBoundary>
              ) : (
                // Fallback to non-physics version
                <PhysicsAvatarWrapper 
                  isThinking={isThinking} 
                  emotion={emotion} 
                />
              )}
            </Suspense>
          </Canvas>
        </div>
      </ErrorBoundary>
    </ClientOnly>
  )
}