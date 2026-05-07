import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

function parseSTLAscii(stl: string): Float32Array {
  const positions: number[] = []
  for (const line of stl.split('\n')) {
    const t = line.trim()
    if (!t.startsWith('vertex ')) continue
    const p = t.split(/\s+/)
    positions.push(parseFloat(p[1]), parseFloat(p[2]), parseFloat(p[3]))
  }
  return new Float32Array(positions)
}

export function Preview3D({ stl }: { stl: string }) {
  const mountRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = mountRef.current
    if (!el || !stl) return

    const w = el.clientWidth || 400
    const h = el.clientHeight || 400

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setSize(w, h)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setClearColor(0x18181b, 1)
    el.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 10000)

    const positions = parseSTLAscii(stl)
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geometry.computeVertexNormals()

    const material = new THREE.MeshPhongMaterial({
      color: 0x22c55e,
      specular: 0x88cc88,
      shininess: 40,
      side: THREE.DoubleSide,
    })
    const mesh = new THREE.Mesh(geometry, material)
    scene.add(mesh)

    geometry.computeBoundingBox()
    const box = geometry.boundingBox!
    const center = new THREE.Vector3()
    box.getCenter(center)
    const size = new THREE.Vector3()
    box.getSize(size)
    const maxDim = Math.max(size.x, size.y, size.z)

    mesh.position.sub(center)

    scene.add(new THREE.AmbientLight(0xffffff, 0.5))
    const sun = new THREE.DirectionalLight(0xffffff, 1.0)
    sun.position.set(1, 2, 1.5)
    scene.add(sun)
    const fill = new THREE.DirectionalLight(0x88bbff, 0.4)
    fill.position.set(-1, -0.5, -1)
    scene.add(fill)

    camera.position.set(maxDim * 0.9, maxDim * 0.7, maxDim * 1.2)
    camera.lookAt(0, 0, 0)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.07
    controls.minDistance = maxDim * 0.3
    controls.maxDistance = maxDim * 5

    const handleResize = () => {
      const nw = el.clientWidth, nh = el.clientHeight
      camera.aspect = nw / nh
      camera.updateProjectionMatrix()
      renderer.setSize(nw, nh)
    }
    const ro = new ResizeObserver(handleResize)
    ro.observe(el)

    let animId: number
    const animate = () => {
      animId = requestAnimationFrame(animate)
      controls.update()
      renderer.render(scene, camera)
    }
    animate()

    return () => {
      cancelAnimationFrame(animId)
      ro.disconnect()
      controls.dispose()
      geometry.dispose()
      material.dispose()
      renderer.dispose()
      if (el.contains(renderer.domElement)) el.removeChild(renderer.domElement)
    }
  }, [stl])

  return <div ref={mountRef} className="w-full h-full" />
}
