import React from 'react';

const BOARD_BG = '#0d1b14';
const PCB_FILL = '#13281e';
const PCB_STROKE = '#2f523f';
const SILK_PRIMARY = '#efe6d5';
const SILK_MUTED = '#c8bca4';
const SILK_ACCENT = '#e2d4b7';
const TRACE_COPPER = '#3a664e';

export const DiodeBoardReplica: React.FC = () => (
  <svg viewBox="0 0 1600 900" className="w-full h-full block select-none" aria-hidden="true">
    <rect width="1600" height="900" fill={BOARD_BG} />

    {/* Main Trainer Chassis */}
    <rect x="24" y="24" width="1376" height="852" rx="18" fill={PCB_FILL} stroke={PCB_STROKE} strokeWidth="3" />
    <line x1="762" y1="68" x2="762" y2="850" stroke={PCB_STROKE} strokeWidth="2.5" strokeDasharray="8 6" />

    {/* Top Silkscreen Header */}
    <text x="54" y="64" fill={SILK_PRIMARY} fontFamily="JetBrains Mono, monospace" fontSize="22" fontWeight="700">
      VHS ELECTRONICS · P-N JUNCTION DIODE CHARACTERISTICS (1N4007)
    </text>
    <text x="54" y="92" fill={SILK_MUTED} fontFamily="JetBrains Mono, monospace" fontSize="15" fontWeight="600">
      FORWARD BIASED SECTION
    </text>
    <text x="790" y="92" fill={SILK_MUTED} fontFamily="JetBrains Mono, monospace" fontSize="15" fontWeight="600">
      REVERSE BIASED SECTION
    </text>

    {/* ================= FORWARD BIASED SECTION ================= */}
    <rect x="48" y="106" width="694" height="744" rx="12" fill="#0f2118" stroke="#264333" strokeWidth="2" />

    {/* Copper circuit traces */}
    <path
      d="M 157 306 L 157 142 L 202 142 M 458 129 L 534 129 L 534 338 L 723 342 M 723 497 L 520 554 L 166 497"
      fill="none"
      stroke={TRACE_COPPER}
      strokeWidth="5"
      strokeLinejoin="round"
    />

    {/* 0-30V Variable DC Supply Box */}
    <rect x="86" y="236" width="142" height="310" rx="10" fill="#162b20" stroke={PCB_STROKE} strokeWidth="2" />
    <text x="157" y="268" textAnchor="middle" fill={SILK_ACCENT} fontFamily="JetBrains Mono, monospace" fontSize="16" fontWeight="700">
      0-30V DC
    </text>
    <text x="192" y="312" fill="#fca5a5" fontFamily="JetBrains Mono, monospace" fontSize="15" fontWeight="700">+</text>
    <text x="194" y="502" fill="#6ee7b7" fontFamily="JetBrains Mono, monospace" fontSize="15" fontWeight="700">-</text>

    {/* Ammeter Symbol (mA) */}
    <rect x="202" y="114" width="256" height="58" rx="8" fill="#162b20" stroke={PCB_STROKE} strokeWidth="2" />
    <circle cx="330" cy="143" r="20" fill={BOARD_BG} stroke={SILK_ACCENT} strokeWidth="2" />
    <text x="330" y="149" textAnchor="middle" fill={SILK_PRIMARY} fontFamily="JetBrains Mono, monospace" fontSize="15" fontWeight="700">
      mA
    </text>
    <text x="234" y="148" fill={SILK_MUTED} fontFamily="JetBrains Mono, monospace" fontSize="13" fontWeight="700">+</text>
    <text x="424" y="148" fill={SILK_MUTED} fontFamily="JetBrains Mono, monospace" fontSize="13" fontWeight="700">-</text>

    {/* Series 1 kOhm Current Limiting Resistor */}
    <rect x="344" y="640" width="160" height="36" rx="6" fill="#162b20" stroke={PCB_STROKE} strokeWidth="1.5" />
    <line x1="290" y1="658" x2="554" y2="658" stroke="#c8bca4" strokeWidth="3" />
    <rect x="372" y="644" width="104" height="28" rx="6" fill="#d6b48c" stroke="#5c4730" strokeWidth="1.5" />
    <rect x="392" y="644" width="10" height="28" fill="#78350f" />
    <rect x="412" y="644" width="10" height="28" fill="#18181b" />
    <rect x="432" y="644" width="10" height="28" fill="#dc2626" />
    <rect x="454" y="644" width="8" height="28" fill="#eab308" />
    <text x="424" y="704" textAnchor="middle" fill={SILK_MUTED} fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">
      Rs = 1 kΩ
    </text>

    {/* Voltmeter Symbol (V) */}
    <circle cx="527" cy="445" r="32" fill="#162b20" stroke={SILK_ACCENT} strokeWidth="2" />
    <text x="527" y="452" textAnchor="middle" fill={SILK_PRIMARY} fontFamily="JetBrains Mono, monospace" fontSize="18" fontWeight="700">
      V
    </text>
    <text x="534" y="382" textAnchor="middle" fill={SILK_MUTED} fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">V (+)</text>
    <text x="520" y="596" textAnchor="middle" fill={SILK_MUTED} fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">V (-)</text>

    {/* Forward Diode (1N4007) */}
    <line x1="723" y1="342" x2="723" y2="497" stroke="#c8bca4" strokeWidth="4" />
    <polygon points="701,396 745,396 723,440" fill={SILK_ACCENT} stroke={SILK_PRIMARY} strokeWidth="2" />
    <line x1="698" y1="442" x2="748" y2="442" stroke={SILK_PRIMARY} strokeWidth="4" />
    <text x="676" y="346" textAnchor="end" fill={SILK_PRIMARY} fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">A(+)</text>
    <text x="676" y="502" textAnchor="end" fill={SILK_PRIMARY} fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">K(-)</text>
    <text x="676" y="424" textAnchor="end" fill={SILK_MUTED} fontFamily="JetBrains Mono, monospace" fontSize="13">1N4007</text>

    {/* ================= REVERSE BIASED SECTION ================= */}
    <rect x="784" y="106" width="596" height="744" rx="12" fill="#0f2118" stroke="#264333" strokeWidth="2" />

    <path
      d="M 826 277 L 826 131 L 874 131 M 1090 124 L 1139 124 L 1139 333 L 1325 326 M 1325 484 L 1139 497 L 822 475"
      fill="none"
      stroke={TRACE_COPPER}
      strokeWidth="5"
      strokeLinejoin="round"
    />

    {/* 0-30V Reverse Supply Box */}
    <rect x="794" y="218" width="90" height="296" rx="10" fill="#162b20" stroke={PCB_STROKE} strokeWidth="2" />
    <text x="839" y="250" textAnchor="middle" fill={SILK_ACCENT} fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">
      0-30V
    </text>
    <text x="854" y="284" fill="#fca5a5" fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">+</text>
    <text x="854" y="480" fill="#6ee7b7" fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">-</text>

    {/* Microammeter Symbol (uA) */}
    <rect x="874" y="104" width="216" height="54" rx="8" fill="#162b20" stroke={PCB_STROKE} strokeWidth="2" />
    <circle cx="982" cy="131" r="19" fill={BOARD_BG} stroke={SILK_ACCENT} strokeWidth="2" />
    <text x="982" y="137" textAnchor="middle" fill={SILK_PRIMARY} fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">
      µA
    </text>

    {/* Reverse Voltmeter */}
    <circle cx="1139" cy="415" r="30" fill="#162b20" stroke={SILK_ACCENT} strokeWidth="2" />
    <text x="1139" y="421" textAnchor="middle" fill={SILK_PRIMARY} fontFamily="JetBrains Mono, monospace" fontSize="17" fontWeight="700">
      V
    </text>
    <text x="1139" y="372" textAnchor="middle" fill={SILK_MUTED} fontFamily="JetBrains Mono, monospace" fontSize="13" fontWeight="700">V (+)</text>
    <text x="1139" y="540" textAnchor="middle" fill={SILK_MUTED} fontFamily="JetBrains Mono, monospace" fontSize="13" fontWeight="700">V (-)</text>

    {/* Reverse Diode (Cathode Top, Anode Bottom) */}
    <line x1="1325" y1="326" x2="1325" y2="484" stroke="#c8bca4" strokeWidth="4" />
    <line x1="1300" y1="382" x2="1350" y2="382" stroke={SILK_PRIMARY} strokeWidth="4" />
    <polygon points="1303,428 1347,428 1325,384" fill={SILK_ACCENT} stroke={SILK_PRIMARY} strokeWidth="2" />
    <text x="1282" y="330" textAnchor="end" fill={SILK_PRIMARY} fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">K(+)</text>
    <text x="1282" y="490" textAnchor="end" fill={SILK_PRIMARY} fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">A(-)</text>
    <text x="1282" y="410" textAnchor="end" fill={SILK_MUTED} fontFamily="JetBrains Mono, monospace" fontSize="13">1N4007</text>

    {/* Reverse Series Resistor */}
    <line x1="945" y1="658" x2="1210" y2="658" stroke="#c8bca4" strokeWidth="3" />
    <rect x="1025" y="644" width="104" height="28" rx="6" fill="#d6b48c" stroke="#5c4730" strokeWidth="1.5" />
    <rect x="1045" y="644" width="10" height="28" fill="#78350f" />
    <rect x="1065" y="644" width="10" height="28" fill="#18181b" />
    <rect x="1085" y="644" width="10" height="28" fill="#dc2626" />
    <rect x="1107" y="644" width="8" height="28" fill="#eab308" />
    <text x="1077" y="704" textAnchor="middle" fill={SILK_MUTED} fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">
      Rs = 1 kΩ
    </text>
  </svg>
);

