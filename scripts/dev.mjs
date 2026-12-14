import {spawn} from 'node:child_process'

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const shell = process.platform === 'win32'
const children = ['dev:web', 'dev:api'].map(script => spawn(npm, ['run', script], {stdio: 'inherit', shell}))
let stopping = false

function stop(code = 0) {
  if (stopping) return
  stopping = true
  for (const child of children) if (child.exitCode === null) child.kill('SIGTERM')
  process.exitCode = code
}

for (const child of children) {
  child.on('error', error => { console.error(error.message); stop(1) })
  child.on('exit', (code, signal) => {
    if (!stopping && (code !== 0 || signal)) stop(code || 1)
  })
}

process.on('SIGINT', () => stop(0))
process.on('SIGTERM', () => stop(0))
