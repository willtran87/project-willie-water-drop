import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Plugin } from 'vite'

// Only other websites ask for these
const NOT_NEEDED = ['404.html', 'link-preview.png']

/** Adds the worker that saves the game for playing offline to the build, with a list of everything in it. */
export function offline(): Plugin {
  let publicDir = ''
  return {
    name: 'offline',
    apply: 'build',
    enforce: 'post',
    configResolved(config) { publicDir = config.publicDir },
    generateBundle(_, bundle) {
      if (!bundle['index.html']) this.error('The page has to be built before the list of files to save.')
      const built = Object.values(bundle).map(file => [file.fileName, file.type === 'chunk' ? file.code : file.source] as const)
      const copied = readdirSync(publicDir).filter(name => !NOT_NEEDED.includes(name)).map(name => [name, readFileSync(join(publicDir, name))] as const)
      const files = [...built, ...copied].filter(([name]) => !name.endsWith('.map')).sort(([a], [b]) => a < b ? -1 : 1)

      const hash = createHash('sha256')
      files.forEach(([name, contents]) => hash.update(name).update(contents))
      const source = readFileSync(join(import.meta.dirname, 'sw.js'), 'utf8')
        .replace('__VERSION__', hash.digest('hex').slice(0, 12))
        .replace("['__FILES__']", JSON.stringify(files.map(([name]) => name)))
      this.emitFile({ type: 'asset', fileName: 'sw.js', source })
    },
  }
}
