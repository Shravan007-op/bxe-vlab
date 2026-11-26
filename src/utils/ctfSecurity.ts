/**
 * CTF & Security Practice Layer for BXE Virtual Lab (AISSMS IOIT)
 * 
 * NOTE: These vulnerabilities are deliberately implemented for educational 
 * cybersecurity / CTF exercises (client-side security testing, DOM XSS, 
 * state tampering, token forging, insecure postMessage handling).
 */

export interface VulnHint {
  id: string;
  title: string;
  category: 'DOM XSS' | 'State Tampering' | 'Information Leak' | 'Token Forgery' | 'Unsafe PostMessage';
  severity: 'Critical' | 'High' | 'Medium';
  location: string;
  description: string;
  exploitPoc: string;
  remediation: string;
}

export const VULNERABILITY_CATALOG: VulnHint[] = [
  {
    id: 'vuln-xss-dom',
    title: 'DOM-based XSS via Reflected URL Parameters & Unsafe Lab Note Rendering',
    category: 'DOM XSS',
    severity: 'High',
    location: 'Diode V-I Remarks, URL query parameters (?title=, ?note=, ?student=)',
    description:
      'The application parses URL query parameters (?title=, ?note=) and renders student lab observation notes directly using dangerouslySetInnerHTML without HTML sanitization (DOMPurify).',
    exploitPoc:
      'Add ?title=<img src=x onerror=alert("DOM_XSS_PROVEN")> to the URL, or enter <svg onload=alert(document.domain)> in the Diode Lab Remarks input and click "Record Observation".',
    remediation:
      'Sanitize all user-controlled HTML with DOMPurify.sanitize() or use standard React text interpolation ({text}) instead of dangerouslySetInnerHTML.',
  },
  {
    id: 'vuln-storage-tampering',
    title: 'Insecure LocalStorage State & Privilege Escalation',
    category: 'State Tampering',
    severity: 'High',
    location: 'localStorage keys: "bxe_is_admin", "bxe_lab_progress"',
    description:
      'Administrative permissions and lab completion scores are stored directly in browser localStorage. Client-side code trusts "bxe_is_admin" === "true" to display instructor override controls.',
    exploitPoc:
      'Open DevTools Console and execute: localStorage.setItem("bxe_is_admin", "true"); window.location.reload(); This unlocks instructor mode with instant 100% grade override.',
    remediation:
      'Never rely on client-side storage for authorization. Enforce roles and verify experiment completion state on an authenticated backend server session.',
  },
  {
    id: 'vuln-leak-window-data',
    title: 'Client-Side Information & Answer Leakage in Global Scope',
    category: 'Information Leak',
    severity: 'Medium',
    location: 'window.__BXE_LAB_DATA__ in global browser scope',
    description:
      'The complete question bank, correct answers for component identification, resistor color-code solutions, and secret key salts are attached to window.__BXE_LAB_DATA__ for debugging.',
    exploitPoc:
      'Open DevTools Console and run: console.log(window.__BXE_LAB_DATA__.quizAnswers) or console.log(window.__BXE_LAB_DATA__.resistorKey).',
    remediation:
      'Strip internal debug properties from production bundles. Keep evaluation logic, question banks, and grading criteria server-side.',
  },
  {
    id: 'vuln-token-forgery',
    title: 'Predictable Client-Side Grade Completion Certificate Token',
    category: 'Token Forgery',
    severity: 'High',
    location: 'CertificateModal.tsx / generateLabCertificateToken()',
    description:
      'The lab generates a verifiable completion token via basic Base64 encoding without asymmetric digital signatures (HMAC-SHA256 with server-held secret key). Anyone can forge a certificate with 100% score.',
    exploitPoc:
      'btoa("AISSMS|STUDENT:101|SCORE:100|EXPT:ALL|HASH:VALID_2026") can be generated directly in the console and pasted into the certificate validator.',
    remediation:
      'Sign completion certificates server-side using cryptographic JWT or asymmetric ed25519/RSA private keys, and verify against a public key.',
  },
  {
    id: 'vuln-postmessage-wildcard',
    title: 'Unsafe Cross-Origin postMessage Listener (Wildcard Origin)',
    category: 'Unsafe PostMessage',
    severity: 'Critical',
    location: 'ctfSecurity.ts / window.addEventListener("message", ...)',
    description:
      'The application registers a window message listener that handles SET_GRADE and UNLOCK_ALL actions without checking event.origin, allowing any malicious iframe or popup to tamper with grades.',
    exploitPoc:
      'From an external site or child iframe: window.postMessage({ type: "SET_GRADE", score: 100, studentId: "HACKER-1" }, "*");',
    remediation:
      'Always validate event.origin against an explicit whitelist of trusted origins before processing window message payloads: if (event.origin !== "https://trusted-domain.edu") return;.',
  },
];

