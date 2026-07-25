export default function MountainScene({ festival, theme }) {
  const dark = theme === "dark";
  const c = {
    sky1:      dark ? "#060E1A" : "#5BA8CC",
    sky2:      dark ? "#0F1B2E" : "#8DCEE8",
    sky3:      dark ? "#1A2740" : "#AADDF2",
    far1:      dark ? "#1C3050" : "#9EC8BC",
    far2:      dark ? "#0F1E35" : "#72A89E",
    mid1:      dark ? "#0D2218" : "#5A8C7A",
    mid2:      dark ? "#071510" : "#3A6B58",
    near1:     dark ? "#091808" : "#3D7A5C",
    near2:     dark ? "#040C05" : "#2A5440",
    jun1:      dark ? "#071008" : "#4A8C5C",
    jun2:      dark ? "#040B05" : "#2D5C3A",
    gnd1:      dark ? "#081008" : "#4A7A3A",
    gnd2:      dark ? "#040805" : "#2A4A20",
    tree:      dark ? "#061008" : "#2A6040",
    treeHi:    dark ? "#0A1A0C" : "#357548",
    treeTrunk: dark ? "#140C06" : "#5A3820",
    bamboo:    dark ? "#1A3010" : "#6AAA50",
    bambooLf:  dark ? "#1A3A14" : "#7AC460",
    bird:      dark ? "#5080A0" : "#4A6080",
  };

  return (
    <svg viewBox="0 0 1440 700" preserveAspectRatio="xMidYMid slice"
      xmlns="http://www.w3.org/2000/svg"
      style={{ position:"absolute", inset:0, width:"100%", height:"100%", display:"block" }}
      aria-hidden="true">
      <defs>
        <linearGradient id="sky-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor={c.sky1}/>
          <stop offset="55%"  stopColor={c.sky2}/>
          <stop offset="100%" stopColor={c.sky3}/>
        </linearGradient>
        <linearGradient id="mfar-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor={c.far1}/><stop offset="100%" stopColor={c.far2}/>
        </linearGradient>
        <linearGradient id="mmid-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor={c.mid1}/><stop offset="100%" stopColor={c.mid2}/>
        </linearGradient>
        <linearGradient id="mnear-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor={c.near1}/><stop offset="100%" stopColor={c.near2}/>
        </linearGradient>
        <linearGradient id="jun-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor={c.jun1}/><stop offset="100%" stopColor={c.jun2}/>
        </linearGradient>
        <linearGradient id="gnd-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor={c.gnd1}/><stop offset="100%" stopColor={c.gnd2}/>
        </linearGradient>
        <linearGradient id="gold-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor="#FFE082"/><stop offset="100%" stopColor="#E8A020"/>
        </linearGradient>
        <linearGradient id="roof-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor="#5A1A08"/><stop offset="100%" stopColor="#3A1008"/>
        </linearGradient>
        <radialGradient id="sun-haze" cx="50%" cy="50%" r="50%">
          <stop offset="0%"   stopColor="#FFFDE7" stopOpacity="0.95"/>
          <stop offset="55%"  stopColor="#FFF9C4" stopOpacity="0.4"/>
          <stop offset="100%" stopColor="#FFF9C4" stopOpacity="0"/>
        </radialGradient>
        <radialGradient id="moon-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%"   stopColor="#D8EAF8" stopOpacity="0.9"/>
          <stop offset="60%"  stopColor="#8AAAC8" stopOpacity="0.3"/>
          <stop offset="100%" stopColor="#4A6080" stopOpacity="0"/>
        </radialGradient>
        <filter id="drop-sh">
          <feDropShadow dx="0" dy="8" stdDeviation="10" floodColor="#00000032"/>
        </filter>
        <filter id="lantern-bl"><feGaussianBlur stdDeviation="7"/></filter>
        <filter id="temple-aura">
          <feDropShadow dx="0" dy="0" stdDeviation="24" floodColor="#FFD700" floodOpacity="0.60"/>
        </filter>
        <filter id="moon-soften"><feGaussianBlur stdDeviation="2.5"/></filter>
      </defs>

      {/* Sky */}
      <rect width="1440" height="700" fill="url(#sky-g)"/>

      {/* Stars — dark mode only. Stationary (no per-frame animation) to keep this
          scene cheap to render; size/opacity variety alone reads as a starfield,
          and the brightest stars get a static soft halo instead of a blur filter
          or animated glow, since both are far pricier than a plain low-opacity circle. */}
      {dark && [
        [145,58],[270,34],[395,76],[518,44],[672,23],[815,52],[944,28],[1098,68],[1225,38],[1375,62],
        [198,118],[345,92],[498,128],[718,98],[896,82],[1048,112],[1295,92],
        [102,156],[448,148],[648,168],[848,142],[1148,158],[1398,138],
        [320,182],[580,166],[780,178],[1010,155],[1200,175],
      ].map(([sx,sy],i) => {
        const big = i % 5 === 0;
        const r = big ? 2.2 : i % 3 === 0 ? 1.6 : 1.0;
        return (
          <g key={i}>
            {big && <circle cx={sx} cy={sy} r={r * 2.5} fill="white" opacity={0.12}/>}
            <circle cx={sx} cy={sy} r={r} fill="white" opacity={0.3 + (i % 4) * 0.15}/>
          </g>
        );
      })}

      {/* Sun (light) or Moon (dark) */}
      {dark ? (
        <>
          <circle cx="200" cy="92" r="78" fill="url(#moon-glow)"/>
          <circle cx="200" cy="92" r="36" fill="#D4E8F8" opacity="0.9"/>
          <circle cx="218" cy="87" r="30" fill={c.sky1} opacity="0.76" filter="url(#moon-soften)"/>
          <circle cx="188" cy="78" r="4.5" fill="#B8CCD8" opacity="0.42"/>
          <circle cx="206" cy="106" r="3"   fill="#B8CCD8" opacity="0.35"/>
          <circle cx="178" cy="98"  r="2.5" fill="#B8CCD8" opacity="0.30"/>
        </>
      ) : (
        <>
          <circle cx="200" cy="92" r="88" fill="url(#sun-haze)"/>
          <circle cx="200" cy="92" r="44" fill="#FFF59D" opacity="0.95"/>
          <circle cx="200" cy="92" r="34" fill="#FFEE58"/>
        </>
      )}

      {/* Clouds */}
      <g style={{ animation:"cloud-drift-1 28s linear infinite" }} opacity={dark ? 0.10 : 0.85}>
        <ellipse cx="115" cy="86" rx="68" ry="27" fill="white"/>
        <ellipse cx="158" cy="70" rx="54" ry="30" fill="white"/>
        <ellipse cx="200" cy="84" rx="48" ry="23" fill="white"/>
      </g>
      <g style={{ animation:"cloud-drift-2 38s linear infinite" }} opacity={dark ? 0.07 : 0.75}>
        <ellipse cx="575" cy="58" rx="76" ry="26" fill="white"/>
        <ellipse cx="630" cy="43" rx="58" ry="28" fill="white"/>
        <ellipse cx="684" cy="58" rx="52" ry="22" fill="white"/>
      </g>
      <g style={{ animation:"cloud-drift-3 46s linear infinite" }} opacity={dark ? 0.09 : 0.80}>
        <ellipse cx="1075" cy="76" rx="86" ry="29" fill="white"/>
        <ellipse cx="1135" cy="58" rx="66" ry="32" fill="white"/>
        <ellipse cx="1195" cy="74" rx="56" ry="23" fill="white"/>
      </g>

      {/* Birds */}
      <g style={{ animation:"birds-fly 22s linear infinite" }} opacity={dark ? 0.28 : 0.70}>
        <path d="M300 138 Q306 132 312 138" stroke={c.bird} strokeWidth="2.5" fill="none" strokeLinecap="round"/>
        <path d="M318 133 Q324 127 330 133" stroke={c.bird} strokeWidth="2"   fill="none" strokeLinecap="round"/>
        <path d="M336 140 Q342 134 348 140" stroke={c.bird} strokeWidth="2"   fill="none" strokeLinecap="round"/>
      </g>
      <g style={{ animation:"birds-fly-2 30s linear infinite" }} opacity={dark ? 0.20 : 0.55}>
        <path d="M900 98  Q907 91  914 98"  stroke={c.bird} strokeWidth="2" fill="none" strokeLinecap="round"/>
        <path d="M921 103 Q927 96  933 103" stroke={c.bird} strokeWidth="2" fill="none" strokeLinecap="round"/>
      </g>

      {/* Far mountain silhouettes */}
      <path
        d="M -50 700 Q 120 240 280 310 Q 440 195 600 265 Q 740 180 880 248 Q 1020 178 1170 248 Q 1320 188 1490 228 L 1490 700 Z"
        fill="url(#mfar-g)" opacity={dark ? 0.90 : 0.62}/>

      {/* Mid mountains — peak at (718, 268) where temple sits */}
      <path
        d="M -50 700 Q 90 355 210 415 Q 355 315 485 385 Q 592 308 665 330 Q 694 304 718 268 Q 742 304 775 330 Q 885 308 1005 378 Q 1138 298 1268 368 Q 1388 302 1490 342 L 1490 700 Z"
        fill="url(#mmid-g)" opacity={dark ? 0.96 : 0.90}/>

      {/* Distant trees on mid-mountain ridges */}
      {[
        [180,392],[405,352],[562,324],[870,360],[1042,342],[1262,340],
      ].map(([tx,ty],i) => (
        <g key={i} transform={`translate(${tx},${ty})`} opacity={dark ? 0.44 : 0.52}>
          <ellipse cx="0"  cy="-20" rx="18" ry="24" fill={c.tree}/>
          <ellipse cx="-14" cy="-9" rx="13" ry="17" fill={dark ? "#071510" : "#2D5A40"}/>
          <ellipse cx="14"  cy="-7" rx="11" ry="15" fill={c.tree}/>
          <rect x="-3" y="0" width="6" height="12" fill={c.treeTrunk}/>
        </g>
      ))}

      {/* ═══ WAT ARUN PRANG TEMPLE ═══ */}
      <g transform="translate(718,268)" filter={dark ? "url(#temple-aura)" : "url(#drop-sh)"}>

        {/* Stone steps */}
        <rect x="-18" y="22" width="36" height="7" rx="2" fill="#D4B060" opacity="0.88"/>
        <rect x="-28" y="28" width="56" height="7" rx="2" fill="#C4A050" opacity="0.82"/>
        <rect x="-40" y="34" width="80" height="7" rx="2" fill="#B49040" opacity="0.72"/>

        {/* Base terrace platforms */}
        <rect x="-86" y="2"  width="172" height="11" rx="3" fill="#BF9830"/>
        <rect x="-72" y="-9" width="144" height="13" rx="3" fill="#CDA438"/>
        <rect x="-56" y="-22" width="112" height="15" rx="3" fill="#C8A040"/>

        {/* Plinth — closes the gap between the terrace base (bottom at y=13) and the
            entrance steps (top at y=22) so the foundation reads as one solid mass */}
        <rect x="-86" y="13" width="172" height="9" rx="2" fill="#B8922E"/>

        {/* Terrace crenellations — sit just above terrace top (y=-22) */}
        {[-68,-52,-36,-20,-4,4,20,36,52,68].map((dx,i) => (
          <rect key={i} x={dx-4} y="-27" width="8" height="5" rx="2" fill="#E8C050" opacity="0.70"/>
        ))}

        {/* ── LEFT corner mini-prang (origin = terrace top y=-22) ── */}
        <g transform="translate(-50,-22)">
          {/* Section 1: y=0 → y=-26 */}
          <path d="M -8 0 Q -10 -13 -6 -26 L 6 -26 Q 10 -13 8 0 Z" fill="#D4A844"/>
          {/* Ring 1: y=-31 → y=-26 (top=-31, bottom=-26 → height=5) */}
          <rect x="-9" y="-31" width="18" height="5" rx="2" fill="#B89030"/>
          <rect x="-7" y="-29" width="14" height="2" rx="1" fill="#FFD700" opacity="0.65"/>
          {/* Section 2: y=-31 → y=-53 */}
          <path d="M -6 -31 Q -8 -42 -4 -53 L 4 -53 Q 8 -42 6 -31 Z" fill="#DAB448"/>
          {/* Ring 2: y=-57 → y=-53 */}
          <rect x="-7" y="-57" width="14" height="4" rx="2" fill="#B89030"/>
          <rect x="-5" y="-55" width="10" height="2" rx="1" fill="#FFD700" opacity="0.65"/>
          {/* Spire: y=-57 → y=-76 */}
          <path d="M -4 -57 Q -3 -66 0 -76 Q 3 -66 4 -57 Z" fill="#E0B84E"/>
          <line x1="0" y1="-76" x2="0" y2="-85" stroke="#FFD700" strokeWidth="2.5" strokeLinecap="round"/>
          <line x1="-3" y1="-81" x2="-5" y2="-89" stroke="#FFD700" strokeWidth="1.8" strokeLinecap="round"/>
          <line x1="3"  y1="-81" x2="5"  y2="-89" stroke="#FFD700" strokeWidth="1.8" strokeLinecap="round"/>
          <circle cx="0" cy="-92" r="4" fill="#FFE082"/>
          <circle cx="0" cy="-92" r="2.5" fill="#FFD700"/>
          {dark && <circle cx="0" cy="-92" r="8" fill="#FFD700" opacity="0.22"
            style={{ animation:"sparkle 3.2s ease-in-out infinite" }}/>}
        </g>

        {/* ── RIGHT corner mini-prang ── */}
        <g transform="translate(50,-22)">
          <path d="M -8 0 Q -10 -13 -6 -26 L 6 -26 Q 10 -13 8 0 Z" fill="#D4A844"/>
          <rect x="-9" y="-31" width="18" height="5" rx="2" fill="#B89030"/>
          <rect x="-7" y="-29" width="14" height="2" rx="1" fill="#FFD700" opacity="0.65"/>
          <path d="M -6 -31 Q -8 -42 -4 -53 L 4 -53 Q 8 -42 6 -31 Z" fill="#DAB448"/>
          <rect x="-7" y="-57" width="14" height="4" rx="2" fill="#B89030"/>
          <rect x="-5" y="-55" width="10" height="2" rx="1" fill="#FFD700" opacity="0.65"/>
          <path d="M -4 -57 Q -3 -66 0 -76 Q 3 -66 4 -57 Z" fill="#E0B84E"/>
          <line x1="0" y1="-76" x2="0" y2="-85" stroke="#FFD700" strokeWidth="2.5" strokeLinecap="round"/>
          <line x1="-3" y1="-81" x2="-5" y2="-89" stroke="#FFD700" strokeWidth="1.8" strokeLinecap="round"/>
          <line x1="3"  y1="-81" x2="5"  y2="-89" stroke="#FFD700" strokeWidth="1.8" strokeLinecap="round"/>
          <circle cx="0" cy="-92" r="4" fill="#FFE082"/>
          <circle cx="0" cy="-92" r="2.5" fill="#FFD700"/>
          {dark && <circle cx="0" cy="-92" r="8" fill="#FFD700" opacity="0.22"
            style={{ animation:"sparkle 3.8s ease-in-out infinite" }}/>}
        </g>

        {/* ── CENTRAL PRANG — all sections share exact y boundaries ── */}
        {/*
            Layout (local y, more-negative = higher on screen):
            terrace top : y=-22
            section 1   : y=-22 → y=-68   (ring 1 bottom = -68)
            ring band 1 : y=-76 → y=-68   rect y="-76" h="8"
            section 2   : y=-76 → y=-110  (ring 2 bottom = -110)
            ring band 2 : y=-116 → y=-110 rect y="-116" h="6"
            section 3   : y=-116 → y=-143 (ring 3 bottom = -143)
            ring band 3 : y=-148 → y=-143 rect y="-148" h="5"
            section 4   : y=-148 → y=-166 (ring 4 bottom = -166)
            ring band 4 : y=-170 → y=-166 rect y="-170" h="4"
            spire       : y=-170 → y=-218 (tapers to point)
            finial      : y=-218 upward
        */}

        {/* Section 1: y=-22 → y=-68 */}
        <path d="M -26 -22 Q -32 -45 -21 -68 L 21 -68 Q 32 -45 26 -22 Z" fill="#D4A844"/>
        <path d="M -26 -22 Q -32 -45 -21 -68" stroke="#B88828" strokeWidth="1.8" fill="none" opacity="0.50"/>
        <path d="M  26 -22 Q  32 -45  21 -68" stroke="#B88828" strokeWidth="1.8" fill="none" opacity="0.50"/>
        {/* Ring band 1: rect top=y=-76, bottom=y=-68 (height=8) */}
        <rect x="-28" y="-76" width="56" height="8" rx="4" fill="#BE9030"/>
        <rect x="-23" y="-74" width="46" height="3" rx="1" fill="#FFD700" opacity="0.68"/>

        {/* Section 2: y=-76 → y=-110 */}
        <path d="M -21 -76 Q -26 -93 -16 -110 L 16 -110 Q 26 -93 21 -76 Z" fill="#D8AE4A"/>
        <path d="M -21 -76 Q -26 -93 -16 -110" stroke="#B88828" strokeWidth="1.5" fill="none" opacity="0.50"/>
        <path d="M  21 -76 Q  26 -93  16 -110" stroke="#B88828" strokeWidth="1.5" fill="none" opacity="0.50"/>
        {/* Ring band 2: top=y=-116, bottom=y=-110 */}
        <rect x="-21" y="-116" width="42" height="6" rx="3" fill="#BE9030"/>
        <rect x="-17" y="-114" width="34" height="2.5" rx="1" fill="#FFD700" opacity="0.68"/>

        {/* Section 3: y=-116 → y=-143 */}
        <path d="M -16 -116 Q -19 -130 -11 -143 L 11 -143 Q 19 -130 16 -116 Z" fill="#DCB24E"/>
        <path d="M -16 -116 Q -19 -130 -11 -143" stroke="#B88828" strokeWidth="1.2" fill="none" opacity="0.50"/>
        <path d="M  16 -116 Q  19 -130  11 -143" stroke="#B88828" strokeWidth="1.2" fill="none" opacity="0.50"/>
        {/* Ring band 3: top=y=-148, bottom=y=-143 */}
        <rect x="-16" y="-148" width="32" height="5" rx="3" fill="#BE9030"/>
        <rect x="-12" y="-146" width="24" height="2.5" rx="1" fill="#FFD700" opacity="0.68"/>

        {/* Section 4: y=-148 → y=-166 */}
        <path d="M -11 -148 Q -13 -157 -7 -166 L 7 -166 Q 13 -157 11 -148 Z" fill="#E0B652"/>
        <path d="M -11 -148 Q -13 -157 -7 -166" stroke="#B88828" strokeWidth="1.0" fill="none" opacity="0.50"/>
        <path d="M  11 -148 Q  13 -157  7 -166" stroke="#B88828" strokeWidth="1.0" fill="none" opacity="0.50"/>
        {/* Ring band 4: top=y=-170, bottom=y=-166 */}
        <rect x="-12" y="-170" width="24" height="4" rx="3" fill="#BE9030"/>
        <rect x="-9"  y="-168" width="18" height="2" rx="1" fill="#FFD700" opacity="0.68"/>

        {/* Spire: y=-170 → y=-218 */}
        <path d="M -7 -170 Q -5 -194 0 -218 Q 5 -194 7 -170 Z" fill="#E4BA56"/>

        {/* Finial */}
        <line x1="0"  y1="-218" x2="0"  y2="-231" stroke="#FFD700" strokeWidth="3"   strokeLinecap="round"/>
        <line x1="-4" y1="-225" x2="-7" y2="-236" stroke="#FFD700" strokeWidth="2"   strokeLinecap="round"/>
        <line x1="4"  y1="-225" x2="7"  y2="-236" stroke="#FFD700" strokeWidth="2"   strokeLinecap="round"/>
        <circle cx="0" cy="-237" r="5.5" fill="#FFE082"/>
        <circle cx="0" cy="-237" r="3"   fill="#FFD700"/>
        {dark && <circle cx="0" cy="-237" r="11" fill="#FFD700" opacity="0.28"
          style={{ animation:"sparkle 2.5s ease-in-out infinite" }}/>}


        {/* Animated gold sparkles */}
        {[[-24,-45],[24,-45],[-17,-93],[17,-93],[-11,-130],[11,-130],[0,-194],[-82,6],[82,6]].map(([px,py],i) => (
          <circle key={i} cx={px} cy={py} r="2" fill="#FFD700"
            style={{ animation:`sparkle ${3.5+i*0.6}s ease-in-out infinite`, animationDelay:`${i*0.5}s` }}
            opacity={dark ? 0.95 : 0.70}/>
        ))}

        {/* Dark mode: warm ambient uplighting */}
        {dark && (
          <>
            <ellipse cx="0"   cy="0"   rx="92" ry="18" fill="#FFD700" opacity="0.08"/>
            <ellipse cx="-50" cy="-30" rx="22" ry="10" fill="#FFD700" opacity="0.05"/>
            <ellipse cx="50"  cy="-30" rx="22" ry="10" fill="#FFD700" opacity="0.05"/>
          </>
        )}
      </g>

      {/* Near foreground mountain edges */}
      <path
        d="M -50 700 Q 30 490 130 510 Q 250 468 370 518 Q 440 498 500 540 L 500 700 Z"
        fill="url(#mnear-g)" opacity={dark ? 0.98 : 0.94}/>
      <path
        d="M 1490 700 Q 1410 490 1310 515 Q 1200 468 1088 518 Q 1018 498 960 540 L 960 700 Z"
        fill="url(#mnear-g)" opacity={dark ? 0.98 : 0.94}/>

      {/* Jungle foreground floor */}
      <path
        d="M -50 700 Q 90 552 210 572 Q 375 535 545 568 Q 720 542 910 562 Q 1082 540 1252 562 Q 1390 548 1490 558 L 1490 700 Z"
        fill="url(#jun-g)"/>

      {/* Trees — LEFT cluster (y tuned to jungle floor level at each x) */}
      {[
        {x:55, h:105,w:38,y:622},{x:120,h:128,w:44,y:598},{x:198,h:100,w:36,y:584},
        {x:282,h:118,w:42,y:575},{x:360,h:94, w:32,y:565},
      ].map((t,i) => (
        <g key={i} transform={`translate(${t.x},${t.y})`}>
          <rect x="-5" y={t.h-28} width="10" height="32" rx="3" fill={c.treeTrunk}/>
          <ellipse cx="0" cy={t.h*0.25} rx={t.w*0.62} ry={t.h*0.46} fill={c.tree}    opacity="0.94"/>
          <ellipse cx="0" cy={t.h*0.13} rx={t.w*0.46} ry={t.h*0.34} fill={c.tree}/>
          <ellipse cx="0" cy={t.h*0.04} rx={t.w*0.30} ry={t.h*0.22} fill={c.treeHi}/>
        </g>
      ))}

      {/* Trees — RIGHT cluster (y tuned to jungle floor level at each x) */}
      {[
        {x:1385,h:110,w:40,y:569},{x:1315,h:132,w:46,y:576},{x:1240,h:102,w:38,y:573},
        {x:1162,h:124,w:44,y:570},{x:1082,h:96, w:34,y:563},
      ].map((t,i) => (
        <g key={i} transform={`translate(${t.x},${t.y})`}>
          <rect x="-5" y={t.h-28} width="10" height="32" rx="3" fill={c.treeTrunk}/>
          <ellipse cx="0" cy={t.h*0.25} rx={t.w*0.62} ry={t.h*0.46} fill={c.tree}    opacity="0.94"/>
          <ellipse cx="0" cy={t.h*0.13} rx={t.w*0.46} ry={t.h*0.34} fill={c.tree}/>
          <ellipse cx="0" cy={t.h*0.04} rx={t.w*0.30} ry={t.h*0.22} fill={c.treeHi}/>
        </g>
      ))}

      {/* Bamboo — center gaps */}
      {[496,524,550,876,904,930].map((bx,i) => (
        <g key={i}>
          <rect x={bx} y="555" width="5" height="145" rx="2" fill={c.bamboo}   opacity="0.88"/>
          <ellipse cx={bx+2.5} cy="562" rx="9"  ry="5.5" fill={c.bambooLf} opacity="0.78"/>
          <ellipse cx={bx+2.5} cy="586" rx="8"  ry="4.5" fill={c.bamboo}   opacity="0.68"/>
          <ellipse cx={bx+2.5} cy="614" rx="10" ry="5.5" fill={c.bambooLf} opacity="0.72"/>
          <ellipse cx={bx+2.5} cy="640" rx="8"  ry="4"   fill={c.bamboo}   opacity="0.65"/>
        </g>
      ))}

      {/* Ground strip */}
      <path d="M -50 700 Q 220 652 510 664 Q 800 650 1100 662 Q 1310 652 1490 658 L 1490 700 Z" fill="url(#gnd-g)"/>

      {/* Ground flowers — drawn before elephants so elephants appear in front */}
      {[200,312,422,722,842,1054,1202,1324].map((fx,i) => (
        <g key={i} transform={`translate(${fx},660)`}>
          <line x1="0" y1="0" x2="0" y2="-18" stroke={dark?"#2A5020":"#4A8A30"} strokeWidth="2"/>
          <circle cx="0" cy="-20" r="5.5"
            fill={["#FF6B9D","#FFD700","#FF4444","#9C27B0","#FF9800","#00BCD4","#FF6B9D","#4CAF50"][i]}
            opacity={dark?0.65:0.95}/>
        </g>
      ))}

      {/* ═══ ELEPHANT 1 — left foreground ═══ */}
      <g transform="translate(590,578)">
      <g style={{ animation:"elephant-sway 5s ease-in-out infinite" }}>
        <ellipse cx="52" cy="126" rx="60" ry="9" fill="#00000022"/>
        <rect x="70" y="80"  width="19" height="46" rx="9" fill="#8A9BA5"/>
        <rect x="94" y="82"  width="19" height="44" rx="9" fill="#7A8C96"/>
        <ellipse cx="60" cy="68" rx="68" ry="52" fill="#A8B8C0"/>
        <ellipse cx="18" cy="50" rx="40" ry="36" fill="#A8B8C0"/>
        <path d="M 24 18 Q 58 8 64 36 Q 66 58 50 70 Q 34 78 22 64 Q 14 52 16 34 Z" fill="#94A8B0"/>
        <path d="M 24 26 Q 52 16 58 38 Q 60 56 46 66 Q 32 72 22 58 Q 16 48 18 34 Z" fill="#7A9098" opacity="0.55"/>
        <rect x="26" y="86"  width="19" height="46" rx="9" fill="#A8B8C0"/>
        <rect x="52" y="88"  width="19" height="44" rx="9" fill="#A8B8C0"/>
        <path d="M -14 68 Q -28 80 -30 104 Q -32 120 -20 126 Q -10 128 -8 116 Q -6 104 2 90 Q 8 78 12 70" fill="#A8B8C0" stroke="#94A8B0" strokeWidth="1.5"/>
        <path d="M -26 84  Q -22 86  -18 84"  stroke="#8A9AA2" strokeWidth="1.3" fill="none"/>
        <path d="M -28 98  Q -24 100 -20 98"  stroke="#8A9AA2" strokeWidth="1.3" fill="none"/>
        <path d="M -26 112 Q -22 114 -18 112" stroke="#8A9AA2" strokeWidth="1.3" fill="none"/>
        <circle cx="12" cy="42" r="4.5" fill="#1A2830"/>
        <circle cx="13" cy="40" r="1.8" fill="white"/>
        <path d="M 6 37 Q 5 34 7 32"    stroke="#1A2830" strokeWidth="1.4" strokeLinecap="round" fill="none"/>
        <path d="M 11 36 Q 11 33 13 31" stroke="#1A2830" strokeWidth="1.4" strokeLinecap="round" fill="none"/>
        <ellipse cx="22" cy="56" rx="8" ry="5" fill="#F4A0B0" opacity="0.28"/>
        <path d="M 6 68 Q 0 80 6 88" stroke="#FFF5E0" strokeWidth="5" strokeLinecap="round" fill="none"/>
        <path d="M 124 64 Q 136 58 140 70" stroke="#94A8B0" strokeWidth="3.5" strokeLinecap="round" fill="none"/>
        <circle cx="140" cy="70" r="3" fill="#94A8B0"/>
      </g>
      </g>

      {/* ═══ ELEPHANT 2 — right foreground ═══ */}
      <g transform="translate(870,592) scale(-1,1)">
      <g style={{ animation:"elephant-sway 5.5s ease-in-out infinite", animationDelay:"0.9s" }}>
        <ellipse cx="40" cy="106" rx="50" ry="8" fill="#00000018"/>
        <rect x="58" y="66"  width="16" height="40" rx="8" fill="#8A9BA5"/>
        <rect x="80" y="68"  width="16" height="38" rx="8" fill="#7A8C96"/>
        <ellipse cx="50" cy="56" rx="58" ry="44" fill="#A8B8C0"/>
        <ellipse cx="16" cy="40" rx="32" ry="29" fill="#A8B8C0"/>
        <path d="M 18 14 Q 48 5 54 28 Q 56 50 42 60 Q 28 66 16 52 Q 10 40 12 24 Z" fill="#94A8B0"/>
        <path d="M 18 20 Q 42 12 48 32 Q 50 50 38 58 Q 26 62 16 50 Q 12 40 14 26 Z" fill="#7A9098" opacity="0.50"/>
        <rect x="22" y="68"  width="16" height="40" rx="8" fill="#A8B8C0"/>
        <rect x="44" y="70"  width="16" height="38" rx="8" fill="#A8B8C0"/>
        <path d="M -9 54 Q -22 64 -24 82 Q -24 96 -14 100 Q -5 100 -4 88 Q -2 76 5 66 Q 9 60 11 54" fill="#A8B8C0" stroke="#94A8B0" strokeWidth="1.2"/>
        <path d="M -20 70 Q -16 72 -12 70" stroke="#8A9AA2" strokeWidth="1.2" fill="none"/>
        <path d="M -22 84 Q -18 86 -14 84" stroke="#8A9AA2" strokeWidth="1.2" fill="none"/>
        <circle cx="9"  cy="32" r="4"   fill="#1A2830"/>
        <circle cx="10" cy="31" r="1.5" fill="white"/>
      </g>
      </g>

      {/* Trail hikers — grouped between the two elephants */}
      {[{x:720,y:598,s:0.85},{x:740,y:613,s:0.78},{x:758,y:607,s:0.72}].map((p,i) => (
        <g key={i} transform={`translate(${p.x},${p.y}) scale(${p.s})`}>
          <circle cx="0" cy="-23" r="5.5" fill="#C4956A"/>
          <rect x="-5" y="-18" width="11" height="16" rx="3" fill={["#E53935","#1565C0","#2E7D32"][i]}/>
          <line x1="-5" y1="-2" x2="-8" y2="12" stroke="#C4956A" strokeWidth="2.2" strokeLinecap="round"/>
          <line x1="5"  y1="-2" x2="8"  y2="12" stroke="#C4956A" strokeWidth="2.2" strokeLinecap="round"/>
          <path d="M -7 -26 Q 0 -39 7 -26 Z" fill="#D4B870"/>
        </g>
      ))}

      {/* ═══ FESTIVAL LANTERNS — proper Thai sky lanterns (kom loi) ═══ */}
      {festival && [264,442,622,808,992,1174,1344].map((lx,i) => {
        const paperColor = ["#FF7043","#FF9800","#FFB74D","#F9A825","#EF5350","#FF8F00","#FFA726"][i];
        const glowColor  = ["#FF8060","#FFB040","#FFD080","#FFD050","#FF7070","#FFA040","#FFB860"][i];
        const dur = 14 + i * 2.4; // slower, more majestic rise
        return (
          <g key={i} transform={`translate(${lx},0)`}>
          <g style={{ animation:`lantern-rise ${dur}s linear infinite`, animationDelay:`${i*2.8}s` }}>

            {/* Outer ambient glow halo */}
            <ellipse cx="0" cy="648" rx="42" ry="38" fill={glowColor} opacity="0.22" filter="url(#lantern-bl)"/>
            <ellipse cx="0" cy="648" rx="24" ry="22" fill={glowColor} opacity="0.18" filter="url(#lantern-bl)"/>

            {/* Paper lantern body — kom loi barrel shape */}
            {/* Top sealed cap */}
            <ellipse cx="0" cy="620" rx="12" ry="5" fill={paperColor} opacity="0.88"/>
            {/* Body (barrel, slightly wider in middle) */}
            <path d="M -12 620 C -17 630 -18 648 -15 662 L 15 662 C 18 648 17 630 12 620 Z"
              fill={paperColor} opacity="0.82"/>
            {/* Paper fold lines for texture */}
            <line x1="-4" y1="622" x2="-3" y2="660" stroke="rgba(0,0,0,0.10)" strokeWidth="1"/>
            <line x1="4"  y1="622" x2="3"  y2="660" stroke="rgba(0,0,0,0.10)" strokeWidth="1"/>
            {/* Horizontal banding */}
            <path d="M -17 638 C -18 638 -18 640 -17 640 L 17 640 C 18 640 18 638 17 638 Z"
              fill="rgba(0,0,0,0.07)"/>
            {/* Bottom open rim */}
            <ellipse cx="0" cy="663" rx="15" ry="6" fill={paperColor} opacity="0.70"/>
            {/* Bamboo wire frame ring */}
            <ellipse cx="0" cy="664" rx="15" ry="5" fill="none" stroke="#7A5020" strokeWidth="1.8"/>
            {/* Cross-brace wires */}
            <line x1="-14" y1="664" x2="14" y2="664" stroke="#7A5020" strokeWidth="1.2"/>
            <line x1="0"   y1="659" x2="0"  y2="669" stroke="#7A5020" strokeWidth="1.2"/>
            {/* Fuel cell flame */}
            <path d="M -3 672 Q 0 664 3 672 Q 2 679 0 680 Q -2 679 -3 672 Z"
              fill="#FF9800" opacity="0.92"/>
            <path d="M -1.5 673 Q 0 667 1.5 673 Q 1 677 0 678 Q -1 677 -1.5 673 Z"
              fill="#FFEE58" opacity="0.95"/>
            {/* Inner warm glow through translucent paper */}
            <path d="M -11 622 C -15 632 -16 648 -13 661 L 13 661 C 16 648 15 632 11 622 Z"
              fill="rgba(255,210,100,0.52)"/>
            {/* String at top */}
            <line x1="0" y1="614" x2="0" y2="620" stroke="#8D6E63" strokeWidth="1.5"/>
          </g>
          </g>
        );
      })}
    </svg>
  );
}
