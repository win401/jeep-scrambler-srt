import {useEffect,useRef,useState} from 'react'
import {ArrowLeft,Armchair,DoorOpen,Download,Lightbulb,Maximize,Minimize,Orbit,RotateCcw,Minus,Plus, type LucideIcon} from 'lucide-react'
import {studio,views} from './studio'
import '@fontsource/anton/latin-400.css'
import './styles.css'

const colors=[['Punk’n Orange','#ff6309'],['Bright White','#f3f2ed'],['Sarge Green','#535b43'],['Black','#17171a']]
function Tool({name,icon:Icon,active,action,disabled}:{name:string;icon:LucideIcon;active?:boolean;action:()=>void;disabled?:boolean}){
  return <button className="tool" aria-label={name} aria-pressed={active} data-tip={name} onClick={action} disabled={disabled}><Icon size={19} strokeWidth={1.7}/></button>
}

export default function Viewer(){
  const canvas=useRef<HTMLCanvasElement>(null)
  const engine=useRef<ReturnType<typeof studio>|null>(null)
  const [color,paint]=useState(0)
  const [view,select]=useState(0)
  const [lights,light]=useState(true)
  const [doors,open]=useState(false)
  const [bench,turn]=useState(false)
  const [spin,rotate]=useState(false)
  const [full,expand]=useState(false)
  const [busy,setBusy]=useState(false)
  const [error,report]=useState('')
  useEffect(()=>{
    try{engine.current=studio(canvas.current!,()=>{select(-1);rotate(false)})}
    catch(err){console.error(err);report('3D 화면을 열 수 없습니다. WebGL 2 지원 여부를 확인해 주세요.')}
    const sync=()=>expand(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange',sync)
    return ()=>{document.removeEventListener('fullscreenchange',sync);engine.current?.dispose()}
  },[])
  function go(i:number){select(i);rotate(false);engine.current?.view(i)}
  async function save(){
    setBusy(true)
    try{await engine.current?.save()}catch(e){console.error(e);report('모델을 저장하지 못했습니다.')}
    finally{setBusy(false)}
  }
  return <main className={view>=3?'closeup':''}>
    <canvas ref={canvas} aria-label="Jeep Wrangler Scrambler SRT 3D 모델"/>
    <header>
      <a className="back" href={"./"+location.hash} aria-label="스토리로 돌아가기"><ArrowLeft size={21}/><span className="brand">Jeep<sup>®</sup></span></a>
      <div className="tools">
        <Tool name="전조등" icon={Lightbulb} active={lights} action={()=>{light(!lights);engine.current?.lights(!lights)}}/>
        <Tool name="도어 열기" icon={DoorOpen} active={doors} action={()=>{open(!doors);engine.current?.doors(!doors)}}/>
        <Tool name="뒷좌석 회전" icon={Armchair} active={bench} action={()=>{turn(!bench);engine.current?.bench(!bench)}}/>
        <i/>
        <Tool name="GLB 저장" icon={Download} action={save} disabled={busy}/>
        {document.fullscreenEnabled&&<Tool name={full?'전체 화면 종료':'전체 화면'} icon={full?Minimize:Maximize} action={()=>full?document.exitFullscreen():document.documentElement.requestFullscreen()}/>}
      </div>
    </header>
    <section>
      <b>2026 WRANGLER CONCEPT</b>
      <h1>SCRAMBLER <em>SRT</em></h1>
    </section>
    {error&&<p role="alert">{error}</p>}
    <footer>
      <div className="paints">
        <strong>{colors[color][0]}</strong>
        <div>{colors.map(([name,value],i)=><button key={value} title={name} aria-label={name} aria-pressed={color===i} style={{backgroundColor:value}} onClick={()=>{paint(i);engine.current?.color(value)}}/>)}</div>
      </div>
      <nav aria-label="카메라 시점">{views.map((label,i)=><button aria-pressed={view===i} key={label} onClick={()=>go(i)}>{label}</button>)}</nav>
      <div className="tools">
        <Tool name="자동 회전" icon={Orbit} active={spin} action={()=>{rotate(!spin);select(-1);engine.current?.spin(!spin)}}/>
        <Tool name="시점 초기화" icon={RotateCcw} action={()=>go(0)}/>
        <i/>
        <Tool name="축소" icon={Minus} action={()=>engine.current?.zoom(1.18)}/>
        <Tool name="확대" icon={Plus} action={()=>engine.current?.zoom(1/1.18)}/>
      </div>
    </footer>
  </main>
}
