import React,{useState,useRef,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {Scan,Video,Square,ArrowDown,Maximize,Minimize,Eye,EyeOff,Cpu,Layers,Focus,ShieldCheck,ScanLine,Activity,ChevronRight} from 'lucide-react'
import '@fontsource-variable/space-grotesk/index.css'
import './compiled.css'

function App(){
 const [sample,setSample]=useState(),[live,setLive]=useState(),[busy,setBusy]=useState(false),[error,setError]=useState(''),[boxes,setBoxes]=useState(true),[large,expand]=useState(false)
 const session=useRef(),video=useRef()
 function stop(){
   const s=session.current
   session.current=null
   s?.stream?.getTracks().forEach(t=>t.stop())
   if(video.current)video.current.srcObject=null
   setBusy(false);setLive(null)
 }
 useEffect(()=>{
   fetch('/sample').then(r=>r.json()).then(setSample).catch(()=>setError('Local model offline. Restart Launch.cmd.'))
   function escape(e){if(e.key==='Escape')expand(false)}
   window.addEventListener('keydown',escape)
   window.addEventListener('pagehide',stop)
   return ()=>{stop();window.removeEventListener('keydown',escape);window.removeEventListener('pagehide',stop)}
 },[])
 async function start(){
  if(session.current)return stop()
  const s={};session.current=s;setBusy(true);setError('');setBoxes(true)
  try{
   s.stream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:1920},height:{ideal:1080},frameRate:{ideal:30,max:30}},audio:false})
   if(session.current!==s)return s.stream.getTracks().forEach(t=>t.stop())
   const v=video.current
   v.srcObject=s.stream;await v.play()
   const c=document.createElement('canvas'),ctx=c.getContext('2d')
   c.width=Math.min(v.videoWidth,960);c.height=Math.round(c.width*v.videoHeight/v.videoWidth)
   ctx.translate(c.width,0);ctx.scale(-1,1)
   s.stream.getVideoTracks()[0].onended=()=>{if(session.current===s)stop()}
   let count=0,t=performance.now(),fps=null
   let last=-1, latest=-1
   function onFrame(_,meta){
    if(session.current!==s)return
    latest=meta.mediaTime
    v.requestVideoFrameCallback(onFrame)
   }
   if(v.requestVideoFrameCallback)v.requestVideoFrameCallback(onFrame)
   while(session.current===s){
    const stamp=v.requestVideoFrameCallback?latest:v.getVideoPlaybackQuality().totalVideoFrames
    if(stamp===last){
     await new Promise(resolve=>requestAnimationFrame(resolve))
     continue
    }
    last=stamp
    ctx.drawImage(v,0,0,c.width,c.height)
    const body=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',.88))
    if(session.current!==s)return
    const r=await fetch('/detect',{method:'POST',body})
    if(!r.ok)throw Error('Offline')
    const data=await r.json()
    if(session.current!==s)return
    count++
    if(performance.now()-t>=2000){fps=Math.round(1000*count/(performance.now()-t));count=0;t=performance.now()}
    setLive({...data,fps,ratio:v.videoWidth/v.videoHeight});setBusy(false)
    if(v.paused)break
   }
  }catch(e){
    if(session.current!==s)return
    stop();setError(e.name==='NotAllowedError'?'Allow camera access in your browser, then try again.':e.message==='Offline'||e.name==='TypeError'?'Local model unavailable. Restart Launch.cmd.':'Camera unavailable. Close other camera apps and try again.')
  }
 }
 const data=live||sample,active=live||busy
 const camera=<button className="primary" onClick={start}>{active?<Square size={16}/>:<Video size={20}/>}{busy?'Cancel':live?'Stop camera':'Start camera'}</button>
 return <div id="home">
 <header><nav className="wrap flex items-center justify-between">
 <a href="#home" className="brand flex items-center gap-2"><i><Scan size={34} strokeWidth={2.8}/></i>YOLO<span>12</span></a>
 <div className="hidden md:flex gap-10 text-sm text-zinc-400"><a href="#home" className="text-white">Overview</a><a href="#demo">Live demo</a><a href="#how">How it works</a></div>
 <div className="mono flex items-center gap-2"><b className={sample?'dot':''}/>{sample?'Model online':'Connecting'}</div>
 </nav></header>
 <main className="wrap">
 <section className="hero grid items-center">
 <div className="copy">
 <div className="eyebrow mono"><span/> COMPUTER VISION &nbsp;/&nbsp; YOLO12n</div>
 <h1>Real-time<br/>object<br/><em>detection.</em></h1>
 <p>See what your camera sees. Detect and label objects instantly with YOLO12, running locally on your GPU.</p>
 <div className="flex flex-wrap items-center gap-6">{camera}<a className="flex items-center gap-2 font-semibold text-sm" href="#how">How it works <ArrowDown size={16}/></a></div>
 <small className="flex items-center gap-2 mt-5"><ShieldCheck size={16}/>Private by design. No video is saved.</small>
 {!large&&error&&<p role="alert">{error}</p>}
 </div>
 <div id="demo" className={large?'expanded':''}>
 <div className="monitor">
 <div className="bar"><span className="flex items-center gap-2"><ScanLine size={17}/>{live?'Live camera':busy?'Opening camera':'Sample detection'}</span>
 <div className="flex items-center gap-4"><button title="Toggle bounding boxes" aria-pressed={boxes} onClick={()=>setBoxes(!boxes)}>{boxes?<Eye size={18}/>:<EyeOff size={18}/>}</button><button title={large?'Exit full view':'Expand view'} onClick={()=>expand(!large)}>{large?<Minimize size={18}/>:<Maximize size={18}/>}</button></div></div>
 <div className="screen" style={{aspectRatio:live?.ratio||810/780}}>
 <video ref={video} muted playsInline className={live?'':'invisible'}/>
 {!live&&<img src="/bus.jpg" alt="People on a city street in front of a bus"/>}
 {boxes&&data?.boxes.map(({label,score,xy:[x,y,r,b]},i)=>{
 const top=live?y:(y*1080-160)/780, height=(b-y)*(live?1:1080/780)
 return <div key={i} className={'box '+(label==='person'?'':'other')} style={{left:x*100+'%',top:top*100+'%',width:(r-x)*100+'%',height:height*100+'%'}}><span style={{top:top<.06?'0':'auto',bottom:top<.06?'auto':'100%',right:x>.75?0:'auto'}}>{label} {score}%</span></div>})}
 </div>
 <div className="bar mono"><span className="flex gap-2 items-center"><Focus size={16}/>{data?.boxes.length??0} {data?.boxes.length===1?'object':'objects'}</span><span className="flex gap-2 items-center"><Activity size={16}/>{live?(live.fps===null?'Measuring…':live.fps+' detection FPS'):'YOLO12n'}</span></div>
 </div>
 {large&&camera}{large&&error&&<p role="alert">{error}</p>}
 </div></section>
 <section className="stats grid grid-cols-2 lg:grid-cols-4">
 {[[Layers,'80','Object classes'],[Cpu,'2.6M','Parameters'],[Focus,'960 px','Model input size'],[ShieldCheck,'100%','Local processing']].map(([Icon,v,l])=><div key={l} className="flex gap-4 items-center"><Icon size={26}/><div><strong>{v}</strong><small>{l}</small></div></div>)}
 </section>
 <section id="how"><div className="eyebrow mono"><span/> THE PROCESS</div><h2>How it works</h2>
 <div className="grid md:grid-cols-3 gap-10">{[['Allow camera access','Click Start camera and allow your browser to use your webcam. Audio stays off.'],['Detect on your device','YOLO12n processes frames on your laptop. Each box shows a label and confidence score.'],['Control the view','Hide boxes with the eye icon or expand the view. Stop camera releases your webcam.']].map(([title,body],i)=><article key={title}><div className="mono">0{i+1}</div><h3>{title}</h3><p>{body}</p></article>)}</div></section>
 </main><footer className="wrap flex justify-between"><span>YOLO12 / Local vision</span><a href="#home">Back to top ↑</a></footer></div>
}
createRoot(document.getElementById('root')).render(<App/>)



