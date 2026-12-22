import {useEffect,useRef,useState} from 'react'
import {ArrowDown,ArrowLeft,ArrowRight,ArrowUp,Box,Lightbulb,Maximize,Minimize,RotateCcw,Rotate3d,Gauge,Play,Pause,Menu,X} from 'lucide-react'
import type {drive} from './drive'
import {soundtrack} from './sound'
import './story.css'
import './film.css'
import {atmosphere} from './atmosphere'

const scenes=[
  {id:'overview',name:'Overview',tag:'Wrangler Scrambler SRT®',title:['Beyond','The Road'],line:'길이 끝나는 곳에서, 자유는 시작된다.'},
  {id:'design',name:'Design',tag:'Sharknose Grille',title:['Face of','a legend'],line:'앞으로 꺾인 일곱 개의 슬롯. 클래식 지프의 얼굴에 SRT만의 날카로운 인상을 더했다.'},
  {id:'performance',name:'Performance',tag:'Independent Front Suspension',title:['Built for','the wild'],line:'독립식 전륜 서스펜션이 좌우 바퀴를 따로 움직여 거친 노면에서도 접지력을 유지한다.'},
  {id:'open-air',name:'Open Air',tag:'Reversible Rear Seats',title:['Open','to it all'],line:'두 개의 문, 하늘 아래 네 자리. 뒷좌석을 뒤로 돌리면 지나온 풍경이 눈앞에 펼쳐진다.'},
  {id:'after-dark',name:'After Dark',tag:'Wrangler Scrambler SRT®',title:['Under','the stars'],line:'엔진을 끄고 별빛 아래 잠시 머문다. 오늘의 길은 여기까지.'}
]
const stops=[0,1,2,5,7]
const unit=(x:number)=>Math.max(0,Math.min(1,x))
const range=()=>Math.max(1,document.documentElement.scrollHeight-innerHeight)
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
const stopIndex=()=>location.hash==='#cockpit'?2:Math.max(0,scenes.findIndex(s=>s.id===location.hash.slice(1)))
function jump(i:number,instant=false){
  const index=(i+scenes.length)%scenes.length
  const top=range()*stops[index]/7
  window.scrollTo({top,behavior:instant||reduced()?'instant':'smooth'})
}

