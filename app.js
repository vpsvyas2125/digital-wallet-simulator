const $ = id => document.getElementById(id);
const money = n => '₹' + Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const LABELS = { deposit: 'Deposit', withdraw: 'Withdrawal', transfer_out: 'Sent to', transfer_in: 'Received from' };
const BUTTONS = { deposit: 'Add money', withdraw: 'Withdraw money', transfer: 'Send money' };
let tab = 'deposit', history = [], user = 'sathish-babu-m', holder = '';

async function call(url, method = 'GET', data) {
  const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: data ? JSON.stringify(data) : undefined });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Something went wrong.');
  return json;
}
function say(text, ok) { $('msg').textContent = text; $('msg').className = ok ? 'ok' : 'err'; }

async function load() {
  const w = await call('/api/wallet?user=' + user);
  holder = w.name;
  $('user').innerHTML = w.users.map(u => `<option value="${u.id}"${u.id === user ? ' selected' : ''}>${u.name}</option>`).join('');
  $('balance').textContent = money(w.balance);
  $('to').innerHTML = w.contacts.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
  history = await call('/api/transactions?user=' + user);
  renderHistory();
}
function renderHistory() {
  const f = $('filter').value;
  const items = history.filter(t => f === 'all' || t.type.startsWith(f));
  $('history').innerHTML = items.length ? items.map(t => {
    const incoming = t.type === 'deposit' || t.type === 'transfer_in';
    const title = t.type.startsWith('transfer') ? `${LABELS[t.type]} ${t.party}` : `${LABELS[t.type]} by ${t.holder}`;
    const d = new Date(t.date).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
    return `<li><div><div class="t-title">${title}</div><div class="t-sub">${d}${t.note ? ' · ' + esc(t.note) : ''}</div></div>
      <div><div class="amt ${incoming ? 'in' : 'out'}">${incoming ? '+' : '−'}${money(t.amount)}</div><div class="t-sub">Bal ${money(t.balance)}</div></div></li>`;
  }).join('') : '<li class="empty">No transactions yet. Add money to get started.</li>';
}
const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => {
  tab = b.dataset.tab;
  document.querySelectorAll('.tab').forEach(x => x.classList.toggle('active', x === b));
  $('toLabel').hidden = tab !== 'transfer';
  $('submit').textContent = BUTTONS[tab];
  say('', true);
}));
$('form').addEventListener('submit', async e => {
  e.preventDefault();
  try {
    await call('/api/' + tab, 'POST', { user, amount: $('amount').value, note: $('note').value, to: $('to').value });
    say(`${holder}: ${tab === 'transfer' ? 'Money sent' : tab === 'deposit' ? 'Money added' : 'Money withdrawn'}.`, true);
    $('form').reset();
    await load();
  } catch (err) { say(err.message, false); }
});
$('filter').addEventListener('change', renderHistory);
$('user').addEventListener('change', e => { user = e.target.value; say('', true); load(); });
$('reset').addEventListener('click', async () => {
  if (confirm('Reset the wallet and clear all transactions?')) { await call('/api/reset', 'POST', {}); say('', true); load(); }
});
load();
