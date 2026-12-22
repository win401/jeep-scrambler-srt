import * as T from 'three'
import {box,group,mesh,panel,PI,sides,type Palette,type XY,type XYZ} from './parts'

type Ctx=CanvasRenderingContext2D
const {sin,cos,atan,round,abs,min,max}=Math
const white='#f8fcff',muted='#a2bac9',amber='#ff822b',warm='#ffb46e'
const clamp=(v:number)=>min(1,max(0,v))
// The navigator uses the same centreline, elevation and distance parameter as trail.ts.
const course=(s:number)=>3.8*sin(.084*s)+1.55*sin(.14*s+.8)
const level=(s:number)=>.34*sin(s*.094)+.09*cos(s*.36)
const end=158

function canvas(w:number,h:number){
  const image=document.createElement('canvas')
  image.width=w
  image.height=h
  const ctx=image.getContext('2d',{alpha:false})!
  ctx.lineJoin='round'
  ctx.lineCap='round'
  return ctx
}
function text(c:Ctx,t:string,x:number,y:number,size:number,color=white,weight=600,align:CanvasTextAlign='center'){
  c.fillStyle=color
  c.textAlign=align
  c.textBaseline='middle'
  c.font=weight+' '+size+'px Arial, sans-serif'
  c.fillText(t,x,y)
}
function line(c:Ctx,points:XY[],color:string,width:number){
  c.beginPath()
  for(const [x,y] of points)c.lineTo(x,y)
  c.strokeStyle=color
  c.lineWidth=width
  c.stroke()
}
function area(c:Ctx,points:XY[],color:string){
  c.beginPath()
  for(const [x,y] of points)c.lineTo(x,y)
  c.closePath()
  c.fillStyle=color
  c.fill()
}
function arc(c:Ctx,x:number,y:number,r:number,a:number,b:number,color:string,width:number){
  c.beginPath()
  c.arc(x,y,r,a,b)
  c.strokeStyle=color
  c.lineWidth=width
  c.stroke()
}
function backing(c:Ctx){
  const w=c.canvas.width,h=c.canvas.height
  const shade=c.createLinearGradient(0,0,0,h)
  shade.addColorStop(0,'#14212c'); shade.addColorStop(.48,'#090f14'); shade.addColorStop(1,'#070a0e')
  c.fillStyle=shade
  c.fillRect(0,0,w,h)
}
function glare(c:Ctx){
  const w=c.canvas.width,h=c.canvas.height
  const tint=c.createLinearGradient(w*.17,0,w*.65,h)
  tint.addColorStop(0,'#b2dff009')
  tint.addColorStop(.48,'#b2dff00e')
  tint.addColorStop(.49,'#b2dff003')
  tint.addColorStop(1,'#b2dff000')
  c.fillStyle=tint
  c.fillRect(0,0,w,h)
}

function drawCluster(c:Ctx,speed:number,heading:number,turn:number,t:number){
  backing(c)
  const shifts=[28,48,72,100,137,174,220]
  const gear=speed<1?0:min(7,1+shifts.filter(x=>speed>x).length)
  const rpm=gear?min(7200,max(960,speed/shifts[gear-1]*5770)):880
  const needle=rpm/8000
  const x=165,y=164,a=PI*.78,sweep=PI*1.44
  const radial=(r:number,k:number):XY=>[x+r*cos(a+sweep*k),y+r*sin(a+sweep*k)]
  // A physical rev counter scale, with independent redline marks and a live gear readout.
  arc(c,x,y,133,a,a+sweep,'#364754',16)
  arc(c,x,y,133,a+sweep*.82,a+sweep,'#992f2d',16)
  arc(c,x,y,133,a,a+sweep*needle,amber,16)
  for(let i=0;i<=40;i++){
    const f=i/40
    line(c,[radial(124,f),radial(i%5?119:110,f)],i>=34?'#ff7360':i%5?'#6d818f':white,i%5?2:4)
    if(i%5===0){
      const [u,v]=radial(92,f)
      text(c,String(i/5),u,v,21,i>=35?'#ff7669':muted)
    }
  }
  area(c,[radial(111,needle-.013),radial(150,needle),radial(111,needle+.013)],white)
  text(c,gear?'D'+gear:'N',x,y-4,62)
  text(c,String(round(rpm/10)*10),x,222,31,white)
  text(c,'RPM',x,257,20,muted)
  // Keep essential figures in the upper band, above the steering rim at driver eye height.
  text(c,String(round(speed)),506,88,145,white,700)
  text(c,'km/h',670,116,31,muted)
  for(const s of sides){
    const x=544+s*193
    line(c,[[x+s*16,40],[x,119],[x+s*16,192]],'#415363',3)
    line(c,[[x+s*9,78],[x,119],[x+s*4,137]],amber,5)
  }
  // Fixed lubber line over a rotating compass card.
  const cx=916,cy=178
  arc(c,cx,cy,134,-PI*.99,-PI*.01,'#445462',3)
  for(let j=-18;j<27;j++){
    const angle=j*10-heading
    if(abs(angle)>88)continue
    const a=angle*PI/180
    const point=(r:number):XY=>[cx+sin(a)*r,cy-cos(a)*r]
    line(c,[point(133),point(j%3?123:114)],j%9?'#879ba7':amber,j%3?2:5)
    if(j%9===0){
      const [u,v]=point(93)
      text(c,['N','E','S','W'][((j/9)%4+4)%4],u,v,25,j===0?warm:white,700)
    }
  }
  area(c,[[cx-11,21],[cx+11,21],[cx,41]],amber)
  text(c,String(((round(heading)%360)+360)%360).padStart(3,'0')+'°',cx,163,58)
  text(c,'HEADING',cx,218,21,muted)
  const p=clamp(t)
  line(c,[[381,158],[707,158]],'#31414e',5)
  if(p>0)line(c,[[381,158],[381+326*p,158]],amber,5)
  text(c,'4H',353,286,29,warm,700,'left')
  text(c,'TRAIL',544,286,24,muted)
  text(c,round(p*100)+'%',735,286,26,white,600,'right')
  // Vehicle heading and actual steering input are distinct on bends.
  c.save()
  c.translate(cx,266)
  c.rotate(-turn*.52)
  line(c,[[-53,0],[53,0]],'#889eac',4)
  line(c,[[-23,0],[23,0]],amber,6)
  c.restore()
  glare(c)
}

