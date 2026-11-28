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

function progress(label, ms = 1200) {
  return new Promise(done => {
    const d = document.createElement('div');
    const bar = document.createElement('span');
    const pct = document.createElement('span');
    d.textContent = label + ' [';
    bar.textContent = '..........';
    pct.textContent = '] 0%';
    d.append(bar, pct);
    out.append(d);
    let p = 0;
    const id = setInterval(() => {
      p += Math.random() * 18;
      if (p >= 100) { p = 100; clearInterval(id); done(); }
      const f = Math.floor(p / 10);
      bar.textContent = '#'.repeat(f) + '.'.repeat(10 - f);
      pct.textContent = '] ' + Math.floor(p) + '%';
    }, ms / 9);
  });
}

/* matrix rain */
const cv = $('#rain'), ctx = cv.getContext('2d');
const glyphs = 'アイウエオカキクケコ0123456789ABCDEF<>/[]{}#$%&*'.split('');
let cols = [];
function size() {
  cv.width = root.clientWidth;
  cv.height = root.clientHeight;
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
addEventListener('resize', size);
size();
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setInterval(draw, 70);

/* boot */
const lines = [
  '[ 0.000] venice console v2', '[ 0.041] core online',
  '[ 0.108] mounting /', '[ 0.226] netfilter ok',
  '[ 0.371] sshd :22', '[ 0.502] entropy seeded',
  '[ 0.688] tls1.3 handshake', '[ 0.944] uplink up',
  '', 'ACCESS GRANTED'
];
let n = 0;
(function step() {
  if (n >= lines.length) {
    $('#boot').classList.add('gone');
    setTimeout(() => $('#boot').remove(), 400);
    print('session established. type "help"', 'dim');
    input.focus();
    return;
  }
  $('#bootlog').textContent += lines[n++] + '\n';
  setTimeout(step, lines[n - 1] === '' ? 60 : 90 + Math.random() * 100);
})();

/* side feed */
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

/* commands */
const banner = '  ##  ## ##### #  # #  ##  ####\n  ##  ## ##    ## # # ##   ##\n   ####  ####  #### # ##    ##\n    ##   ##### #  # #  ## ####';

const cmds = {
  help: () => {
    print('help whoami ls cat nmap crack connect theme banner clear', 'warn');
  },
  whoami: () => { print('root@venice'); print('groups: wheel, netadmin', 'dim'); },
  ls: () => { ['projects/','certs/','secrets.txt','notes.md'].forEach(f => print('  ' + f)); },
  cat: a => {
    if (a[0] === 'secrets.txt') { print('  user=admin', 'dim'); print('  pass=hunter2'); }
    else if (a[0] === 'notes.md') print('  todo: rotate keys, patch sshd', 'dim');
    else print('cat: ' + (a[0] || '') + ': no such file', 'err');
  },
  nmap: async a => {
    print('scanning ' + (a[0] || '10.0.0.0/24') + ' (simulated)', 'dim');
    await progress('scanning');
    for (const h of ['10.0.0.4','10.0.0.17']) {
      await sleep(200);
      print('host ' + h + ' — 22/tcp open');
    }
  },
  crack: async () => {
    print('cracking sha256: 5f4dcc3b...', 'dim');
    let s = '';
    for (const ch of 'hunter2') { await sleep(160); s += ch; print('  ' + s + '█'); }
    print('match in 1.24s', 'ok');
  },
  connect: async a => {
    print('tcp connect -> ' + (a[0] || '10.0.0.4') + ':22', 'dim');
    await progress('handshake');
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
  if (!fn) print(name + ': command not found', 'err');
  else await fn(args);
  print();
});
root.addEventListener('click', e => { if (!e.target.closest('button')) input.focus(); });
