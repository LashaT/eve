'use client'

import { useRef, useEffect, useState } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useAmmoPhysicsContext } from '@/components/AmmoPhysicsProvider'
import { useSpring, animated } from '@react-spring/three'
import { MeshDistortMaterial } from '@react-three/drei'

declare const Ammo: any

export function SoftBodySphere() {
  const { world, addSoftBody } = useAmmoPhysicsContext()
  const meshRef = useRef<THREE.Mesh>(null!)
  const softBodyRef = useRef<any>(null)
  const [isJiggling, setIsJiggling] = useState(false)
  const [distortSpeed, setDistortSpeed] = useState(0)

  // Spring animation for jiggle effect
  const { scale, distort } = useSpring({
    scale: isJiggling ? [1.2, 0.8, 1.2] : [1, 1, 1],
    distort: isJiggling ? 1 : 0,
    config: {
      tension: 300,
      friction: 10,
    },
  })

  useEffect(() => {
    if (world) {
      const sphereGeometry = new THREE.SphereGeometry(1.5, 64, 64) // Increased segments for smoother deformation
      const vertices = sphereGeometry.attributes.position.array as Float32Array
      
      const ammoVertices = new Float32Array(vertices.length)
      for (let i = 0; i < vertices.length; i++) {
        ammoVertices[i] = vertices[i]
      }

      const softBody = new Ammo.btSoftBody(
        world.getWorldInfo(),
        vertices.length / 3,
        ammoVertices,
        null
      )
      
      const sbConfig = softBody.get_m_cfg()
      sbConfig.set_viterations(40)
      sbConfig.set_piterations(40)
      sbConfig.set_kDP(0.01) // Damping
      sbConfig.set_kDF(0.5)  // Dynamic friction
      sbConfig.set_kMT(0.8)  // Material stiffness
      
      softBody.setTotalMass(1, true)
      softBody.setActivationState(4) // Disable deactivation
      
      addSoftBody(softBody)
      softBodyRef.current = softBody
    }
  }, [world, addSoftBody])

  // Periodic jiggle effect
  useEffect(() => {
    const jiggleInterval = setInterval(() => {
      setIsJiggling(true)
      setDistortSpeed(1)
      setTimeout(() => {
        setIsJiggling(false)
        setDistortSpeed(0)
      }, 800) // Longer jiggle duration
    }, 4000) // Jiggle every 4 seconds

    return () => clearInterval(jiggleInterval)
  }, [])

  useFrame((state) => {
    if (softBodyRef.current && meshRef.current) {
      const softBody = softBodyRef.current
      const geometry = meshRef.current.geometry
      const positions = geometry.attributes.position.array as Float32Array
      const nodes = softBody.get_m_nodes()

      // Apply ripple forces when jiggling
      if (isJiggling) {
        const time = state.clock.getElapsedTime()
        for (let i = 0; i < nodes.size(); i++) {
          const node = nodes.at(i)
          const pos = node.get_m_x()
          
          // Create ripple effect
          const rippleX = Math.sin(time * 5 + pos.y() * 2) * 2
          const rippleY = Math.cos(time * 5 + pos.x() * 2) * 2
          const rippleZ = Math.sin(time * 5 + pos.z() * 2) * 2
          
          const force = new Ammo.btVector3(rippleX, rippleY, rippleZ)
          node.m_f.setX(force.x())
          node.m_f.setY(force.y())
          node.m_f.setZ(force.z())
        }
      }

      // Update vertex positions
      for (let i = 0; i < nodes.size(); i++) {
        const node = nodes.at(i)
        const pos = node.get_m_x()
        positions[i * 3] = pos.x()
        positions[i * 3 + 1] = pos.y()
        positions[i * 3 + 2] = pos.z()
      }

      geometry.attributes.position.needsUpdate = true
      geometry.computeVertexNormals()

      // Rotate slowly
      meshRef.current.rotation.y += 0.002
    }
  })

  return (
    <group>
      {/* Glow effect */}
      <mesh scale={[1.6, 1.6, 1.6]}>
        <sphereGeometry args={[1.5, 64, 64]} />
        <meshBasicMaterial color="#4299e1" transparent opacity={0.1} />
      </mesh>

      {/* Main sphere */}
      <animated.mesh ref={meshRef} castShadow receiveShadow scale={scale}>
        <sphereGeometry args={[1.5, 64, 64]} />
        <MeshDistortMaterial
          color="#63b3ed"
          envMapIntensity={0.4}
          clearcoat={0.8}
          clearcoatRoughness={0}
          metalness={0.2}
          roughness={0.3}
          speed={distortSpeed}
          distort={0.4}
        />
      </animated.mesh>
    </group>
  )
}