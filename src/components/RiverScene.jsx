export default function RiverScene({ festival, theme }) {
  const dark = theme === "dark";
  const c = {
    sky1: dark ? "#040C18" : "#C8E8F8",
    sky2: dark ? "#081628" : "#D8F0FA",
    sky3: dark ? "#102035" : "#E8F8FC",
    wat1: dark ? "#0A1E32" : "#5BBFD6",
    wat2: dark ? "#0E2840" : "#4AAFC6",
    wat3: dark ? "#122A44" : "#3A9AB0",
    fh1:  dark ? "#0E2018" : "#9DC4B8",
    fh2:  dark ? "#091410" : "#7AA898",
    mh1:  dark ? "#0D2214" : "#5A9A7A",
    mh2:  dark ? "#061208" : "#3A7050",
    cl1:  dark ? "#061008" : "#3A6A40",
    cl2:  dark ? "#040C06" : "#2A5030",
  };
  const leftTrees  = dark ? ["#061008","#0A1A0C","#081408","#0D2010","#061008","#0A1A0C"]
                           : ["#2A6040","#357548","#2D5A38","#3A7050","#2A6040","#357548"];
  const rightTrees = dark ? ["#061008","#0A1A0C","#081408","#0D2010","#061008"]
                           : ["#2A6040","#357548","#2D5A38","#3A7050","#2A6040"];
  const palmColors = dark
    ? [{c:"#071008"},{c:"#0A1A0C"},{c:"#071008"},{c:"#0A1A0C"},{c:"#0D1A0E"}]
    : [{c:"#1A5030"},{c:"#2A6040"},{c:"#1A5030"},{c:"#2A6040"},{c:"#357548"}];

  return (
    <svg viewBox="0 0 1440 700" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"
      style={{ position:"absolute", inset:0, width:"100%", height:"100%", display:"block" }} aria-hidden="true">
      <defs>
        <linearGradient id="river-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={c.sky1}/><stop offset="45%" stopColor={c.sky2}/><stop offset="100%" stopColor={c.sky3}/>
        </linearGradient>
        <linearGradient id="river-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={c.wat1}/><stop offset="50%" stopColor={c.wat2}/><stop offset="100%" stopColor={c.wat3}/>
        </linearGradient>
        <linearGradient id="r-hill-far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={c.fh1} stopOpacity={dark ? 1 : 0.7}/><stop offset="100%" stopColor={c.fh2} stopOpacity={dark ? 1 : 0.8}/>
        </linearGradient>
        <linearGradient id="r-hill-mid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={c.mh1}/><stop offset="100%" stopColor={c.mh2}/>
        </linearGradient>
        <linearGradient id="r-cliff-l" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={c.cl1}/><stop offset="100%" stopColor={c.cl2}/>
        </linearGradient>
        <linearGradient id="r-cliff-r" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0%" stopColor={c.cl1}/><stop offset="100%" stopColor={c.cl2}/>
        </linearGradient>
        <linearGradient id="r-boat-wood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={dark ? "#7A5230" : "#A0724A"}/><stop offset="100%" stopColor={dark ? "#5A3A20" : "#7A5230"}/>
        </linearGradient>
        <linearGradient id="r-raft-wood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={dark ? "#6B4020" : "#8B6040"}/><stop offset="100%" stopColor={dark ? "#4B2A10" : "#6B4020"}/>
        </linearGradient>
        <radialGradient id="r-sky-glow" cx="85%" cy="15%" r="25%">
          <stop offset="0%" stopColor={dark ? "#B0C8E8" : "#FFE082"} stopOpacity={dark ? 0.28 : 0.85}/>
          <stop offset="50%" stopColor={dark ? "#7090B8" : "#FFCC44"} stopOpacity={dark ? 0.08 : 0.35}/>
          <stop offset="100%" stopColor={dark ? "#7090B8" : "#FFCC44"} stopOpacity="0"/>
        </radialGradient>
        <filter id="r-soft-drop"><feDropShadow dx="0" dy="4" stdDeviation="6" floodColor={dark ? "#00000060" : "#00000028"}/></filter>
        {dark && <filter id="r-glow-warm"><feDropShadow dx="0" dy="0" stdDeviation="7" floodColor="#FF8C00" floodOpacity="0.6"/></filter>}
        {dark && <filter id="r-glow-cool"><feDropShadow dx="0" dy="0" stdDeviation="5" floodColor="#A8D8FF" floodOpacity="0.5"/></filter>}
      </defs>

      {/* Sky */}
      <rect width="1440" height="700" fill="url(#river-sky)"/>
      <rect width="1440" height="700" fill="url(#r-sky-glow)"/>

      {/* Stars — dark mode only. Stationary (no per-frame animation) to keep this
          scene cheap to render; a couple of the brightest stars get a static soft
          halo instead of an animated glow or blur filter. */}
      {dark && (
        <g opacity="0.9">
          {[[100,45],[240,28],[400,52],[560,20],[680,58],[820,32],[950,48],[1080,22],[1200,38],[1380,55],
            [160,75],[340,65],[530,72],[760,40],[1000,68],[1140,30],[1320,62]].map(([sx,sy],i) => {
            const big = i % 3 === 0;
            const r = big ? 1.8 : 1.2;
            return (
              <g key={i}>
                {big && <circle cx={sx} cy={sy} r={r * 2.5} fill="white" opacity="0.10"/>}
                <circle cx={sx} cy={sy} r={r} fill="white" opacity={0.45 + (i % 3) * 0.2}/>
              </g>
            );
          })}
        </g>
      )}

      {/* Sun (light) / Moon (dark) */}
      {dark ? (
        <>
          <circle cx="1340" cy="80" r="52" fill="#A8C0E0" opacity="0.12"/>
          <circle cx="1340" cy="80" r="38" fill="#C8D8EC" opacity="0.18"/>
          <circle cx="1340" cy="80" r="28" fill="#EEF4FC" opacity="0.96"/>
          <circle cx="1328" cy="72" r="5" fill="#D4E0EC" opacity="0.5"/>
          <circle cx="1348" cy="88" r="3.5" fill="#D4E0EC" opacity="0.45"/>
          <circle cx="1342" cy="74" r="2" fill="#D4E0EC" opacity="0.4"/>
          <ellipse cx="1270" cy="595" rx="90" ry="10" fill="rgba(200,220,255,0.11)"/>
          <ellipse cx="1250" cy="622" rx="58" ry="6" fill="rgba(200,220,255,0.07)"/>
        </>
      ) : (
        <>
          <circle cx="1340" cy="80" r="60" fill="#FFF59D" opacity="0.92"/>
          <circle cx="1340" cy="80" r="46" fill="#FFEE58"/>
          <circle cx="1340" cy="80" r="32" fill="#FFD700"/>
        </>
      )}

      {/* Clouds */}
      <g style={{ animation:"cloud-drift-1 32s linear infinite" }} opacity={dark ? 0.12 : 0.6}>
        <ellipse cx="200" cy="70" rx="85" ry="28" fill="white" opacity="0.7"/>
        <ellipse cx="260" cy="52" rx="65" ry="30" fill="white" opacity="0.75"/>
        <ellipse cx="320" cy="68" rx="55" ry="24" fill="white" opacity="0.65"/>
      </g>
      <g style={{ animation:"cloud-drift-3 44s linear infinite" }} opacity={dark ? 0.1 : 0.5}>
        <ellipse cx="700" cy="55" rx="70" ry="26" fill="white" opacity="0.65"/>
        <ellipse cx="755" cy="40" rx="55" ry="26" fill="white" opacity="0.7"/>
      </g>

      {/* Birds — light mode only */}
      {!dark && (
        <g style={{ animation:"birds-fly 26s linear infinite" }} opacity="0.55">
          <path d="M500 90 Q507 83 514 90" stroke="#506070" strokeWidth="2.2" fill="none" strokeLinecap="round"/>
          <path d="M520 95 Q527 88 534 95" stroke="#506070" strokeWidth="2" fill="none" strokeLinecap="round"/>
          <path d="M540 86 Q546 80 552 86" stroke="#506070" strokeWidth="1.8" fill="none" strokeLinecap="round"/>
        </g>
      )}

      {/* Far hill */}
      <path d="M-50 380 Q200 240 400 310 Q600 220 800 290 Q1000 210 1200 270 Q1380 220 1490 250 L1490 700 L-50 700Z" fill="url(#r-hill-far)" opacity="0.75"/>

      {/* Houses on mid-hills */}
      {[{x:340,y:356},{x:750,y:337},{x:1150,y:328}].map((p,i) => (
        <g key={i} transform={`translate(${p.x},${p.y})`} opacity="0.85">
          <path d="M0,-20 L-14,0 L14,0 Z" fill={dark ? "#3A2010" : "#A08040"}/>
          <path d="M0,-28 L-8,-10 L8,-10 Z" fill={dark ? "#261408" : "#806020"}/>
          <rect x="-10" y="0" width="20" height="18" fill={dark ? "#120C06" : "#E8D8A0"} rx="1"/>
          <line x1="-8" y1="0" x2="-8" y2="18" stroke={dark ? "#3A2010" : "#A08040"} strokeWidth="1.5"/>
          <line x1="8" y1="0" x2="8" y2="18" stroke={dark ? "#3A2010" : "#A08040"} strokeWidth="1.5"/>
          {dark ? (
            <>
              <rect x="-8" y="2" width="7" height="7" rx="1" fill="#FF8C00" opacity="0.9" filter="url(#r-glow-warm)"/>
              <rect x="2" y="2" width="7" height="7" rx="1" fill="#FFA726" opacity="0.85" filter="url(#r-glow-warm)"/>
            </>
          ) : (
            <>
              <ellipse cx="-6" cy="-5" rx="2.5" ry="3.5" fill="#CC2200" opacity="0.8"/>
              <ellipse cx="6" cy="-5" rx="2.5" ry="3.5" fill="#CC2200" opacity="0.8"/>
            </>
          )}
        </g>
      ))}

      {/* Terracing */}
      {[0,1,2,3,4].map(i => <rect key={i} x={1180+i*12} y={285+i*16} width="22" height="6" rx="2" fill={dark ? "#5A3A18" : "#C4A882"} opacity="0.5"/>)}

      {/* Mid hills */}
      <path d="M-50 480 Q80 360 200 420 Q320 340 460 400 Q580 330 660 380 Q780 330 860 375 L860 700 L-50 700Z" fill="url(#r-hill-mid)"/>
      <path d="M860 380 Q960 325 1080 370 Q1200 315 1340 360 Q1420 330 1490 345 L1490 700 L860 700Z" fill="url(#r-hill-mid)"/>

      {/* Left cliff + trees + dock */}
      <path d="M-50 700 Q-20 440 80 400 Q160 370 200 420 Q240 460 220 700 Z" fill="url(#r-cliff-l)"/>
      {[{x:40,y:450,r:35},{x:80,y:420,r:30},{x:130,y:440,r:28},{x:170,y:460,r:32},{x:60,y:490,r:38},{x:110,y:510,r:34}].map((t,i) => (
        <ellipse key={i} cx={t.x} cy={t.y} rx={t.r} ry={t.r*1.3} fill={leftTrees[i]} opacity="0.9"/>
      ))}
      <g opacity="0.7">
        <rect x="-10" y="405" width="180" height="8" rx="2" fill={dark ? "#2A1808" : "#5A3820"}/>
        {[0,20,40,60,80,100,120,140,160].map((bx,i) => <rect key={i} x={bx} y="410" width="5" height="50" fill={dark ? "#1A0E06" : "#4A2C14"} opacity="0.8"/>)}
        {[10,30,50,70,90,110,130,150].map((bx,i) => <line key={i} x1={bx} y1="412" x2={bx+18} y2="458" stroke={dark ? "#0E0804" : "#3A2010"} strokeWidth="2" opacity="0.6"/>)}
      </g>

      {/* Right cliff + trees */}
      <path d="M1490 700 Q1500 430 1380 395 Q1300 368 1260 415 Q1220 460 1240 700 Z" fill="url(#r-cliff-r)"/>
      {[{x:1320,y:440,r:32},{x:1370,y:415,r:28},{x:1410,y:438,r:35},{x:1350,y:470,r:30},{x:1400,y:500,r:36}].map((t,i) => (
        <ellipse key={i} cx={t.x} cy={t.y} rx={t.r} ry={t.r*1.3} fill={rightTrees[i]} opacity="0.9"/>
      ))}

      {/* River water */}
      <path d="M-50 700 Q100 500 350 480 Q550 465 720 472 Q900 462 1100 478 Q1280 488 1490 505 L1490 700Z" fill="url(#river-water)"/>

      <ellipse cx="400" cy="560" rx="180" ry="20" fill={dark ? "rgba(80,130,200,0.06)" : "rgba(255,255,255,0.08)"}/>
      <ellipse cx="900" cy="580" rx="200" ry="18" fill={dark ? "rgba(80,130,200,0.05)" : "rgba(255,255,255,0.06)"}/>

      {/* Raft house 1 */}
      <g transform="translate(320,510)" style={{ animation:"boat-rock 4s ease-in-out infinite" }} filter="url(#r-soft-drop)">
        <rect x="-75" y="30" width="150" height="18" rx="3" fill="url(#r-raft-wood)"/>
        <rect x="-72" y="44" width="22" height="20" rx="4" fill={dark ? "#3A4A20" : "#6B8A4A"}/>
        <rect x="50" y="44" width="22" height="20" rx="4" fill={dark ? "#3A4A20" : "#6B8A4A"}/>
        <rect x="-60" y="-20" width="120" height="52" rx="3" fill={dark ? "#9A7840" : "#E8C890"}/>
        {dark ? (
          <rect x="-44" y="-10" width="26" height="20" rx="2" fill="#FF8C00" opacity="0.85" filter="url(#r-glow-warm)"/>
        ) : (
          <>
            <rect x="-44" y="-10" width="26" height="20" rx="2" fill="#7ABCD8" opacity="0.8"/>
            <line x1="-31" y1="-10" x2="-31" y2="10" stroke="#A88050" strokeWidth="1.5"/>
            <line x1="-44" y1="0" x2="-18" y2="0" stroke="#A88050" strokeWidth="1.5"/>
          </>
        )}
        <rect x="12" y="-4" width="20" height="36" rx="2" fill={dark ? "#6A3A10" : "#8B5A2A"}/>
        <circle cx="28" cy="14" r="2" fill="#FFD700"/>
        <path d="M -68 -18 Q 0 -55 68 -18 L 65 -12 Q 0 -48 -65 -12 Z" fill={dark ? "#5A3A18" : "#8B6A3A"}/>
        <path d="M -55 -30 Q 0 -62 55 -30 L 52 -25 Q 0 -56 -52 -25 Z" fill={dark ? "#7A5030" : "#A08050"}/>
        <path d="M -40 -42 Q 0 -68 40 -42 L 38 -38 Q 0 -63 -38 -38 Z" fill={dark ? "#5A3A18" : "#8B6A3A"}/>
        <ellipse cx="-50" cy="-15" rx="8" ry="6" fill={dark ? "#1A3A18" : "#4A9A40"} opacity="0.8"/>
        <ellipse cx="50" cy="-15" rx="7" ry="5" fill={dark ? "#1A3A18" : "#5AAA50"} opacity="0.8"/>
        {[-20,-8,4].map((gx,i) => (
          <g key={i} transform={`translate(${gx},24)`}>
            <ellipse cx="0" cy="0" rx="5" ry="7" fill="#F9A825"/>
            <path d="M -3 -7 Q 0 -14 3 -7" stroke={dark ? "#2A5A20" : "#4CAF50"} strokeWidth="1.5" fill="none"/>
          </g>
        ))}
      </g>

      {/* Raft house 2 */}
      <g transform="translate(960,525)" style={{ animation:"boat-rock 5s ease-in-out infinite", animationDelay:"1s" }} filter="url(#r-soft-drop)">
        <rect x="-55" y="25" width="110" height="15" rx="3" fill="url(#r-raft-wood)"/>
        <rect x="-52" y="38" width="16" height="15" rx="3" fill={dark ? "#3A4A20" : "#6B8A4A"}/>
        <rect x="36" y="38" width="16" height="15" rx="3" fill={dark ? "#3A4A20" : "#6B8A4A"}/>
        <rect x="-44" y="-15" width="88" height="42" rx="3" fill={dark ? "#8A6840" : "#D4B878"}/>
        {dark
          ? <rect x="-30" y="-8" width="20" height="16" rx="2" fill="#FF8C00" opacity="0.85" filter="url(#r-glow-warm)"/>
          : <rect x="-30" y="-8" width="20" height="16" rx="2" fill="#7ABCD8" opacity="0.7"/>}
        <rect x="8" y="-2" width="16" height="29" rx="2" fill={dark ? "#4A2A08" : "#7A4A1A"}/>
        <path d="M -52 -13 Q 0 -46 52 -13 L 49 -8 Q 0 -40 -49 -8 Z" fill={dark ? "#4A2A10" : "#7A5530"}/>
        <path d="M -38 -28 Q 0 -55 38 -28 L 36 -23 Q 0 -49 -36 -23 Z" fill={dark ? "#5A3A20" : "#8B6A40"}/>
        {[-18,-6,6].map((gx,i) => <ellipse key={i} cx={gx} cy={18} rx="5" ry="6" fill={["#FF8F00","#E65100","#558B2F"][i]}/>)}
      </g>

      {/* Raft house 3 — multi-story */}
      <g transform="translate(650,498)" style={{ animation:"boat-rock 3.5s ease-in-out infinite", animationDelay:"0.5s" }} filter="url(#r-soft-drop)">
        <rect x="-85" y="48" width="170" height="20" rx="4" fill="url(#r-raft-wood)"/>
        {[-70,-45,45,70].map((dx,i) => <rect key={i} x={dx-9} y="63" width="18" height="22" rx="5" fill={dark ? "#2A3A10" : "#5A7A3A"}/>)}
        <rect x="-70" y="-5" width="140" height="55" rx="3" fill={dark ? "#806030" : "#C8A870"}/>
        <rect x="-70" y="-10" width="18" height="60" fill={dark ? "#604020" : "#A88040"} rx="1"/>
        <rect x="52" y="-10" width="18" height="60" fill={dark ? "#604020" : "#A88040"} rx="1"/>
        <rect x="-50" y="-50" width="100" height="47" rx="3" fill={dark ? "#906840" : "#D4B878"}/>
        {[-35,-10,15].map((wx,i) => (
          dark
            ? <rect key={i} x={wx} y="-42" width="16" height="14" rx="2" fill="#FF8C00" opacity="0.85" filter="url(#r-glow-warm)"/>
            : <rect key={i} x={wx} y="-42" width="16" height="14" rx="2" fill="#7ABCD8" opacity="0.8"/>
        ))}
        <path d="M -78 -48 Q 0 -95 78 -48 L 74 -42 Q 0 -88 -74 -42 Z" fill={dark ? "#3A2010" : "#6B4A20"}/>
        <path d="M -62 -62 Q 0 -105 62 -62 L 58 -57 Q 0 -99 -58 -57 Z" fill={dark ? "#5A3A20" : "#8B6A3A"}/>
        <path d="M -45 -75 Q 0 -115 45 -75 L 42 -70 Q 0 -109 -42 -70 Z" fill={dark ? "#3A2010" : "#6B4A20"}/>
        <path d="M -78 -48 Q -90 -56 -86 -64" stroke={dark ? "#1E0E04" : "#4A2A0A"} strokeWidth="3.5" fill="none" strokeLinecap="round"/>
        <path d="M 78 -48 Q 90 -56 86 -64" stroke={dark ? "#1E0E04" : "#4A2A0A"} strokeWidth="3.5" fill="none" strokeLinecap="round"/>
        {[-55,-25,0,25,55].map((lx,i) => (
          <g key={i} transform={`translate(${lx},-52)`}>
            <line x1="0" y1="0" x2="0" y2="10" stroke="#6B3A1A" strokeWidth="1.2"/>
            <ellipse cx="0" cy="17" rx="5" ry="7" fill="#CC2200"/>
            <ellipse cx="0" cy="14" rx="5" ry="3.5" fill="#EE4400" opacity="0.7"/>
          </g>
        ))}
        <rect x="-68" y="12" width="18" height="8" rx="2" fill={dark ? "#4A2A08" : "#8B5A2A"}/>
        <rect x="50" y="12" width="18" height="8" rx="2" fill={dark ? "#4A2A08" : "#8B5A2A"}/>
        {[-66,-60,-54].map((fx,i) => <circle key={i} cx={fx} cy="10" r="4" fill={["#FF6B9D","#FF4444","#FFD700"][i]}/>)}
        {[52,58,64].map((fx,i) => <circle key={i} cx={fx} cy="10" r="4" fill={["#9C27B0","#FF9800","#FF6B9D"][i]}/>)}
        {[{x:-55,y:42,c:"#FF8F00"},{x:-43,y:42,c:"#E53935"},{x:-31,y:41,c:"#7CB342"},{x:20,y:42,c:"#F9A825"},{x:32,y:42,c:"#FF7043"},{x:44,y:41,c:"#66BB6A"}].map((g2,i) => <circle key={i} cx={g2.x} cy={g2.y} r="5" fill={g2.c}/>)}
        <circle cx="-5" cy="18" r="6" fill="#C4956A"/>
        <rect x="-9" y="23" width="12" height="18" rx="3" fill="#1565C0"/>
      </g>

      {/* Longtail boat 1 — stationary */}
      <g transform="translate(280,530)">
        <g style={{ animation:"boat-float 4s ease-in-out infinite" }} filter="url(#r-soft-drop)">
          <path d="M 10 22 Q 80 35 150 22 L 145 30 Q 80 42 15 30 Z" fill="url(#r-boat-wood)"/>
          <path d="M 145 22 L 162 14 L 158 30 Z" fill={dark ? "#3A2810" : "#6B4A20"}/>
          <path d="M 10 22 L -4 14 L 8 30 Z" fill={dark ? "#3A2810" : "#6B4A20"}/>
          <line x1="20" y1="22" x2="-5" y2="42" stroke={dark ? "#1A1A1A" : "#3A3A3A"} strokeWidth="3.5" strokeLinecap="round"/>
          <circle cx="60" cy="14" r="6" fill="#C4956A"/>
          <rect x="55" y="18" width="10" height="8" rx="2" fill="#E53935"/>
          <circle cx="90" cy="13" r="5" fill="#8D6E63"/>
          <rect x="86" y="17" width="9" height="7" rx="2" fill="#1565C0"/>
          <path d="M 54 8 Q 60 0 66 8 Z" fill="#D4B870"/>
          <path d="M 30 14 L 120 14 L 120 6 L 30 6 Z" fill="#E53935"/>
          {dark && <ellipse cx="85" cy="26" rx="18" ry="5" fill="#FF8C00" opacity="0.2" filter="url(#r-glow-warm)"/>}
          <path d="M 158 16 Q 164 12 166 18" stroke="#FFD700" strokeWidth="2" fill="none"/>
          <path d="M 158 20 Q 165 16 167 22" stroke="#E53935" strokeWidth="2" fill="none"/>
          <path d="M -10 32 Q 20 40 60 35" stroke="rgba(255,255,255,0.5)" strokeWidth="2" fill="none"/>
        </g>
      </g>

      {/* Longtail boat 2 — stationary, facing left */}
      <g transform="translate(1090,545)">
        <g style={{ animation:"boat-float 5s ease-in-out infinite", animationDelay:"1.8s" }} filter="url(#r-soft-drop)">
          <g transform="scale(-1,1)">
            <path d="M 10 18 Q 70 28 128 18 L 124 24 Q 70 34 14 24 Z" fill="url(#r-boat-wood)"/>
            <path d="M 124 18 L 138 11 L 134 24 Z" fill={dark ? "#3A2810" : "#6B4A20"}/>
            <line x1="18" y1="18" x2="-3" y2="36" stroke={dark ? "#1A1A1A" : "#3A3A3A"} strokeWidth="3" strokeLinecap="round"/>
            <path d="M 28 11 L 100 11 L 100 4 L 28 4 Z" fill="#7B1FA2"/>
            <circle cx="55" cy="10" r="5" fill="#C4956A"/>
            {[70,88,105].map((gx,i) => <ellipse key={i} cx={gx} cy={14} rx="4" ry="5" fill={["#FF8F00","#4CAF50","#F44336"][i]}/>)}
            {dark && <ellipse cx="68" cy="25" rx="16" ry="5" fill="#FF8C00" opacity="0.2" filter="url(#r-glow-warm)"/>}
          </g>
        </g>
      </g>

      {/* Festival krathongs — outer g positions, inner g animates */}
      {festival && [200,500,780,1050,1300].map((kx,i) => (
        <g key={i} transform={`translate(${kx},575)`}>
          <g style={{ animation:`float-krathong ${8+i}s ease-in-out -${i*1.5}s infinite` }}>
            <ellipse cx="0" cy="8" rx="14" ry="5" fill="#4A7A30"/>
            <ellipse cx="0" cy="5" rx="10" ry="4" fill="#5A9A40"/>
            <circle cx="0" cy="0" r="4" fill="#FFCC44"/>
            <line x1="0" y1="-4" x2="0" y2="-12" stroke="#FFA726" strokeWidth="1.5"/>
            <ellipse cx="0" cy="-14" rx="1.5" ry="3" fill="#FF7043" opacity="0.9"/>
            {dark && <ellipse cx="0" cy="0" rx="8" ry="8" fill="#FFCC44" opacity="0.2" filter="url(#r-glow-warm)"/>}
          </g>
        </g>
      ))}

      {/* Festival sky lanterns — outer g positions, inner g rises and fades */}
      {festival && [180,360,620,880,1100,1300].map((lx,i) => (
        <g key={i} transform={`translate(${lx},0)`}>
          <g style={{ animation:`lantern-rise ${12+i*2}s ease-in ${i*2}s infinite`, animationFillMode:"backwards" }}>
            <ellipse cx="0" cy="680" rx="10" ry="14" fill="#FF7043" opacity="0.9"/>
            <ellipse cx="0" cy="677" rx="10" ry="7" fill="#FFB74D" opacity="0.7"/>
            <rect x="-2" y="666" width="4" height="5" fill="#8D6E63"/>
          </g>
        </g>
      ))}

      {/* Cliff palm trees */}
      {[{x:80,h:90,w:30},{x:150,h:110,w:36},{x:1260,h:95,w:32},{x:1340,h:120,w:38},{x:1400,h:80,w:28}].map((t,i) => (
        <g key={i} transform={`translate(${t.x},${700-t.h})`}>
          <rect x="-4" y={t.h-28} width="8" height="32" rx="3" fill={dark ? "#2A1808" : "#5A3820"}/>
          <ellipse cx="0" cy={t.h*0.3} rx={t.w*0.55} ry={t.h*0.42} fill={palmColors[i].c} opacity="0.95"/>
          <ellipse cx="0" cy={t.h*0.18} rx={t.w*0.42} ry={t.h*0.32} fill={palmColors[i].c}/>
          <ellipse cx="0" cy={t.h*0.07} rx={t.w*0.28} ry={t.h*0.2} fill={dark ? "#0A1A0C" : "#3A8050"}/>
        </g>
      ))}

      {/* Lotus flowers — kept to the open water; the cliff-side clusters used to sit
          right on top of the palm tree canopies drawn just above, so those were
          dropped rather than just repositioned. */}
      {[
        {x:265,y:515,s:0.8},{x:318,y:505,s:0.9},{x:375,y:497,s:0.85},{x:432,y:492,s:0.8},
        {x:628,y:487,s:0.75},{x:738,y:483,s:0.8},
        {x:1005,y:490,s:0.8},{x:1115,y:486,s:0.85},{x:1195,y:492,s:0.8},
      ].map((p,i) => (
        <g key={i} transform={`translate(${p.x},${p.y}) scale(${p.s})`}>
          <ellipse cx="0" cy="0" rx="14" ry="6" fill={dark ? "#0D2A14" : "#2D7A40"} opacity="0.8"/>
          <circle cx="0" cy="-4" r="6" fill={dark ? "#E8F4F0" : "#EC407A"}
            opacity={dark ? 0.75 : 0.85} filter={dark ? "url(#r-glow-cool)" : undefined}/>
          <circle cx="0" cy="-4" r="3" fill={dark ? "#FFFFFF" : "#FFEB3B"} opacity="0.9"/>
        </g>
      ))}
    </svg>
  );
}
