import { useState } from "react";
import { useTheme } from "../ThemeContext_1.jsx";
import { useInView } from "../hooks/useInView.js";
import { useSceneVisibility } from "../hooks/useSceneVisibility.js";
import MountainScene from "./MountainScene.jsx";

const STATS = [
  { value: "42,069", label: "Vocab Words" },
  { value: "200+",   label: "Thai Slangs"  },
  { value: "150+",   label: "Lessons"      },
];

export default function HeroSection() {
  const { festivalMode, theme } = useTheme();
  const [ref, visible] = useInView();
  const [stats] = useState(STATS);
  // Hero is above the fold so the scene always mounts; `sceneVisible` only
  // matters once the user scrolls past it, at which point its ~7 looping
  // animations stop costing frames. See useSceneVisibility.js.
  const [sceneRef, , sceneVisible] = useSceneVisibility();

  return (
    <section style={{ position:"relative", width:"100%", height:"100vh", minHeight:600, overflow:"hidden", fontFamily:"'Quicksand',sans-serif" }}>
      <div ref={sceneRef} className={sceneVisible ? undefined : "mmm-scene-idle"} style={{ position:"absolute", inset:0 }}>
        <MountainScene festival={festivalMode} theme={theme}/>
      </div>
      <div style={{ position:"absolute", inset:0, background:"linear-gradient(to bottom,rgba(0,0,0,0.08),rgba(0,0,0,0.18))", pointerEvents:"none" }}/>

      <div ref={ref} style={{
        position:"absolute", top:"50%", left:"50%",
        width:"min(680px,88vw)",
        padding:"44px 52px", textAlign:"center",
        transition:"opacity 0.8s ease, transform 0.8s ease",
        opacity: visible ? 1 : 0,
        transform: visible ? "translate(-50%,-50%) translateY(0)" : "translate(-50%,-50%) translateY(24px)",
      }}>
        <div style={{ fontFamily:"'Nunito',sans-serif", fontSize:15, fontWeight:700, color:"#FFD54F", letterSpacing:"0.18em", marginBottom:6, textShadow:"0 1px 3px rgba(0,0,0,0.25)" }}>สวัสดีครับ / ค่ะ</div>
        <h1 style={{ fontFamily:"'Nunito',sans-serif", fontSize:"clamp(52px,7vw,88px)", fontWeight:900, color:"#fff", margin:"0 0 8px", lineHeight:1.05, textShadow:"0 1px 4px rgba(0,0,0,0.3)", letterSpacing:"-1px" }}>Henro.</h1>
        <p style={{ fontSize:"clamp(14px,2vw,18px)", color:"rgba(255,255,255,0.95)", margin:"0 0 4px", fontWeight:500, textShadow:"0 1px 2px rgba(0,0,0,0.2)" }}>Welcome — we'll help you speak Thai like a local in just</p>
        <div style={{ fontFamily:"'Nunito',sans-serif", fontSize:"clamp(20px,3vw,28px)", fontWeight:800, color:"#FFD54F", marginBottom:28, textShadow:"0 1px 3px rgba(0,0,0,0.25)" }}>5 months</div>
        <div style={{ width:60, height:3, background:"linear-gradient(90deg,#7BC74D,#A8E06C)", borderRadius:2, margin:"0 auto 28px" }}/>

        <div style={{ display:"flex", justifyContent:"center", gap:"clamp(16px,4vw,48px)", marginBottom:32 }}>
          {stats.map((s,i) => (
            <div key={i} style={{ textAlign:"center", opacity:visible?1:0, transform:visible?"translateY(0)":"translateY(20px)", transition:`opacity 0.6s ease ${0.3+i*0.15}s, transform 0.6s ease ${0.3+i*0.15}s` }}>
              <div style={{ fontFamily:"'Nunito',sans-serif", fontSize:"clamp(22px,3vw,34px)", fontWeight:900, color:"#fff", textShadow:"0 1px 2px rgba(0,0,0,0.2)" }}>{s.value}</div>
              <div style={{ fontSize:11, color:"rgba(255,255,255,0.95)", fontWeight:600, textTransform:"uppercase", letterSpacing:"0.12em", marginTop:2 }}>{s.label}</div>
            </div>
          ))}
        </div>

        <div style={{ display:"flex", gap:14, justifyContent:"center", flexWrap:"wrap" }}>
          <a href="#features" style={{ background:"linear-gradient(135deg,#7BC74D,#A8E06C)", color:"#fff", padding:"13px 34px", borderRadius:50, textDecoration:"none", fontWeight:700, fontSize:15, boxShadow:"0 4px 20px rgba(123,199,77,0.4)", transition:"transform 0.2s,box-shadow 0.2s", display:"inline-block" }}
            onMouseEnter={e=>{e.target.style.transform="translateY(-2px)";e.target.style.boxShadow="0 8px 28px rgba(123,199,77,0.5)"}}
            onMouseLeave={e=>{e.target.style.transform="translateY(0)";e.target.style.boxShadow="0 4px 20px rgba(123,199,77,0.4)"}}
          >Learn More</a>
          <a href="#start" style={{ background:"rgba(255,255,255,0.22)", color:"#fff", padding:"13px 34px", borderRadius:50, textDecoration:"none", fontWeight:700, fontSize:15, border:"1.5px solid rgba(255,255,255,0.6)", backdropFilter:"blur(8px)", transition:"background 0.3s,transform 0.2s", display:"inline-block" }}
            onMouseEnter={e=>{e.target.style.background="rgba(255,255,255,0.32)";e.target.style.transform="translateY(-2px)"}}
            onMouseLeave={e=>{e.target.style.background="rgba(255,255,255,0.22)";e.target.style.transform="translateY(0)"}}
          >Chat With Us</a>
        </div>
      </div>
    </section>
  );
}