export const RectifierBoardReplica: React.FC = () => (
  <svg viewBox="0 0 1600 900" className="w-full h-full block select-none" aria-hidden="true">
    <rect width="1600" height="900" fill={BOARD_BG} />

    {/* Main PCB Area */}
    <rect x="24" y="24" width="1200" height="852" rx="18" fill={PCB_FILL} stroke={PCB_STROKE} strokeWidth="3" />

    {/* Kit Title Silkscreen */}
    <text x="52" y="66" fill={SILK_PRIMARY} fontFamily="JetBrains Mono, monospace" fontSize="21" fontWeight="700">
      FULL-WAVE BRIDGE RECTIFIER WITH FILTER (C)
    </text>
    <text x="52" y="94" fill={SILK_ACCENT} fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="600">
      CODE: AISSMS/WCDE/EX/BR/5/1 · 4× 1N4007 · RL = 1 kΩ
    </text>

    {/* Left: Step-Down Transformer Module */}
    <rect x="52" y="185" width="430" height="585" rx="14" fill="#0f2118" stroke={PCB_STROKE} strokeWidth="2.5" />
    <text x="267" y="225" textAnchor="middle" fill={SILK_PRIMARY} fontFamily="JetBrains Mono, monospace" fontSize="18" fontWeight="700">
      STEP-DOWN TRANSFORMER
    </text>
    <text x="267" y="252" textAnchor="middle" fill={SILK_MUTED} fontFamily="JetBrains Mono, monospace" fontSize="14">
      230V AC 50Hz → VARIABLE SECONDARY
    </text>

    {/* Transformer Core & Coils */}
    <rect x="130" y="340" width="270" height="270" rx="12" fill="#162b20" stroke={PCB_STROKE} strokeWidth="2" />
    <path
      d="M 185 385 A 20 20 0 0 1 185 425 A 20 20 0 0 1 185 465 A 20 20 0 0 1 185 505 A 20 20 0 0 1 185 545"
      fill="none"
      stroke="#d97706"
      strokeWidth="5"
    />
    <line x1="256" y1="365" x2="256" y2="585" stroke={SILK_MUTED} strokeWidth="4" />
    <line x1="272" y1="365" x2="272" y2="585" stroke={SILK_MUTED} strokeWidth="4" />
    <path
      d="M 345 385 A 20 20 0 0 0 345 425 A 20 20 0 0 0 345 465 A 20 20 0 0 0 345 505 A 20 20 0 0 0 345 545"
      fill="none"
      stroke="#f59e0b"
      strokeWidth="5"
    />

    {/* AC Secondary Traces to Bridge */}
    <path d="M 345 412 L 790 412" fill="none" stroke={TRACE_COPPER} strokeWidth="5" />
    <path d="M 345 545 L 430 545 L 430 707 L 829 707" fill="none" stroke={TRACE_COPPER} strokeWidth="5" strokeLinejoin="round" />

    {/* Bridge Rectifier Diamond (D1-D4) */}
    <rect x="520" y="355" width="380" height="445" rx="14" fill="#0f2118" stroke={PCB_STROKE} strokeWidth="2" />
    <text x="710" y="388" textAnchor="middle" fill={SILK_PRIMARY} fontFamily="JetBrains Mono, monospace" fontSize="16" fontWeight="700">
      BRIDGE D1–D4 (1N4007)
    </text>

    {/* Diamond Frame */}
    <polygon
      points="790,412 630,560 829,707 955,560"
      fill="none"
      stroke={SILK_MUTED}
      strokeWidth="3.5"
    />
    {/* Diode Symbols on Diamond Arms */}
    <text x="688" y="472" fill={SILK_ACCENT} fontFamily="JetBrains Mono, monospace" fontSize="15" fontWeight="700">D1</text>
    <text x="875" y="472" fill={SILK_ACCENT} fontFamily="JetBrains Mono, monospace" fontSize="15" fontWeight="700">D2</text>
    <text x="692" y="660" fill={SILK_ACCENT} fontFamily="JetBrains Mono, monospace" fontSize="15" fontWeight="700">D3</text>
    <text x="875" y="660" fill={SILK_ACCENT} fontFamily="JetBrains Mono, monospace" fontSize="15" fontWeight="700">D4</text>

    <text x="772" y="438" textAnchor="end" fill="#f59e0b" fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">
      AC ~1
    </text>
    <text x="812" y="736" textAnchor="end" fill="#f59e0b" fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">
      AC ~2
    </text>

    {/* DC Output Bus Traces */}
    <path d="M 955 560 L 1000 542 L 1165 542" fill="none" stroke="#991b1b" strokeWidth="4.5" />
    <path d="M 630 560 L 630 855 L 1165 855" fill="none" stroke="#166534" strokeWidth="4.5" strokeLinejoin="round" />

    {/* FILTERS Box: C1 (100uF) & C2 (1000uF) */}
    <rect x="895" y="110" width="305" height="330" rx="14" fill="#0f2118" stroke={PCB_STROKE} strokeWidth="2.5" />
    <text x="1048" y="146" textAnchor="middle" fill={SILK_PRIMARY} fontFamily="JetBrains Mono, monospace" fontSize="17" fontWeight="700">
      FILTERS (C)
    </text>

    {/* C1 = 100 uF */}
    <line x1="957" y1="220" x2="957" y2="275" stroke={SILK_MUTED} strokeWidth="3" />
    <line x1="968" y1="322" x2="968" y2="383" stroke={SILK_MUTED} strokeWidth="3" />
    <line x1="932" y1="276" x2="992" y2="276" stroke={SILK_PRIMARY} strokeWidth="4" />
    <path d="M 932 326 Q 962 308 992 326" fill="none" stroke={SILK_PRIMARY} strokeWidth="4" />
    <text x="962" y="200" textAnchor="middle" fill={SILK_ACCENT} fontFamily="JetBrains Mono, monospace" fontSize="15" fontWeight="700">
      C1 100µF
    </text>

    {/* C2 = 1000 uF */}
    <line x1="1098" y1="207" x2="1098" y2="275" stroke={SILK_MUTED} strokeWidth="3" />
    <line x1="1098" y1="322" x2="1098" y2="383" stroke={SILK_MUTED} strokeWidth="3" />
    <line x1="1068" y1="276" x2="1128" y2="276" stroke={SILK_PRIMARY} strokeWidth="4" />
    <path d="M 1068 326 Q 1098 308 1128 326" fill="none" stroke={SILK_PRIMARY} strokeWidth="4" />
    <text x="1098" y="186" textAnchor="middle" fill={SILK_ACCENT} fontFamily="JetBrains Mono, monospace" fontSize="15" fontWeight="700">
      C2 1000µF
    </text>

    {/* Load Resistor RL = 1 kOhm */}
    <rect x="935" y="485" width="265" height="390" rx="14" fill="#0f2118" stroke={PCB_STROKE} strokeWidth="2.5" />
    <text x="1078" y="520" textAnchor="middle" fill={SILK_PRIMARY} fontFamily="JetBrains Mono, monospace" fontSize="16" fontWeight="700">
      LOAD RL
    </text>
    <line x1="1125" y1="542" x2="1125" y2="855" stroke="#c8bca4" strokeWidth="3.5" />
    <rect x="1105" y="635" width="40" height="120" rx="7" fill="#d6b48c" stroke="#5c4730" strokeWidth="1.5" />
    <rect x="1105" y="655" width="40" height="11" fill="#78350f" />
    <rect x="1105" y="680" width="40" height="11" fill="#18181b" />
    <rect x="1105" y="705" width="40" height="11" fill="#dc2626" />
    <rect x="1105" y="732" width="40" height="9" fill="#eab308" />
    <text x="1052" y="704" textAnchor="middle" fill={SILK_ACCENT} fontFamily="JetBrains Mono, monospace" fontSize="16" fontWeight="700">
      1 kΩ
    </text>
    <text x="1032" y="572" fill="#fca5a5" fontFamily="JetBrains Mono, monospace" fontSize="15" fontWeight="700">DC+</text>
    <text x="1032" y="844" fill="#6ee7b7" fontFamily="JetBrains Mono, monospace" fontSize="15" fontWeight="700">DC-</text>
  </svg>
);

