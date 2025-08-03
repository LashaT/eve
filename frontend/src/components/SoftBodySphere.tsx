'use client'

import { useRef, useEffect } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useAmmoPhysicsContext } from '@/components/AmmoPhysicsProvider'
import { MeshDistortMaterial } from '@react-three/drei'

declare const Ammo: any

export function SoftBodySphere() {
  const { world, addSoftBody } = useAmmoPhysicsContext()
  const meshRef = useRef<THREE.Mesh>(null!)
  const softBodyRef = useRef<any>(null)

  useEffect(() => {
    if (world) {
      const sphereGeometry = new THREE.SphereGeometry(1.5, 64, 64)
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
      sbConfig.set_kDP(0.01)
      sbConfig.set_kDF(0.5)
      sbConfig.set_kMT(0.8)
      
      softBody.setTotalMass(1, true)
      softBody.setActivationState(4)
      
      addSoftBody(softBody)
      softBodyRef.current = softBody
    }
  }, [world, addSoftBody])

  useFrame(() => {
    if (softBodyRef.current && meshRef.current) {
      const softBody = softBodyRef.current
      const geometry = meshRef.current.geometry
      const positions = geometry.attributes.position.array as Float32Array
      const nodes = softBody.get_m_nodes()

      for (let i = 0; i < nodes.size(); i++) {
        const node = nodes.at(i)
        const pos = node.get_m_x()
        positions[i * 3] = pos.x()
        positions[i * 3 + 1] = pos.y()
        positions[i * 3 + 2] = pos.z()
      }

      geometry.attributes.position.needsUpdate = true
      geometry.computeVertexNormals()

      meshRef.current.rotation.y += 0.002
    }
  })

  return (
    <mesh ref={meshRef} castShadow receiveShadow>
      <sphereGeometry args={[1.5, 64, 64]} />
      <MeshDistortMaterial
        color="#63b3ed"
        speed={1}
        distort={0.4}
      />
    </mesh>
  )
}
