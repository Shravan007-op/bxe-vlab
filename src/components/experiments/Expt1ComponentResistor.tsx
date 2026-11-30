import React, { useState, useRef, useEffect } from 'react';
import { 
  CheckCircle2, 
  XCircle, 
  Shuffle, 
  BookOpen, 
  ChevronRight,
  Eye,
  Zap,
  Box
} from 'lucide-react';
import { 
  ResistorCode, 
  getRandomResistor, 
  calculateResistance, 
  verifyResistorAnswer,
  DIGIT_BANDS
} from '../../utils/resistorPhysics';
import { Component3DCanvas } from '../Component3DCanvas';
import { saveLabProgress, getSavedLabProgress } from '../../utils/ctfSecurity';

// Component Catalog for Visual Identification
interface ComponentItem {
  id: string;
  name: string;
  category: 'Resistors' | 'Capacitors' | 'Inductors' | 'Switches & Relays' | 'Semiconductors' | 'IC Packages';
  symbolType: 'schematic' | 'package';
  description: string;
  keyFeatures: string[];
}

const COMPONENT_ITEMS: ComponentItem[] = [
  // Resistors
  {
    id: 'res_fixed',
    name: 'Fixed Carbon Film Resistor',
    category: 'Resistors',
    symbolType: 'schematic',
    description: 'Provides constant electrical resistance according to its 4 or 5 color bands.',
    keyFeatures: ['Axial leads', 'Color coded bands', 'Typical ratings: 0.25W to 2W'],
  },
  {
    id: 'res_pot',
    name: 'Potentiometer',
    category: 'Resistors',
    symbolType: 'schematic',
    description: 'Three-terminal resistor with an adjustable sliding wiper contact for voltage division.',
    keyFeatures: ['3 terminals (End1, Wiper, End2)', 'Used as volume control', 'Linear or logarithmic track'],
  },
  {
    id: 'res_rheo',
    name: 'Rheostat',
    category: 'Resistors',
    symbolType: 'schematic',
    description: 'Two-terminal variable resistor designed to adjust current in high-power circuits.',
    keyFeatures: ['2 connected terminals', 'Wire-wound ceramic core', 'Direct current adjustment'],
  },
  {
    id: 'res_trim',
    name: 'Trimmer Resistor (Preset)',
    category: 'Resistors',
    symbolType: 'schematic',
    description: 'Miniature adjustable resistor calibrated with a screwdriver on PCB boards during alignment.',
    keyFeatures: ['Sub-miniature footprint', 'Screwdriver adjustment', 'Infrequent calibration'],
  },
  // Capacitors
  {
    id: 'cap_elec',
    name: 'Electrolytic Capacitor (Polarized)',
    category: 'Capacitors',
    symbolType: 'schematic',
    description: 'High-capacitance polarized capacitor with distinct positive (+) and negative (-) terminals.',
    keyFeatures: ['Polarity sensitive (stripe is negative)', 'High capacitance (1µF to 10,000µF)', 'Filtering & decoupling'],
  },
  {
    id: 'cap_cer',
    name: 'Ceramic Disc Capacitor',
    category: 'Capacitors',
    symbolType: 'schematic',
    description: 'Non-polarized compact capacitor using ceramic dielectric, ideal for high frequencies.',
    keyFeatures: ['Non-polarized', '3-digit EIA code (e.g. 104 = 0.1µF)', 'Low parasitic inductance'],
  },
  {
    id: 'cap_mica',
    name: 'Silver Mica Capacitor',
    category: 'Capacitors',
    symbolType: 'schematic',
    description: 'High-precision, low-loss dielectric capacitor with exceptional temperature stability.',
    keyFeatures: ['Low dielectric absorption', 'Tight tolerance (±1%)', 'RF tuned circuits & filters'],
  },
  {
    id: 'cap_air',
    name: 'Air-Variable Gang Capacitor',
    category: 'Capacitors',
    symbolType: 'schematic',
    description: 'Adjustable capacitor featuring interleaved rotating aluminum plates separated by air.',
    keyFeatures: ['Rotating shaft rotor/stator', 'Used in analog radio tuners', 'Zero dielectric loss'],
  },
  // Inductors
  {
    id: 'ind_air',
    name: 'Air-Core Inductor',
    category: 'Inductors',
    symbolType: 'schematic',
    description: 'Coil wound without a magnetic core; zero core saturation at ultra-high radio frequencies.',
    keyFeatures: ['No core hysteresis losses', 'Linear inductance', 'VHF / UHF applications'],
  },
  {
    id: 'ind_iron',
    name: 'Iron/Ferrite Core Inductor',
    category: 'Inductors',
    symbolType: 'schematic',
    description: 'Coil wound around a high-permeability iron or ferrite core to drastically boost magnetic flux.',
    keyFeatures: ['Parallel line symbol represents core', 'High inductance in small volume', 'Power choke & filters'],
  },
  {
    id: 'ind_toroid',
    name: 'Toroidal Inductor',
    category: 'Inductors',
    symbolType: 'schematic',
    description: 'Doughnut-shaped magnetic core confining magnetic flux completely inside the ring.',
    keyFeatures: ['Minimal electromagnetic interference (EMI)', 'High Q-factor', 'Switch-mode power supplies'],
  },
  // Switches & Relays
  {
    id: 'sw_spst',
    name: 'SPST Switch',
    category: 'Switches & Relays',
    symbolType: 'schematic',
    description: 'Single Pole Single Throw: standard on/off break contact.',
    keyFeatures: ['2 terminals', 'Binary ON or OFF state', 'Power line switching'],
  },
  {
    id: 'sw_spdt',
    name: 'SPDT Switch',
    category: 'Switches & Relays',
    symbolType: 'schematic',
    description: 'Single Pole Double Throw: switches one common input line between two output paths.',
    keyFeatures: ['3 terminals (Common, NO, NC)', 'Two-way route selection', 'Staircase lighting circuits'],
  },
  {
    id: 'sw_dpdt',
    name: 'DPDT Switch',
    category: 'Switches & Relays',
    symbolType: 'schematic',
    description: 'Double Pole Double Throw: controls two separate circuits simultaneously with two positions.',
    keyFeatures: ['6 terminals', 'Motor polarity reversal', 'Dual independent circuits'],
  },
  {
    id: 'relay_spdt',
    name: 'Electromagnetic Relay (NO/NC)',
    category: 'Switches & Relays',
    symbolType: 'schematic',
    description: 'Electrically operated switch activated by energizing an internal electromagnet coil.',
    keyFeatures: ['Galvanic isolation', 'Coil + Common + NO + NC', 'Microcontroller to AC load interfacing'],
  },
  // Semiconductors
  {
    id: 'dio_pn',
    name: 'Silicon P-N Junction Diode',
    category: 'Semiconductors',
    symbolType: 'schematic',
    description: 'Two-terminal semiconductor allowing current flow primarily in forward bias direction.',
    keyFeatures: ['Anode (+) and Cathode (-)', 'Cut-in voltage ~0.7V', 'Rectification and clamping'],
  },
  {
    id: 'dio_zener',
    name: 'Zener Diode',
    category: 'Semiconductors',
    symbolType: 'schematic',
    description: 'Heavily doped diode designed to conduct stably in reverse breakdown for voltage regulation.',
    keyFeatures: ['Bent cathode bar in symbol', 'Precise breakdown voltage Vz', 'Shunt voltage regulation'],
  },
  {
    id: 'dio_led',
    name: 'Light Emitting Diode (LED)',
    category: 'Semiconductors',
    symbolType: 'schematic',
    description: 'P-N junction diode that emits incoherent photons via electroluminescence in forward bias.',
    keyFeatures: ['Outgoing light arrows in symbol', 'Operating voltage 1.8V to 3.3V', 'Visual status indicators'],
  },
  {
    id: 'bjt_npn',
    name: 'NPN Bipolar Junction Transistor',
    category: 'Semiconductors',
    symbolType: 'schematic',
    description: 'Current-controlled 3-terminal transistor; emitter arrow points outward from base.',
    keyFeatures: ['Emitter arrow points OUT (Not Pointing iN)', 'Collector, Base, Emitter', 'Small base current controls large IC'],
  },
  {
    id: 'bjt_pnp',
    name: 'PNP Bipolar Junction Transistor',
    category: 'Semiconductors',
    symbolType: 'schematic',
    description: 'Current-controlled 3-terminal transistor; emitter arrow points inward toward base.',
    keyFeatures: ['Emitter arrow points IN (Pointing iN Proudly)', 'Positive supply at Emitter', 'Active low logic switching'],
  },
  {
    id: 'mosfet_n',
    name: 'N-Channel Enhancement MOSFET',
    category: 'Semiconductors',
    symbolType: 'schematic',
    description: 'Voltage-controlled Field Effect Transistor with insulated gate dielectric for high input impedance.',
    keyFeatures: ['Drain, Gate, Source, Substrate', 'Insulated gate capacitor gap', 'Ultra-high input impedance ~10^12 Ω'],
  },
  // IC Packages
  {
    id: 'pkg_dip',
    name: 'Dual In-line Package (DIP-14 / DIP-16)',
    category: 'IC Packages',
    symbolType: 'package',
    description: 'Through-hole rectangular housing with two parallel rows of electrical connecting pins.',
    keyFeatures: ['0.1 inch (2.54mm) pin pitch', 'Notch indicates Pin 1', 'Standard breadboard & trainer IC form factor'],
  },
  {
    id: 'pkg_to92',
    name: 'TO-92 Package',
    category: 'IC Packages',
    symbolType: 'package',
    description: 'Compact 3-lead plastic encapsulation with a flat front face commonly used for transistors.',
    keyFeatures: ['3 inline leads', 'Flat front for orientation', 'BC547, 2N2222, LM35'],
  },
  {
    id: 'pkg_soic',
    name: 'Small Outline Integrated Circuit (SOIC-8)',
    category: 'IC Packages',
    symbolType: 'package',
    description: 'Surface-mount technology (SMT) package with gull-wing leads extending outward.',
    keyFeatures: ['Surface mount (SMD)', 'Gull-wing leads', '50% smaller than DIP equivalent'],
  },
  {
    id: 'pkg_bga',
    name: 'Ball Grid Array (BGA)',
    category: 'IC Packages',
    symbolType: 'package',
    description: 'High-density surface mount package using an array of solder balls on the underside.',
    keyFeatures: ['Underneath solder ball matrix', 'High pin count for modern CPUs/GPUs', 'Superior thermal conduction'],
  },
];

