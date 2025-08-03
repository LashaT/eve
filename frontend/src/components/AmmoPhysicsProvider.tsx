'use client'

import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react'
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

  useEffect(() => {
    const initPhysics = async () => {
      if (typeof Ammo === 'function') {
        await Ammo()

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
    }

    initPhysics()

    return () => {
      if (physicsWorld) {
        Ammo.destroy(physicsWorld)
      }
    }
  }, [physicsWorld])

  const addSoftBody = useCallback((softBody: any) => {
    if (physicsWorld) {
      physicsWorld.addSoftBody(softBody, 1, -1)
    }
  }, [physicsWorld])

  useEffect(() => {
    if (!physicsWorld) return

    let animationId: number;
    const animate = () => {
      physicsWorld.stepSimulation(1 / 60, 10)
      animationId = requestAnimationFrame(animate)
    }

    animate()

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
