import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { expect, test } from 'vitest'

/**
 * Source scan (clean-up rule: a test or tool removes the temporary folders it makes, by their exact paths). No test, source
 * or script makes a temp folder or a Chrome profile except through `src/tests/temp-dir.ts` (`tempDir`, removed on exit and
 * on a signal) or through an owner that removes the exact folder it made: the helper, and the three shell scripts that
 * make one `stage` folder and remove it on exit and on a signal. A file that names `--user-data-dir` must make its folder
 * with `tempDir`. Anything else that says `mkdtemp` or `mktemp` fails here.
 */
const root = resolve(import.meta.dirname, '..', '..')
const OWNERS: Record<string, RegExp[]> = {
  'src/tests/temp-dir.ts': [/process\.on\('exit', removeAllTempDirs\)/, /rmSync\(dir, \{ recursive: true/],
  'install.sh': [/trap cleanup EXIT HUP INT TERM/, /rm -rf -- "\$stage"/],
  'release/package.test.sh': [/trap 'rm -rf -- "\$stage"' EXIT HUP INT TERM/]
}
const TOP = ['src', 'release', 'tooling']
const SELF = 'src/tests/scan-temp-dirs.test.ts'

function sources(dir: string): string[] {
  const out: string[] = []
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules') continue
    const path = join(dir, name)
    if (statSync(path).isDirectory()) out.push(...sources(path))
    else if (/\.(ts|js|mjs|sh)$/.test(name)) out.push(path)
  }
  return out
}

const files = [...TOP.flatMap((d) => sources(join(root, d))), join(root, 'install.sh')]
  .map((f) => relative(root, f))
  .filter((rel) => rel !== SELF)
const text = (rel: string) => readFileSync(join(root, rel), 'utf8')
const body = (rel: string) => text(rel).replace(/^import .*$/gm, '')

test('the scan sees the test, source, script and tooling files', () => {
  expect(files.length).toBeGreaterThan(20)
})

test('no file makes a temp folder except through tempDir or an owner that removes its own', () => {
  const found = files.filter((rel) => !(rel in OWNERS) && /\b(mkdtemp(Sync)?|mktemp)\b/.test(body(rel)))
  expect(found).toEqual([])
})

test('a file that names a Chrome profile makes its folder with tempDir', () => {
  const found = files
    .filter((rel) => !(rel in OWNERS) && /--user-data-dir/.test(body(rel)))
    .filter((rel) => !/\btempDir\(/.test(text(rel)))
  expect(found).toEqual([])
})

test('each owner removes the exact folder it made', () => {
  for (const [rel, needs] of Object.entries(OWNERS))
    for (const re of needs) expect([rel, re.test(text(rel))]).toEqual([rel, true])
})

test('every file that uses tempDir imports it from the one helper', () => {
  const bad = files
    .filter((rel) => !(rel in OWNERS))
    .filter((rel) => /\btempDir\(/.test(text(rel)) && !/from '(\.\.?\/)+(tests\/)?temp-dir\.ts'/.test(text(rel)))
  expect(bad).toEqual([])
})
