import {rearMirror,type Mirrors} from './mirrors'
import {makeSteering} from './steering'
import {dashboard} from './dashboard'
import {instruments} from './instruments'
import * as T from 'three'
import {batch,box,cos,disc,group,label,mesh,panel,PI,ring,rod,sides,sin,tube,type Palette} from './parts'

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

export function cabin(root:T.Group,p:Palette,feed:Mirrors){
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
  const pane=p.windshield.clone()
  pane.opacity=.107
  pane.side=T.DoubleSide
  pane.forceSinglePass=true
  mesh(glass,new T.PlaneGeometry(1.394,.552),pane).rotation.y=PI/2
  for(const s of sides){
    box(glass,p.paint,[0,s*.312,0],[.086,.062,1.527],.025)
    box(glass,p.paint,[0,0,s*.739],[.084,.67,.065],.024)
    box(glass,p.black,[-.012,0,s*.692],[.038,.597,.046],.017)
    box(glass,p.black,[-.013,s*.272,0],[.041,.045,1.403],.015)
    box(glass,p.black,[.044,.226,s*.363],[.027,.095,.499],.011)
    const z=s*.37
    rod(glass,p.black,[-.063,-.314,z-.172],[-.054,-.216,z+.061],.006,14,.004)
    box(glass,p.black,[-.048,-.2,z+.061],[.027,.018,.045],.006)
    tube(glass,p.black,[[-.012,-.221,z-.278],[-.047,-.204,z+.01],[-.013,-.19,z+.278]],.005,28,8)
    box(glass,p.trim,[-.012,-.204,z],[.013,.006,.55],.002).rotation.x=-.058
    disc(glass,p.graphite,[-.072,-.315,z-.172],.024,.014).rotation.y=-PI/2
    box(cab,p.paint,[-.698,1.375,s*.766],[.134,.186,.085],.029).rotation.z=-.35
  }
  rearMirror(cab,p,feed)
  dashboard(cab,p)
  const updateInstruments=instruments(cab,p)
  rod(cab,p.black,[-.417,1.139,.354],[-.174,1.326,.354],.055)
  const steering=makeSteering(root,p)
  batch(cab)
  return {rear,steering,updateInstruments}
}
