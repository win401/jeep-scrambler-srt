import * as T from 'three'
import {batch,box,disc,group,rod, type Palette} from './model/parts'

export function weathering(p:Palette){
  for(const material of [p.paint,p.trim,p.tire,p.lugs]){
    material.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 sandPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nsandPos=(modelMatrix*vec4(position,1.)).xyz;')
      shader.fragmentShader='varying vec3 sandPos;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        float grit=fract(sin(dot(floor(sandPos*240.),vec3(13.3,64.7,21.1)))*4387.2);
        float streak=sin(sandPos.x*19.+sandPos.z*11.)*.025+sin(sandPos.y*57.+sandPos.x*2.)*.023;
        float layer=(1.-smoothstep(.28,1.12,sandPos.y+streak+grit*.16))*(.065+.33*pow(grit,6.));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.41,.185,.075),layer);
      `)
    }
  }
}

export function campsite(car:T.Group,p:Palette){
  const gear=group(car,'Field kit',[2.46,.91,0])
  box(gear,p.fabric,[0,.134,-.19],[.37,.27,.53],.026)
  box(gear,p.steel,[0,.28,-.19],[.38,.048,.54],.016)
  for(const z of [-.38,0])box(gear,p.black,[.19,.236,z],[.03,.081,.042],.006)
  box(gear,p.leather,[.04,.012,.246],[.38,.028,.52],.011)
  const light=new T.MeshStandardMaterial({color:0xffe9aa,emissive:0xffaf43,emissiveIntensity:5})
  const lantern=group(gear,'Lantern',[.08,.015,.31])
  lantern.rotation.x=-Math.PI/2
  disc(lantern,p.black,[0,0,.04],.064,.067)
  disc(lantern,light,[0,0,.14],.042,.14)
  disc(lantern,p.black,[0,0,.22],.073,.023)
  for(const s of [-1,1])rod(lantern,p.black,[s*.057,0,.05],[s*.057,0,.22],.005)
  batch(gear)
  const flame=new T.PointLight(0xff7c25,0,9,1.6)
  flame.position.set(3.65,.78,2.15)
  car.add(flame)
  const lamp=new T.PointLight(0xffab4c,0,1.3)
  lamp.position.set(.11,.26,.315)
  gear.add(lamp)
  return (progress:number,flicker:number)=>{
    gear.visible=progress>.001
    gear.scale.setScalar(progress)
    flame.intensity=flicker
    lamp.intensity=.47*progress
  }
}
