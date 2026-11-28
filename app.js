const $ = s => document.querySelector(s);
const out = $('#out'), input = $('#cmd'), root = $('#console');

function print(t = '', c = '') {
  const d = document.createElement('div');
  if (c) d.className = c;
  d.textContent = t;
  out.append(d);
  out.scrollTop = out.scrollHeight;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function get(url, opts = {}, ms = 9000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { ...opts, signal: ctl.signal });
    if (!r.ok) throw new Error('http ' + r.status);
    return r;
  } finally { clearTimeout(t); }
}

const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const b64url = s => {
  const p = s.replace(/-/g, '+').replace(/_/g, '/');
  return atob(p + '='.repeat((4 - p.length % 4) % 4));
};

const cv = $('#rain'), ctx = cv.getContext('2d');
const glyphs = 'アイウエオカキクケコ0123456789ABCDEF<>/[]{}#$%&*'.split('');
let cols = [];
function size() {
  cv.width = root.clientWidth; cv.height = root.clientHeight;
  cols = Array.from({ length: Math.ceil(cv.width / 14) }, () => Math.random() * -cv.height / 14);
}
function draw() {
  ctx.fillStyle = 'rgba(6,9,10,.09)';
  ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.fillStyle = getComputedStyle(root).getPropertyValue('--c');
  ctx.font = '14px monospace';
  cols.forEach((y, i) => {
    ctx.fillText(glyphs[(Math.random() * glyphs.length) | 0], i * 14, y * 14);
    cols[i] = y * 14 > cv.height && Math.random() > .975 ? 0 : y + .55;
  });
}
addEventListener('resize', size); size();
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setInterval(draw, 70);

const lines = ['[ 0.000] venice console v3', '[ 0.041] core online', '[ 0.108] mounting /',
  '[ 0.226] netfilter ok', '[ 0.371] doh resolver', '[ 0.502] entropy seeded',
  '[ 0.688] tls1.3 handshake', '[ 0.944] uplink up', '', 'ACCESS GRANTED'];
let n = 0;
(function step() {
  if (n >= lines.length) {
    $('#boot').classList.add('gone');
    setTimeout(() => $('#boot').remove(), 400);
    print('live resolver attached. type "help"', 'dim');
    input.focus();
    return;
  }
  $('#bootlog').textContent += lines[n++] + '\n';
  setTimeout(step, lines[n - 1] === '' ? 60 : 90 + Math.random() * 100);
})();

const msgs = [['ok','rx 1.2MB/s'],['dim','keepalive'],['warn','3 failed logins'],
  ['ok','dns resolved'],['err','icmp unreachable'],['warn','port 8080 open']];
setInterval(() => {
  const [c, t] = msgs[(Math.random() * msgs.length) | 0];
  const d = document.createElement('div');
  d.className = c;
  d.textContent = new Date().toTimeString().slice(0, 8) + ' ' + t;
  $('#feed').prepend(d);
  while ($('#feed').children.length > 9) $('#feed').lastChild.remove();
}, 1700);
setInterval(() => {
  [['vcpu','bcpu'],['vmem','bmem']].forEach(([v, b]) => {
    const x = Math.round(8 + Math.random() * 70);
    $('#' + v).textContent = x + '%';
    $('#' + b).style.width = x + '%';
  });
}, 1400);

const banner = '  ##  ## ##### #  # #  ##  ####\n  ##  ## ##    ## # # ##   ##\n   ####  ####  #### # ##    ##\n    ##   ##### #  # #  ## ####';