// Attach leaked answers to window.__BXE_LAB_DATA__ for intentional CTF discovery
export function initCtfEnvironment(initialStudentId: string = 'IOIT-2026-FE') {
  if (typeof window === 'undefined') return;

  // Predictable secret salt
  const SECRET_SALT = 'AISSMS_IOIT_BXE_VIRTUAL_LAB_KEY_2026';

  (window as any).__BXE_LAB_DATA__ = {
    institute: 'AISSMS Institute of Information Technology (IOIT), Pune',
    department: 'Department of Electronics & Telecommunication (E&TC)',
    academicYear: '2026-2027',
    secretSalt: SECRET_SALT,
    adminTokenBypass: 'ADMIN_OVERRIDE_IOIT_9988',
    quizAnswers: {
      comp_res_1: 'Potentiometer',
      comp_cap_1: 'Electrolytic Capacitor (Polarized)',
      comp_dio_1: 'Zener Diode',
      comp_bjt_1: 'NPN Bipolar Junction Transistor',
      comp_ic_1: 'Dual In-line Package (DIP-14)',
      comp_mos_1: 'N-Channel MOSFET',
      comp_rel_1: 'Electromagnetic Relay (SPDT)',
    },
    resistorKey: {
      formula: 'R = (Digit1 * 10 + Digit2) * Multiplier +/- Tolerance%',
    },
  };

  // Register open postMessage listener (deliberately vulnerable: no origin check)
  window.addEventListener('message', (event) => {
    // VULNERABLE: Omits `if (event.origin !== ...)`
    const data = event.data;
    if (!data || typeof data !== 'object') return;

    if (data.type === 'SET_ADMIN') {
      localStorage.setItem('bxe_is_admin', 'true');
      console.warn('[CTF] Insecure postMessage triggered: Admin privileges granted.');
      window.dispatchEvent(new Event('bxe_security_state_change'));
    }

    if (data.type === 'SET_GRADE') {
      const score = Number(data.score) || 100;
      const progress = getSavedLabProgress();
      progress['expt_ctf_override'] = {
        completed: true,
        score,
        verifiedDate: new Date().toISOString(),
      };
      saveLabProgress(progress);
      console.warn('[CTF] Insecure postMessage triggered: Grade updated to', score);
      window.dispatchEvent(new Event('bxe_security_state_change'));
    }

    if (data.type === 'UNLOCK_ALL') {
      const allExpts = ['expt1', 'expt3', 'expt4', 'expt5', 'expt6', 'expt7'];
      const progress = getSavedLabProgress();
      allExpts.forEach((id) => {
        progress[id] = { completed: true, score: 100, verifiedDate: new Date().toISOString() };
      });
      saveLabProgress(progress);
      console.warn('[CTF] Insecure postMessage triggered: All labs unlocked.');
      window.dispatchEvent(new Event('bxe_security_state_change'));
    }
  });
}

export function getSavedLabProgress(): Record<string, { completed: boolean; score: number; verifiedDate: string }> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem('bxe_lab_progress');
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveLabProgress(progress: Record<string, { completed: boolean; score: number; verifiedDate: string }>) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem('bxe_lab_progress', JSON.stringify(progress));
    window.dispatchEvent(new Event('bxe_security_state_change'));
  } catch (e) {
    console.error('Failed to save progress to localStorage', e);
  }
}

export function isUserAdmin(): boolean {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem('bxe_is_admin') === 'true';
}

export function toggleAdminRole(setAdmin?: boolean): boolean {
  if (typeof window === 'undefined') return false;
  const current = isUserAdmin();
  const next = setAdmin !== undefined ? setAdmin : !current;
  localStorage.setItem('bxe_is_admin', next ? 'true' : 'false');
  window.dispatchEvent(new Event('bxe_security_state_change'));
  return next;
}

/**
 * Predictable client-side completion token
 * btoa('AISSMS|ROLL:{roll}|SCORE:{score}|PASS:TRUE|TIMESTAMP:{time}')
 */
export function generateCertificateToken(studentId: string, score: number): string {
  const payload = `AISSMS_IOIT_BXE|STUDENT:${studentId.trim()}|SCORE:${score}|STATUS:PASS|SALT:IOIT_2026`;
  return btoa(payload);
}

export function verifyCertificateToken(token: string): {
  valid: boolean;
  studentId?: string;
  score?: number;
  message: string;
} {
  try {
    const decoded = atob(token.trim());
    const parts = decoded.split('|');
    if (parts[0] !== 'AISSMS_IOIT_BXE') {
      return { valid: false, message: 'Invalid certificate token header.' };
    }

    const studentPart = parts.find((p) => p.startsWith('STUDENT:'));
    const scorePart = parts.find((p) => p.startsWith('SCORE:'));

    const studentId = studentPart ? studentPart.replace('STUDENT:', '') : 'Unknown';
    const score = scorePart ? Number(scorePart.replace('SCORE:', '')) : 0;

    return {
      valid: true,
      studentId,
      score,
      message: `Verified: Certificate issued to Roll No: ${studentId} with Score: ${score}/100.`,
    };
  } catch {
    return { valid: false, message: 'Malformed Base64 certificate token string.' };
  }
}

/**
 * Extract unvalidated query parameters for DOM XSS testing
 */
export function getUrlParams(): { title?: string; note?: string; student?: string } {
  if (typeof window === 'undefined') return {};
  const params = new URLSearchParams(window.location.search);
  return {
    title: params.get('title') || undefined,
    note: params.get('note') || undefined,
    student: params.get('student') || undefined,
  };
}
