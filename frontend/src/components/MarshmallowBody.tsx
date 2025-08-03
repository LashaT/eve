import { useRef, useEffect, useMemo, useCallback } from 'react'
import { useFrame } from '@react-three/fiber'
import { RigidBody, CylinderCollider, RapierRigidBody } from '@react-three/rapier'
import { Cylinder } from '@react-three/drei'
import * as THREE from 'three'
import { EmotionType } from '@/types'
import { usePhysicsDrag } from '@/hooks/usePhysicsDrag'

interface MarshmallowConfig {
  mass: number
  restitution: number
  friction: number
  springStiffness: number
  dampingRatio: number
  segments: number
}

const getEmotionConfig = (emotion: EmotionType): MarshmallowConfig => {
  switch (emotion) {
    case 'excited':
      return {
        mass: 0.05,
        restitution: 1.5,
        friction: 0.1,
        springStiffness: 200,
        dampingRatio: 0.5,
        segments: 6
      }
    case 'happy':
      return {
        mass: 0.08,
        restitution: 1.1,
        friction: 0.2,
        springStiffness: 150,
        dampingRatio: 0.6,
        segments: 5
      }
    case 'sad':
      return {
        mass: 0.2,
        restitution: 0.2,
        friction: 0.9,
        springStiffness: 30,
        dampingRatio: 0.95,
        segments: 3
      }
    default: // neutral
      return {
        mass: 0.1,
        restitution: 0.8,
        friction: 0.4,
        springStiffness: 100,
        dampingRatio: 0.7,
        segments: 4
      }
  }
}

interface MarshmallowSegmentProps {
  position: [number, number, number]
  rotation?: [number, number, number]
  config: MarshmallowConfig
  emotion: EmotionType
  onBodyCreated: (body: RapierRigidBody) => void
  segmentIndex: number
}

function MarshmallowSegment({ 
  position, 
  rotation = [0, 0, 0],
  config, 
  emotion, 
  onBodyCreated,
  segmentIndex 
}: MarshmallowSegmentProps) {
  const bodyRef = useRef<RapierRigidBody>(null!)
  const meshRef = useRef<THREE.Mesh>(null!)
  
  const emotionColor = useMemo(() => {
    switch (emotion) {
      case 'happy': return '#FFD700'
      case 'sad': return '#4682B4'
      case 'excited': return '#FF6347'
      default: return '#6366f1'
    }
  }, [emotion])

  useEffect(() => {
    if (bodyRef.current) {
      onBodyCreated(bodyRef.current)
    }
  }, [onBodyCreated])

  // Visual deformation based on physics forces
  useFrame(() => {
    try {
      if (bodyRef.current && meshRef.current) {
        const velocity = bodyRef.current.linvel()
        const speed = Math.sqrt(velocity.x ** 2 + velocity.y ** 2 + velocity.z ** 2)
        
        // Marshmallow stretch effect
        const stretchY = 1 + Math.min(speed * 0.15, 0.4)
        const squishXZ = 1 / Math.sqrt(stretchY)
        
        meshRef.current.scale.set(squishXZ, stretchY, squishXZ)
        
        // Slight rotation for natural movement
        const angularVel = bodyRef.current.angvel()
        meshRef.current.rotation.x += angularVel.x * 0.016
        meshRef.current.rotation.y += angularVel.y * 0.016
        meshRef.current.rotation.z += angularVel.z * 0.016
      }
    } catch (error) {
      // Silently handle visual update errors
      console.warn('Visual update error:', error)
    }
  })

  const segmentHeight = 2.5 / config.segments
  const radius = 0.8 - (Math.abs(segmentIndex - config.segments / 2) * 0.1)

  return (
    <RigidBody
      ref={bodyRef}
      position={position}
      rotation={rotation}
      mass={config.mass / config.segments}
      restitution={config.restitution}
      friction={config.friction}
      colliders={false}
    >
      <CylinderCollider args={[segmentHeight / 2, radius]} />
      <Cylinder
        ref={meshRef}
        args={[radius, radius, segmentHeight, 16]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial 
          color={emotionColor}
          metalness={0.1}
          roughness={0.4}
          transparent={false}
          opacity={1.0}
        />
      </Cylinder>
    </RigidBody>
  )
}

interface MarshmallowBodyProps {
  emotion: EmotionType
  isThinking?: boolean
  position?: [number, number, number]
}

export default function MarshmallowBody({ 
  emotion, 
  isThinking = false,
  position = [0, 0, 0]
}: MarshmallowBodyProps) {
  const config = getEmotionConfig(emotion)
  const segmentBodies = useRef<RapierRigidBody[]>([])
  
  // Create segment positions
  const segmentPositions = useMemo(() => {
    const positions: [number, number, number][] = []
    const totalHeight = 2.5
    const segmentHeight = totalHeight / config.segments
    
    for (let i = 0; i < config.segments; i++) {
      const y = position[1] + (i - config.segments / 2 + 0.5) * segmentHeight
      positions.push([position[0], y, position[2]])
    }
    
    return positions
  }, [config.segments, position])

  // Handle body creation
  const handleBodyCreated = useCallback((body: RapierRigidBody) => {
    if (!segmentBodies.current.includes(body)) {
      segmentBodies.current.push(body)
    }
  }, [])

  // Physics drag interaction
  const { handlePointerDown, handlePointerMove, handlePointerUp, isDragging } = 
    usePhysicsDrag(segmentBodies.current)

  // Connect segments with spring-like forces (simulated via direct force application)
  useFrame(() => {
    try {
      if (segmentBodies.current.length >= 2) {
        // Apply spring forces between adjacent segments
        for (let i = 0; i < segmentBodies.current.length - 1; i++) {
          const bodyA = segmentBodies.current[i]
          const bodyB = segmentBodies.current[i + 1]
          
          if (bodyA && bodyB) {
          const posA = bodyA.translation()
          const posB = bodyB.translation()
          
          const distance = Math.sqrt(
            (posB.x - posA.x) ** 2 + 
            (posB.y - posA.y) ** 2 + 
            (posB.z - posA.z) ** 2
          )
          
          const restLength = 2.5 / config.segments
          const displacement = distance - restLength
          
          if (Math.abs(displacement) > 0.01) {
            const force = displacement * config.springStiffness * 0.001
            const direction = {
              x: (posB.x - posA.x) / distance,
              y: (posB.y - posA.y) / distance,
              z: (posB.z - posA.z) / distance
            }
            
            // Apply opposing forces
            bodyA.applyImpulse({
              x: direction.x * force,
              y: direction.y * force,
              z: direction.z * force
            }, true)
            
            bodyB.applyImpulse({
              x: -direction.x * force,
              y: -direction.y * force,
              z: -direction.z * force
            }, true)
          }
        }
        }
      }
      
      // Thinking animation
      if (isThinking && segmentBodies.current.length > 0) {
        const time = Date.now() * 0.002
        segmentBodies.current.forEach((body, index) => {
          if (body) {
            const offset = index * 0.3
            const bounceForce = Math.sin(time * 3 + offset) * 0.3
            body.applyImpulse({ x: 0, y: bounceForce, z: 0 }, true)
          }
        })
      }
    } catch (error) {
      // Silently handle physics errors to prevent crashes
      console.warn('Physics simulation error:', error)
    }
  })

  return (
    <group
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
    >
      {segmentPositions.map((pos, index) => (
        <MarshmallowSegment
          key={index}
          position={pos}
          config={config}
          emotion={emotion}
          onBodyCreated={handleBodyCreated}
          segmentIndex={index}
        />
      ))}
    </group>
  )
}