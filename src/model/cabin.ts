import * as T from 'three'
import {batch,box,cos,disc,group,label,mesh,panel,PI,ring,rod,sides,sin,tube,type Palette} from './parts'

function instruments(cab:T.Group,p:Palette){
  const screen=document.createElement('canvas')
  screen.width=1024
  screen.height=450
  const c=screen.getContext('2d')!
  c.fillStyle='#11171e'
  c.fillRect(0,0,1024,450)
  for(let i=0;i<43;i++){
    c.beginPath()
    c.strokeStyle=i%4?'#363938':'#4a4944'
    c.lineWidth=2
    for(let j=0;j<=100;j++){
      const y=j*5
      c.lineTo(i*22+43*sin(i*.29+y*.024)+95*cos(i*.17+y*.009),y)
    }
    c.stroke()
  }
  c.strokeStyle='#ff8e33'
  c.lineWidth=8
  c.beginPath()
  for(const [x,y] of [[110,401],[184,337],[197,268],[292,223],[349,251],[455,188],[479,112],[623,97],[688,40]])c.lineTo(x,y)
  c.stroke()
  c.fillStyle='#101216'
  c.fillRect(713,0,311,450)
  c.fillRect(0,0,1024,62)
  c.fillStyle='#fff'
  c.font='bold 34px Arial'
  c.fillText('OFF ROAD     /     TRAIL MAP',27,44)
  c.fillText('11:24',885,44)
  c.fillText('4H',841,381)
  c.lineWidth=4
  c.strokeStyle='#ddd'
  for(const r of [98,89]){
    c.beginPath()
    c.arc(861,211,r,0,2*PI)
    c.stroke()
  }
  c.fillText('N',850,161)
  c.fillStyle='#fa7721'
  c.beginPath()
  c.moveTo(861,174);c.lineTo(903,257);c.lineTo(861,236);c.lineTo(819,257);c.fill()
  const map=new T.CanvasTexture(screen)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  const display=mesh(cab,new T.PlaneGeometry(.351,.15),new T.MeshBasicMaterial({map}),[-.21,1.31,-.043])
  display.rotation.y=PI/2
  const cluster=group(cab,'Gauges',[-.274,1.327,.358])
  cluster.rotation.order='ZYX'
  cluster.rotation.z=.24
  cluster.rotation.y=PI/2
  box(cluster,p.black,[0,0,0],[.367,.188,.101],.047)
  for(const s of sides){
    const x=s*.087
    disc(cluster,p.dark,[x,0,.05],.076,.02)
    ring(cluster,p.steel,[x,0,.062],.075,.003)
    for(let i=-13;i<=13;i++){
      const a=i*.179
      box(cluster,i>10?p.red:p.steel,[x+.06*sin(a),.06*cos(a),.062],[.002,i%3?.006:.013,.002]).rotation.z=-a
    }
    rod(cluster,p.amber,[x,0,.063],[x-.04,-.027,.063],.002)
    disc(cluster,p.trim,[x,0,.064],.013,.004,24)
  }
  const switches=group(cab,'Controls',[-.263,1.04,-.047])
  switches.rotation.y=PI/2
  box(switches,p.black,[0,0,0],[.479,.11,.105],.023)
  for(const s of sides){
    disc(switches,p.graphite,[s*.183,0,.06],.04,.037)
    ring(switches,p.chrome,[s*.183,0,.08],.034,.003)
  }
  for(let j=-3;j<=3;j++){
    box(switches,p.trim,[.037*j,0,.055],[.035,.058,.026],.007)
    box(switches,j===0?p.red:p.steel,[.037*j,.01,.069],[.015,.005,.002])
  }
}

function seat(parent:T.Group,p:Palette,x:number,z:number,rear=false){
  const seat=group(parent,'Seat',[x,.855,z])
  box(seat,p.dark,[0,-.135,0],[.46,.21,.444],.053)
  box(seat,p.leather,[0,0,0],[.511,.14,.539],.061)
  box(seat,p.fabric,[-.024,.047,0],[.455,.079,.357],.036)
  const back=group(seat,'Back',[.157,.014,0])
  back.rotation.z=-.171
  box(back,p.leather,[.036,.36,0],[.142,.753,.546],.068,3)
  box(back,p.fabric,[-.034,.35,0],[.067,.567,.333],.031)
  for(const dy of [.16,.31,.422,.543]){
    box(back,p.leather,[-.067,dy,0],[.01,.009,.33],.004)
  }
  for(const s of sides){
    box(seat,p.leather,[0,.046,s*.216],[.499,.144,.105],.049)
    box(back,p.leather,[-.058,.33,s*.211],[.155,.633,.116],.055,3)
    tube(back,rear?p.graphite:p.copper,[[-.124,.073,s*.201],[-.135,.271,s*.193],[-.134,.57,s*.197],[-.091,.631,s*.199]],.004)
    rod(back,p.steel,[.036,.681,s*.071],[.036,.84,s*.071],.011)
  }
  box(back,p.leather,[.003,.828,0],[.154,.232,.309],.061)
  box(back,p.trim,[-.058,.826,0],[.048,.17,.255],.023)
  label(back,'SRT','#cfcebc',[-.041,.671,0],.182,.055,-PI/2,true)
}

