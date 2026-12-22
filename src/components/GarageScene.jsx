// Animated garage illustration for the login screen: a car rising on a lift, turning gears,
// a swinging wrench and a moving road. Pure SVG + CSS, no image files.

function Gear({ x, y, r, teeth, cls }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={cls}>
        {Array.from({ length: teeth }, (_, i) => (
          <rect key={i} x={-r * 0.16} y={-r - r * 0.26} width={r * 0.32} height={r * 0.4} rx="2" transform={`rotate(${(360 / teeth) * i})`} />
        ))}
        <circle r={r} />
        <circle r={r * 0.38} className="gear-hole" />
      </g>
    </g>
  );
}

function Wheel({ x }) {
  return (
    <g transform={`translate(${x} 56)`}>
      <g className="ls-wheel">
        <circle r="17" fill="#0b1220" />
        <circle r="12" fill="#1e293b" />
        <circle r="8" fill="#94a3b8" />
        {[0, 60, 120].map((a) => <rect key={a} x="-1.2" y="-8" width="2.4" height="16" fill="#475569" transform={`rotate(${a})`} />)}
        <circle r="2.5" fill="#e2e8f0" />
      </g>
    </g>
  );
}

export default function GarageScene() {
  return (
    <svg className="garage-scene" viewBox="0 0 600 340" preserveAspectRatio="xMinYMid meet" role="img" aria-label="A car being serviced on a lift in a garage">
      <defs>
        <linearGradient id="ls-car" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#60a5fa" /><stop offset="1" stopColor="#1d4ed8" />
        </linearGradient>
        <linearGradient id="ls-beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fde68a" stopOpacity=".55" /><stop offset="1" stopColor="#fde68a" stopOpacity="0" />
        </linearGradient>
        <pattern id="ls-stripe" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="12" height="12" fill="#f59e0b" /><rect width="6" height="12" fill="#1b1200" />
        </pattern>
      </defs>

      {/* Building */}
      <rect x="22" y="58" width="556" height="246" rx="16" fill="rgba(255,255,255,.035)" stroke="rgba(255,255,255,.09)" />
      <path d="M12 66 300 12 588 66" fill="none" stroke="#f59e0b" strokeOpacity=".7" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <g className="ls-sign">
        <rect x="236" y="34" width="128" height="26" rx="7" fill="#f59e0b" />
        <text x="300" y="52" textAnchor="middle" fontSize="13" fontWeight="700" letterSpacing="3" fill="#1b1200">SERVICE</text>
      </g>

      {/* Lamp and light */}
      <line x1="300" y1="60" x2="300" y2="82" stroke="#64748b" strokeWidth="2" />
      <path d="M286 92 Q300 74 314 92 Z" fill="#cbd5e1" />
      <polygon className="ls-beam" points="288,92 312,92 420,292 180,292" fill="url(#ls-beam)" />

      {/* Tool board */}
      <rect x="48" y="96" width="112" height="92" rx="10" fill="rgba(255,255,255,.05)" stroke="rgba(255,255,255,.08)" />
      <g className="ls-swing" style={{ transformOrigin: '76px 108px' }}>
        <circle cx="76" cy="108" r="3" fill="#94a3b8" />
        <path d="M76 111v42m-7 4a7 7 0 0 0 14 0l-3-4h-8Z" stroke="#cbd5e1" strokeWidth="5" strokeLinecap="round" fill="none" />
      </g>
      <g className="ls-swing slow" style={{ transformOrigin: '106px 108px' }}>
        <circle cx="106" cy="108" r="3" fill="#94a3b8" />
        <rect x="104" y="114" width="4" height="40" rx="2" fill="#a16207" />
        <rect x="96" y="112" width="20" height="9" rx="2" fill="#cbd5e1" />
      </g>
      <g className="ls-swing" style={{ transformOrigin: '136px 108px', animationDelay: '-1s' }}>
        <circle cx="136" cy="108" r="3" fill="#94a3b8" />
        <rect x="133" y="112" width="6" height="16" rx="2" fill="#ef4444" />
        <rect x="135" y="128" width="2" height="26" fill="#cbd5e1" />
      </g>

      {/* Gears */}
      <g className="ls-gears">
        <Gear x={504} y={116} r={24} teeth={10} cls="ls-gear cw" />
        <Gear x={543} y={152} r={15} teeth={8} cls="ls-gear ccw" />
      </g>

      {/* Lift posts */}
      <rect x="170" y="150" width="14" height="152" rx="3" fill="#334155" />
      <rect x="416" y="150" width="14" height="152" rx="3" fill="#334155" />
      <rect x="170" y="150" width="14" height="22" fill="url(#ls-stripe)" />
      <rect x="416" y="150" width="14" height="22" fill="url(#ls-stripe)" />

      {/* Lift platform with the car: moves up and down */}
      <g className="ls-lift">
        <rect x="160" y="262" width="280" height="9" rx="3" fill="#f59e0b" />
        <rect x="184" y="258" width="34" height="6" rx="2" fill="#b45309" />
        <rect x="382" y="258" width="34" height="6" rx="2" fill="#b45309" />
        <g transform="translate(180 189)">
          <path d="M0 44Q0 32 14 30L58 26 92 4Q98 0 108 0H160Q172 0 180 8L206 28 228 32Q240 34 240 46V52Q240 56 236 56H4Q0 56 0 52Z" fill="url(#ls-car)" />
          <path d="M66 28 96 8Q99 6 104 6H128V28Z" fill="#dbeafe" opacity=".9" />
          <path d="M136 6H158Q166 6 172 12L190 28H136Z" fill="#dbeafe" opacity=".9" />
          <line x1="132" y1="6" x2="132" y2="54" stroke="rgba(15,23,42,.25)" strokeWidth="1.5" />
          <rect x="140" y="34" width="10" height="3" rx="1.5" fill="rgba(15,23,42,.35)" />
          <rect className="ls-headlight" x="228" y="38" width="11" height="6" rx="2" fill="#fde68a" />
          <rect x="1" y="38" width="8" height="6" rx="2" fill="#f87171" />
          <rect x="204" y="46" width="22" height="8" rx="1.5" fill="#ffc72c" stroke="#111a2e" strokeWidth="1" />
          <Wheel x={52} />
          <Wheel x={190} />
        </g>
      </g>

      {/* Floating job ticket */}
      <g className="ls-float">
        <rect x="402" y="74" width="150" height="40" rx="10" fill="#fff" />
        <circle cx="424" cy="94" r="10" fill="#d1fae5" />
        <path d="m419 94 4 4 7-8" stroke="#059669" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <text x="442" y="90" fontSize="10" fill="#64748b">Job card #0142</text>
        <text x="442" y="104" fontSize="11.5" fontWeight="700" fill="#0f172a">Ready for delivery</text>
      </g>

      {/* Toolbox and tyres */}
      <rect x="476" y="268" width="62" height="34" rx="5" fill="#dc2626" />
      <rect x="476" y="279" width="62" height="3" fill="#991b1b" />
      <path d="M494 268v-8h26v8" stroke="#94a3b8" strokeWidth="4" fill="none" strokeLinejoin="round" />
      <g fill="#0b1220" stroke="#334155" strokeWidth="3">
        <ellipse cx="80" cy="292" rx="34" ry="9" /><ellipse cx="80" cy="278" rx="34" ry="9" /><ellipse cx="80" cy="264" rx="34" ry="9" />
      </g>

      {/* Floor and moving road */}
      <line x1="22" y1="304" x2="578" y2="304" stroke="rgba(255,255,255,.18)" strokeWidth="2" />
      <line className="ls-road" x1="0" y1="326" x2="600" y2="326" stroke="rgba(252,211,77,.55)" strokeWidth="4" strokeDasharray="28 22" strokeLinecap="round" />
    </svg>
  );
}
