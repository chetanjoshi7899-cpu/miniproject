const fs = require('fs');
const path = require('path');
const { UPLOAD_DIR } = require('../middleware/upload');

function ensureDemoImages() {
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }

  const assets = [
    {
      filename: 'demo-pothole-before.svg',
      bg: '#1e293b',
      accent: '#ef4444',
      label: 'BEFORE: Road Pothole',
      sub: 'MG Road Junction - Hazard Reported',
    },
    {
      filename: 'demo-pothole-after.svg',
      bg: '#0f172a',
      accent: '#10b981',
      label: 'AFTER: Road Resurfaced',
      sub: 'PWD Crew Completed Asphalt Patch',
    },
    {
      filename: 'demo-garbage-before.svg',
      bg: '#334155',
      accent: '#f59e0b',
      label: 'BEFORE: Waste Overflow',
      sub: 'Sector 4 Market Corner',
    },
    {
      filename: 'demo-garbage-after.svg',
      bg: '#064e3b',
      accent: '#34d399',
      label: 'AFTER: Area Sanitized',
      sub: 'Sanitation Team Cleared & Disinfected',
    },
    {
      filename: 'demo-streetlight-before.svg',
      bg: '#0f172a',
      accent: '#f97316',
      label: 'BEFORE: Streetlight Outage',
      sub: 'Station Avenue Pole #42 Dark',
    },
    {
      filename: 'demo-waterleak-before.svg',
      bg: '#164e63',
      accent: '#06b6d4',
      label: 'BEFORE: Main Pipe Leakage',
      sub: 'Nehru Nagar 3rd Cross',
    },
  ];

  for (const item of assets) {
    const filePath = path.join(UPLOAD_DIR, item.filename);
    if (!fs.existsSync(filePath)) {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="480" viewBox="0 0 800 480">
  <rect width="800" height="480" fill="${item.bg}"/>
  <rect x="32" y="32" width="736" height="416" rx="16" fill="none" stroke="${item.accent}" stroke-width="4" stroke-dasharray="12 8"/>
  <circle cx="400" cy="185" r="56" fill="${item.accent}" opacity="0.2"/>
  <circle cx="400" cy="185" r="28" fill="${item.accent}"/>
  <text x="400" y="295" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="30" font-weight="700" fill="#ffffff">${item.label}</text>
  <text x="400" y="338" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="18" fill="#cbd5e1">${item.sub}</text>
  <text x="400" y="400" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="13" fill="#94a3b8">CivicLens Verified Evidence Record</text>
</svg>`;
      fs.writeFileSync(filePath, svg, 'utf8');
    }
  }
}

module.exports = { ensureDemoImages };
