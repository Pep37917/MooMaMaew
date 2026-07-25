import { useTheme } from "../ThemeContext_1.jsx";
import { useInView } from "../hooks/useInView.js";
import { useAuth } from "../context/AuthContext.jsx";
import RiverScene from "./RiverScene.jsx";

export default function CTASection() {
  const { festivalMode, theme } = useTheme();
  const { openModal } = useAuth();
  const [ref, visible] = useInView();
  const dark = theme === "dark";

  // River scene's light-mode sky is very pale, so white text (which reads fine
  // in Hero atop a much bluer sky) nearly disappears here — flip to a dark,
  // deep-teal palette in light mode instead of leaning on a heavier scrim.
  const headline = dark ? "#fff" : "#123246";
  const headlineShadow = dark ? "0 3px 24px rgba(0,0,0,0.22)" : "0 1px 3px rgba(255,255,255,0.7)";
  const sub = dark ? "rgba(255,255,255,0.92)" : "rgba(18,50,70,0.80)";
  const subShadow = dark ? "0 1px 8px rgba(0,0,0,0.18)" : "none";
  const footer = dark ? "rgba(255,255,255,0.75)" : "rgba(18,50,70,0.65)";
  const footerShadow = dark ? "0 1px 4px rgba(0,0,0,0.2)" : "none";
  const btnBg = dark ? "rgba(255,255,255,0.22)" : "rgba(18,50,70,0.10)";
  const btnBgHover = dark ? "rgba(255,255,255,0.38)" : "rgba(18,50,70,0.18)";
  const btnBorder = dark ? "rgba(255,255,255,0.65)" : "rgba(18,50,70,0.35)";
  const btnText = dark ? "#fff" : "#123246";

  return (
    <section id="start" style={{ position:"relative", width:"100%", height:"100vh", minHeight:600, overflow:"hidden", fontFamily:"'Quicksand',sans-serif" }}>
      <RiverScene festival={festivalMode} theme={theme}/>
      <div style={{ position:"absolute", inset:0, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"flex-start", paddingTop:"clamp(60px,10vh,120px)", zIndex:10 }}>
        <div ref={ref} style={{ textAlign:"center", transition:"opacity 0.8s ease,transform 0.8s ease", opacity:visible?1:0, transform:visible?"translateY(0)":"translateY(24px)" }}>
          <div style={{ fontFamily:"'Nunito',sans-serif", fontSize:14, fontWeight:700, color:"#FF8F00", letterSpacing:"0.2em", marginBottom:8, textShadow:"0 1px 6px rgba(255,255,255,0.6)" }}>พร้อมเริ่มต้นหรือยัง?</div>
          <h2 style={{ fontFamily:"'Nunito',sans-serif", fontSize:"clamp(44px,7vw,80px)", fontWeight:900, color:headline, margin:"0 0 10px", textShadow:headlineShadow, lineHeight:1.05, letterSpacing:"-0.5px" }}>Eager To Start?</h2>
          <p style={{ fontSize:"clamp(15px,2vw,20px)", color:sub, margin:"0 0 32px", fontWeight:500, textShadow:subShadow }}>Try 3 levels of the course for free!</p>
          <button onClick={() => openModal("signup")} style={{ background:btnBg, backdropFilter:"blur(12px)", WebkitBackdropFilter:"blur(12px)", color:btnText, padding:"16px 52px", borderRadius:50, border:`2px solid ${btnBorder}`, fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:"clamp(15px,2vw,18px)", boxShadow:"0 4px 24px rgba(0,0,0,0.12)", transition:"background 0.3s,transform 0.2s,box-shadow 0.2s", cursor:"pointer", letterSpacing:"0.05em" }}
            onMouseEnter={e=>{e.currentTarget.style.background=btnBgHover;e.currentTarget.style.transform="translateY(-3px)";e.currentTarget.style.boxShadow="0 8px 32px rgba(0,0,0,0.18)"}}
            onMouseLeave={e=>{e.currentTarget.style.background=btnBg;e.currentTarget.style.transform="translateY(0)";e.currentTarget.style.boxShadow="0 4px 24px rgba(0,0,0,0.12)"}}
          >JOIN US</button>
        </div>
      </div>
      <div style={{ position:"absolute", bottom:20, left:0, right:0, textAlign:"center", zIndex:10 }}>
        <span style={{ fontFamily:"'Nunito',sans-serif", fontSize:13, color:footer, fontWeight:600, letterSpacing:"0.1em", textShadow:footerShadow }}>MooMaMaew.co · Made with ❤️ in Thailand</span>
      </div>
    </section>
  );
}