export default function Story(){
  const stage=useRef<HTMLDivElement>(null)
  const canvas=useRef<HTMLCanvasElement>(null)
  const engine=useRef<ReturnType<typeof drive>|null>(null)
  const audio=useRef<ReturnType<typeof soundtrack>|null>(null)
  const [active,setActive]=useState(stopIndex)
  const [full,setFull]=useState(false)
  const [menu,setMenu]=useState(false)
  const [lit,lights]=useState(true)
  const [flipped,flip]=useState(false)
  const [sound,setSound]=useState(false)
  const [error,setError]=useState(false)
  const [accelerating,rev]=useState(false)
  const ride=useRef(0)
  const progress=useRef(0)
  const [behindWheel,cabin]=useState(false)
  const [finale,end]=useState(false)
  const [tracking,replay]=useState(false)
  const [moving,hide]=useState(false)
  function stop(){
    cancelAnimationFrame(ride.current)
    ride.current=0
    rev(false)
  }
  const copy=scenes[active]

  useEffect(()=>{
    const el=stage.current!
    const motion=matchMedia('(prefers-reduced-motion: reduce)')
    let disposed=false
    // Let the opening image paint independently of the vehicle geometry and environment.
    import('./drive').then(({drive})=>{
      if(disposed)return
      engine.current=drive(canvas.current!)
      engine.current.move(progress.current)
      el.toggleAttribute('data-ready',true)
    }).catch(e=>{if(!disposed){console.error(e);setError(true)}})
    const air=atmosphere(el.querySelector<HTMLCanvasElement>('.air')!)
    const speed=el.querySelector('output')!
    let frame=0,now=0,goal=0,index=stopIndex(),previous=0
    function animate(time:number){
      frame=0
      const dt=Math.min(65,time-previous)
      previous=time
      now+=(goal-now)*(motion.matches?1:1-Math.exp(-dt/86))
      if(Math.abs(now-goal)<.0004)now=goal
      progress.current=now
      const next=now<.5?0:now<1.5?1:now<4.7?2:now<5.56?3:4
      const pov=now>=2.49&&now<3.94
      const close=now>6.51
      cabin(pov)
      end(close)
      if(now>1.2&&now<4.7)el.setAttribute('data-road','')
      if(now>4.15)el.setAttribute('data-night','')
      el.toggleAttribute('data-pov',pov)
      el.toggleAttribute('data-arrived',close)
      const transition=Math.min(Math.abs(now-2.49),Math.abs(now-3.94))
      el.style.setProperty('--cut',String(.65*unit(1-transition/.09)))
      const camp=unit((now-5.56)/.52)
      el.style.setProperty('--camp',String(camp))
      el.style.setProperty('--zoom',String(1+.21*unit((7-now)/.85)))
      const tracking=unit((now-3.96)/.23)*unit((4.68-now)/.29)
      replay(tracking>.82)
      el.style.setProperty('--chase',String(tracking))
      el.style.setProperty('--drift',String((4.32-now)*62)+'%')
      el.style.setProperty('--end',String(unit((now-6.5)/.35)))
      air.move(motion.matches?0:now)
      if(pov)speed.value=String(Math.round(12+unit((now-2.49)*1.42)*73+6*Math.sin(now*13)))
      if(next!==index){
        index=next
        setActive(index)
        setMenu(false)
      }
      const distance=now-stops[index]
      const visibility=Math.max(0,Math.min(1,(.42-Math.abs(distance))*4.5))
      el.style.setProperty('--visibility',String(visibility))
      hide(visibility<.2)
      el.style.setProperty('--slide',String(motion.matches?0:-distance*105)+'px')
      el.style.setProperty('--progress',String(.2+now*.8/7))
      el.style.setProperty('--night',String(Math.min(1,Math.max(0,(now-5.13)/.64))))
      el.style.setProperty('--shift',String(-8.9+now*1.22)+'%')
      el.classList.toggle('in-motion',visibility<.2)
      el.style.setProperty('--dim',String(Math.min(1,now,7-now)*(.48-tracking*.38)))
      engine.current?.move(now)
      audio.current?.set(now)
      if(now!==goal)frame=requestAnimationFrame(animate)
    }
    function scroll(){
      goal=unit(scrollY/range())*7
      if(!frame)frame=requestAnimationFrame(animate)
    }
    function point(e:PointerEvent){
      if(e.pointerType==='mouse')engine.current?.point(e.clientX/innerWidth-.5,e.clientY/innerHeight-.5)
    }
    function key(e:KeyboardEvent){
      if(['Escape','ArrowRight','ArrowLeft','ArrowDown','ArrowUp','PageUp','PageDown','Home','End',' '].includes(e.key))stop()
      if(e.key==='Escape')setMenu(false)
      if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
        e.preventDefault()
        jump(index+(e.key==='ArrowRight'?1:-1))
      }
    }
    function fullscreen(){setFull(Boolean(document.fullscreenElement))}
    if(location.hash==='#cockpit')window.scrollTo({top:range()*2.88/7,behavior:'instant'})
    else if(location.hash)jump(index,true)
    scroll()
    now=goal
    function resizeScene(){
      // Preserve the shot as mobile browser chrome expands and collapses.
      if(!ride.current)window.scrollTo({top:range()*goal/7,behavior:'instant'})
      scroll()
    }
    window.addEventListener('scroll',scroll,{passive:true})
    window.addEventListener('resize',resizeScene)
    window.addEventListener('wheel',stop,{passive:true})
    window.addEventListener('touchmove',stop,{passive:true})
    window.addEventListener('pointermove',point)
    window.addEventListener('keydown',key)
    document.addEventListener('fullscreenchange',fullscreen)
    return ()=>{
      window.removeEventListener('scroll',scroll)
      window.removeEventListener('resize',resizeScene)
      window.removeEventListener('wheel',stop)
      window.removeEventListener('touchmove',stop)
      window.removeEventListener('pointermove',point)
      window.removeEventListener('keydown',key)
      document.removeEventListener('fullscreenchange',fullscreen)
      cancelAnimationFrame(frame)
      cancelAnimationFrame(ride.current)
      disposed=true
      air.dispose()
      engine.current?.dispose()
      audio.current?.close()
    }
  },[])
  function toggleSound(){
    audio.current??=soundtrack()
    audio.current.set(progress.current)
    audio.current.toggle(!sound)
    setSound(!sound)
  }
  function accelerate(){
    if(ride.current){stop();return}
    const from=behindWheel?progress.current:2
    const start=performance.now()
    if(!behindWheel)audio.current?.rev()
    rev(true)
    function step(now:number){
      const phase=Math.min(4.35,from+(now-start)/4150)
      window.scrollTo({top:range()*phase/7,behavior:'instant'})
      if(phase<4.35)ride.current=requestAnimationFrame(step)
      else stop()
    }
    ride.current=requestAnimationFrame(step)
  }
  function go(n:number){stop();setMenu(false);jump(n)}
  const action=active===1?
    <button className="action" aria-pressed={lit} onClick={()=>{engine.current?.lights(!lit);lights(!lit)}}><Lightbulb/>{lit?'전조등 끄기':'전조등 켜기'}</button>:active===2?
    <button className="action" disabled={accelerating} onClick={accelerate}><Gauge/>{accelerating?'주행 중':'시동 걸기'}</button>:active===3?
    <button className="action" aria-pressed={flipped} onClick={()=>{engine.current?.flip(!flipped);flip(!flipped)}}><Rotate3d/>{flipped?'앞으로 돌리기':'뒷좌석 돌리기'}</button>:
    <a className="action" href={'?studio#'+copy.id}><Box/>3D로 둘러보기</a>
  return <main className="journey">
    <div className={'stage scene-'+active+(accelerating?' driving':'')} ref={stage}>
      <div className="horizon" aria-hidden="true"><div className="stars"/></div>
      <div className="desert" aria-hidden="true"/>
      <div className="camp" aria-hidden="true"><div className="panorama"/></div>
      <div className="terrain" aria-hidden="true">OFF ROAD</div>
      <div className="poster" aria-hidden="true"><div className="hero-car"><div/><i/><i/></div></div>
      <canvas ref={canvas} aria-label="주황색 Jeep Wrangler Scrambler SRT 콘셉트"/>
      <canvas className="air" aria-hidden="true"/>
      <div className="shade"/>
      <div className="cut"/>
      <div className="meter" hidden={!behindWheel||menu}>
        <output aria-live="off"/> <small>KM/H</small>
        <button onClick={accelerate} aria-label={accelerating?'주행 일시 정지':'주행 계속'}>{accelerating?<Pause/>:<Play/>}</button>
      </div>
      {tracking&&!accelerating&&!menu&&!reduced()&&<button className="repeat" onClick={accelerate}><RotateCcw/>다시 달리기</button>}
      {finale&&<div className="finale">
        <h2>THE ROAD ENDS.<br/>FREEDOM DOESN'T<em>.</em></h2>
        <p>길은 끝나도, 자유는 끝나지 않는다.</p>
        <span className="wordmark">Jeep<sup>®</sup></span>
      </div>}
      <header>
        <button className="wordmark" aria-label="Jeep 첫 화면" onClick={()=>go(0)}>Jeep<sup>®</sup></button>
        <nav aria-label="챕터" className={menu?'expanded':''}>
          {scenes.map((s,i)=><button key={s.id} onClick={()=>go(i)} aria-current={i===active?'step':undefined}>{s.name}</button>)}
        </nav>
        <div className="settings">
          <button className="sound" aria-pressed={sound} onClick={toggleSound} aria-label={sound?'소리 끄기':'소리 켜기'}>
            <span className="wave">{[7,15,10,19,13,6].map((v,i)=><i style={{height:v,animationDelay:i*-.17+'s'}} key={v}/>)}</span>Sound {sound?'on':'off'}
          </button>
          {document.fullscreenEnabled&&<button className="full" title={full?'전체 화면 종료':'전체 화면'} onClick={()=>full?document.exitFullscreen():document.documentElement.requestFullscreen()}>{full?<Minimize/>:<Maximize/>}</button>}
          <button className="menu" aria-label="메뉴" aria-expanded={menu} onClick={()=>{stop();setMenu(!menu)}}>{menu?<X/>:<Menu/>}</button>
        </div>
      </header>
      <section className="words" aria-live="polite" inert={menu||moving||active===4} hidden={active===4}>
        <div className="tag"><span aria-hidden="true"/>{copy.tag}</div>
        <h1>{copy.title[0]}<br/>{copy.title[1]}<em>.</em></h1>
        <p>{copy.line}</p>
        {error?<p role="alert">차량을 보려면 WebGL 2를 지원하는 브라우저가 필요합니다.</p>:action}
      </section>
      <footer>
        <div className="counter"><strong>0{active+1}</strong><div className="track"><div/></div>05</div>
        <button className="scroll" onClick={()=>go(active===4?0:active+1)}>{active===4?<ArrowUp/>:<ArrowDown/>}{active===4?'Back to top':'Scroll'}</button>
        <div className="turn">
          <button aria-label="이전 장면" onClick={()=>go(active-1)}><ArrowLeft/></button>
          <button aria-label={active===4?'처음으로':'다음 장면'} onClick={()=>go(active+1)}>{active===4?<RotateCcw/>:<ArrowRight/>}</button>
        </div>
      </footer>
    </div>
    {Array.from({length:8},(_,i)=><div key={i} className="stop" aria-hidden="true"/>)}
  </main>
}
