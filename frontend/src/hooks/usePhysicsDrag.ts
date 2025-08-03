import { useCallback, useRef, useState } from 'react'
import { useThree, useFrame } from '@react-three/fiber'
import { RapierRigidBody } from '@react-three/rapier'
import * as THREE from 'three'

interface DragState {
  isDragging: boolean
  dragTarget: RapierRigidBody | null
  dragOffset: THREE.Vector3
  initialMousePosition: THREE.Vector2
}

export const usePhysicsDrag = (rigidBodies: RapierRigidBody[]) => {
  const { camera, raycaster } = useThree()
  const [dragState, setDragState] = useState<DragState>({
    isDragging: false,
    dragTarget: null,
    dragOffset: new THREE.Vector3(),
    initialMousePosition: new THREE.Vector2()
  })
  
  const mousePosition = useRef(new THREE.Vector2())
  const worldPosition = useRef(new THREE.Vector3())

  // Convert screen coordinates to world position
  const screenToWorld = useCallback((clientX: number, clientY: number, depth = 5) => {
    // Use window dimensions as fallback for canvas bounds
    const rect = { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight }
    
    mousePosition.current.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    )

    worldPosition.current.set(
      mousePosition.current.x,
      mousePosition.current.y,
      0.5
    )

    worldPosition.current.unproject(camera)
    const direction = worldPosition.current.sub(camera.position).normalize()
    const distance = depth
    return camera.position.clone().add(direction.multiplyScalar(distance))
  }, [camera])

  // Find the closest rigid body to the mouse click
  const findTargetBody = useCallback((clientX: number, clientY: number) => {
    // For now, just return the first rigid body
    // In a more complex implementation, we would raycast to find the exact body
    if (rigidBodies.length > 0) {
      return {
        body: rigidBodies[0],
        point: new THREE.Vector3()
      }
    }
    return null
  }, [rigidBodies])

  const startDrag = useCallback((clientX: number, clientY: number) => {
    const target = findTargetBody(clientX, clientY)
    
    if (target?.body) {
      const bodyPosition = target.body.translation()
      const worldPos = screenToWorld(clientX, clientY)
      
      setDragState({
        isDragging: true,
        dragTarget: target.body,
        dragOffset: new THREE.Vector3(
          worldPos.x - bodyPosition.x,
          worldPos.y - bodyPosition.y,
          worldPos.z - bodyPosition.z
        ),
        initialMousePosition: new THREE.Vector2(clientX, clientY)
      })
    }
  }, [findTargetBody, screenToWorld])

  const updateDrag = useCallback((clientX: number, clientY: number) => {
    if (dragState.isDragging && dragState.dragTarget) {
      const targetWorldPos = screenToWorld(clientX, clientY)
      const desiredPosition = targetWorldPos.sub(dragState.dragOffset)
      
      const currentPos = dragState.dragTarget.translation()
      
      // Calculate force needed to move toward desired position
      const force = {
        x: (desiredPosition.x - currentPos.x) * 15, // Spring constant
        y: (desiredPosition.y - currentPos.y) * 15,
        z: (desiredPosition.z - currentPos.z) * 10
      }
      
      // Apply damping to prevent oscillation
      const velocity = dragState.dragTarget.linvel()
      const damping = 0.8
      
      dragState.dragTarget.setLinvel({
        x: velocity.x * damping + force.x * 0.1,
        y: velocity.y * damping + force.y * 0.1,
        z: velocity.z * damping + force.z * 0.1
      }, true)
    }
  }, [dragState, screenToWorld])

  const endDrag = useCallback(() => {
    setDragState(prev => ({
      ...prev,
      isDragging: false,
      dragTarget: null
    }))
  }, [])

  // Mouse event handlers
  const handlePointerDown = useCallback((event: any) => {
    event.preventDefault()
    event.stopPropagation()
    startDrag(event.clientX, event.clientY)
  }, [startDrag])

  const handlePointerMove = useCallback((event: any) => {
    if (dragState.isDragging) {
      event.preventDefault()
      updateDrag(event.clientX, event.clientY)
    }
  }, [dragState.isDragging, updateDrag])

  const handlePointerUp = useCallback((event: any) => {
    if (dragState.isDragging) {
      event.preventDefault()
      endDrag()
    }
  }, [dragState.isDragging, endDrag])

  // Add marshmallow stretch effect during drag
  useFrame(() => {
    try {
      if (dragState.isDragging && dragState.dragTarget) {
        // Apply subtle rotation based on drag direction for more natural feel
        const velocity = dragState.dragTarget.linvel()
        const angularVel = {
          x: velocity.y * 0.1,
          y: -velocity.x * 0.1,
          z: 0
        }
        
        dragState.dragTarget.setAngvel(angularVel, true)
      }
    } catch (error) {
      // Silently handle drag physics errors
      console.warn('Drag physics error:', error)
    }
  })

  return {
    isDragging: dragState.isDragging,
    dragTarget: dragState.dragTarget,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp
  }
}