const cmds = {
  help: () => {
    print('real:', 'warn');
    print('  dig <domain> [type]   live dns over https');
    print('  cert <domain>         cert transparency subdomains');
    print('  ip <address>          geolocation + asn');
    print('  hash <text>           sha-256 / sha-512');
    print('  verify <hash> <text>  check a sha-256');
    print('  jwt <token>           decode header + payload');
    print('  b64 enc|dec <text>    base64');
    print('  hex enc|dec <text>    hex');
    print('  pw <password>         entropy estimate');
    print('simulated:', 'warn');
    print('  nmap <cidr>   crack   connect');
    print('local:', 'warn');
    print('  whoami ls cat theme banner clear');
  },
  whoami: () => { print('root@venice'); print('groups: wheel, netadmin', 'dim'); },
  ls: () => ['projects/','certs/','secrets.txt','notes.md'].forEach(f => print('  ' + f)),
  cat: a => {
    if (a[0] === 'secrets.txt') { print('  user=admin', 'dim'); print('  pass=hunter2'); }
    else if (a[0] === 'notes.md') print('  todo: rotate keys, patch sshd', 'dim');
    else print('cat: ' + (a[0] || '') + ': no such file', 'err');
  },

  dig: async a => {
    const name = a[0], type = (a[1] || 'A').toUpperCase();
    if (!name) return print('usage: dig <domain> [type]', 'err');
    print('resolving ' + name + ' ' + type + ' via doh', 'dim');
    const r = await get('https://cloudflare-dns.com/dns-query?name=' + encodeURIComponent(name) + '&type=' + type,
      { headers: { accept: 'application/dns-json' } });
    const j = await r.json();
    const ans = j.Answer || [];
    if (!ans.length) return print('no records, status ' + j.Status, 'warn');
    ans.slice(0, 20).forEach(x => print('  ' + x.type + '  ' + x.data));
    print(ans.length + ' records', 'dim');
  },

  cert: async a => {
    const d = a[0];
    if (!d) return print('usage: cert <domain>', 'err');
    print('querying crt.sh for ' + d, 'dim');
    const r = await get('https://crt.sh/?q=' + encodeURIComponent('%25.' + d) + '&output=json', {}, 20000);
    const j = await r.json();
    const names = new Set();
    for (const row of j) for (const x of String(row.name_value).split('\n')) names.add(x.trim().toLowerCase());
    [...names].sort().slice(0, 40).forEach(x => print('  ' + x));
    print(names.size + ' unique names found', 'warn');
  },

  ip: async a => {
    const q = a[0];
    if (!q) return print('usage: ip <address>', 'err');
    const r = await get('https://ipwho.is/' + encodeURIComponent(q));
    const j = await r.json();
    if (j.success === false) return print(j.message || 'lookup failed', 'err');
    print('  ' + j.ip + '  ' + (j.city || '?') + ', ' + (j.country || '?'));
    print('  isp: ' + (j.connection?.isp || '?'), 'dim');
    print('  asn: AS' + (j.connection?.asn || '?'), 'dim');
  },

  hash: async a => {
    const t = a.join(' ');
    if (!t) return print('usage: hash <text>', 'err');
    for (const algo of ['SHA-256', 'SHA-512']) {
      const buf = await crypto.subtle.digest(algo, new TextEncoder().encode(t));
      print('  ' + algo.toLowerCase() + ' ' + hex(buf), 'dim');
    }
  },

  verify: async a => {
    const [want, ...rest] = a;
    const t = rest.join(' ');
    if (!want || !t) return print('usage: verify <sha256> <text>', 'err');
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
    const got = hex(buf);
    const hit = got === want.toLowerCase();
    print(hit ? 'match' : 'no match', hit ? 'ok' : 'err');
    if (!hit) print('  computed ' + got, 'dim');
  },

  jwt: a => {
    const t = a[0];
    if (!t) return print('usage: jwt <token>', 'err');
    const [h, p] = t.split('.');
    if (!h || !p) return print('malformed token', 'err');
    print('header', 'warn');
    print(JSON.stringify(JSON.parse(b64url(h)), null, 2));
    print('payload', 'warn');
    print(JSON.stringify(JSON.parse(b64url(p)), null, 2));
    print('signature not verified', 'dim');
  },

  b64: a => {
    const [mode, ...rest] = a;
    const t = rest.join(' ');
    if (!t) return print('usage: b64 enc|dec <text>', 'err');
    if (mode === 'enc') return print(btoa(unescape(encodeURIComponent(t))));
    if (mode === 'dec') return print(decodeURIComponent(escape(atob(t))));
    print('usage: b64 enc|dec <text>', 'err');
  },

  hex: a => {
    const [mode, ...rest] = a;
    const t = rest.join(' ');
    if (!t) return print('usage: hex enc|dec <text>', 'err');
    if (mode === 'enc') return print(hex(new TextEncoder().encode(t)));
    if (mode === 'dec') return print(new TextDecoder().decode(new Uint8Array(t.match(/../g).map(x => parseInt(x, 16)))));
    print('usage: hex enc|dec <text>', 'err');
  },

  pw: a => {
    const p = a.join(' ');
    if (!p) return print('usage: pw <password>', 'err');
    let pool = 0;
    if (/[a-z]/.test(p)) pool += 26;
    if (/[A-Z]/.test(p)) pool += 26;
    if (/[0-9]/.test(p)) pool += 10;
    if (/[^a-zA-Z0-9]/.test(p)) pool += 33;
    const bits = Math.round(p.length * Math.log2(pool || 1));
    print('  length ' + p.length + ', about ' + bits + ' bits');
    print(bits < 40 ? 'weak' : bits < 70 ? 'ok' : 'strong', bits < 40 ? 'err' : bits < 70 ? 'warn' : 'ok');
  },

  nmap: async a => {
    print('scanning ' + (a[0] || '10.0.0.0/24') + ' (simulated)', 'dim');
    await sleep(700);
    for (const h of ['10.0.0.4', '10.0.0.17']) { await sleep(200); print('host ' + h + ' — 22/tcp open'); }
  },
  crack: async () => {
    print('cracking sha256: 5f4dcc3b... (simulated)', 'dim');
    let s = '';
    for (const ch of 'hunter2') { await sleep(140); s += ch; print('  ' + s + '█'); }
    print('match in 1.24s', 'ok');
  },
  connect: async a => {
    print('tcp connect -> ' + (a[0] || '10.0.0.4') + ':22 (simulated)', 'dim');
    await sleep(600);
    print('ACCESS GRANTED', 'big');
  },
  theme: a => {
    if (!['phosphor','amber','cyber','red'].includes(a[0])) return print('usage: theme <name>', 'err');
    setTheme(a[0]);
  },
  banner: () => print(banner, 'big'),
  clear: () => { out.textContent = ''; }
};

function setTheme(t) {
  root.dataset.theme = t;
  document.querySelectorAll('.themes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === t));
}
document.querySelectorAll('.themes button').forEach(b => b.onclick = () => { setTheme(b.dataset.t); input.focus(); });

input.addEventListener('keydown', async e => {
  if (e.key !== 'Enter') return;
  const raw = input.value.trim();
  input.value = '';
  if (!raw) return;
  print('root@venice:~# ' + raw, 'dim');
  const [name, ...args] = raw.split(/\s+/);
  const fn = cmds[name];
  if (!fn) return print(name + ': command not found', 'err');
  try { await fn(args); } catch (err) {
    print(String(err.message || err) + ' — blocked or offline', 'err');
  }
  print();
});
root.addEventListener('click', e => { if (!e.target.closest('button')) input.focus(); });
