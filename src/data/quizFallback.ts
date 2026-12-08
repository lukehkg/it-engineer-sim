import { QuizQuestion } from '../types';

/** Offline pool — used when the GLM quiz endpoint is unreachable (static hosting / no key). */
export const QUIZ_FALLBACK: Record<string, QuizQuestion[]> = {
  hardware: [
    { question: 'Which part does the CPU plug into?', choices: ['The motherboard CPU socket', 'A RAM slot', 'The PSU', 'The router'], answer: 0, explain: 'The CPU seats into the socket on the motherboard.' },
    { question: 'Which component loses all data when power is cut?', choices: ['SSD', 'RAM', 'Router', 'PSU'], answer: 1, explain: 'RAM is volatile memory — it resets on power-off.' },
    { question: 'What should you attach to the motherboard first?', choices: ['The monitor', 'The CPU', 'The printer', 'The mouse'], answer: 1, explain: 'Build order: motherboard → CPU → RAM → storage.' },
    { question: 'Which storage is typically fastest?', choices: ['HDD', 'DVD', 'M.2 NVMe SSD', 'USB stick'], answer: 2, explain: 'NVMe SSDs use fast PCIe lanes — far quicker than HDDs.' },
  ],
  network: [
    { question: 'Which device shares Internet and broadcasts Wi-Fi?', choices: ['Switch', 'Modem', 'Router', 'Hub'], answer: 2, explain: 'The router routes traffic and creates the Wi-Fi network.' },
    { question: 'Which cable physically links a PC to the router?', choices: ['HDMI', 'USB', 'RJ-45 Ethernet', 'VGA'], answer: 2, explain: 'RJ-45 Ethernet is the standard LAN cable.' },
    { question: 'Strongest common Wi-Fi security to pick?', choices: ['WEP', 'Open network', 'WPA2/WPA3', 'Hide the SSID only'], answer: 2, explain: 'Always choose WPA2 or WPA3 with a strong passphrase.' },
    { question: 'A typical office router address is…', choices: ['192.168.1.1', '10.0.0.255', '8.8.8.8', '255.255.0.0'], answer: 0, explain: '192.168.1.1 is the classic default gateway.' },
  ],
  web: [
    { question: 'A DNS "A" record maps…', choices: ['Domain name to IPv4 address', 'Domain to MAC address', 'IP to printer', 'Port to protocol'], answer: 0, explain: 'A record: yourdomain.com → server IPv4 address.' },
    { question: 'Which port serves HTTPS?', choices: ['21', '80', '443', '8080'], answer: 2, explain: '443 = HTTPS (TLS), 80 = plain HTTP.' },
    { question: 'Which file does a web server serve first by default?', choices: ['main.py', 'index.html', 'readme.md', 'style.css'], answer: 1, explain: 'index.html is the conventional default document.' },
    { question: 'Which command tests DNS resolution?', choices: ['nslookup', 'mspaint', 'notepad', 'explorer'], answer: 0, explain: 'nslookup (or ping) checks what IP a domain resolves to.' },
  ],
  mixed: [
    { question: 'Which protocol shares folders on a Windows LAN?', choices: ['FTP', 'SMB', 'SMTP', 'SNMP'], answer: 1, explain: 'SMB (Server Message Block) is the Windows sharing protocol.' },
    { question: 'Before printing from a client PC you must first…', choices: ['Buy new ink', 'Add the shared/network printer', 'Restart the switch', 'Unplug the monitor'], answer: 1, explain: 'Add the shared printer, then print a test page.' },
    { question: 'Correct order to launch a website?', choices: ['DB → DNS → Frontend → Server', 'DNS → Web server → Frontend → Database', 'Frontend → DB → DNS → nothing', 'Random order'], answer: 1, explain: 'Name resolution → web service → files → data, then test.' },
    { question: 'Best way to give a trainee limited access?', choices: ['Give them the Administrator account', 'Create a Standard user account', 'Disable UAC', 'Everyone gets admin'], answer: 1, explain: 'Least privilege: standard users for daily work.' },
  ],
};

/** pick `count` questions for a topic from the offline pool */
export function fallbackQuiz(topic: string, count: number): QuizQuestion[] {
  const key = QUIZ_FALLBACK[topic] ? topic : 'mixed';
  const pool = [...QUIZ_FALLBACK[key]];
  // round-robin shuffle-ish: reverse then slice keeps variety between runs
  const out: QuizQuestion[] = [];
  while (out.length < count && pool.length) {
    out.push(...pool.splice(0, count - out.length));
  }
  return out.slice(0, count);
}
