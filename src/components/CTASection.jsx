import { useTheme } from "../ThemeContext_1.jsx";
import { useInView } from "../hooks/useInView.js";
import { useAuth } from "../context/AuthContext.jsx";
import RiverScene from "./RiverScene.jsx";

export default function CTASection() {
  const { festivalMode, theme } = useTheme();
  const { openModal } = useAuth();
  const [ref, visible] = useInView();
  return (
    <section id="start" style={{ position:"relative", width:"100%", height:"100vh", minHeight:600, overflow:"hidden", fontFamily:"'Quicksand',sans-serif" }}>
      <RiverScene festival={festivalMode} theme={theme}/>
      <div style={{ position:"absolute", inset:0, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"flex-start", paddingTop:"clamp(60px,10vh,120px)", zIndex:10 }}>
        <div ref={ref} style={{ textAlign:"center", transition:"opacity 0.8s ease,transform 0.8s ease", opacity:visible?1:0, transform:visible?"translateY(0)":"translateY(24px)" }}>
          <div style={{ fontFamily:"'Nunito',sans-serif", fontSize:14, fontWeight:700, color:"#FF8F00", letterSpacing:"0.2em", marginBottom:8, textShadow:"0 1px 6px rgba(255,255,255,0.6)" }}>พร้อมเริ่มต้นหรือยัง?</div>
          <h2 style={{ fontFamily:"'Nunito',sans-serif", fontSize:"clamp(44px,7vw,80px)", fontWeight:900, color:"#fff", margin:"0 0 10px", textShadow:"0 3px 24px rgba(0,0,0,0.22)", lineHeight:1.05, letterSpacing:"-0.5px" }}>Eager To Start?</h2>
          <p style={{ fontSize:"clamp(15px,2vw,20px)", color:"rgba(255,255,255,0.92)", margin:"0 0 32px", fontWeight:500, textShadow:"0 1px 8px rgba(0,0,0,0.18)" }}>Try 3 levels of the course for free!</p>
          <button onClick={() => openModal("signup")} style={{ background:"rgba(255,255,255,0.22)", backdropFilter:"blur(12px)", WebkitBackdropFilter:"blur(12px)", color:"#fff", padding:"16px 52px", borderRadius:50, border:"2px solid rgba(255,255,255,0.65)", fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:"clamp(15px,2vw,18px)", boxShadow:"0 4px 24px rgba(0,0,0,0.12)", transition:"background 0.3s,transform 0.2s,box-shadow 0.2s", cursor:"pointer", letterSpacing:"0.05em" }}
            onMouseEnter={e=>{e.currentTarget.style.background="rgba(255,255,255,0.38)";e.currentTarget.style.transform="translateY(-3px)";e.currentTarget.style.boxShadow="0 8px 32px rgba(0,0,0,0.18)"}}
            onMouseLeave={e=>{e.currentTarget.style.background="rgba(255,255,255,0.22)";e.currentTarget.style.transform="translateY(0)";e.currentTarget.style.boxShadow="0 4px 24px rgba(0,0,0,0.12)"}}
          >JOIN US</button>
        </div>
      </div>
      <div style={{ position:"absolute", bottom:20, left:0, right:0, textAlign:"center", zIndex:10 }}>
        <span style={{ fontFamily:"'Nunito',sans-serif", fontSize:13, color:"rgba(255,255,255,0.75)", fontWeight:600, letterSpacing:"0.1em", textShadow:"0 1px 4px rgba(0,0,0,0.2)" }}>MooMaMaew.co · Made with ❤️ in Thailand</span>
      </div>
    </section>
  );
}
