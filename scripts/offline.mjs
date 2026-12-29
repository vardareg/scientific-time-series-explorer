// Produce an independent file for lecture rooms with unreliable connectivity.
import { build } from 'vite'
import { mkdir, readFile, writeFile } from 'node:fs/promises'

const result = await build({ build: { write: false, assetsInlineLimit: 1_000_000 } })
const { output } = Array.isArray(result) ? result[0] : result
const scripts = output.filter(item => item.type === 'chunk')
const styles = output.filter(item => item.fileName.endsWith('.css'))
if (scripts.length !== 1 || styles.length !== 1 || output.length !== 3) {
  throw new Error('Expected one script, one stylesheet and one HTML document')
}
const licenses = await Promise.all(['react', 'react-dom', 'scheduler', 'lucide-react', '@fontsource-variable/inter']
  .map(async name => name + '\n' + await readFile('node_modules/' + name + '/LICENSE', 'utf8')))
const js = scripts[0].code.replaceAll(/<\/script/gi, '<\\/script')
const html = output.find(item => item.fileName === 'index.html').source
  .replace(/<script [^>]*src=[^>]*><\/script>/, () => '<script type="module">' + js + '</script>')
  .replace(/<link [^>]*rel="stylesheet"[^>]*>/, () => '<style>' + styles[0].source + '</style>')
  .replace('</body>', () => '<!--\n' + licenses.join('\n\n').replaceAll('--', '—') + '\n-->\n  </body>')
if (!html.includes('<style>') || !html.includes('<script type="module">')) {
  throw new Error('Failed to inline the application')
}
await mkdir('dist', { recursive: true })
await writeFile('dist/Scientific_Time_Series_Explorer.html', html)
