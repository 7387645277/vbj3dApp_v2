import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

import fragment from "./Shaders/Blood/fragment.glsl"
import vertex from "./Shaders/Blood/vertex.glsl"

const BOUNDS = 6
const HALF_BOUNDS = BOUNDS * 0.5

const scene = new THREE.Scene()

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 100)

camera.position.set(0,4,5)
scene.add(camera)

const canvas = document.querySelector('canvas.my3dApp')

const renderer = new THREE.WebGLRenderer({
canvas: canvas,
antialias: true
})

renderer.setSize(window.innerWidth, window.innerHeight)


// LIGHT
const light = new THREE.DirectionalLight(0xffffff,1)
light.position.set(5,5,5)
scene.add(light)


// BLOOD SURFACE
const textureLoader = new THREE.TextureLoader()
const bloodTexture = textureLoader.load('/textures/blood2.jpg')
const bloodGeometry = new THREE.PlaneGeometry(6,6,128,128)

const bloodMaterial = new THREE.ShaderMaterial({
            vertexShader: vertex,
            fragmentShader: fragment,
            uniforms:{
                    uRippleTime:{value:0},
                    uRippleCenter:{value:new THREE.Vector2(0.5,0.5)},
                    uRippleRadius:{value:0},
                    uTexture:{value:bloodTexture}
                    },
            side:THREE.DoubleSide
})

const bloodMesh = new THREE.Mesh(bloodGeometry,bloodMaterial)
bloodMesh.rotation.x = -Math.PI * 0.5
scene.add(bloodMesh)


// POOL BORDER
const borderGeom = new THREE.TorusGeometry(4.2,0.1,12,4)
borderGeom.rotateX(Math.PI*0.5)
borderGeom.rotateY(Math.PI*0.25)

const poolBorder = new THREE.Mesh(
borderGeom,
new THREE.MeshStandardMaterial({color:0x908877, roughness:0.2})
)

scene.add(poolBorder)


// ---------------- GLTF MODEL ----------------
let duckModel = null
const duckVelocity = new THREE.Vector3()
const gltfLoader = new GLTFLoader()

gltfLoader.load("/duck/scene.gltf",(gltf)=>{

    duckModel = gltf.scene
    duckModel.scale.set(0.3,0.3,0.3)
    duckModel.position.set(0,-0.1,0)

    scene.add(duckModel)
})


// CONTROLS
const controls = new OrbitControls(camera,canvas)
controls.enableDamping = true

// RAYCAST
const raycaster = new THREE.Raycaster()
const mouse = new THREE.Vector2()
const clock = new THREE.Clock()

const RIPPLE_DURATION = 2.0
let rippleStartTime = -10

window.addEventListener('click',(event)=>{

    mouse.x = (event.clientX / window.innerWidth)*2 - 1
    mouse.y = -(event.clientY / window.innerHeight)*2 + 1

    raycaster.setFromCamera(mouse,camera)

    const intersects = raycaster.intersectObject(bloodMesh)

    if(intersects.length>0){
        const uv = intersects[0].uv
        bloodMaterial.uniforms.uRippleCenter.value.copy(uv)
        rippleStartTime = clock.getElapsedTime()
    }
})


// FLOATING VARIABLES
const normal = new THREE.Vector3()
const targetQuat = new THREE.Quaternion()


// ANIMATION LOOP
const renderloop = ()=>{

    const elapsedTime = clock.getElapsedTime()

    let timeSinceClick = elapsedTime - rippleStartTime
    if(timeSinceClick < 0) timeSinceClick = 0
    if(timeSinceClick > RIPPLE_DURATION) timeSinceClick = 0

    bloodMaterial.uniforms.uRippleTime.value = timeSinceClick
    bloodMaterial.uniforms.uRippleRadius.value = timeSinceClick * 1.5

    // FLOATING LOGIC
    if(duckModel && timeSinceClick > 0){

    const center = bloodMaterial.uniforms.uRippleCenter.value

    // world -> UV
    const uv = new THREE.Vector2(
    (duckModel.position.x + 3) / 6,
    (duckModel.position.z + 3) / 6
    )

    const dist = uv.distanceTo(center)

    const radius = timeSinceClick * 1.5;
    const band = THREE.MathUtils.smoothstep(dist, radius - 0.2, radius);
    const wave = Math.sin(30.0 * dist - timeSinceClick * 6.0)

    // HEIGHT
    const height = wave * band * 0.05
    duckModel.position.y = height;

    // SLOPE
    const eps = 0.02

    const distX = new THREE.Vector2(uv.x+eps,uv.y).distanceTo(center)
    const waveX = Math.sin(30.0 * distX - timeSinceClick * 6.0)

    const distZ = new THREE.Vector2(uv.x,uv.y+eps).distanceTo(center)
    const waveZ = Math.sin(30.0 * distZ - timeSinceClick * 6.0)

    const heightX = waveX * band * 0.25
    const heightZ = waveZ * band * 0.25

    const slopeX = (heightX - height) / eps
    const slopeZ = (heightZ - height) / eps

    // NORMAL
    normal.set(-slopeX,1,-slopeZ).normalize()

    targetQuat.setFromUnitVectors(new THREE.Vector3(0,1,0), normal)

    duckModel.quaternion.slerp(targetQuat,0.1)

    duckVelocity.x += normal.x * 0.01
    duckVelocity.z += normal.z * 0.01

    duckVelocity.multiplyScalar(0.98)

    duckModel.position.add(duckVelocity)

    // limit duck
    const limit = HALF_BOUNDS - 0.3

    if(duckModel.position.x < -limit)
    {
        duckModel.position.x = -limit
        duckVelocity.x *= -0.3
    }

    if(duckModel.position.x > limit)
    {
        duckModel.position.x = limit
        duckVelocity.x *= -0.3
    }

    if(duckModel.position.z < -limit)
    {
        duckModel.position.z = -limit
        duckVelocity.z *= -0.3
    }

    if(duckModel.position.z > limit)
    {
        duckModel.position.z = limit
        duckVelocity.z *= -0.3
    }
    }

    controls.update()
    renderer.render(scene,camera)
    requestAnimationFrame(renderloop)
}

renderloop()


// RESIZE
// window.addEventListener('resize',()=>{

//     camera.aspect = window.innerWidth / window.innerHeight
//     camera.updateProjectionMatrix()

//     renderer.setSize(window.innerWidth,window.innerHeight)

// })