// Clean Technical SVG Renderer for Electronics Components
const renderComponentSvg = (id: string) => {
  switch (id) {
    case 'res_fixed':
      return (
        <svg viewBox="0 0 200 80" className="w-full h-full text-amber-400 stroke-current">
          <line x1="20" y1="40" x2="60" y2="40" strokeWidth="2.5" />
          <path d="M 60 40 L 70 20 L 85 60 L 100 20 L 115 60 L 130 20 L 140 40" fill="none" strokeWidth="2.5" strokeLinejoin="round" />
          <line x1="140" y1="40" x2="180" y2="40" strokeWidth="2.5" />
        </svg>
      );
    case 'res_pot':
      return (
        <svg viewBox="0 0 200 90" className="w-full h-full text-amber-400 stroke-current">
          <line x1="20" y1="45" x2="60" y2="45" strokeWidth="2.5" />
          <path d="M 60 45 L 70 25 L 85 65 L 100 25 L 115 65 L 130 25 L 140 45" fill="none" strokeWidth="2.5" strokeLinejoin="round" />
          <line x1="140" y1="45" x2="180" y2="45" strokeWidth="2.5" />
          {/* Wiper arrow */}
          <line x1="100" y1="80" x2="100" y2="52" strokeWidth="2.5" />
          <polygon points="96,52 104,52 100,44" fill="currentColor" />
        </svg>
      );
    case 'res_rheo':
      return (
        <svg viewBox="0 0 200 90" className="w-full h-full text-amber-400 stroke-current">
          <line x1="20" y1="45" x2="60" y2="45" strokeWidth="2.5" />
          <path d="M 60 45 L 70 25 L 85 65 L 100 25 L 115 65 L 130 25 L 140 45" fill="none" strokeWidth="2.5" strokeLinejoin="round" />
          <line x1="140" y1="45" x2="180" y2="45" strokeWidth="2.5" />
          {/* Variable arrow diagonal */}
          <line x1="65" y1="75" x2="135" y2="15" strokeWidth="2" strokeDasharray="none" />
          <polygon points="130,15 137,13 135,20" fill="currentColor" />
        </svg>
      );
    case 'cap_elec':
      return (
        <svg viewBox="0 0 200 80" className="w-full h-full text-[#0f1f17] dark:text-[#efe6d5] stroke-current">
          <line x1="30" y1="40" x2="85" y2="40" strokeWidth="2.5" />
          {/* Positive flat plate */}
          <line x1="85" y1="15" x2="85" y2="65" strokeWidth="3" />
          {/* Curved negative plate */}
          <path d="M 115 15 Q 100 40 115 65" fill="none" strokeWidth="3" />
          <line x1="108" y1="40" x2="170" y2="40" strokeWidth="2.5" />
          {/* Polarity signs */}
          <text x="65" y="28" fill="currentColor" stroke="none" className="text-sm font-mono font-bold">+</text>
          <text x="135" y="28" fill="currentColor" stroke="none" className="text-sm font-mono font-bold">-</text>
        </svg>
      );
    case 'cap_cer':
      return (
        <svg viewBox="0 0 200 80" className="w-full h-full text-[#0f1f17] dark:text-[#efe6d5] stroke-current">
          <line x1="30" y1="40" x2="90" y2="40" strokeWidth="2.5" />
          <line x1="90" y1="18" x2="90" y2="62" strokeWidth="3" />
          <line x1="110" y1="18" x2="110" y2="62" strokeWidth="3" />
          <line x1="110" y1="40" x2="170" y2="40" strokeWidth="2.5" />
        </svg>
      );
    case 'dio_pn':
      return (
        <svg viewBox="0 0 200 80" className="w-full h-full text-emerald-400 stroke-current">
          <line x1="30" y1="40" x2="80" y2="40" strokeWidth="2.5" />
          <polygon points="80,18 80,62 120,40" fill="currentColor" strokeWidth="1" />
          <line x1="120" y1="18" x2="120" y2="62" strokeWidth="3" />
          <line x1="120" y1="40" x2="170" y2="40" strokeWidth="2.5" />
          <text x="50" y="32" fill="currentColor" stroke="none" className="text-[10px] font-mono">A (+)</text>
          <text x="135" y="32" fill="currentColor" stroke="none" className="text-[10px] font-mono">K (-)</text>
        </svg>
      );
    case 'dio_zener':
      return (
        <svg viewBox="0 0 200 80" className="w-full h-full text-emerald-400 stroke-current">
          <line x1="30" y1="40" x2="80" y2="40" strokeWidth="2.5" />
          <polygon points="80,18 80,62 120,40" fill="currentColor" strokeWidth="1" />
          {/* Zener bent cathode */}
          <path d="M 112 18 L 120 18 L 120 62 L 128 62" fill="none" strokeWidth="3" />
          <line x1="120" y1="40" x2="170" y2="40" strokeWidth="2.5" />
          <text x="135" y="30" fill="currentColor" stroke="none" className="text-[10px] font-mono">Vz</text>
        </svg>
      );
    case 'dio_led':
      return (
        <svg viewBox="0 0 200 90" className="w-full h-full text-rose-400 stroke-current">
          <line x1="30" y1="50" x2="80" y2="50" strokeWidth="2.5" />
          <polygon points="80,28 80,72 120,50" fill="currentColor" strokeWidth="1" />
          <line x1="120" y1="28" x2="120" y2="72" strokeWidth="3" />
          <line x1="120" y1="50" x2="170" y2="50" strokeWidth="2.5" />
          {/* Outgoing light photon arrows */}
          <line x1="105" y1="26" x2="125" y2="8" strokeWidth="2" />
          <polygon points="121,7 127,7 126,13" fill="currentColor" />
          <line x1="118" y1="36" x2="138" y2="18" strokeWidth="2" />
          <polygon points="134,17 140,17 139,23" fill="currentColor" />
        </svg>
      );
    case 'bjt_npn':
      return (
        <svg viewBox="0 0 200 100" className="w-full h-full text-[#0f1f17] dark:text-[#efe6d5] stroke-current">
          {/* Base */}
          <line x1="30" y1="50" x2="85" y2="50" strokeWidth="2.5" />
          <line x1="85" y1="25" x2="85" y2="75" strokeWidth="4" />
          {/* Collector */}
          <line x1="85" y1="35" x2="135" y2="15" strokeWidth="2.5" />
          <line x1="135" y1="15" x2="170" y2="15" strokeWidth="2.5" />
          {/* Emitter with outward arrow */}
          <line x1="85" y1="65" x2="135" y2="85" strokeWidth="2.5" />
          <polygon points="124,84 135,85 130,76" fill="currentColor" />
          <line x1="135" y1="85" x2="170" y2="85" strokeWidth="2.5" />
          {/* Labels */}
          <text x="45" y="42" fill="currentColor" stroke="none" className="text-[10px] font-mono">B</text>
          <text x="155" y="10" fill="currentColor" stroke="none" className="text-[10px] font-mono">C</text>
          <text x="155" y="98" fill="currentColor" stroke="none" className="text-[10px] font-mono">E</text>
        </svg>
      );
    case 'bjt_pnp':
      return (
        <svg viewBox="0 0 200 100" className="w-full h-full text-[#0f1f17] dark:text-[#efe6d5] stroke-current">
          <line x1="30" y1="50" x2="85" y2="50" strokeWidth="2.5" />
          <line x1="85" y1="25" x2="85" y2="75" strokeWidth="4" />
          <line x1="85" y1="35" x2="135" y2="15" strokeWidth="2.5" />
          <line x1="135" y1="15" x2="170" y2="15" strokeWidth="2.5" />
          {/* Emitter with inward arrow */}
          <line x1="85" y1="65" x2="135" y2="85" strokeWidth="2.5" />
          <polygon points="98,67 87,65 92,75" fill="currentColor" />
          <line x1="135" y1="85" x2="170" y2="85" strokeWidth="2.5" />
          <text x="45" y="42" fill="currentColor" stroke="none" className="text-[10px] font-mono">B</text>
          <text x="155" y="10" fill="currentColor" stroke="none" className="text-[10px] font-mono">C</text>
          <text x="155" y="98" fill="currentColor" stroke="none" className="text-[10px] font-mono">E</text>
        </svg>
      );
    case 'mosfet_n':
      return (
        <svg viewBox="0 0 200 100" className="w-full h-full text-[#0f1f17] dark:text-[#efe6d5] stroke-current">
          {/* Gate */}
          <line x1="30" y1="50" x2="80" y2="50" strokeWidth="2.5" />
          <line x1="80" y1="30" x2="80" y2="70" strokeWidth="3" />
          {/* Dielectric channel gap */}
          <line x1="90" y1="25" x2="90" y2="40" strokeWidth="3" />
          <line x1="90" y1="45" x2="90" y2="55" strokeWidth="3" />
          <line x1="90" y1="60" x2="90" y2="75" strokeWidth="3" />
          {/* Drain */}
          <line x1="90" y1="30" x2="140" y2="30" strokeWidth="2.5" />
          <line x1="140" y1="30" x2="140" y2="15" strokeWidth="2.5" />
          {/* Source & Substrate */}
          <line x1="90" y1="50" x2="120" y2="50" strokeWidth="2.5" />
          <polygon points="98,53 90,50 98,47" fill="currentColor" />
          <line x1="120" y1="50" x2="120" y2="70" strokeWidth="2.5" />
          <line x1="90" y1="70" x2="140" y2="70" strokeWidth="2.5" />
          <line x1="140" y1="70" x2="140" y2="85" strokeWidth="2.5" />
          <text x="145" y="20" fill="currentColor" stroke="none" className="text-[10px] font-mono">D</text>
          <text x="50" y="45" fill="currentColor" stroke="none" className="text-[10px] font-mono">G</text>
          <text x="145" y="90" fill="currentColor" stroke="none" className="text-[10px] font-mono">S</text>
        </svg>
      );
    case 'pkg_dip':
      return (
        <svg viewBox="0 0 200 90" className="w-full h-full text-zinc-700 dark:text-zinc-300">
          {/* DIP Chip Body */}
          <rect x="50" y="20" width="100" height="50" rx="3" fill="#18181b" stroke="#52525b" strokeWidth="2" />
          {/* Notch on left */}
          <path d="M 50 40 A 5 5 0 0 1 50 50" fill="#09090b" stroke="#52525b" strokeWidth="1.5" />
          {/* Pin 1 dot */}
          <circle cx="62" cy="28" r="2" fill="#71717a" />
          {/* Top Pin Row (Pins 8 to 14) */}
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <rect key={i} x={60 + i * 12} y="10" width="5" height="10" fill="#a1a1aa" />
          ))}
          {/* Bottom Pin Row (Pins 1 to 7) */}
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <rect key={i} x={60 + i * 12} y="70" width="5" height="10" fill="#a1a1aa" />
          ))}
          <text x="100" y="48" textAnchor="middle" fill="#a1a1aa" className="text-[10px] font-mono font-bold">
            DIP-14 IC
          </text>
        </svg>
      );
    case 'res_trim':
      return (
        <svg viewBox="0 0 200 90" className="w-full h-full text-amber-500 stroke-current">
          <line x1="20" y1="45" x2="60" y2="45" strokeWidth="2.5" />
          <path d="M 60 45 L 70 25 L 85 65 L 100 25 L 115 65 L 130 25 L 140 45" fill="none" strokeWidth="2.5" strokeLinejoin="round" />
          <line x1="140" y1="45" x2="180" y2="45" strokeWidth="2.5" />
          <line x1="65" y1="75" x2="135" y2="15" strokeWidth="2" />
          <line x1="127" y1="9" x2="143" y2="21" strokeWidth="2.5" />
        </svg>
      );
    case 'cap_mica':
      return (
        <svg viewBox="0 0 200 80" className="w-full h-full text-[#0f1f17] dark:text-[#efe6d5] stroke-current">
          <line x1="30" y1="40" x2="90" y2="40" strokeWidth="2.5" />
          <line x1="90" y1="16" x2="90" y2="64" strokeWidth="3.5" />
          <line x1="110" y1="16" x2="110" y2="64" strokeWidth="3.5" />
          <line x1="110" y1="40" x2="170" y2="40" strokeWidth="2.5" />
          <text x="100" y="75" textAnchor="middle" fill="currentColor" stroke="none" className="text-[9px] font-mono">MICA</text>
        </svg>
      );
    case 'cap_air':
      return (
        <svg viewBox="0 0 200 90" className="w-full h-full text-[#0f1f17] dark:text-[#efe6d5] stroke-current">
          <line x1="30" y1="45" x2="90" y2="45" strokeWidth="2.5" />
          <line x1="90" y1="20" x2="90" y2="70" strokeWidth="3" />
          <line x1="110" y1="20" x2="110" y2="70" strokeWidth="3" />
          <line x1="110" y1="45" x2="170" y2="45" strokeWidth="2.5" />
          <line x1="65" y1="75" x2="135" y2="15" strokeWidth="2" />
          <polygon points="130,15 137,13 135,20" fill="currentColor" />
        </svg>
      );
    case 'ind_air':
      return (
        <svg viewBox="0 0 200 80" className="w-full h-full text-orange-500 stroke-current">
          <line x1="25" y1="48" x2="55" y2="48" strokeWidth="2.5" />
          <path d="M 55 48 A 12 14 0 0 1 78 48 A 12 14 0 0 1 101 48 A 12 14 0 0 1 124 48 A 12 14 0 0 1 147 48" fill="none" strokeWidth="2.5" />
          <line x1="147" y1="48" x2="175" y2="48" strokeWidth="2.5" />
        </svg>
      );
    case 'ind_iron':
      return (
        <svg viewBox="0 0 200 80" className="w-full h-full text-orange-500 stroke-current">
          <line x1="55" y1="22" x2="147" y2="22" strokeWidth="2.5" />
          <line x1="55" y1="28" x2="147" y2="28" strokeWidth="2.5" />
          <line x1="25" y1="52" x2="55" y2="52" strokeWidth="2.5" />
          <path d="M 55 52 A 12 14 0 0 1 78 52 A 12 14 0 0 1 101 52 A 12 14 0 0 1 124 52 A 12 14 0 0 1 147 52" fill="none" strokeWidth="2.5" />
          <line x1="147" y1="52" x2="175" y2="52" strokeWidth="2.5" />
        </svg>
      );
    case 'ind_toroid':
      return (
        <svg viewBox="0 0 200 90" className="w-full h-full text-orange-500 stroke-current">
          <circle cx="100" cy="42" r="24" fill="none" strokeWidth="2.5" strokeDasharray="3 2" />
          <line x1="30" y1="48" x2="58" y2="48" strokeWidth="2.5" />
          <path d="M 58 48 A 11 12 0 0 1 79 48 A 11 12 0 0 1 100 48 A 11 12 0 0 1 121 48 A 11 12 0 0 1 142 48" fill="none" strokeWidth="2.5" />
          <line x1="142" y1="48" x2="170" y2="48" strokeWidth="2.5" />
        </svg>
      );
    case 'sw_spst':
      return (
        <svg viewBox="0 0 200 80" className="w-full h-full text-emerald-500 stroke-current">
          <line x1="35" y1="45" x2="78" y2="45" strokeWidth="2.5" />
          <circle cx="78" cy="45" r="4" fill="currentColor" />
          <line x1="78" y1="45" x2="122" y2="24" strokeWidth="2.5" />
          <circle cx="122" cy="45" r="4" fill="none" strokeWidth="2.5" />
          <line x1="126" y1="45" x2="165" y2="45" strokeWidth="2.5" />
        </svg>
      );
    case 'sw_spdt':
      return (
        <svg viewBox="0 0 200 90" className="w-full h-full text-emerald-500 stroke-current">
          <line x1="35" y1="45" x2="78" y2="45" strokeWidth="2.5" />
          <circle cx="78" cy="45" r="4" fill="currentColor" />
          <line x1="78" y1="45" x2="122" y2="26" strokeWidth="2.5" />
          <circle cx="124" cy="26" r="4" fill="none" strokeWidth="2.5" />
          <line x1="128" y1="26" x2="165" y2="26" strokeWidth="2.5" />
          <circle cx="124" cy="64" r="4" fill="none" strokeWidth="2.5" />
          <line x1="128" y1="64" x2="165" y2="64" strokeWidth="2.5" />
        </svg>
      );
    case 'sw_dpdt':
      return (
        <svg viewBox="0 0 200 100" className="w-full h-full text-emerald-500 stroke-current">
          <line x1="35" y1="28" x2="78" y2="28" strokeWidth="2" />
          <circle cx="78" cy="28" r="3" fill="currentColor" />
          <line x1="78" y1="28" x2="122" y2="16" strokeWidth="2" />
          <line x1="126" y1="16" x2="165" y2="16" strokeWidth="2" />
          <line x1="126" y1="40" x2="165" y2="40" strokeWidth="2" />
          <line x1="35" y1="74" x2="78" y2="74" strokeWidth="2" />
          <circle cx="78" cy="74" r="3" fill="currentColor" />
          <line x1="78" y1="74" x2="122" y2="62" strokeWidth="2" />
          <line x1="126" y1="62" x2="165" y2="62" strokeWidth="2" />
          <line x1="126" y1="86" x2="165" y2="86" strokeWidth="2" />
          <line x1="100" y1="22" x2="100" y2="68" strokeWidth="1.5" strokeDasharray="3 3" />
        </svg>
      );
    case 'relay_spdt':
      return (
        <svg viewBox="0 0 200 100" className="w-full h-full text-[#0f1f17] dark:text-[#efe6d5] stroke-current">
          <rect x="30" y="25" width="36" height="50" fill="none" strokeWidth="2" />
          <line x1="30" y1="25" x2="66" y2="75" strokeWidth="1.5" />
          <line x1="48" y1="10" x2="48" y2="25" strokeWidth="2" />
          <line x1="48" y1="75" x2="48" y2="90" strokeWidth="2" />
          <line x1="90" y1="50" x2="120" y2="50" strokeWidth="2" />
          <line x1="120" y1="50" x2="152" y2="30" strokeWidth="2.5" />
          <line x1="154" y1="30" x2="175" y2="30" strokeWidth="2" />
          <line x1="154" y1="70" x2="175" y2="70" strokeWidth="2" />
        </svg>
      );
    case 'pkg_to92':
      return (
        <svg viewBox="0 0 200 90" className="w-full h-full text-zinc-700 dark:text-zinc-300">
          <path d="M 75 30 A 25 25 0 0 1 125 30 L 125 45 L 75 45 Z" fill="#18181b" stroke="#52525b" strokeWidth="2" />
          <line x1="85" y1="45" x2="85" y2="75" stroke="#a1a1aa" strokeWidth="3" />
          <line x1="100" y1="45" x2="100" y2="80" stroke="#a1a1aa" strokeWidth="3" />
          <line x1="115" y1="45" x2="115" y2="75" stroke="#a1a1aa" strokeWidth="3" />
          <text x="100" y="26" textAnchor="middle" fill="#a1a1aa" className="text-[9px] font-mono">TO-92</text>
        </svg>
      );
    case 'pkg_soic':
      return (
        <svg viewBox="0 0 200 90" className="w-full h-full text-zinc-700 dark:text-zinc-300">
          <rect x="60" y="24" width="80" height="42" fill="#18181b" stroke="#52525b" strokeWidth="2" />
          {[0, 1, 2, 3].map((i) => (
            <rect key={`t${i}`} x={70 + i * 18} y="12" width="5" height="12" fill="#a1a1aa" />
          ))}
          {[0, 1, 2, 3].map((i) => (
            <rect key={`b${i}`} x={70 + i * 18} y="66" width="5" height="12" fill="#a1a1aa" />
          ))}
          <text x="100" y="48" textAnchor="middle" fill="#a1a1aa" className="text-[10px] font-mono font-bold">SOIC-8</text>
        </svg>
      );
    case 'pkg_bga':
      return (
        <svg viewBox="0 0 200 90" className="w-full h-full">
          <rect x="65" y="15" width="70" height="60" fill="#064e3b" stroke="#10b981" strokeWidth="2" />
          {[0, 1, 2, 3].map((r) =>
            [0, 1, 2, 3].map((c) => (
              <circle key={`${r}-${c}`} cx={78 + c * 14} cy={27 + r * 12} r="3" fill="#d4d4d8" />
            ))
          )}
        </svg>
      );
    default:
      return (
        <div className="w-full h-full flex items-center justify-center font-mono text-xs text-zinc-500">
          [Schematic Symbol: {id}]
        </div>
      );
  }
};

