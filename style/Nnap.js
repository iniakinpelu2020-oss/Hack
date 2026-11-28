app.post('/api/scan', async (req, reply) => {
  const { target } = req.body;
  if (!/^(\d{1,3}\.){3}\d{1,3}(\/\d{1,2})?$/.test(target)) return reply.code(400).send({ error: 'bad target' });
  try {
    const { stdout } = await execFile('nmap', ['-F', '-oG', '-', target], { timeout: 60000 });
    return stdout.split('\n').filter(l => l.startsWith('Host:')).map(l => l.split('\t'));
  } catch { return reply.code(502).send({ error: 'scan failed' }); }
});