export const BjtBoardReplica: React.FC = () => (
  <svg viewBox="0 0 1600 900" className="w-full h-full block select-none" aria-hidden="true">
    <rect width="1600" height="900" fill={BOARD_BG} />

    {/* Main PCB */}
    <rect x="128" y="24" width="1084" height="852" rx="18" fill={PCB_FILL} stroke={PCB_STROKE} strokeWidth="3" />

    <text x="160" y="66" fill={SILK_PRIMARY} fontFamily="JetBrains Mono, monospace" fontSize="21" fontWeight="700">
      VHS ELECTRONICS · R.C COUPLED SINGLE STAGE TRANSISTOR AMPLIFIER
    </text>
    <text x="160" y="94" fill={SILK_ACCENT} fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="600">
      COMMON EMITTER (BC547 NPN) · Rc = 4.7 kΩ · Re = 470 Ω · RL = 10 kΩ
    </text>

    {/* Power & Ground Rails */}
    <path d="M 220 184 L 1082 184" fill="none" stroke="#991b1b" strokeWidth="5" />
    <path d="M 170 803 L 1091 805" fill="none" stroke="#166534" strokeWidth="5" />
    <text x="1015" y="166" fill="#fca5a5" fontFamily="JetBrains Mono, monospace" fontSize="15" fontWeight="700">
      +VCC (+12V)
    </text>
    <text x="200" y="836" fill="#6ee7b7" fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">
      GND (IN)
    </text>
    <text x="975" y="836" fill="#6ee7b7" fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">
      GND (OUT)
    </text>

    {/* Coupling Input C1 */}
    <path d="M 182 480 L 701 482" fill="none" stroke={TRACE_COPPER} strokeWidth="5" />
    <rect x="290" y="454" width="60" height="52" rx="8" fill="#162b20" stroke={PCB_STROKE} strokeWidth="2" />
    <line x1="312" y1="462" x2="312" y2="498" stroke={SILK_PRIMARY} strokeWidth="4" />
    <line x1="328" y1="462" x2="328" y2="498" stroke={SILK_PRIMARY} strokeWidth="4" />
    <text x="320" y="442" textAnchor="middle" fill={SILK_MUTED} fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">
      Cin 10µF
    </text>
    <text x="182" y="450" textAnchor="middle" fill={SILK_ACCENT} fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">
      CIN
    </text>

    {/* Voltage Divider Bias R1 & R2 */}
    <line x1="510" y1="184" x2="510" y2="803" stroke={TRACE_COPPER} strokeWidth="4" />
    <rect x="490" y="280" width="40" height="110" rx="6" fill="#d6b48c" stroke="#5c4730" strokeWidth="1.5" />
    <text x="476" y="340" textAnchor="end" fill={SILK_MUTED} fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">
      R1 47kΩ
    </text>
    <rect x="490" y="575" width="40" height="110" rx="6" fill="#d6b48c" stroke="#5c4730" strokeWidth="1.5" />
    <text x="476" y="635" textAnchor="end" fill={SILK_MUTED} fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">
      R2 10kΩ
    </text>

    {/* Collector Rc & Emitter Re */}
    <line x1="758" y1="184" x2="758" y2="804" stroke={TRACE_COPPER} strokeWidth="4.5" />
    <rect x="738" y="235" width="40" height="105" rx="6" fill="#d6b48c" stroke="#5c4730" strokeWidth="1.5" />
    <text x="795" y="294" fill={SILK_MUTED} fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">
      Rc 4.7kΩ
    </text>

    <rect x="738" y="625" width="40" height="105" rx="6" fill="#d6b48c" stroke="#5c4730" strokeWidth="1.5" />
    <text x="724" y="684" textAnchor="end" fill={SILK_MUTED} fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">
      Re 470Ω
    </text>

    {/* Emitter Bypass Ce */}
    <path d="M 758 600 L 890 600 L 890 765 L 758 765" fill="none" stroke={TRACE_COPPER} strokeWidth="3.5" />
    <rect x="862" y="655" width="56" height="52" rx="8" fill="#162b20" stroke={PCB_STROKE} strokeWidth="2" />
    <line x1="872" y1="675" x2="908" y2="675" stroke={SILK_PRIMARY} strokeWidth="3.5" />
    <line x1="872" y1="690" x2="908" y2="690" stroke={SILK_PRIMARY} strokeWidth="3.5" />
    <text x="928" y="688" fill={SILK_MUTED} fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">
      Ce 100µF
    </text>

    {/* Transistor BC547 Symbol Circle */}
    <circle cx="728" cy="480" r="64" fill="#0f2118" stroke={SILK_ACCENT} strokeWidth="3" />
    <line x1="690" y1="450" x2="690" y2="510" stroke={SILK_PRIMARY} strokeWidth="5" />
    <line x1="690" y1="466" x2="758" y2="392" stroke={SILK_PRIMARY} strokeWidth="3.5" />
    <line x1="690" y1="494" x2="758" y2="567" stroke={SILK_PRIMARY} strokeWidth="3.5" />
    <text x="728" y="576" textAnchor="middle" fill={SILK_PRIMARY} fontFamily="JetBrains Mono, monospace" fontSize="13" fontWeight="700">
      BC547 (NPN)
    </text>
    <text x="646" y="468" textAnchor="end" fill="#f59e0b" fontFamily="JetBrains Mono, monospace" fontSize="13" fontWeight="700">B</text>
    <text x="782" y="410" fill={SILK_PRIMARY} fontFamily="JetBrains Mono, monospace" fontSize="13" fontWeight="700">C</text>
    <text x="782" y="572" fill="#6ee7b7" fontFamily="JetBrains Mono, monospace" fontSize="13" fontWeight="700">E</text>

    {/* Coupling Output Cout */}
    <path d="M 758 392 L 1085 390" fill="none" stroke={TRACE_COPPER} strokeWidth="5" />
    <rect x="910" y="364" width="60" height="52" rx="8" fill="#162b20" stroke={PCB_STROKE} strokeWidth="2" />
    <line x1="932" y1="372" x2="932" y2="408" stroke={SILK_PRIMARY} strokeWidth="4" />
    <line x1="948" y1="372" x2="948" y2="408" stroke={SILK_PRIMARY} strokeWidth="4" />
    <text x="940" y="352" textAnchor="middle" fill={SILK_MUTED} fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">
      Cout 10µF
    </text>
    <text x="1085" y="362" textAnchor="middle" fill={SILK_ACCENT} fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">
      COUT
    </text>
  </svg>
);

