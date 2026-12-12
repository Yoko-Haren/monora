import {
  WebGLRenderer,
  Scene,
  Group,
  OrthographicCamera,
  Mesh,
  MeshStandardMaterial,
  TorusGeometry,
  CylinderGeometry,
  SphereGeometry,
  HemisphereLight,
  DirectionalLight,
  MathUtils,
  Color,
} from 'three'

// Static lighting and on-demand renders keep the idle viewer off the animation loop.
export function createModel(canvas) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true })
  const scene = new Scene()
  const camera = new OrthographicCamera(-3, 3, 3, -3, 0.1, 50)
  camera.position.set(0, 0.55, 10)
  camera.lookAt(0, 0, 0)
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
  const body = new Group()
  scene.add(body)
  const material = (color, metalness, roughness) =>
    new MeshStandardMaterial({ color, metalness, roughness })
  const metal = material(0xdddddd, 0.59, 0.3)
  const foam = material(0xaaaaaa, 0.02, 0.88)
  const edge = material(0xeeeeee, 0.72, 0.18)
  const port = material(0x222226, 0.35, 0.6)
  const put = (parent, geo, mat, x, y, z) => {
    const mesh = new Mesh(geo, mat)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }
  const hoop = (radius, tube, arc, mat) =>
    put(body, new TorusGeometry(radius, tube, 36, 96, arc), mat, 0, 0.31, 0)
  hoop(1.48, 0.085, Math.PI, edge).scale.z = 3.3
  const band = hoop(1.5, 0.2, Math.PI * 0.84, foam)
  band.rotation.z = 0.08 * Math.PI
  band.scale.z = 1.92
  for (const side of [-1, 1]) {
    const x = side * 1.48
    const arm = put(body, new CylinderGeometry(0.09, 0.074, 0.96, 48), metal, x, -0.14, 0)
    arm.scale.z = 2.2
    const cup = new Group()
    cup.position.set(x - side * 0.21, -0.93, 0)
    cup.rotation.z = -side * 0.13
    body.add(cup)
    const disc = (radius, width, offset, mat) => {
      const mesh = put(
        cup,
        new CylinderGeometry(radius, radius, width, 96),
        mat,
        side * offset,
        0,
        0
      )
      mesh.rotation.z = Math.PI / 2
      return mesh
    }
    const ring = (radius, tube, offset, mat) => {
      const mesh = put(cup, new TorusGeometry(radius, tube, 28, 96), mat, side * offset, 0, 0)
      mesh.rotation.y = Math.PI / 2
      return mesh
    }
    disc(0.92, 0.35, 0, metal)
    ring(0.85, 0.085, 0.16, metal)
    disc(0.85, 0.092, 0.202, metal)
    ring(0.83, 0.012, 0.25, edge)
    disc(0.85, 0.08, -0.19, port)
    ring(0.66, 0.245, -0.36, foam).scale.y = 1.09
    const mark = ring(0.175, 0.012, 0.255, port)
    mark.scale.y = 0.48
    mark.rotateZ(0.55)
    for (let n = -2; n <= 2; n++) {
      const hole = put(cup, new SphereGeometry(0.021, 12, 10), port, 0, 0, 0)
      hole.position.set(0, 0.918 * Math.cos(n * 0.085 + 0.8), 0.918 * Math.sin(n * 0.085 + 0.8))
    }
    if (side === -1) {
      const knob = put(cup, new CylinderGeometry(0.115, 0.115, 0.14, 48), edge, 0, -0.71, 0.67)
      knob.rotation.x = -0.78
    }
  }
  scene.add(new HemisphereLight(0xffffff, 0x9b9ca8, 1.65))
  for (const [x, y, z, intensity] of [
    [-4, 7, 4, 2.15],
    [3, 2, -3, 3.1],
    [2, -3, 4, 0.78],
  ]) {
    const light = new DirectionalLight(0xffffff, intensity)
    light.position.set(x, y, z)
    scene.add(light)
  }
  const render = () => renderer.render(scene, camera)
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas
    if (!w || !h) return
    const range = 2.43 * Math.max(1, h / w)
    Object.assign(camera, {
      left: (-range * w) / h,
      right: (range * w) / h,
      top: range,
      bottom: -range,
    })
    camera.updateProjectionMatrix()
    renderer.setSize(w, h, false)
    render()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  return {
    draw(angle, color) {
      body.rotation.set(0.08, MathUtils.euclideanModulo(angle, Math.PI * 2), -0.16, 'YXZ')
      metal.color.set(color)
      foam.color.copy(new Color(color)).multiplyScalar(0.72)
      render()
    },
    dispose() {
      observer.disconnect()
      scene.traverse((obj) => obj.geometry?.dispose())
      for (const mat of [foam, metal, port, edge]) mat.dispose()
      renderer.dispose()
    },
  }
}
