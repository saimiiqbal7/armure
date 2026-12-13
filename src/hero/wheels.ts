import * as THREE from 'three'

/** Materials whose triangles may belong to a wheel: the tyres and the hubcaps/rims. */
const WHEEL_MAT = /^(tire|mid-chrome)$/i

export type Wheel = { group: THREE.Group; radius: number }

/**
 * The model has no separate wheels: all four tyres are one mesh, and the hubcaps share one too.
 * This splits those meshes into four wheel groups (one per corner, pivoting on its axle) so they can roll.
 * Triangles outside every wheel's cylinder stay where they were, in a remainder mesh.
 *
 * `car` is the car group in its final pose (faces +x, axles along z). Call once, before it moves.
 */
export function splitWheels(car: THREE.Object3D): Wheel[] {
  car.updateMatrixWorld(true)
  const toCar = car.matrixWorld.clone().invert()
  const meshes: THREE.Mesh[] = []
  car.traverse((o) => {
    const m = o as THREE.Mesh
    if (m.isMesh && !Array.isArray(m.material) && WHEEL_MAT.test(m.material.name)) meshes.push(m)
  })
  const tyre = meshes.find((m) => /tire/i.test((m.material as THREE.Material).name))
  if (!tyre) return []

  const local = (m: THREE.Mesh) => new THREE.Matrix4().multiplyMatrices(toCar, m.matrixWorld)
  const quad = (x: number, z: number) => (x > 0 ? 1 : 0) + (z > 0 ? 2 : 0)

  // wheel centres and radii from the tyre vertices, one per quadrant
  const boxes = [0, 1, 2, 3].map(() => new THREE.Box3())
  {
    const pos = tyre.geometry.attributes.position
    const mat = local(tyre)
    const v = new THREE.Vector3()
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mat)
      boxes[quad(v.x, v.z)].expandByPoint(v)
    }
  }
  if (boxes.some((b) => b.isEmpty())) return []
  const wheels = boxes.map((b) => {
    const c = b.getCenter(new THREE.Vector3())
    const group = new THREE.Group()
    group.position.copy(c)
    car.add(group)
    return { group, radius: (b.max.y - b.min.y) / 2, centre: c, halfWidth: (b.max.z - b.min.z) / 2 }
  })

  const a = new THREE.Vector3()
  const b = new THREE.Vector3()
  const c = new THREE.Vector3()
  const mid = new THREE.Vector3()
  for (const mesh of meshes) {
    const src = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry
    const mat = local(mesh)
    const nmat = new THREE.Matrix3().getNormalMatrix(mat)
    const pos = src.attributes.position
    // triangle -> wheel index (0..3) or 4 for the remainder
    const owner = new Uint8Array(pos.count / 3)
    for (let t = 0; t < owner.length; t++) {
      a.fromBufferAttribute(pos, t * 3).applyMatrix4(mat)
      b.fromBufferAttribute(pos, t * 3 + 1).applyMatrix4(mat)
      c.fromBufferAttribute(pos, t * 3 + 2).applyMatrix4(mat)
      mid.copy(a).add(b).add(c).divideScalar(3)
      const w = wheels[quad(mid.x, mid.z)]
      const inside = Math.hypot(mid.x - w.centre.x, mid.y - w.centre.y) <= w.radius * 1.06 && Math.abs(mid.z - w.centre.z) <= w.halfWidth + 0.06
      owner[t] = inside ? quad(mid.x, mid.z) : 4
    }

    // rebuild one geometry per owner, in that owner's space (wheel: centred on its axle; remainder: car space)
    for (let k = 0; k <= 4; k++) {
      const tris: number[] = []
      owner.forEach((o, t) => o === k && tris.push(t))
      if (!tris.length) continue
      const geo = new THREE.BufferGeometry()
      const offset = k < 4 ? wheels[k].centre : new THREE.Vector3()
      for (const name of Object.keys(src.attributes)) {
        const attr = src.attributes[name] as THREE.BufferAttribute
        const size = attr.itemSize
        const out = new Float32Array(tris.length * 3 * size)
        const v = new THREE.Vector3()
        let o = 0
        for (const t of tris)
          for (let j = 0; j < 3; j++) {
            const i = t * 3 + j
            if (name === 'position') {
              v.fromBufferAttribute(attr, i).applyMatrix4(mat).sub(offset)
              out.set([v.x, v.y, v.z], o)
            } else if (name === 'normal') {
              v.fromBufferAttribute(attr, i).applyMatrix3(nmat).normalize()
              out.set([v.x, v.y, v.z], o)
            } else for (let s = 0; s < size; s++) out[o + s] = attr.getComponent(i, s)
            o += size
          }
        geo.setAttribute(name, new THREE.BufferAttribute(out, size))
      }
      const part = new THREE.Mesh(geo, mesh.material)
      part.castShadow = mesh.castShadow
      part.receiveShadow = mesh.receiveShadow
      ;(k < 4 ? wheels[k].group : car).add(part)
    }
    mesh.removeFromParent()
    if (src !== mesh.geometry) src.dispose()
  }

  return wheels.map(({ group, radius }) => ({ group, radius }))
}

/** Roll every wheel to match `distance` travelled along +x (metres). */
export function rollWheels(wheels: Wheel[], distance: number) {
  for (const w of wheels) w.group.rotation.z = -distance / w.radius
}
