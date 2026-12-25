import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readFile, writeFile, rm } from 'node:fs/promises';

const execute = promisify(execFile);
const options = {
  windowsHide: true, timeout: 120000,
  env: { ...process.env, NODE_ENV: 'production', GIT_TERMINAL_PROMPT: '0' },
};
const git = async (...args) => (await execute('git', args, options)).stdout.trim();
const pending = '.git/homepage-studio-pending';

export async function publish(files) {
  if (await git('branch', '--show-current') !== 'main') throw Error('Switch to main first.');
  const remote = await git('remote', 'get-url', '--push', 'origin');
  if (!['git@github.com:luyiming123/homepage.git', 'https://github.com/luyiming123/homepage.git'].includes(remote)) {
    throw Error('Expected the luyiming123/homepage GitHub remote.');
  }
  const head = await git('rev-parse', 'HEAD');
  const previous = await readFile(pending, 'utf8').catch(() => '');
  const upstream = (await git('ls-remote', 'origin', 'refs/heads/main')).split(/\s/)[0];
  if (head !== upstream && previous !== head + ' ' + upstream) {
    throw Error('Local and remote history differ. Sync main before publishing.');
  }
  if (await git('diff', '--cached', '--name-only')) throw Error('Commit or unstage existing staged changes first.');
  const changed = (await git('diff', '--name-only')).split('\n').filter(Boolean);
  if (changed.some(path => !files.includes(path))) throw Error('Other tracked files changed. Review them before publishing.');
  await execute(process.execPath, ['node_modules/astro/astro.js', 'build'], options);
  const changes = await git('status', '--porcelain', '--', ...files);
  if (changes) {
    await git('add', '--', ...files);
    await git('commit', '--only', '-m', 'Update homepage content via Homepage Studio', '--', ...files);
  }
  const commit = await git('rev-parse', 'HEAD');
  if (commit === upstream) return { message: 'Already up to date.', commit };
  // Retry a failed network push without including unrelated local commits.
  await writeFile(pending, commit + ' ' + upstream);
  await git('push', 'origin', commit + ':refs/heads/main');
  await rm(pending, { force: true });
  return { message: 'Pushed to GitHub. Pages deployment started.', commit };
}
