// Digital Wallet Simulator - zero-dependency Node.js server (built-in modules only)
const http = require('http'), fs = require('fs'), path = require('path');
const PORT = process.env.PORT || 3000;
const DB = path.join(__dirname, 'data.json'), PUB = path.join(__dirname, 'public');
const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };

// One wallet per student, each starting with a simulated 1000
const NAMES = [
  "Abitha D",
  "Aswin C",
  "Avulakunta Sridhar",
  "Baddigam Chinna Venkata Reddy",
  "Balu Vikram Kumar Reddy",
  "Boggula Obula Reddy",
  "Bopparaja Ganesh",
  "Chakali Siva",
  "Challa Ganesh",
  "Chammarthi Varun Teja Raju",
  "Chennaboina Praveen",
  "Chennaboina Santhosh",
  "Chinnakotla Yogesh",
  "Ediga Naga Chandra Sekhar Goud",
  "Eraganaboyena Gunasree",
  "Gopinath G",
  "Hemeswaran R",
  "Kakumani Yashwanth",
  "Kamalesh M",
  "Karlagunta Heema Venkata Appa Narayana",
  "Konduru Muni Gouthami",
  "Konduru Uma Maheshwar Raju",
  "Kotholla Hasini",
  "Lakshmi Kanthan K",
  "Mudduluru Jaswanth",
  "Muniraja Jagan",
  "Naggineni Ranjith Kumar Naidu",
  "Peyala Govardhan Ganga",
  "Pilli Karthik",
  "Pooja Sri V",
  "Poola Deepika",
  "Pothaginti Pavan Kumar",
  "Revathi K",
  "Rohith V",
  "Sarai Manoj Kumar",
  "Saranya S",
  "Sarva Prakash",
  "Sathish Babu M",
  "Singireddy Subba Reddy",
  "Sunil Kumar N",
  "Tharshini M",
  "Tharun Adhtiya R",
  "Vallepu Yaswini",
  "Vasanthakumar S",
  "Vengulla Pardhiva Sai Vyas",
  "Pamuluri Naga Venkata Sai",
  "Panathula Maharshi",
  "Pondugula Hanumantha Reddy",
  "Lingeshwaran K",
  "Jishnu G",
  "Soorya V",
  "S Kamlaesh"
];
const slug = n => n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const DEFAULT = slug('Sathish Babu M');
const seed = () => ({
  wallets: Object.fromEntries(NAMES.map(name => [slug(name), { name, balance: 1000 }])),
  transactions: []
});
let db = fs.existsSync(DB) ? JSON.parse(fs.readFileSync(DB, 'utf8')) : seed();
if (!db.wallets[DEFAULT] || Object.keys(db.wallets).length !== NAMES.length) db = seed();
const save = () => fs.writeFileSync(DB, JSON.stringify(db, null, 2));
const round = n => Math.round(n * 100) / 100;
const users = () => Object.entries(db.wallets).map(([id, w]) => ({ id, name: w.name }));

const send = (res, code, data) => {
  res.writeHead(code, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
};
const readBody = req => new Promise(resolve => {
  let b = '';
  req.on('data', c => (b += c));
  req.on('end', () => { try { resolve(JSON.parse(b || '{}')); } catch { resolve({}); } });
});
const record = (id, type, amount, party, note) =>
  db.transactions.unshift({
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
    wallet: id, holder: db.wallets[id].name, type, amount, party,
    note: String(note || '').slice(0, 60), balance: db.wallets[id].balance, date: new Date().toISOString()
  });
const parseAmount = v => {
  const a = round(Number(v));
  return Number.isFinite(a) && a > 0 && a <= 1000000 ? a : null;
};

async function api(req, res, url, q) {
  if (req.method === 'GET') {
    const id = q.get('user') || DEFAULT, w = db.wallets[id];
    if (!w) return send(res, 404, { error: 'Account not found.' });
    if (url === '/api/wallet') return send(res, 200, { name: w.name, balance: w.balance, users: users(), contacts: users().filter(u => u.id !== id) });
    if (url === '/api/transactions') return send(res, 200, db.transactions.filter(t => t.wallet === id));
    return send(res, 404, { error: 'Not found' });
  }
  if (req.method !== 'POST') return send(res, 404, { error: 'Not found' });

  const body = await readBody(req);
  if (url === '/api/reset') { db = seed(); save(); return send(res, 200, { ok: true }); }

  const id = body.user, me = db.wallets[id];
  if (!me) return send(res, 400, { error: 'Choose an account.' });
  const amount = parseAmount(body.amount);
  if (!amount) return send(res, 400, { error: 'Enter an amount greater than 0.' });

  if (url === '/api/deposit') {
    me.balance = round(me.balance + amount);
    record(id, 'deposit', amount, 'Bank (simulated)', body.note);
  } else if (url === '/api/withdraw') {
    if (amount > me.balance) return send(res, 400, { error: 'Insufficient balance.' });
    me.balance = round(me.balance - amount);
    record(id, 'withdraw', amount, 'Cash out (simulated)', body.note);
  } else if (url === '/api/transfer') {
    const to = db.wallets[body.to];
    if (!to || body.to === id) return send(res, 400, { error: 'Choose a valid recipient.' });
    if (amount > me.balance) return send(res, 400, { error: 'Insufficient balance.' });
    me.balance = round(me.balance - amount);
    to.balance = round(to.balance + amount);
    record(id, 'transfer_out', amount, to.name, body.note);
    record(body.to, 'transfer_in', amount, me.name, body.note);
  } else return send(res, 404, { error: 'Not found' });

  save();
  send(res, 200, { balance: me.balance });
}

http.createServer((req, res) => {
  const u = new URL(req.url, 'http://localhost'), url = u.pathname;
  if (url.startsWith('/api/')) return api(req, res, url, u.searchParams).catch(() => send(res, 500, { error: 'Server error' }));
  const file = path.join(PUB, url === '/' ? 'index.html' : url);
  if (!file.startsWith(PUB)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'text/plain' });
    res.end(data);
  });
}).listen(PORT, () => console.log(`Wallet simulator running at http://localhost:${PORT}`));
