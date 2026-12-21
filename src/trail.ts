import * as T from 'three'

const {sin,cos,abs}=Math
const {smoothstep}=T.MathUtils
const path=(s:number)=>3.8*sin(.084*s)+1.55*sin(.14*s+.8)
const level=(s:number)=>.34*sin(s*.094)+.09*cos(s*.36)
function height(x:number,s:number){
  const bank=smoothstep(abs(x),1.6,14)
  return level(s)+.04*sin(x*1.2+s*.75)+bank*(1.1+.87*sin(.29*x+.12*s)+.42*cos(.56*x-.44*s)+.26*sin(x*1.6+s*.56))
}

// The camera, wheel ruts, rock beds and shoulders share the same curved centerline.
export function trail(ready:()=>void){
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(63,1,.045,130)
  const map=new T.TextureLoader().load(new URL('./trailbed.webp',import.meta.url).href,ready)
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=8
  const earth=new T.PlaneGeometry(200,340,240,480)
  const {position,uv}=earth.attributes
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),s=position.getY(i)+156
    position.setXYZ(i,x+path(s),height(x,s),-s)
    uv.setXY(i,x/9+.5,s/10)
  }
  earth.computeVertexNormals()
  const soil=new T.MeshLambertMaterial({map,color:0xd6b79c,transparent:true,toneMapped:false})
  soil.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
      'diffuseColor.a *= 1.0-smoothstep(29.,84.,vFogDepth);\n#include <opaque_fragment>')
  }
  const ground=new T.Mesh(earth,soil)
  ground.renderOrder=-2
  scene.add(ground)
  scene.fog=new T.FogExp2(0xb45a32,.026)
  const sun=new T.DirectionalLight(0xffd19b,2.7)
  sun.position.set(7,4,-6)
  scene.add(sun,new T.HemisphereLight(0xfff1ed,0xad6253,1.46))
  let state=242
  const rand=()=> (state=state*16807%2147483647)/2147483647
  const count=3800
  function rocks(n:number,detail:number){
    const rock=new T.IcosahedronGeometry(1,detail)
    const vertices=rock.attributes.position
    for(let i=0;i<vertices.count;i++){
      const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i)
      const r=1+.12*sin(x*5+y*6+z*12)+.07*cos(y*28)+.03*sin(53*x+65*z)
      vertices.setXYZ(i,x*r,Math.min(.71,y*r)+x*.14+sin(z*13+x*19)*.04,z*r)
    }
    rock.computeVertexNormals()
    const material=new T.MeshLambertMaterial({map,toneMapped:false,transparent:true})
    material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
        'diffuseColor.a *= 1.0-smoothstep(23.,56.,vFogDepth);\n#include <opaque_fragment>')
    }
    const mesh=new T.InstancedMesh(rock,material,n)
    mesh.renderOrder=-1
    return mesh
  }
  const boulders=rocks(125,12),stones=rocks(count-125,1)
  const shadows=new T.InstancedMesh(new T.CircleGeometry(1,12),new T.MeshBasicMaterial({color:0x341b14,opacity:.65,transparent:true,depthWrite:false}),count)
  const o=new T.Object3D()
  for(let i=0;i<count;i++){
    const s=rand()*250
    const big=i<125
    const radius=big?.5+rand()*2.9:.025+rand()**4*.55
    const x=(i%2?1:-1)*((big?7:1.55)+rand()**2*(big?22:11)+radius)
    o.position.set(path(s)+x,height(x,s)-radius*.12,-s)
    o.rotation.set(rand()*.32,rand()*6,.14-rand()*.28)
    o.scale.set(radius,(big?.5+rand()*.86:.48+rand()*.48)*radius,radius*(.75+rand()))
    o.updateMatrix()
    const mesh=big?boulders:stones
    const idx=big?i:i-125
    mesh.setMatrixAt(idx,o.matrix)
    mesh.setColorAt(idx,new T.Color(0xb6a195).multiplyScalar(.32+rand()*.65))
    o.position.x-=radius*.54
    o.position.y+=radius*.12+.012
    o.scale.set(radius*1.7,radius*1.12,1)
    o.rotation.set(-Math.PI/2,0,.54)
    o.updateMatrix()
    shadows.setMatrixAt(i,o.matrix)
  }
  scene.add(boulders,stones,shadows)
  return {
    render(renderer:T.WebGLRenderer,w:number,h:number,t:number,look:number,stage:HTMLElement){
      const s=4+154*t
      const turn=(path(s+9)-path(s))/9
      const jolt=sin(s*2.7)*.012+.007*cos(s*5.4)
      camera.aspect=w/h
      camera.fov=w<h?74:61
      camera.updateProjectionMatrix()
      camera.position.set(path(s)-.23,level(s)+1.64+jolt,-s)
      camera.rotation.set(-.145+.009*sin(s*.4),-turn*.84-look*.095,.022*sin(.14*s)+jolt*.2,'YXZ')
      stage.style.setProperty('--bend',(-turn*6-look*2)+'%')
      stage.style.setProperty('--steer',(turn*3.2+jolt*14)+'deg')
      stage.style.setProperty('--shake',(-jolt*37)+'%')
      renderer.render(scene,camera)
    },
    dispose(){
      map.dispose()
      for(const mesh of [ground,boulders,stones,shadows]){
        mesh.geometry.dispose()
        mesh.material.dispose()
        if(mesh instanceof T.InstancedMesh)mesh.dispose()
      }
    }
  }
}