// Render terrain once. Continuous hill shading and isolines share a scalar height field.
// This leaves only a viewport blit, the moving pointer and live telemetry for each update.
const mapWidth=640, mapHeight=2160, metres=10
const mapY=(s:number)=>1860-s*metres
const mapX=(s:number)=>318+metres*course(s)
function terrain(){
  const c=canvas(mapWidth,mapHeight)
  const image=c.createImageData(mapWidth,mapHeight)
  const row=new Float32Array(mapWidth)
  for(let y=0;y<mapHeight;y++){
    const s=(1860-y)/metres
    let previous=0
    const hill=level(s),centre=course(s)
    for(let x=0;x<mapWidth;x++){
      const u=(x-318)/metres-centre
      const bank=clamp((abs(u)-1.6)/12.4)
      const h=hill+.036*sin(u*1.2+s*.75)+bank*bank*(3-2*bank)*
        (1.5+.87*sin(.29*u+.12*s)+.42*cos(.56*u-.44*s)+.24*sin(.53*u+.23*s))+.034*cos(.9*u)
      const relief=max(-1,min(1,(row[x]-previous)*11))
      const iso=h*4
      const ridge=max(0,1-abs(iso-round(iso))/.105)*(round(iso)%4?23:43)
      const fog=12*bank+relief*14+ridge
      const i=(y*mapWidth+x)*4
      image.data[i]=24+fog
      image.data[i+1]=39+fog
      image.data[i+2]=46+fog
      image.data[i+3]=255
      previous=row[x]=h
    }
  }
  c.putImageData(image,0,0)
  const route:XY[]=[]
  for(let s=4;s<=end;s+=.5)route.push([mapX(s),mapY(s)])
  line(c,route,'#091219',24)
  line(c,route,amber,12)
  line(c,route,'#ffbf76',3)
  for(let s=24;s<end-15;s+=30){
    c.save()
    c.translate(mapX(s),mapY(s))
    c.rotate(atan((course(s+2)-course(s-2))/4))
    line(c,[[-8,5],[0,-6],[8,5]],white,4)
    c.restore()
  }
  arc(c,mapX(end),mapY(end),14,0,2*PI,white,8)
  return c.canvas
}
function drawMap(c:Ctx,base:HTMLCanvasElement,t:number,turn:number){
  const s=4+154*t,heading=atan(turn)
  const y=mapY(s),x=mapX(s)
  backing(c)
  c.drawImage(base,0,y-279,640,480,0,0,640,480)
  const shade=c.createLinearGradient(0,0,0,480)
  shade.addColorStop(0,'#061017e8');shade.addColorStop(.2,'#06101700')
  shade.addColorStop(.8,'#06101700');shade.addColorStop(1,'#061017ca')
  c.fillStyle=shade
  c.fillRect(0,0,640,480)
  text(c,'TRAIL MAP',31,42,31,white,700,'left')
  text(c,'N',589,42,27,white)
  area(c,[[581,79],[589,57],[597,79],[589,75]],warm)
  line(c,[[31,432],[31,441],[131,441],[131,432]],white,3)
  text(c,'10 m',81,417,21,white)
  c.save()
  c.translate(x,279)
  c.rotate(heading)
  c.fillStyle='#73cfff36'
  c.beginPath();c.arc(0,0,46,0,PI*2);c.fill()
  area(c,[[-27,27],[0,-39],[27,27],[0,15]],'#081522')
  area(c,[[-21,21],[0,-32],[21,21],[0,10]],white)
  c.restore()
  line(c,[[640,0],[640,480]],'#41535d',3)
  text(c,'REMAINING',808,57,27,muted)
  const left=round(end-s)
  text(c,left+' m',808,135,66,white,700)
  line(c,[[678,197],[934,197]],'#384751',3)
  text(c,'ELEVATION',807,242,25,muted)
  const route:XY[]=[]
  for(let i=0;i<=154;i++)route.push([679+255*i/154,340-level(i+4)*100])
  line(c,route,'#56707d',5)
  if(t>.01)line(c,route.slice(0,round(t*154)+1),amber,6)
  const marker=679+255*t
  line(c,[[marker,281],[marker,392]],white,2.5)
  arc(c,marker,340-level(s)*100,7,0,2*PI,warm,6)
  text(c,'4H',679,438,27,warm,700,'left')
  text(c,'OFF ROAD',932,438,24,white,600,'right')
  glare(c)
}

