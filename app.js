const $ = s => document.querySelector(s);
const out = $('#out'), input = $('#cmd');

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
    if (!r.ok) { const e = new Error('http ' + r.status); e.status = r.status; throw e; }
    return r;
  } finally { clearTimeout(t); }
}

const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const b64url = s => {
  const p = s.replace(/-/g, '+').replace(/_/g, '/');
  return atob(p + '='.repeat((4 - p.length % 4) % 4));
};

function md5(str) {
  const S = [7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,5,9,14,20,5,9,14,20,5,9,14,20,5,9,14,20,
             4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21];
  const K = []; for (let i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) | 0;
  const b = new TextEncoder().encode(str), n = b.length;
  const w = new Int32Array((((n + 8) >> 6) + 1) * 16);
  for (let i = 0; i < n; i++) w[i >> 2] |= b[i] << ((i % 4) * 8);
  w[n >> 2] |= 0x80 << ((n % 4) * 8);
  w[w.length - 2] = n * 8;
  let a = 1732584193, bb = -271733879, c = -1732584194, d = 271733878;
  for (let i = 0; i < w.length; i += 16) {
    let A = a, B = bb, C = c, D = d;
    for (let j = 0; j < 64; j++) {
      let f, g;
      if (j < 16) { f = (B & C) | (~B & D); g = j; }
      else if (j < 32) { f = (D & B) | (~D & C); g = (5 * j + 1) % 16; }
      else if (j < 48) { f = B ^ C ^ D; g = (3 * j + 5) % 16; }
      else { f = C ^ (B | ~D); g = (7 * j) % 16; }
      const t = D; D = C; C = B;
      const x = (A + f + K[j] + w[i + g]) | 0;
      B = (B + ((x << S[j]) | (x >>> (32 - S[j])))) | 0;
      A = t;
    }
    a = (a + A) | 0; bb = (bb + B) | 0; c = (c + C) | 0; d = (d + D) | 0;
  }
  return [a, bb, c, d].map(v => {
    let s = '';
    for (let i = 0; i < 4; i++) s += ((v >> (i * 8)) & 0xFF).toString(16).padStart(2, '0');
    return s;
  }).join('');
}

const DOMAIN = /^(?!-)[a-z0-9-]{1,63}(\.[a-z0-9-]{1,63})+$/i;
const HANDLE = /^[a-z0-9._-]{1,39}$/i;
const IPV4 = /^(\d{1,3}\.){3}\d{1,3}$/;

const SITES = [
  ['github', 'https://github.com/'],
  ['x', 'https://x.com/'],
  ['instagram', 'https://instagram.com/'],
  ['tiktok', 'https://tiktok.com/@'],
  ['telegram', 'https://t.me/'],
  ['reddit', 'https://reddit.com/user/']
];

