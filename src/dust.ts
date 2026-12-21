import * as T from 'three'
import {axles,trackHalf} from './model/wheels'

// Two pairs of emitters, anchored at the contact patches in vehicle space.
export function dustTrail(scene:T.Scene){
  const count=3400
  const stream=new Float32Array(count*3)
  const seed=new Float32Array(count*4)
  for(let i=0;i<count;i++){
    stream.set([axles[i%2],0,i%4<2?trackHalf:-trackHalf],i*3)
    seed.set([Math.random(),Math.random(),Math.random(),Math.random()],i*4)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(stream,3))
  geometry.setAttribute('seed',new T.BufferAttribute(seed,4))
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{phase:{value:0},amount:{value:0},scale:{value:1}},
    vertexShader:`
      attribute vec4 seed;
      uniform float phase,amount,scale;
      varying float opacity;
      varying float dust;
      void main(){
        float t=fract(phase*(.64+seed.y*.72)+seed.x);
        float rear=step(0.,position.x);
        dust=step(.24,seed.w);
        vec3 pos=position;
        pos.x+=.07+t*(2.3+seed.z*2.9)*(0.4+rear);
        pos.y=.035+(seed.y+.12)*(sin(t*2.8)+t*t*.73)*(.47+.78*rear);
        pos.z+=(seed.w-.37)*(t*2.3+.28);
        vec4 eye=modelViewMatrix*vec4(pos,1.);
        gl_Position=projectionMatrix*eye;
        float radius=mix(.008+seed.y*.007,.095+t*.55,dust);
        gl_PointSize=clamp(radius*scale*projectionMatrix[1][1]/-eye.z,1.,165.);
        opacity=amount*pow(1.-t,1.65)*(.32+rear)*mix(.86,.083,dust);
      }`,
    fragmentShader:`
      varying float opacity;
      varying float dust;
      void main(){
        vec2 xy=gl_PointCoord*2.-1.;
        float falloff=pow(max(0.,1.-dot(xy,xy)),2.);
        gl_FragColor=vec4(mix(vec3(.43,.21,.08),vec3(.91,.54,.28),dust),opacity*falloff);
      }`
  })
  const cloud=new T.Points(geometry,material)
  cloud.frustumCulled=false
  cloud.renderOrder=3
  scene.add(cloud)
  return {
    update(phase:number,amount:number,height:number){
      cloud.visible=amount>.002
      material.uniforms.phase.value=phase
      material.uniforms.amount.value=amount
      material.uniforms.scale.value=height
    },
    dispose(){material.dispose();geometry.dispose()}
  }
}
