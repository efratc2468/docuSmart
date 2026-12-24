import { copyFile, mkdir } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const publicRoot = join(projectRoot, 'public', 'ocr-assets')
const workerSource = resolve(dirname(require.resolve('tesseract.js')), '..', 'dist', 'worker.min.js')
const coreRoot = dirname(require.resolve('tesseract.js-core'))
const languageRoot = (language) => dirname(require.resolve(`@tesseract.js-data/${language}`))
const coreVariants = ['lstm', 'simd-lstm', 'relaxedsimd-lstm']

await mkdir(join(publicRoot, 'core'), { recursive: true })
await mkdir(join(publicRoot, 'lang'), { recursive: true })
await copyFile(workerSource, join(publicRoot, 'worker.min.js'))

for (const variant of coreVariants) {
  for (const extension of ['wasm.js', 'wasm']) {
    const fileName = `tesseract-core-${variant}.${extension}`
    await copyFile(join(coreRoot, fileName), join(publicRoot, 'core', fileName))
  }
}

for (const language of ['heb', 'eng']) {
  await copyFile(
    join(languageRoot(language), '4.0.0_best_int', `${language}.traineddata.gz`),
    join(publicRoot, 'lang', `${language}.traineddata.gz`),
  )
}