export const OpAmpBoardReplica: React.FC = () => (
  <svg viewBox="0 0 1600 900" className="w-full h-full block select-none" aria-hidden="true">
    <rect width="1600" height="900" fill={BOARD_BG} />

    {/* Main PCB */}
    <rect x="136" y="24" width="1126" height="852" rx="18" fill={PCB_FILL} stroke={PCB_STROKE} strokeWidth="3" />

    <text x="166" y="64" fill={SILK_PRIMARY} fontFamily="JetBrains Mono, monospace" fontSize="20" fontWeight="700">
      HI-TECH ELECTRONICS PUNE-30 · IC 741 OP-AMP TRAINER
    </text>
    <text x="166" y="92" fill={SILK_ACCENT} fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="600">
      INVERTING &amp; NON-INVERTING AMPLIFIER · DUAL ±12V · 1 kΩ &amp; 10 kΩ RESISTOR NETWORK
    </text>

    {/* Added 10 kOhm Resistor Mount Silkscreen (pin_10k_1 328,205 -> pin_10k_2 605,205) */}
    <rect x="312" y="168" width="310" height="84" rx="10" fill="#0f2118" stroke={PCB_STROKE} strokeDasharray="6 4" strokeWidth="2" />
    <line x1="328" y1="205" x2="605" y2="205" stroke={SILK_MUTED} strokeWidth="3" strokeOpacity="0.45" />

    {/* Power Bus Header Box */}
    <rect x="720" y="114" width="385" height="94" rx="10" fill="#0f2118" stroke={PCB_STROKE} strokeWidth="2" />
    <text x="771" y="144" textAnchor="middle" fill="#fca5a5" fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">+Vcc</text>
    <text x="939" y="144" textAnchor="middle" fill="#6ee7b7" fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">GND</text>
    <text x="1053" y="144" textAnchor="middle" fill={SILK_MUTED} fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">-Vcc</text>

    {/* On-Board Resistor 1kOhm-A (pin_r1_in 313.6,349.2 -> pin_op_2 604.8,342) */}
    <path d="M 314 349 L 605 342" fill="none" stroke={SILK_MUTED} strokeWidth="3.5" />
    <rect x="392" y="328" width="132" height="36" rx="7" fill="#d6b48c" stroke="#5c4730" strokeWidth="1.5" />
    <rect x="415" y="328" width="12" height="36" fill="#78350f" />
    <rect x="442" y="328" width="12" height="36" fill="#18181b" />
    <rect x="469" y="328" width="12" height="36" fill="#dc2626" />
    <rect x="498" y="328" width="10" height="36" fill="#eab308" />
    <text x="458" y="392" textAnchor="middle" fill={SILK_ACCENT} fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">
      1 kΩ (A)
    </text>

    {/* On-Board Feedback Resistor 1kOhm-B (pin_1k_fb1 713.6,252 -> pin_rf_node 955.2,248.4) */}
    <path d="M 714 252 L 955 248" fill="none" stroke={SILK_MUTED} strokeWidth="3.5" />
    <rect x="772" y="232" width="126" height="34" rx="7" fill="#d6b48c" stroke="#5c4730" strokeWidth="1.5" />
    <rect x="794" y="232" width="11" height="34" fill="#78350f" />
    <rect x="819" y="232" width="11" height="34" fill="#18181b" />
    <rect x="844" y="232" width="11" height="34" fill="#dc2626" />
    <rect x="872" y="232" width="9" height="34" fill="#eab308" />
    <text x="835" y="294" textAnchor="middle" fill={SILK_ACCENT} fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">
      1 kΩ (B)
    </text>

    {/* Aux Input to Pin 3 (+) Trace */}
    <path d="M 306 587 L 606 581" fill="none" stroke={TRACE_COPPER} strokeWidth="5" />
    <text x="278" y="592" textAnchor="end" fill={SILK_MUTED} fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">
      AUX
    </text>

    {/* Central IC 741 Op-Amp Triangle */}
    <path d="M 605 342 L 690 342 L 690 400" fill="none" stroke={TRACE_COPPER} strokeWidth="4.5" />
    <path d="M 606 581 L 690 581 L 690 520" fill="none" stroke={TRACE_COPPER} strokeWidth="4.5" />
    <path d="M 885 441 L 960 441" fill="none" stroke={TRACE_COPPER} strokeWidth="5" />

    <polygon
      points="690,340 690,565 905,452"
      fill="#0f2118"
      stroke={SILK_ACCENT}
      strokeWidth="3.5"
    />
    <text x="714" y="410" fill="#f59e0b" fontFamily="JetBrains Mono, monospace" fontSize="22" fontWeight="700">-</text>
    <text x="714" y="514" fill={SILK_PRIMARY} fontFamily="JetBrains Mono, monospace" fontSize="22" fontWeight="700">+</text>
    <text x="782" y="458" textAnchor="middle" fill={SILK_PRIMARY} fontFamily="JetBrains Mono, monospace" fontSize="20" fontWeight="700">
      IC 741
    </text>
    <text x="634" y="318" textAnchor="middle" fill={SILK_PRIMARY} fontFamily="JetBrains Mono, monospace" fontSize="13" fontWeight="700">
      PIN 2 (-)
    </text>
    <text x="634" y="614" textAnchor="middle" fill={SILK_PRIMARY} fontFamily="JetBrains Mono, monospace" fontSize="13" fontWeight="700">
      PIN 3 (+)
    </text>
    <text x="996" y="486" textAnchor="middle" fill={SILK_PRIMARY} fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">
      PIN 6 (OUT)
    </text>

    {/* Bottom Common Ground Bus */}
    <rect x="210" y="800" width="845" height="62" rx="10" fill="#0f2118" stroke="#2f523f" strokeWidth="2" />
    <line x1="282" y1="848" x2="981" y2="830" stroke="#166534" strokeWidth="5" />
    <text x="282" y="824" textAnchor="middle" fill="#6ee7b7" fontFamily="JetBrains Mono, monospace" fontSize="13" fontWeight="700">GND L</text>
    <text x="597" y="824" textAnchor="middle" fill="#6ee7b7" fontFamily="JetBrains Mono, monospace" fontSize="13" fontWeight="700">GND M</text>
    <text x="981" y="818" textAnchor="middle" fill="#6ee7b7" fontFamily="JetBrains Mono, monospace" fontSize="13" fontWeight="700">GND R</text>
  </svg>
);
