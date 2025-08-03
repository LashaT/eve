'use client'

import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import * as THREE from 'three'

declare const Ammo: any

interface AmmoPhysicsContextType {
  world: any
  addSoftBody: (softBody: any) => void
}

const AmmoPhysicsContext = createContext<AmmoPhysicsContextType | null>(null)

export function useAmmoPhysicsContext() {
  const context = useContext(AmmoPhysicsContext)
  if (!context) {
    throw new Error('useAmmoPhysicsContext must be used within an AmmoPhysicsProvider')
  }
  return context
}

interface AmmoPhysicsProviderProps {
  children: ReactNode
}

export function AmmoPhysicsProvider({ children }: AmmoPhysicsProviderProps) {
  const [physicsWorld, setPhysicsWorld] = useState<any>(null)
  const [softBodies, setSoftBodies] = useState<any[]>([])

  useEffect(() => {
    // Initialize Ammo.js
    const initPhysics = async () => {
      // Load Ammo.js
      await new Promise<void>((resolve) => {
        if (typeof Ammo === 'function') {
          Ammo().then(() => resolve())
        } else {
          const script = document.createElement('script')
          script.src = 'https://cdn.jsdelivr.net/npm/ammo.js@latest/ammo.js'
          script.async = true
          script.onload = () => {
            Ammo().then(() => resolve())
          }
          document.body.appendChild(script)
        }
      })

      // Create physics world
      const collisionConfiguration = new Ammo.btSoftBodyRigidBodyCollisionConfiguration()
      const dispatcher = new Ammo.btCollisionDispatcher(collisionConfiguration)
      const broadphase = new Ammo.btDbvtBroadphase()
      const solver = new Ammo.btSequentialImpulseConstraintSolver()
      const softBodySolver = new Ammo.btDefaultSoftBodySolver()
      
      const world = new Ammo.btSoftRigidDynamicsWorld(
        dispatcher,
        broadphase,
        solver,
        collisionConfiguration,
        softBodySolver
      )

      world.setGravity(new Ammo.btVector3(0, -9.8, 0))
      world.getWorldInfo().set_m_gravity(new Ammo.btVector3(0, -9.8, 0))

      setPhysicsWorld(world)
    }

    initPhysics()

    return () => {
      // Cleanup physics world
      if (physicsWorld) {
        Ammo.destroy(physicsWorld)
      }
    }
  }, [])

  const addSoftBody = (softBody: any) => {
    if (physicsWorld) {
      physicsWorld.addSoftBody(softBody, 1, -1)
      setSoftBodies((prev) => [...prev, softBody])
    }
  }

  useEffect(() => {
    if (!physicsWorld) return

    const animate = () => {
      physicsWorld.stepSimulation(1 / 60, 10)
      requestAnimationFrame(animate)
    }

    const animationId = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(animationId)
    }
  }, [physicsWorld])

  return (
    <AmmoPhysicsContext.Provider value={{ world: physicsWorld, addSoftBody }}>
      {children}
    </AmmoPhysicsContext.Provider>
  )
}