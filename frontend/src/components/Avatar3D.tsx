'use client'

import { useRef, useState, useMemo, Suspense, useEffect } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Cylinder } from '@react-three/drei'
import * as THREE from 'three'
import { EmotionType } from '@/types'
import ClientOnly from './ClientOnly'
import LoadingSpinner from './LoadingSpinner'

interface AnimatedCylinderProps {
  isThinking?: boolean
  emotion?: EmotionType
}

// Floor component for shadow receiving
function Floor() {
  return (
    <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -2, 0]}>
      <planeGeometry args={[15, 15]} />
      <meshLambertMaterial color="#f8f9fa" />
    </mesh>
  )
}

// Background wall for soft shadows
function BackgroundWall() {
  return (
    <mesh receiveShadow position={[0, 0, -3]}>
      <planeGeometry args={[20, 15]} />
      <meshLambertMaterial color="#ffffff" />
    </mesh>
  )
}

// Component to set transparent background
function BackgroundSetter() {
  useFrame(({ gl, scene }: { gl: any; scene: any }) => {
    gl.setClearColor(0x000000, 0) // Transparent background (use hex number, not string)
  })
  return null
}

function AnimatedCylinder({ isThinking = false, emotion = 'neutral' }: AnimatedCylinderProps) {
  const meshRef = useRef<THREE.Mesh>(null!)
  const [hovered, setHovered] = useState(false)

  // Memoized color based on emotion
  const emotionColor = useMemo(() => {
    switch (emotion) {
      case 'happy': return '#FFD700' // Gold
      case 'sad': return '#4682B4' // Steel Blue
      case 'excited': return '#FF6347' // Tomato
      default: return '#6366f1' // Indigo
    }
  }, [emotion])

  // Completely removed useFrame for static avatar
  // Only apply scale changes on state changes, not every frame
  useEffect(() => {
    if (meshRef.current) {
      if (isThinking) {
        // Static pulse effect (no animation)
        meshRef.current.scale.setScalar(1.1)
      } else {
        meshRef.current.scale.setScalar(hovered ? 1.05 : 1)
      }
    }
  }, [isThinking, hovered])

  return (
    <Cylinder
      ref={meshRef}
      args={[0.8, 0.8, 2.5, 32]}
      castShadow
      receiveShadow
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
    >
      <meshStandardMaterial 
        color={emotionColor}
        metalness={0.0}
        roughness={0.3}
        transparent={false}
        opacity={1.0}
      />
    </Cylinder>
  )
}

interface Avatar3DProps {
  isThinking?: boolean
  emotion?: EmotionType
  className?: string
}

export default function Avatar3D({ 
  isThinking = false, 
  emotion = 'neutral', 
  className = '' 
}: Avatar3DProps) {
  // Memoized camera configuration for still camera pointing at wall
  const cameraConfig = useMemo(() => ({ 
    position: [0, 1, 3] as [number, number, number], 
    fov: 55
  }), [])

  // OrbitControls removed for completely static camera

  return (
    <ClientOnly fallback={
      <div className={`w-full ${className} flex items-center justify-center`} style={{ aspectRatio: '16/9' }}>
        <LoadingSpinner size="lg" />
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
          <Suspense fallback={null}>
            {/* Set transparent background */}
            <BackgroundSetter />
            
            {/* Enhanced lighting setup for proper visibility */}
            <ambientLight intensity={0.6} color="#ffffff" />
            
            {/* Main directional light with soft shadows */}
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
            
            {/* Fill light to reduce harsh shadows */}
            <directionalLight 
              position={[-3, 3, 3]} 
              intensity={0.3}
              color="#f8f9fa"
            />
            
            {/* Background wall for depth */}
            <BackgroundWall />
            
            {/* Floor for grounding */}
            <Floor />
            
            {/* 3D Cylinder Avatar */}
            <AnimatedCylinder isThinking={isThinking} emotion={emotion} />
            
            {/* Controls removed for completely static camera */}
          </Suspense>
        </Canvas>
      </div>
    </ClientOnly>
  )
}