export function cabin(root:T.Group,p:Palette){
  const cab=group(root,'Cabin & bed')
  box(cab,p.dark,[.82,.687,0],[2.944,.175,1.429],.035)
  box(cab,p.black,[1.418,.823,0],[1.628,.161,1.443],.031)
  for(let i=-10;i<=10;i++)box(cab,p.trim,[1.63,.907,i*.062],[1.176,.024,.027],.008,1)
  for(const s of sides){
    box(cab,p.black,[1.496,1.029,s*.584],[1.087,.302,.223],.072)
    box(cab,p.trim,[1.018,1.039,s*.685],[.933,.532,.063],.022)
    box(cab,p.black,[.521,1.623,s*.652],[.12,.639,.108],.039)
    tube(cab,p.black,[[.566,1.893,s*.597],[.831,1.898,s*.597],[.921,1.88,s*.597],[1.02,1.816,s*.6],[1.643,1.356,s*.634],[1.778,1.208,s*.63]],.029)
    tube(cab,p.black,[[-.39,1.927,s*.686],[-.32,1.939,s*.686],[.529,1.929,s*.684]],.026)
    rod(cab,p.black,[-.696,1.416,s*.731],[-.414,1.916,s*.689],.039)
    tube(cab,p.trim,[[-.607,1.559,s*.678],[-.535,1.547,s*.661],[-.433,1.742,s*.658],[-.483,1.79,s*.661]],.014)
    seat(cab,p,.058,s*.356)
  }
  const rear=group(root,'Reversible rear bench',[.984,0,0])
  for(const s of sides)seat(rear,p,0,s*.309,true)
  box(rear,p.leather,[.233,1.221,0],[.145,.652,.194],.039).rotation.z=-.171
  batch(rear)
  const glass=group(cab,'Screen',[-.558,1.697,0])
  glass.scale.y=.909
  glass.rotation.z=-.467
  box(glass,p.windshield,[0,0,0],[.012,.552,1.394],.005)
  for(const s of sides){
    box(glass,p.paint,[0,s*.312,0],[.086,.062,1.527],.025)
    box(glass,p.paint,[0,0,s*.739],[.084,.67,.065],.024)
    box(glass,p.black,[-.012,0,s*.692],[.038,.597,.046],.017)
    box(glass,p.black,[-.013,s*.272,0],[.041,.045,1.403],.015)
    box(glass,p.black,[.044,.226,s*.363],[.027,.095,.499],.011)
    const z=s*.37
    rod(glass,p.black,[-.063,-.314,z-.172],[-.069,-.199,z+.061],.011)
    rod(glass,p.black,[-.056,-.208,z-.284],[-.048,-.178,z+.284],.01)
    disc(glass,p.graphite,[-.072,-.315,z-.172],.024,.014).rotation.y=-PI/2
    box(cab,p.paint,[-.698,1.375,s*.766],[.134,.186,.085],.029).rotation.z=-.35
  }
  rod(glass,p.black,[.023,.26,0],[.139,.219,0],.011)
  box(glass,p.black,[.151,.203,0],[.042,.074,.251],.019)
  box(cab,p.trim,[-.51,1.208,0],[.395,.352,1.412],.054)
  box(cab,p.black,[-.499,1.383,0],[.433,.117,1.419],.032)
  box(cab,p.graphite,[-.318,1.224,0],[.054,.21,1.314],.019)
  box(cab,p.black,[-.26,1.311,-.043],[.071,.19,.408],.024)
  box(cab,p.dark,[-.219,1.311,-.043],[.013,.162,.365],.006)
  instruments(cab,p)
  for(const z of [-.58,-.213,-.052,.118,.592]){
    rod(cab,p.dark,[-.301,1.166,z],[-.247,1.166,z],.059,48)
    ring(cab,p.bronze,[-.243,1.166,z],.055,.006).rotation.y=PI/2
    for(let i=-2;i<=2;i++)box(cab,p.trim,[-.245,1.166+i*.016,z],[.012,.005,.08])
  }
  box(cab,p.black,[.032,.883,0],[.726,.19,.18],.039)
  rod(cab,p.graphite,[-.167,.976,0],[-.125,1.099,0],.016)
  box(cab,p.leather,[-.125,1.106,0],[.067,.081,.061],.029)
  rod(cab,p.black,[-.417,1.139,.354],[-.134,1.303,.354],.055)
  const steering=group(cab,'Steering',[-.153,1.301,.354])
  steering.rotation.order='ZYX'
  steering.rotation.z=.423
  steering.rotation.y=PI/2
  ring(steering,p.black,[0,0,0],.173,.021)
  ring(steering,p.graphite,[0,0,.017],.165,.002)
  for(const s of sides){
    box(steering,p.leather,[.159*s,.028,0],[.046,.083,.053],.022)
    box(steering,p.graphite,[s*.101,0,0],[.128,.072,.032],.015)
    box(steering,p.black,[s*.113,0,.014],[.076,.059,.013],.006)
    for(const j of sides){
      for(const k of sides){
        box(steering,p.trim,[s*.115+.015*j,.012*k,.023],[.028,.021,.007],.003)
        box(steering,p.steel,[s*.115+.015*j,.012*k,.027],[.011,.002,.001])
      }
    }
  }
  panel(steering,p.graphite,[[-.052,-.027],[.052,-.027],[.021,-.166],[-.021,-.166]],0,.022,.004)
  panel(steering,p.black,[[-.029,-.064],[.029,-.064],[.014,-.155],[-.014,-.155]],.014,.009,.003)
  disc(steering,p.trim,[0,0,.016],.075,.044)
  ring(steering,p.steel,[0,0,.038],.067,.002)
  box(steering,p.copper,[0,.173,0],[.011,.045,.045],.005)
  label(steering,'Jeep','#dadada',[0,0,.042],.064,.026)
  batch(cab)
  return rear
}
