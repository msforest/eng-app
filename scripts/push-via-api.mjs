// 当 github.com 的 git 协议不可达（代理 502）但 api.github.com 可用时，
// 通过 GitHub Git Data API 把本地相对远端的所有变更推成一个 commit。
// 用法: node scripts/push-via-api.mjs "commit message" [branch]
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MSG = process.argv[2];
const BRANCH = process.argv[3] || 'main';
if (!MSG) { console.error('用法: node scripts/push-via-api.mjs "commit message" [branch]'); process.exit(1); }

const token = execFileSync('bash', ['-c',
  'printf "protocol=https\\nhost=github.com\\n\\n" | git -C "' + ROOT + '" credential fill 2>/dev/null | sed -n "s/^password=//p"'
], { encoding: 'utf8' }).trim();
if (!token) { console.error('无法获取 GitHub token'); process.exit(1); }

const API = 'https://api.github.com/repos/msforest/eng-app';
const H = {
  Authorization: `Bearer ${token}`,
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
  'Content-Type': 'application/json',
};

async function api(path, method, body) {
  let lastErr;
  for (let attempt = 1; attempt <= 8; attempt++) {
    try {
      const res = await fetch(`${API}${path}`, {
        method: method || 'GET',
        headers: H,
        body: body ? JSON.stringify(body) : undefined,
      });
      const text = await res.text();
      let data;
      try { data = JSON.parse(text); } catch { data = text; }
      if (!res.ok) {
        // 502/503/429 多为代理抖动或限流，指数退避后重试（blob 上传幂等）
        if ((res.status === 502 || res.status === 503 || res.status === 429) && attempt < 8) {
          await new Promise((r) => setTimeout(r, Math.min(8000, 500 * 2 ** attempt)));
          lastErr = new Error(`retry ${res.status}`);
          continue;
        }
        console.error(`API ${method || 'GET'} ${path} -> ${res.status}:`, JSON.stringify(data).slice(0, 500));
        throw new Error(`API failed: ${res.status}`);
      }
      return data;
    } catch (e) {
      if (attempt === 8) throw e;
      lastErr = e;
      await new Promise((r) => setTimeout(r, Math.min(8000, 500 * 2 ** attempt)));
    }
  }
  throw lastErr || new Error('API failed');
}

// 1. 本地工作区（已 commit）相对远端的差异
const diff = execFileSync('git', ['diff', '--name-status', `origin/${BRANCH}..HEAD`], { cwd: ROOT, encoding: 'utf8' })
  .trim().split('\n').filter(Boolean);
if (diff.length === 0) { console.log('本地与远端无差异'); process.exit(0); }

const baseSha = (await api(`/git/ref/heads/${BRANCH}`)).object.sha;
const baseCommit = await api(`/git/commits/${baseSha}`);
const baseTree = baseCommit.tree.sha;

// 2. 逐个变更构造 tree entries
const entries = [];
for (const line of diff) {
  const [status, ...parts] = line.split('\t');
  const path = parts.join('\t');
  if (status === 'D') {
    entries.push({ path, mode: '100644', type: 'blob', sha: null });
  } else {
    const full = resolve(ROOT, path);
    const buf = readFileSync(full);
    const blob = await api('/git/blobs', 'POST', { content: buf.toString('base64'), encoding: 'base64' });
    const mode = (buf[0] === 0x23 && buf[1] === 0x21) ? '100755' : '100644'; // shebang 检测
    entries.push({ path, mode, type: 'blob', sha: blob.sha });
    console.log(`  blob ${path} (${(buf.length / 1024).toFixed(1)}KB)`);
  }
}

// 3. 创建新 tree（基于远端 tree）
const tree = await api('/git/trees', 'POST', { base_tree: baseTree, tree: entries });

// 4. 创建 commit
const commit = await api('/git/commits', 'POST', {
  message: MSG,
  tree: tree.sha,
  parents: [baseSha],
});

// 5. 更新 ref
await api(`/git/refs/heads/${BRANCH}`, 'PATCH', { sha: commit.sha, force: false });
console.log(`\n推送成功: ${commit.sha.slice(0, 7)} -> ${BRANCH}`);