// The housing is built in screen space, then tipped back about its lower edge.
// CanvasTexture stays on the material after batch() flattens the dashboard.
function display(cab:T.Group,p:Palette,center:XYZ,wide:boolean,metal:T.Material,glass:T.Material){
  const frame=group(cab,wide?'Driver display':'Terrain navigator',center)
  frame.rotation.order='YXZ'
  frame.rotation.y=PI/2-(wide?0:.1)
  frame.rotation.x=wide?-.15:-.17
  const w=wide?.437:.375,h=wide?.132:.184
  const a=w*.5,b=h*.5
  const contour=(u:number,v:number,notch:number):XY[]=>[
    [-u+notch,-v],[u-notch,-v],[u,-v+notch],[u,v-notch],
    [u-notch,v],[-u+notch,v],[-u,v-notch],[-u,-v+notch],
  ]
  panel(frame,p.trim,contour(a+.017,b+.015,.02),-.039,.06,.006)
  panel(frame,metal,contour(a+.014,b+.012,.016),-.008,.009,.002)
  panel(frame,p.black,contour(a+.012,b+.01,.014),-.004,.006,.0015)
  panel(frame,p.dark,contour(a+.006,b+.006,.008),-.001,.004,.001)
  if(wide){
    // A cantilevered brow with a satin underside and two machined end returns.
    box(frame,p.leather,[0,b+.018,-.028],[w+.052,.021,.108],.009)
    box(frame,p.black,[0,b+.009,.012],[w+.04,.006,.03],.002)
    box(frame,metal,[0,b+.015,.026],[w+.033,.002,.002],.0007)
    for(const side of sides){
      box(frame,p.trim,[side*(a+.018),-.002,-.018],[.012,h+.014,.064],.005)
      box(frame,metal,[side*(a+.012),-.001,.003],[.002,h-.014,.004],.0009)
    }
  }
  const ctx=wide?canvas(1088,328):canvas(960,480)
  const map=new T.CanvasTexture(ctx.canvas)
  map.colorSpace=T.SRGBColorSpace
  map.generateMipmaps=false
  map.minFilter=T.LinearFilter
  map.anisotropy=4
  const lit=new T.MeshBasicMaterial({map,toneMapped:false})
  mesh(frame,new T.PlaneGeometry(w,h),lit,[0,0,.0028])
  mesh(frame,new T.PlaneGeometry(w+.006,h+.006),glass,[0,0,.0042])
  return {ctx,map}
}

export function instruments(cab:T.Group,p:Palette){
  const metal=new T.MeshStandardMaterial({color:0x81868a,roughness:.295,metalness:.91})
  const glass=new T.MeshStandardMaterial({
    color:0x263443,roughness:.085,metalness:.72,transparent:true,opacity:.135,
    depthWrite:false,envMapIntensity:.71,
  })
  const cluster=display(cab,p,[-.312,1.477,.354],true,metal,glass)
  const nav=display(cab,p,[-.284,1.361,-.104],false,metal,glass)
  const base=terrain()
  let previous=-100,steering=-100,velocity=-100
  const update=(progress:number,turn:number,kmh:number)=>{
    const t=clamp(progress),speed=round(max(0,kmh))
    const scroll=round(t*770),direction=round(turn*140)
    const moved=scroll!==previous||direction!==steering
    if(!moved&&velocity===speed)return
    if(moved){
      drawMap(nav.ctx,base,t,turn)
      nav.map.needsUpdate=true
    }
    drawCluster(cluster.ctx,speed,atan(turn)*180/PI,turn,t)
    cluster.map.needsUpdate=true
    previous=scroll
    steering=direction
    velocity=speed
  }
  update(0,(course(13)-course(4))/9,0)
  return update
}
