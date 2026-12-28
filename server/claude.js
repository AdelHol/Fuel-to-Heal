// Photos and texts are read by Claude Code signed in on this computer. It runs without tools, so it only answers with
// text.
const { spawn } = require('child_process'),
  fs = require('fs'),
  os = require('os'),
  path = require('path');

class ClaudeError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}
const ARGS = [
  ...['-p', '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose'],
  ...['--tools', '', '--safe-mode', '--strict-mcp-config', '--no-session-persistence', '--model', 'sonnet'],
  ...['--system-prompt', 'Odpovídej přesně v požadovaném tvaru, bez úvodu a bez komentáře.'],
];
// Order: own setting, PATH, usual install locations.
function find() {
  if (process.env.CLAUDE_BIN) return fs.existsSync(process.env.CLAUDE_BIN) ? process.env.CLAUDE_BIN : null;
  const home = os.homedir(),
    dirs = [
      ...(process.env.PATH || '').split(path.delimiter).filter(Boolean),
      path.join(home, '.local/bin'),
      path.join(home, '.claude/local'),
      '/opt/homebrew/bin',
      '/usr/local/bin',
    ];
  return dirs.map((d) => path.join(d, 'claude')).find((f) => fs.existsSync(f)) || null;
}
let running = 0;
function ask(text, images = []) {
  const bin = find();
  if (!bin) return Promise.reject(new ClaudeError('claude_missing'));
  if (running >= 2) return Promise.reject(new ClaudeError('rate_limited'));
  running++;
  return new Promise((ok, no) => {
    const p = spawn(bin, ARGS, { cwd: os.tmpdir(), stdio: ['pipe', 'pipe', 'ignore'] }),
      timer = setTimeout(() => p.kill(), 180000);
    let out = '';
    p.stdout.setEncoding('utf8').on('data', (d) => (out += d));
    p.stdin.on('error', () => {});
    p.on('error', () => no(new ClaudeError('claude_missing')));
    p.on('close', () => {
      clearTimeout(timer);
      const r = out
        .split('\n')
        .filter((l) => l.includes('"type":"result"'))
        .map((l) => {
          try {
            return JSON.parse(l);
          } catch (e) {
            return null;
          }
        })
        .find((x) => x?.type === 'result');
      if (r && !r.is_error && r.result) return ok(r.result);
      const why = String(r?.result || '');
      no(
        new ClaudeError(
          /auth|log ?in|signed in|401/i.test(why)
            ? 'claude_login'
            : /limit/i.test(why)
              ? 'rate_limited'
              : 'claude_failed',
        ),
      );
    });
    const content = [
      ...images.map((data) => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data } })),
      { type: 'text', text },
    ];
    p.stdin.end(JSON.stringify({ type: 'user', message: { role: 'user', content } }) + '\n');
  }).finally(() => running--);
}
module.exports = { ask, find, ClaudeError };
