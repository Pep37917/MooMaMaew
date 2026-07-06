import { useState } from "react";
import { useTheme } from "../ThemeContext_1.jsx";
import { useInView } from "../hooks/useInView.js";

const FEATURES = [
  { id:1, icon:"📝", title:"Bite-sized Lessons",  desc:"Learn Thai in 5-minute daily sessions that genuinely stick." },
  { id:2, icon:"🗣️", title:"Real Thai Slang",      desc:"Street-smart vocab your textbook will never teach you." },
  { id:3, icon:"🎧", title:"Native Audio",         desc:"Every word spoken by real Thai speakers — accents and all." },
  { id:4, icon:"🧠", title:"Spaced Repetition",    desc:"Our smart algorithm makes sure you never forget what you learn." },
  { id:5, icon:"🏯", title:"Cultural Context",     desc:"Understand the why behind the words, not just a translation." },
  { id:6, icon:"💬", title:"AI Chat Practice",     desc:"Practice full conversations with an AI that talks back in Thai." },
];

function FeatureCard({ feature, index, theme }) {
  const [ref, visible] = useInView();
  const [hovered, setHovered] = useState(false);
  return (
    <div ref={ref} onMouseEnter={()=>setHovered(true)} onMouseLeave={()=>setHovered(false)} style={{
      background: theme==="dark"?"#1E3050":"#FFFFFF",
      border:`1.5px solid ${theme==="dark"?"#2A4070":"#EEF2F8"}`,
      borderRadius:20, padding:"32px 26px", textAlign:"center",
      transition:"transform 0.3s cubic-bezier(.34,1.56,.64,1),box-shadow 0.3s,opacity 0.6s,background 0.4s",
      transform: hovered?"translateY(-8px) scale(1.02)":visible?"translateY(0) scale(1)":"translateY(24px) scale(0.96)",
      opacity: visible?1:0, transitionDelay:`${index*0.09}s`,
      boxShadow: hovered?"0 16px 48px rgba(0,0,0,0.12)":theme==="dark"?"0 2px 12px rgba(0,0,0,0.3)":"0 2px 12px rgba(0,0,0,0.05)",
      cursor:"default",
    }}>
      <div style={{ width:72, height:72, borderRadius:"50%", background:theme==="dark"?"linear-gradient(135deg,#1A4A6A,#2A6A9A)":"linear-gradient(135deg,#D4F1F9,#E8F8FD)", margin:"0 auto 18px", display:"flex", alignItems:"center", justifyContent:"center", fontSize:30, boxShadow:hovered?"0 6px 20px rgba(123,199,77,0.3)":"0 2px 8px rgba(0,0,0,0.06)", transition:"box-shadow 0.3s,transform 0.3s", transform:hovered?"scale(1.12) rotate(-5deg)":"scale(1) rotate(0deg)" }}>
        {feature.icon}
      </div>
      <h3 style={{ fontFamily:"'Nunito',sans-serif", fontSize:17, fontWeight:800, color:theme==="dark"?"#E8F0F8":"#1A2A3A", margin:"0 0 10px" }}>{feature.title}</h3>
      <p style={{ fontSize:14, color:theme==="dark"?"#8AAAC8":"#6A7A8A", lineHeight:1.65, margin:0 }}>{feature.desc}</p>
      <div style={{ width:hovered?48:0, height:3, background:"linear-gradient(90deg,#7BC74D,#A8E06C)", borderRadius:2, margin:"16px auto 0", transition:"width 0.35s ease" }}/>
    </div>
  );
}

export default function FeaturesSection() {
  const { theme } = useTheme();
  const [titleRef, titleVisible] = useInView();
  return (
    <section id="features" style={{ background:theme==="dark"?"#0F1E35":"#F8FBFF", padding:"clamp(60px,10vh,120px) clamp(20px,5vw,60px)", position:"relative", overflow:"hidden", transition:"background 0.4s" }}>
      <svg style={{ position:"absolute", inset:0, width:"100%", height:"100%", opacity:theme==="dark"?0.04:0.035, pointerEvents:"none" }} aria-hidden="true">
        <defs>
          <pattern id="feat-pattern" x="0" y="0" width="60" height="60" patternUnits="userSpaceOnUse">
            <path d="M30 8 Q22 16 26 28 Q30 36 34 28 Q38 16 30 8Z" fill={theme==="dark"?"#7BC74D":"#2D6A3A"}/>
            <circle cx="30" cy="28" r="3" fill={theme==="dark"?"#7BC74D":"#2D6A3A"}/>
            <path d="M8 30 Q16 22 28 26 Q36 30 28 34 Q16 38 8 30Z" fill={theme==="dark"?"#A8E06C":"#3A8050"}/>
            <path d="M52 30 Q44 22 32 26 Q24 30 32 34 Q44 38 52 30Z" fill={theme==="dark"?"#A8E06C":"#3A8050"}/>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#feat-pattern)"/>
      </svg>
      <svg style={{ position:"absolute", bottom:-20, left:-40, width:340, opacity:theme==="dark"?0.07:0.04, pointerEvents:"none" }} viewBox="0 0 200 160" aria-hidden="true">
        <ellipse cx="110" cy="90" rx="70" ry="48" fill="currentColor"/>
        <ellipse cx="55" cy="75" rx="38" ry="36" fill="currentColor"/>
        <rect x="55" y="105" width="20" height="40" rx="8" fill="currentColor"/>
        <rect x="85" y="105" width="20" height="40" rx="8" fill="currentColor"/>
        <rect x="115" y="105" width="20" height="40" rx="8" fill="currentColor"/>
      </svg>

      <div style={{ maxWidth:1100, margin:"0 auto", position:"relative", zIndex:5 }}>
        <div ref={titleRef} style={{ textAlign:"center", marginBottom:"clamp(36px,6vh,64px)", transition:"opacity 0.8s,transform 0.8s", opacity:titleVisible?1:0, transform:titleVisible?"translateY(0)":"translateY(20px)" }}>
          <div style={{ fontFamily:"'Nunito',sans-serif", fontSize:13, fontWeight:700, color:"#7BC74D", letterSpacing:"0.2em", marginBottom:8 }}>ทำไมต้อง MooMaMaew</div>
          <h2 style={{ fontFamily:"'Nunito',sans-serif", fontSize:"clamp(28px,4vw,44px)", fontWeight:900, color:theme==="dark"?"#E8F0F8":"#1A2A3A", margin:"0 0 18px" }}>What makes us special?</h2>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:6 }}>
            <div style={{ width:64, height:8, background:"linear-gradient(90deg,#7BC74D,#A8E06C)", borderRadius:4 }}/>
            <div style={{ width:8, height:8, background:"#A8E06C", borderRadius:"50%" }}/>
            <div style={{ width:8, height:8, background:"#7BC74D", borderRadius:"50%", opacity:0.5 }}/>
          </div>
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(min(300px,100%),1fr))", gap:"clamp(16px,2.5vw,28px)" }}>
          {FEATURES.map((f,i) => <FeatureCard key={f.id} feature={f} index={i} theme={theme}/>)}
        </div>
      </div>
    </section>
  );
}
