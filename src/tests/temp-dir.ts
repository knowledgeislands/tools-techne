/**
 * The one way a tools-techne test makes a throwaway folder. `tempDir` makes it under the system temp folder and remembers its
 * exact path; the folder is removed when the process exits, however it exits (the end of the run, a thrown error, SIGINT,
 * SIGTERM or SIGHUP). `removeTempDir` removes one at once. Only the exact paths made here are removed, never a pattern.
 * `src/tests/scan-temp-dirs.test.ts` fails when a test makes a temp folder any other way.
 */
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const made = new Set<string>()
let hooked = false

/** Synchronous: safe inside an `exit` handler. */
export function removeAllTempDirs(): void {
  for (const dir of made) rmSync(dir, { recursive: true, force: true })
  made.clear()
}

function hook(): void {
  if (hooked) return
  hooked = true
  process.on('exit', removeAllTempDirs)
  for (const [sig, code] of [
    ['SIGINT', 130],
    ['SIGTERM', 143],
    ['SIGHUP', 129]
  ] as const)
    process.on(sig, () => {
      removeAllTempDirs()
      process.exit(code)
    })
}

export function tempDir(prefix: string): string {
  hook()
  const dir = mkdtempSync(join(tmpdir(), prefix))
  made.add(dir)
  return dir
}

export function removeTempDir(dir: string): void {
  made.delete(dir)
  rmSync(dir, { recursive: true, force: true })
}