const cmds = {
  help: () => {
    print('real', 'warn');
    print('  who <handle>          accounts + public profile');
    print('  dig <domain> [type]   live dns over https');
    print('  ip <address>          geolocation + asn');
    print('  hash <text>           sha-256 / sha-512');
    print('  verify <hash> <text>  check a sha-256');
    print('  jwt <token>           decode header + payload');
    print('  b64 enc|dec <text>    base64');
    print('  hex enc|dec <text>    hex');
    print('  pw <password>         entropy estimate');
    print('local');
    print('  clear  banner');
  },

  who: async a => {
    const h = (a[0] || '').trim();
    if (!HANDLE.test(h)) return print('usage: who <handle>  (letters, numbers, . _ -)', 'err');
    print('tracing ' + h, 'dim');
    print('');
    print('github', 'warn');
    try {
      const r = await get('https://api.github.com/users/' + encodeURIComponent(h));
      const u = await r.json();
      print('  name     ' + (u.name || '—'));
      print('  bio      ' + (u.bio || '—'));
      print('  company  ' + (u.company || '—'));
      print('  location ' + (u.location || '—'));
      print('  blog     ' + (u.blog || '—'));
      print('  repos    ' + u.public_repos + '   followers ' + u.followers);
      print('  joined   ' + new Date(u.created_at).toISOString().slice(0, 10));
      print('  avatar   ' + u.avatar_url, 'dim');
      showCard(u);
    } catch (e) {
      print('  ' + (e.status === 404 ? 'no such account' : 'lookup failed'), e.status === 404 ? 'dim' : 'err');
    }

    print('');
    print('reddit', 'warn');
    try {
      const r = await get('https://www.reddit.com/user/' + encodeURIComponent(h) + '/about.json');
      const j = await r.json();
      if (j.data && !j.data.is_suspended) {
        print('  karma    ' + j.data.total_karma + '   created ' + new Date(j.data.created_utc * 1000).toISOString().slice(0, 10));
      } else print('  no account', 'dim');
    } catch { print('  blocked or none', 'dim'); }

    print('');
    print('gravatar', 'warn');
    const url = 'https://www.gravatar.com/avatar/' + md5(h.trim().toLowerCase()) + '?d=404&s=160';
    const found = await new Promise(res => {
      const i = new Image();
      i.onload = () => res(true);
      i.onerror = () => res(false);
      i.src = url;
    });
    print(found ? '  profile image found' : '  none', found ? 'ok' : 'dim');

    print('');
    print('check manually', 'warn');
    for (const [name, base] of SITES) print('  ' + name.padEnd(10) + base + h, 'dim');
  },

  dig: async a => {
    const d = a[0], type = (a[1] || 'A').toUpperCase();
    if (!d) return print('usage: dig <domain> [type]', 'err');
    if (!DOMAIN.test(d)) return print('not a valid domain', 'err');
    print('resolving ' + d + ' ' + type, 'dim');
    const r = await get('https://cloudflare-dns.com/dns-query?name=' + encodeURIComponent(d) + '&type=' + type,
      { headers: { accept: 'application/dns-json' } });
    const j = await r.json();
    const ans = j.Answer || [];
    if (!ans.length) return print('no records, status ' + j.Status, 'warn');
    ans.slice(0, 20).forEach(x => print('  ' + x.type + '  ' + x.data));
    print(ans.length + ' records', 'dim');
  },

  ip: async a => {
    const q = a[0];
    if (!q) return print('usage: ip <address>', 'err');
    if (!IPV4.test(q)) return print('not an ipv4 address', 'err');
    const r = await get('https://ipwho.is/' + encodeURIComponent(q));
    const j = await r.json();
    if (j.success === false) return print(j.message || 'lookup failed', 'err');
    print('  ' + j.ip + '  ' + (j.city || '?') + ', ' + (j.country || '?'));
    print('  isp ' + (j.connection?.isp || '?') + '   asn AS' + (j.connection?.asn || '?'), 'dim');
  },

  hash: async a => {
    const t = a.join(' ');
    if (!t) return print('usage: hash <text>', 'err');
    for (const algo of ['SHA-256', 'SHA-512']) {
      print('  ' + algo.toLowerCase() + ' ' + hex(await crypto.subtle.digest(algo, new TextEncoder().encode(t))), 'dim');
    }
  },

  verify: async a => {
    const [want, ...rest] = a, t = rest.join(' ');
    if (!want || !t) return print('usage: verify <sha256> <text>', 'err');
    const got = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
    print(got === want.toLowerCase() ? 'match' : 'no match', got === want.toLowerCase() ? 'ok' : 'err');
  },

  jwt: a => {
    const t = a[0];
    if (!t) return print('usage: jwt <token>', 'err');
    const [h, p] = t.split('.');
    if (!h || !p) return print('malformed token', 'err');
    print(JSON.stringify(JSON.parse(b64url(h)), null, 2));
    print(JSON.stringify(JSON.parse(b64url(p)), null, 2));
    print('signature not verified', 'dim');
  },

  b64: a => {
    const [m, ...rest] = a, t = rest.join(' ');
    if (!t) return print('usage: b64 enc|dec <text>', 'err');
    if (m === 'enc') return print(btoa(unescape(encodeURIComponent(t))));
    if (m === 'dec') return print(decodeURIComponent(escape(atob(t))));
    print('usage: b64 enc|dec <text>', 'err');
  },

  hex: a => {
    const [m, ...rest] = a, t = rest.join(' ');
    if (!t) return print('usage: hex enc|dec <text>', 'err');
    if (m === 'enc') return print(hex(new TextEncoder().encode(t)));
    if (m === 'dec') {
      const pairs = t.replace(/\s/g, '').match(/../g);
      if (!pairs) return print('need an even number of hex digits', 'err');
      return print(new TextDecoder().decode(new Uint8Array(pairs.map(x => parseInt(x, 16)))));
    }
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

  banner: () => print('recon — dns, ip, handles, hashes, tokens'),
  clear: () => { out.textContent = ''; $('#result').classList.remove('on'); }
};

function showCard(u) {
  $('#av').src = u.avatar_url;
  $('#rname').textContent = u.name || u.login;
  $('#rbio').textContent = [u.bio, u.location].filter(Boolean).join(' · ') || 'no bio';
  $('#result').classList.add('on');
}

/* one command at a time */
let busy = false;
async function run(raw) {
  const line = raw.trim();
  if (!line || busy) return;
  print('~ ' + line, 'dim');
  const [name, ...args] = line.split(/\s+/);
  const fn = cmds[name];
  if (!fn) return print(name + ': command not found', 'err');
  busy = true;
  $('#go').disabled = true;
  try { await fn(args); } catch (e) { print(String(e.message || e) + ' — blocked or offline', 'err'); }
  print('');
  busy = false;
  $('#go').disabled = false;
}

input.addEventListener('keydown', e => {
  if (e.key !== 'Enter') return;
  const v = input.value; input.value = '';
  run(v);
});

$('#go').onclick = () => {
  const h = $('#handle').value.trim();
  if (!h) return $('#handle').focus();
  run('who ' + h);
  $('#console').scrollIntoView({ behavior: 'smooth', block: 'center' });
};
$('#handle').addEventListener('keydown', e => { if (e.key === 'Enter') $('#go').click(); });

document.querySelectorAll('.chip').forEach(c => c.onclick = () => {
  input.value = c.dataset.c;
  input.focus();
  $('#console').scrollIntoView({ behavior: 'smooth', block: 'center' });
});

/* 3d — isolated so a failure can't break the tools */
try {
  const cv = $('#stage');
  const renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(48, 1, .1, 100);
  cam.position.z = 4.2;
  const accent = () => getComputedStyle(document.documentElement).getPropertyValue('--ac').trim() || '#4f46e5';

  const wire = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.45, 1),
    new THREE.MeshBasicMaterial({ color: accent(), wireframe: true, transparent: true, opacity: .45 })
  );
  scene.add(wire);

  const pts = [];
  for (let i = 0; i < 260; i++) {
    const v = new THREE.Vector3().randomDirection().multiplyScalar(1.9 + Math.random() * 1.3);
    pts.push(v.x, v.y, v.z);
  }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  scene.add(new THREE.Points(pg, new THREE.PointsMaterial({ color: accent(), size: .035, transparent: true, opacity: .6 })));

  let mx = 0, my = 0;
  addEventListener('pointermove', e => {
    mx = (e.clientX / innerWidth - .5) * .6;
    my = (e.clientY / innerHeight - .5) * .6;
  });

  const fit = () => {
    const r = cv.getBoundingClientRect();
    renderer.setSize(r.width, r.height, false);
    cam.aspect = r.width / Math.max(r.height, 1);
    cam.updateProjectionMatrix();
  };
  addEventListener('resize', fit);
  fit();

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    renderer.render(scene, cam);
  } else {
    (function loop(t) {
      requestAnimationFrame(loop);
      const s = t / 1000;
      wire.rotation.y = s * .28 + mx;
      wire.rotation.x = s * .16 + my;
      renderer.render(scene, cam);
    })(0);
  }
} catch (e) {
  console.warn('3d off:', e);
}

print('ready. type help, or paste a handle above.', 'dim');
print('');
