import express from 'express';
import cors from 'cors';
import pkg from 'whatsapp-web.js';
const { Client, LocalAuth } = pkg;
import qrcode from 'qrcode-terminal';

const app = express();
const PORT = 3456;

app.use(cors());
app.use(express.json());

let clientStatus = 'INITIALIZING'; // 'INITIALIZING', 'QR_READY', 'READY', 'ERROR', 'DISCONNECTED'
let currentQr = null;
let errorMsg = null;

// Tracking checks
let checksToday = 0;
const MAX_CHECKS_PER_DAY = 500;

// Reset checks at midnight
setInterval(() => {
  const now = new Date();
  if (now.getHours() === 0 && now.getMinutes() === 0) {
    checksToday = 0;
    console.log('Midnight reached, resetting daily check counter.');
  }
}, 60000);

console.log('Initializing WhatsApp client (headless)...');

const client = new Client({
  authStrategy: new LocalAuth({
    dataPath: './.wwebjs_auth'
  }),
  puppeteer: {
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage'
    ]
  }
});

client.on('qr', (qr) => {
  currentQr = qr;
  clientStatus = 'QR_READY';
  console.log('\n--- WHATSAPP QR CODE ---');
  console.log('Scan the QR code below to connect your WhatsApp account:');
  qrcode.generate(qr, { small: true });
  console.log('------------------------\n');
});

client.on('ready', () => {
  clientStatus = 'READY';
  currentQr = null;
  errorMsg = null;
  console.log('=========================================');
  console.log('✓ WhatsApp Client is READY and connected!');
  console.log('=========================================');
});

client.on('authenticated', () => {
  console.log('✓ WhatsApp Client is authenticated.');
});

client.on('auth_failure', (msg) => {
  clientStatus = 'ERROR';
  errorMsg = msg;
  console.error('✗ WhatsApp authentication failure:', msg);
});

client.on('disconnected', (reason) => {
  clientStatus = 'DISCONNECTED';
  console.log('✗ WhatsApp client was disconnected:', reason);
  // Attempt re-initialization
  setTimeout(() => {
    console.log('Re-initializing WhatsApp client...');
    client.initialize().catch(err => console.error('Error re-initializing client:', err));
  }, 5000);
});

// Initialize client
client.initialize().catch(err => {
  clientStatus = 'ERROR';
  errorMsg = err.message;
  console.error('Failed to initialize WhatsApp client:', err);
});

// Health check endpoint
app.get('/health', (req, res) => {
  const connected = (clientStatus === 'READY');
  res.json({
    whatsappConnected: connected,
    status: clientStatus,
    checksToday: checksToday,
    remainingChecks: Math.max(0, MAX_CHECKS_PER_DAY - checksToday),
    qr: currentQr,
    error: errorMsg
  });
});

// Format/clean numbers for JID checks
function cleanNumber(phone) {
  if (!phone) return '';
  let digits = phone.replace(/\D/g, '');
  
  // If it starts with 00, replace with nothing (standard international prefix)
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  
  // Custom replacements for standard regional leadings
  // Pakistan mobile (starts with 03..., 11 digits total)
  if (digits.startsWith('03') && digits.length === 11) {
    digits = '92' + digits.slice(1);
  }
  // UK mobile (starts with 07..., 11 digits total)
  else if (digits.startsWith('07') && digits.length === 11) {
    digits = '44' + digits.slice(1);
  }
  // US mobile (starts with 1..., but if starts with 0 for some reason?)
  else if (digits.startsWith('0') && digits.length > 9) {
    // Remove leading zero
    digits = digits.slice(1);
  }
  
  return digits;
}

// Check WhatsApp status endpoint
app.post('/check', async (req, res) => {
  const { phone } = req.body;
  
  if (!phone) {
    return res.status(400).json({ error: 'Phone number is required in request body.' });
  }

  if (clientStatus !== 'READY') {
    return res.status(503).json({
      error: 'WhatsApp client is not connected. Please scan the QR code first.',
      status: clientStatus
    });
  }

  // Rate Limiting (Daily)
  if (checksToday >= MAX_CHECKS_PER_DAY) {
    return res.status(429).json({
      message: 'Daily check limit reached (500/day). Please try again tomorrow.',
      remainingChecks: 0
    });
  }

  try {
    const formatted = cleanNumber(phone);
    if (!formatted || formatted.length < 7) {
      return res.status(400).json({ error: 'Invalid phone number format.' });
    }

    const jid = `${formatted}@c.us`;
    console.log(`Checking WhatsApp registration for JID: ${jid} (raw input: ${phone})`);
    
    const exists = await client.isRegisteredUser(jid);
    checksToday++;

    return res.json({
      success: true,
      exists: exists,
      jid: jid,
      remainingChecks: Math.max(0, MAX_CHECKS_PER_DAY - checksToday)
    });
  } catch (error) {
    console.error('Error during WhatsApp JID registration check:', error);
    return res.status(500).json({
      error: 'Failed to verify WhatsApp registration status.',
      details: error.message
    });
  }
});

app.listen(PORT, () => {
  console.log(`=========================================`);
  console.log(`✓ WhatsApp verifier Express server is running`);
  console.log(`✓ Listening at http://localhost:${PORT}`);
  console.log(`=========================================`);
});