export const Expt1ComponentResistor: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'visual_id' | 'resistor_3d'>('resistor_3d');
  const [visualMode, setVisualMode] = useState<'3d' | 'schematic'>('3d');

  // --- Visual ID Quiz State ---
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [quizAnswerSelected, setQuizAnswerSelected] = useState<string | null>(null);
  const [quizFeedback, setQuizFeedback] = useState<string | null>(null);

  const filteredComponents =
    selectedCategory === 'All'
      ? COMPONENT_ITEMS
      : COMPONENT_ITEMS.filter((c) => c.category === selectedCategory);

  const currentQuizItem = filteredComponents[quizIndex % filteredComponents.length];

  // Options for multiple-choice quiz
  const quizOptions = React.useMemo(() => {
    const distractors = COMPONENT_ITEMS.filter((c) => c.name !== currentQuizItem.name)
      .sort(() => 0.5 - Math.random())
      .slice(0, 3)
      .map((c) => c.name);
    return [currentQuizItem.name, ...distractors].sort(() => 0.5 - Math.random());
  }, [currentQuizItem]);

  const handleQuizAnswer = (option: string) => {
    setQuizAnswerSelected(option);
    if (option === currentQuizItem.name) {
      setQuizScore((prev) => prev + 10);
      setQuizFeedback('Correct! Accurate component identification.');
    } else {
      setQuizFeedback(`Incorrect. This is a ${currentQuizItem.name}.`);
    }
  };

  const handleNextQuiz = () => {
    setQuizAnswerSelected(null);
    setQuizFeedback(null);
    setQuizIndex((prev) => (prev + 1) % filteredComponents.length);
  };

  // --- 3D 4-Band Resistor State ---
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [resistorCode, setResistorCode] = useState<ResistorCode>(getRandomResistor());
  const [studentValueInput, setStudentValueInput] = useState('');
  const [studentUnit, setStudentUnit] = useState<'Ω' | 'kΩ' | 'MΩ'>('kΩ');
  const [studentToleranceInput, setStudentToleranceInput] = useState<number>(5);
  const [resistorVerification, setResistorVerification] = useState<{
    correct: boolean;
    message: string;
  } | null>(null);
  const [showColorTable, setShowColorTable] = useState(false);

  // Draw 3D Axial Resistor on Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    // Clear background
    ctx.clearRect(0, 0, width, height);

    const centerY = height / 2;

    // 1. Draw Metallic Axial Wire Leads
    const leadGradient = ctx.createLinearGradient(0, centerY - 6, 0, centerY + 6);
    leadGradient.addColorStop(0, '#52525b');
    leadGradient.addColorStop(0.3, '#d4d4d8');
    leadGradient.addColorStop(0.7, '#e4e4e7');
    leadGradient.addColorStop(1, '#3f3f46');

    ctx.fillStyle = leadGradient;
    // Left lead
    ctx.fillRect(20, centerY - 4, 110, 8);
    // Right lead
    ctx.fillRect(width - 130, centerY - 4, 110, 8);

    // 2. Draw Resistor Body (Rounded Ceramic Cylinder with end bells)
    const bodyStartX = 110;
    const bodyEndX = width - 110;
    const bodyWidth = bodyEndX - bodyStartX;
    const bodyHeight = 70;
    const bodyTop = centerY - bodyHeight / 2;

    // Ceramic body base gradient (light tan / beige ceramic)
    const bodyGradient = ctx.createLinearGradient(0, bodyTop, 0, bodyTop + bodyHeight);
    bodyGradient.addColorStop(0, '#c7a77d');
    bodyGradient.addColorStop(0.2, '#ecd9b9');
    bodyGradient.addColorStop(0.5, '#f5e7ce');
    bodyGradient.addColorStop(0.8, '#d4b58b');
    bodyGradient.addColorStop(1, '#8c6d48');

    // Body shadow
    ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 8;

    // Draw cylindrical body with end bulges
    ctx.beginPath();
    ctx.moveTo(bodyStartX + 20, bodyTop);
    ctx.lineTo(bodyEndX - 20, bodyTop);
    // Right bulge
    ctx.bezierCurveTo(bodyEndX + 10, bodyTop, bodyEndX + 10, bodyTop + bodyHeight, bodyEndX - 20, bodyTop + bodyHeight);
    ctx.lineTo(bodyStartX + 20, bodyTop + bodyHeight);
    // Left bulge
    ctx.bezierCurveTo(bodyStartX - 10, bodyTop + bodyHeight, bodyStartX - 10, bodyTop, bodyStartX + 20, bodyTop);
    ctx.closePath();
    ctx.fillStyle = bodyGradient;
    ctx.fill();

    ctx.shadowBlur = 0; // reset shadow
    ctx.shadowOffsetY = 0;

    // 3. Draw 4 Color Bands
    const bandWidth = 18;
    const bandPositions = [
      bodyStartX + 45, // Band 1 (Digit 1)
      bodyStartX + 95, // Band 2 (Digit 2)
      bodyStartX + 145, // Band 3 (Multiplier)
      bodyStartX + 215, // Band 4 (Tolerance, spaced further right)
    ];

    const bands = [
      resistorCode.band1,
      resistorCode.band2,
      resistorCode.band3,
      resistorCode.band4,
    ];

    bands.forEach((band, idx) => {
      const bx = bandPositions[idx];

      // Cylindrical shaded band gradient
      const bandGrad = ctx.createLinearGradient(0, bodyTop, 0, bodyTop + bodyHeight);
      bandGrad.addColorStop(0, '#000000');
      bandGrad.addColorStop(0.35, band.hex);
      bandGrad.addColorStop(0.65, band.hex);
      bandGrad.addColorStop(1, '#000000');

      ctx.fillStyle = bandGrad;
      ctx.fillRect(bx, bodyTop, bandWidth, bodyHeight);

      // Specular highlight line across the band
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fillRect(bx, bodyTop + 12, bandWidth, 6);
    });

    // 4. Top 3D Specular Highlight across the entire resistor body
    const highlightGrad = ctx.createLinearGradient(0, bodyTop + 6, 0, bodyTop + 24);
    highlightGrad.addColorStop(0, 'rgba(255, 255, 255, 0.45)');
    highlightGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = highlightGrad;
    ctx.fillRect(bodyStartX + 10, bodyTop + 6, bodyWidth - 20, 18);
  }, [resistorCode]);

  const handleRandomize = () => {
    const newCode = getRandomResistor();
    setResistorCode(newCode);
    setResistorVerification(null);
    setStudentValueInput('');
  };

  const handleVerifyResistor = (e: React.FormEvent) => {
    e.preventDefault();
    const rawVal = parseFloat(studentValueInput);
    if (isNaN(rawVal)) return;

    let multiplier = 1;
    if (studentUnit === 'kΩ') multiplier = 1000;
    if (studentUnit === 'MΩ') multiplier = 1000000;

    const ohms = rawVal * multiplier;
    const result = verifyResistorAnswer(resistorCode, ohms, studentToleranceInput);
    setResistorVerification(result);

    if (result.correct) {
      const progress = getSavedLabProgress();
      progress['expt1'] = { completed: true, score: 100, verifiedDate: new Date().toISOString() };
      saveLabProgress(progress);
    }
  };

  const calculatedNominal = calculateResistance(resistorCode);

  return (
    <div className="space-y-3 text-zinc-950 dark:text-zinc-100">
      {/* Experiment Sub-Header & Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-[#141416] px-4 py-3 border-2 border-zinc-950 dark:border-zinc-500 rounded-xl text-xs shadow-[4px_4px_0px_0px_#09090b] dark:shadow-[4px_4px_0px_0px_#3f3f46]">
        <div className="min-w-0">
          <h2 className="text-xs font-mono font-extrabold uppercase tracking-wider text-zinc-950 dark:text-zinc-100 flex flex-wrap items-center gap-2">
            <span>Component Identification &amp; 4-Band Resistor Color Code</span>
            <span className="text-[10px] font-mono bg-zinc-200 dark:bg-zinc-800 text-zinc-950 dark:text-zinc-200 px-2 py-0.5 rounded-md border border-zinc-950 dark:border-zinc-500 font-bold">
              EXP-01
            </span>
          </h2>
          <p className="text-[11px] font-mono text-zinc-600 dark:text-zinc-400 mt-0.5">
            Passive &amp; active components, IC packages, and 4-band axial resistor color decoding
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1 bg-zinc-100 dark:bg-[#09090b] p-1 rounded-lg border-2 border-zinc-950 dark:border-zinc-600">
          <button
            type="button"
            onClick={() => setActiveTab('resistor_3d')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-mono font-bold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'resistor_3d'
                ? 'bg-zinc-950 text-zinc-50 dark:bg-zinc-100 dark:text-zinc-950 shadow-[2px_2px_0px_0px_#52525b]'
                : 'text-zinc-700 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100'
            }`}
          >
            3D 4-Band Resistor
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('visual_id')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-mono font-bold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'visual_id'
                ? 'bg-zinc-950 text-zinc-50 dark:bg-zinc-100 dark:text-zinc-950 shadow-[2px_2px_0px_0px_#52525b]'
                : 'text-zinc-700 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100'
            }`}
          >
            Component Visual ID
          </button>
        </div>
      </div>

      {/* TAB 1: 3D 4-BAND RESISTOR SIMULATOR */}
      {activeTab === 'resistor_3d' && (
        <div key="tab-resistor-3d" className="animate-bench-enter grid grid-cols-1 lg:grid-cols-3 gap-3 text-xs">
          {/* Left 2 Columns: Resistor Workbench & Canvas */}
          <div className="lg:col-span-2 space-y-3">
            <div className="bg-white dark:bg-[#141416] border-2 border-zinc-950 dark:border-zinc-500 rounded-xl p-3.5 space-y-3 shadow-[4px_4px_0px_0px_#09090b] dark:shadow-[4px_4px_0px_0px_#3f3f46]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-zinc-200 dark:border-zinc-800 pb-2">
                <span className="text-xs font-mono font-extrabold text-zinc-950 dark:text-zinc-100 uppercase tracking-wider flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  <span>3D Axial Resistor Canvas</span>
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowColorTable(!showColorTable)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-zinc-100 hover:bg-zinc-200 dark:bg-[#1c1c1f] dark:hover:bg-zinc-800 text-zinc-950 dark:text-zinc-100 text-[11px] font-mono font-bold border-2 border-zinc-950 dark:border-zinc-500 shadow-[2px_2px_0px_0px_#09090b] dark:shadow-[2px_2px_0px_0px_#3f3f46] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all uppercase cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <BookOpen className="w-3 h-3 text-zinc-700 dark:text-zinc-300" />
                    <span>{showColorTable ? 'Hide Table' : 'Color Table'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRandomize}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-zinc-50 dark:text-zinc-950 text-[11px] font-mono font-bold border-2 border-zinc-950 dark:border-zinc-100 shadow-[2px_2px_0px_0px_#52525b] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all uppercase cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Shuffle className="w-3 h-3" />
                    <span>Randomize</span>
                  </button>
                </div>
              </div>

              {/* 3D Resistor Canvas Viewport */}
              <div className="w-full bg-zinc-100 dark:bg-[#09090b] border-2 border-zinc-950 dark:border-zinc-700 rounded-lg p-3 flex flex-col items-center justify-center relative">
                <canvas
                  ref={canvasRef}
                  width={480}
                  height={150}
                  className="w-full max-w-[480px] h-auto"
                />

                {/* Color Band Indicator Labels */}
                <div className="w-full max-w-[480px] grid grid-cols-2 sm:grid-cols-4 gap-1.5 mt-2 pt-2 border-t-2 border-zinc-300 dark:border-zinc-800 text-[11px] text-center font-mono font-bold">
                  <div className="p-1.5 rounded-lg bg-white dark:bg-[#141416] border-2 border-zinc-950 dark:border-zinc-700">
                    <span className="text-zinc-500 dark:text-zinc-400 block text-[9px] uppercase">Band 1 (D1)</span>
                    <span className="text-zinc-950 dark:text-zinc-100">{resistorCode.band1.name}</span>
                  </div>
                  <div className="p-1.5 rounded-lg bg-white dark:bg-[#141416] border-2 border-zinc-950 dark:border-zinc-700">
                    <span className="text-zinc-500 dark:text-zinc-400 block text-[9px] uppercase">Band 2 (D2)</span>
                    <span className="text-zinc-950 dark:text-zinc-100">{resistorCode.band2.name}</span>
                  </div>
                  <div className="p-1.5 rounded-lg bg-white dark:bg-[#141416] border-2 border-zinc-950 dark:border-zinc-700">
                    <span className="text-zinc-500 dark:text-zinc-400 block text-[9px] uppercase">Band 3 (Mult)</span>
                    <span className="text-zinc-950 dark:text-zinc-100">{resistorCode.band3.name}</span>
                  </div>
                  <div className="p-1.5 rounded-lg bg-white dark:bg-[#141416] border-2 border-zinc-950 dark:border-zinc-700">
                    <span className="text-zinc-500 dark:text-zinc-400 block text-[9px] uppercase">Band 4 (Tol)</span>
                    <span className="text-zinc-950 dark:text-zinc-100">±{resistorCode.band4.tolerance}%</span>
                  </div>
                </div>
              </div>

              {/* Collapsible Color Reference Table */}
              {showColorTable && (
                <div className="animate-drawer-reveal p-3 rounded-lg bg-zinc-100 dark:bg-[#09090b] border-2 border-zinc-950 dark:border-zinc-700 text-xs font-mono">
                  <div className="font-extrabold text-zinc-950 dark:text-zinc-100 uppercase mb-2">
                    EIA 4-Band Resistor Color Code Reference:
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-1.5 text-[11px]">
                    {DIGIT_BANDS.map((b) => (
                      <div key={b.name} className="flex items-center gap-1.5 p-1.5 rounded-md bg-white dark:bg-[#1c1c1f] border border-zinc-950 dark:border-zinc-700">
                        <span className="w-3.5 h-3.5 rounded-xs border border-zinc-950 dark:border-white/30 shrink-0" style={{ backgroundColor: b.hex }} />
                        <span className="text-zinc-950 dark:text-zinc-100 font-semibold">{b.name}:</span>
                        <span className="font-mono font-bold ml-auto text-zinc-950 dark:text-zinc-200">{b.digit}</span>
                      </div>
                    ))}
                    <div className="flex items-center gap-1.5 p-1.5 rounded-md bg-white dark:bg-[#1c1c1f] border border-zinc-950 dark:border-zinc-700">
                      <span className="w-3.5 h-3.5 rounded-xs border border-zinc-950 dark:border-white/30 shrink-0 bg-[#d97706]" />
                      <span className="text-zinc-950 dark:text-zinc-100 font-semibold">Gold:</span>
                      <span className="font-mono font-bold ml-auto text-zinc-950 dark:text-zinc-200">×0.1, ±5%</span>
                    </div>
                    <div className="flex items-center gap-1.5 p-1.5 rounded-md bg-white dark:bg-[#1c1c1f] border border-zinc-950 dark:border-zinc-700">
                      <span className="w-3.5 h-3.5 rounded-xs border border-zinc-950 dark:border-white/30 shrink-0 bg-[#a1a1aa]" />
                      <span className="text-zinc-950 dark:text-zinc-100 font-semibold">Silver:</span>
                      <span className="font-mono font-bold ml-auto text-zinc-950 dark:text-zinc-200">×0.01, ±10%</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Student Verification Form */}
          <div className="space-y-3">
            <div className="bg-white dark:bg-[#141416] border-2 border-zinc-950 dark:border-zinc-500 rounded-xl p-3.5 space-y-3 shadow-[4px_4px_0px_0px_#09090b] dark:shadow-[4px_4px_0px_0px_#3f3f46]">
              <span className="font-mono font-extrabold text-zinc-950 dark:text-zinc-100 uppercase tracking-wider block border-b-2 border-zinc-200 dark:border-zinc-800 pb-2">
                Resistance Value Input
              </span>

              <form onSubmit={handleVerifyResistor} className="space-y-2.5 font-mono">
                <div>
                  <label htmlFor="res-nominal-input" className="text-[10px] font-bold text-zinc-600 dark:text-zinc-400 block mb-1 uppercase">
                    Nominal Resistance:
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      id="res-nominal-input"
                      type="number"
                      step="any"
                      placeholder="e.g. 4.7"
                      value={studentValueInput}
                      onChange={(e) => setStudentValueInput(e.target.value)}
                      className="flex-1 bg-zinc-100 dark:bg-[#09090b] border-2 border-zinc-950 dark:border-zinc-600 rounded-lg px-2.5 py-1.5 text-zinc-950 dark:text-zinc-100 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-zinc-950 dark:focus:ring-zinc-300"
                      required
                    />
                    <select
                      aria-label="Resistance Unit"
                      value={studentUnit}
                      onChange={(e) => setStudentUnit(e.target.value as any)}
                      className="bg-zinc-100 dark:bg-[#09090b] border-2 border-zinc-950 dark:border-zinc-600 rounded-lg px-2 py-1.5 text-zinc-950 dark:text-zinc-100 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-zinc-950 dark:focus:ring-zinc-300"
                    >
                      <option value="Ω">Ω</option>
                      <option value="kΩ">kΩ</option>
                      <option value="MΩ">MΩ</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="res-tol-select" className="text-[10px] font-bold text-zinc-600 dark:text-zinc-400 block mb-1 uppercase">
                    Tolerance (Band 4):
                  </label>
                  <select
                    id="res-tol-select"
                    value={studentToleranceInput}
                    onChange={(e) => setStudentToleranceInput(parseInt(e.target.value))}
                    className="w-full bg-zinc-100 dark:bg-[#09090b] border-2 border-zinc-950 dark:border-zinc-600 rounded-lg px-2.5 py-1.5 text-zinc-950 dark:text-zinc-100 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-zinc-950 dark:focus:ring-zinc-300"
                  >
                    <option value={1}>±1% (Brown)</option>
                    <option value={2}>±2% (Red)</option>
                    <option value={5}>±5% (Gold)</option>
                    <option value={10}>±10% (Silver)</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className="w-full py-2 rounded-lg bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-zinc-50 dark:text-zinc-950 font-extrabold uppercase tracking-wider text-xs border-2 border-zinc-950 dark:border-zinc-100 shadow-[3px_3px_0px_0px_#52525b] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Verify Resistance</span>
                </button>
              </form>

              {resistorVerification && (
                <div
                  className={`animate-drawer-reveal p-2.5 rounded-lg border-2 text-xs font-mono flex items-start gap-2 ${
                    resistorVerification.correct
                      ? 'bg-emerald-500/15 border-emerald-600 text-emerald-900 dark:text-emerald-300'
                      : 'bg-rose-500/15 border-rose-600 text-rose-900 dark:text-rose-300'
                  }`}
                >
                  {resistorVerification.correct ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="font-bold">{resistorVerification.message}</div>
                    <div className="text-[10px] mt-1">
                      ({resistorCode.band1.digit}·10 + {resistorCode.band2.digit}) × {resistorCode.band3.multiplier} Ω
                    </div>
                  </div>
                </div>
              )}

              <div className="p-2.5 rounded-lg bg-zinc-100 dark:bg-[#09090b] border-2 border-zinc-950 dark:border-zinc-700 text-[10px] font-mono text-zinc-600 dark:text-zinc-400 space-y-1">
                <span className="font-extrabold text-zinc-950 dark:text-zinc-100 uppercase block">Decode Rule:</span>
                <div>1. Read Digit 1 &amp; Digit 2 (Bands 1–2).</div>
                <div>2. Multiply by Band 3 factor.</div>
                <div>3. Read tolerance from Band 4.</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: VISUAL COMPONENT IDENTIFICATION */}
      {activeTab === 'visual_id' && (
        <div key="tab-visual-id" className="animate-bench-enter space-y-3 text-xs">
          <div className="flex flex-wrap items-center gap-1.5 bg-white dark:bg-[#141416] px-3 py-2 border-2 border-zinc-950 dark:border-zinc-500 rounded-xl shadow-[4px_4px_0px_0px_#09090b] dark:shadow-[4px_4px_0px_0px_#3f3f46]">
            <span className="text-[10px] font-mono text-zinc-600 dark:text-zinc-400 mr-1 font-extrabold uppercase">CATEGORY:</span>
            {['All', 'Resistors', 'Capacitors', 'Inductors', 'Switches & Relays', 'Semiconductors', 'IC Packages'].map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat);
                    setQuizIndex(0);
                    setQuizAnswerSelected(null);
                    setQuizFeedback(null);
                  }}
                  className={`px-2.5 py-1 rounded-md font-mono font-bold uppercase tracking-wider text-[11px] transition-all cursor-pointer border-2 whitespace-nowrap shrink-0 ${
                    selectedCategory === cat
                      ? 'bg-zinc-950 text-zinc-50 dark:bg-zinc-100 dark:text-zinc-950 border-zinc-950 dark:border-zinc-100 shadow-[2px_2px_0px_0px_#52525b]'
                      : 'bg-zinc-100 dark:bg-[#1c1c1f] text-zinc-950 dark:text-zinc-300 border-zinc-950 dark:border-zinc-600 hover:bg-zinc-200 dark:hover:bg-zinc-800'
                  }`}
                >
                  {cat}
                </button>
              )
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
            <div className="lg:col-span-2 bg-white dark:bg-[#141416] border-2 border-zinc-950 dark:border-zinc-500 rounded-xl p-3.5 space-y-3 shadow-[4px_4px_0px_0px_#09090b] dark:shadow-[4px_4px_0px_0px_#3f3f46]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-zinc-200 dark:border-zinc-800 pb-2">
                <span className="font-mono font-extrabold text-zinc-950 dark:text-zinc-100 uppercase tracking-wider flex items-center gap-1.5">
                  <Box className="w-3.5 h-3.5 text-zinc-800 dark:text-zinc-200" />
                  <span>{visualMode === '3d' ? '3D Component Hardware Model' : 'Schematic Identification'}</span>
                </span>
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center p-0.5 rounded-lg bg-zinc-100 dark:bg-[#09090b] border-2 border-zinc-950 dark:border-zinc-600">
                    <button
                      type="button"
                      onClick={() => setVisualMode('3d')}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                        visualMode === '3d'
                          ? 'bg-zinc-950 text-zinc-50 dark:bg-zinc-100 dark:text-zinc-950'
                          : 'text-zinc-700 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100'
                      }`}
                    >
                      3D Model
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisualMode('schematic')}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                        visualMode === 'schematic'
                          ? 'bg-zinc-950 text-zinc-50 dark:bg-zinc-100 dark:text-zinc-950'
                          : 'text-zinc-700 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100'
                      }`}
                    >
                      Schematic
                    </button>
                  </div>
                  <span className="text-[10px] text-zinc-600 dark:text-zinc-400 font-bold font-mono tabular-nums">
                    {quizIndex + 1} / {filteredComponents.length}
                  </span>
                </div>
              </div>

              <div className="w-full aspect-16/9 max-h-[260px] bg-zinc-100 dark:bg-[#09090b] border-2 border-zinc-950 dark:border-zinc-700 rounded-lg p-3 flex items-center justify-center relative">
                {visualMode === '3d' ? (
                  <Component3DCanvas componentId={currentQuizItem.id} />
                ) : (
                  <div className="w-full h-full p-2 flex items-center justify-center">
                    {renderComponentSvg(currentQuizItem.id)}
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <span className="text-[10px] font-mono text-zinc-600 dark:text-zinc-400 block font-extrabold uppercase">
                  Identify Component:
                </span>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                  {quizOptions.map((opt) => {
                    const isSelected = quizAnswerSelected === opt;
                    const isCorrect = opt === currentQuizItem.name;

                    let btnStyle =
                      'bg-zinc-100 dark:bg-[#1c1c1f] hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-950 dark:text-zinc-100 border-zinc-950 dark:border-zinc-600 shadow-[2px_2px_0px_0px_#09090b] dark:shadow-[2px_2px_0px_0px_#3f3f46]';
                    if (quizAnswerSelected) {
                      if (isCorrect) {
                        btnStyle = 'bg-emerald-500/15 text-emerald-900 dark:text-emerald-300 border-emerald-600 font-bold';
                      } else if (isSelected) {
                        btnStyle = 'bg-rose-500/15 text-rose-900 dark:text-rose-300 border-rose-600';
                      } else {
                        btnStyle = 'bg-zinc-100 dark:bg-[#09090b] text-zinc-400 dark:text-zinc-600 border-zinc-300 dark:border-zinc-800 opacity-60';
                      }
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => !quizAnswerSelected && handleQuizAnswer(opt)}
                        disabled={!!quizAnswerSelected}
                        className={`p-2 rounded-lg text-left border-2 transition-all flex items-center justify-between text-xs font-mono cursor-pointer ${btnStyle}`}
                      >
                        <span className="font-semibold">{opt}</span>
                        {quizAnswerSelected && isCorrect && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        )}
                        {quizAnswerSelected && isSelected && !isCorrect && (
                          <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {quizFeedback && (
                <div className="animate-drawer-reveal flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-zinc-100 dark:bg-[#09090b] border-2 border-zinc-950 dark:border-zinc-600">
                  <span className="text-zinc-950 dark:text-zinc-100 font-mono font-bold">{quizFeedback}</span>
                  <button
                    type="button"
                    onClick={handleNextQuiz}
                    className="flex items-center gap-1 px-3 py-1 rounded-md bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-zinc-50 dark:text-zinc-950 font-mono font-bold uppercase tracking-wider text-xs border-2 border-zinc-950 dark:border-zinc-100 shadow-[2px_2px_0px_0px_#52525b] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            <div className="bg-white dark:bg-[#141416] border-2 border-zinc-950 dark:border-zinc-500 rounded-xl p-3.5 space-y-2.5 shadow-[4px_4px_0px_0px_#09090b] dark:shadow-[4px_4px_0px_0px_#3f3f46]">
              <span className="font-mono font-extrabold text-zinc-950 dark:text-zinc-100 uppercase tracking-wider block border-b-2 border-zinc-200 dark:border-zinc-800 pb-2">
                Technical Specifications
              </span>

              {quizAnswerSelected ? (
                <div className="space-y-2.5">
                  <div>
                    <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 uppercase font-bold">Name</span>
                    <div className="text-sm font-bold text-zinc-950 dark:text-zinc-100">{currentQuizItem.name}</div>
                  </div>
                  <div>
                    <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 uppercase font-bold">Category</span>
                    <div className="text-zinc-950 dark:text-zinc-200 font-mono font-bold">{currentQuizItem.category}</div>
                  </div>
                  <div>
                    <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 uppercase font-bold">Function</span>
                    <p className="text-zinc-700 dark:text-zinc-400 text-xs leading-relaxed mt-0.5">
                      {currentQuizItem.description}
                    </p>
                  </div>
                  <div>
                    <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 uppercase font-bold">Key Specs</span>
                    <ul className="list-disc list-inside space-y-1 text-zinc-700 dark:text-zinc-400 text-xs mt-1">
                      {currentQuizItem.keyFeatures.map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-lg text-center text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-[#09090b] border-2 border-dashed border-zinc-400 dark:border-zinc-700 font-mono text-[11px]">
                  Select an option to inspect specifications.
                </div>
              )}

              <div className="pt-2.5 border-t-2 border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-xs font-mono font-extrabold">
                <span className="text-zinc-600 dark:text-zinc-400 uppercase">Score:</span>
                <span className="text-zinc-950 dark:text-zinc-100 text-sm tabular-nums">{quizScore} PTS</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
