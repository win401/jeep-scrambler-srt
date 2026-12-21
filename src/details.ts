import * as T from 'three'
import {batch,box,disc,group,rod, type Palette} from './model/parts'

// Keep deposits in assembly space: tread rolls through the contact patch without sliding through the dirt.
const patina = /* glsl */ `
  varying vec3 partPos;
  varying float groundHeight;
  float grit(vec3 p){
    p=fract(p*.1031);
    p+=dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
  }
  float mottling(vec2 uv){
    vec2 f=fract(uv);
    f=f*f*(3.-2.*f);
    vec3 i=vec3(floor(uv),0.);
    return mix(mix(grit(i),grit(i+vec3(1,0,0)),f.x),
               mix(grit(i+vec3(0,1,0)),grit(i+vec3(1,1,0)),f.x),f.y);
  }
`
const deposits = /* glsl */ `
  vec2 surface=partPos.xy+partPos.z*vec2(.67,.82);
  float patches=mottling(surface*15.)*.62+mottling(surface*64.)*.38;
  float flecks=grit(floor(partPos*360.));
  float deposit=smoothstep(.28,.93,patches*.79+flecks*.21);
  #ifdef RUBBER
    float radius=length(partPos.xy);
    float shoulder=smoothstep(.345,.435,radius);
    float grooves=1.-smoothstep(.452,.479,radius);
    float dust=(.009+.105*shoulder)*deposit*(.5+.8*grooves);
    diffuseColor.rgb*=.72+.28*smoothstep(.025,.16,groundHeight);
  #else
    float low=1.-smoothstep(.45,1.05,partPos.y+.18*(patches-.5));
    float dust=low*(.012+.14*deposit);
  #endif
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.138,.066),dust);
`
// Small changes in the stamping catch the horizon along the shoulder and around the handle.
const stamping = /* glsl */ `
  float side=smoothstep(.81,.832,abs(partPos.z))*(1.-smoothstep(.844,.87,abs(partPos.z)));
  vec2 handle=(partPos.xy-vec2(.237,1.222))/vec2(.109,.064);
  float d=length(handle);
  vec2 slope=-handle*exp(-abs(d-1.)*5.)*.31;
  slope.y+=.076*exp(-abs(partPos.y-1.297)*58.)-.087*exp(-abs(partPos.y-.758)*31.);
  slope.x+=.024*sin(partPos.x*5.2)+.041*sin(partPos.x*2.4);
  slope+=vec2(.006*sin(partPos.x*18.),.012*sin(partPos.y*22.+partPos.x*2.));
  normal=normalize(normal+vPanelX*slope.x*side+vPanelY*slope.y*side);
  nonPerturbedNormal=normal;
  diffuseColor.rgb*=1.-side*.45*(1.-smoothstep(.55,1.08,d));
  float sill=1.-smoothstep(.54,.91,partPos.y);
  float arch=1.-smoothstep(.32,.66,abs(partPos.x-1.51));
  float lip=exp(-abs(partPos.y-1.19)*15.)*arch;
  diffuseColor.rgb*=1.-side*(sill*.52+lip*.38);
`

// Reflect the story backdrop in the clear coat. The studio uses its own HDR lighting.
const desertReflection = /* glsl */ `
  vec3 eye=normalize(vViewPosition);
  vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
  vec2 panorama=vec2(.63+.36*ray.x,.52+.63*ray.y);
  vec3 canyon=texture2D(uDesert,panorama,1.35).rgb;
  float grazing=pow(1.-clamp(dot(eye,normal),0.,1.),4.);
  float sky=1.-smoothstep(.36,.69,abs(ray.y));
  outgoingLight+=canyon*(.22+.31*grazing)*sky*uSunset*(1.-dust);
`
export function weathering(p:Palette,reflection?:{map:T.Texture,sunset:T.Uniform<number>}){
  for(const material of [p.paint,p.trim,p.tire,p.lugs]){
    const rubber=material===p.tire||material===p.lugs
    const painted=material===p.paint
    material.customProgramCacheKey=()=>rubber?'rubber':painted?'enamel':'trim'
    material.onBeforeCompile=shader=>{
      if(rubber)shader.defines={...shader.defines,RUBBER:1}
      const axes=painted?'varying vec3 vPanelX, vPanelY;\n':''
      shader.vertexShader=axes+'varying vec3 partPos; varying float groundHeight;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        partPos=position;
        groundHeight=(modelMatrix*vec4(position,1.)).y;
        #ifdef RUBBER
          vec3 up=vec3(modelMatrix[0].y,modelMatrix[1].y,modelMatrix[2].y);
          transformed+=up*max(0.,.001-groundHeight);
          transformed.z*=1.+.061*(1.-smoothstep(.0,.094,groundHeight));
        #endif
        ${painted?'vPanelX=normalize(normalMatrix[0]); vPanelY=normalize(normalMatrix[1]);':''}
      `)
      shader.fragmentShader=axes+patina+shader.fragmentShader
        .replace('#include <color_fragment>','#include <color_fragment>\n'+deposits)
        .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor+=dust*1.3;')
      if(!painted)return
      shader.fragmentShader=shader.fragmentShader
        .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+stamping)
      if(reflection){
        shader.uniforms.uDesert={value:reflection.map}
        shader.uniforms.uSunset=reflection.sunset
        shader.fragmentShader='uniform sampler2D uDesert; uniform float uSunset;\n'+shader.fragmentShader
          .replace('#include <opaque_fragment>',desertReflection+'\n#include <opaque_fragment>')
      }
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
