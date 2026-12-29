#!/usr/bin/env node
// Saves a full-page PNG of one signed-in page, using a throwaway headless Chrome profile.
// Called by `greenleaf-verify shot`; not meant to be run by hand.
//
//   VERIFY_COOKIE='name=value' node shot.mjs <url> <out.png> [width] [light|dark]
//
// No dependencies: Chrome's DevTools protocol over Node's built-in WebSocket.
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const [url, out, width = '1280', scheme = 'light'] = process.argv.slice(2)
const cookie = process.env.VERIFY_COOKIE ?? ''
if (!url || !out || !cookie.includes('=')) {
  console.error('usage: VERIFY_COOKIE=name=value node shot.mjs <url> <out.png> [width] [light|dark]')
  process.exit(2)
}
if (scheme !== 'light' && scheme !== 'dark') {
  console.error('refusing: the colour scheme is light or dark')
  process.exit(2)
}
if (!/^http:\/\/127\.0\.0\.1:\d+\//.test(url)) {
  console.error('refusing: shot only opens the local verification instance')
  process.exit(2)
}
const chromePath = process.env.VERIFY_CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const profile = mkdtempSync(join(tmpdir(), 'greenleaf-verify-chrome-'))
const chrome = spawn(chromePath, [
  '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
  '--no-first-run', '--no-default-browser-check', '--hide-scrollbars',
  `--window-size=${width},900`, 'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] })

let finished = false
function finish(code, message) {
  if (finished) return
  finished = true
  if (message) console.error(message)
  // Chrome keeps writing to its profile until it has exited, so remove the profile after that.
  const cleanup = () => {
    try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }) } catch {}
    process.exit(code)
  }
  if (chrome.exitCode !== null || chrome.signalCode !== null) return cleanup()
  chrome.once('exit', cleanup)
  chrome.kill()
  setTimeout(cleanup, 5000)
}
chrome.on('error', e => finish(1, `could not start Chrome at ${chromePath}: ${e.message} (set VERIFY_CHROME)`))
setTimeout(() => finish(1, 'timed out after 60s'), 60_000).unref()

const wsUrl = await new Promise(resolve => {
  let buf = ''
  chrome.stderr.on('data', d => {
    buf += d
    const m = /DevTools listening on (ws:\/\/\S+)/.exec(buf)
    if (m) resolve(m[1])
  })
})

const ws = new WebSocket(wsUrl)
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject })
let nextId = 0
const pending = new Map()
const waiters = new Map()
ws.onmessage = ev => {
  const msg = JSON.parse(ev.data)
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id)
    pending.delete(msg.id)
    if (msg.error) reject(new Error(msg.error.message))
    else resolve(msg.result)
  } else if (msg.method && waiters.has(msg.method)) {
    waiters.get(msg.method)(msg.params)
    waiters.delete(msg.method)
  }
}
const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
  const id = ++nextId
  pending.set(id, { resolve, reject })
  ws.send(JSON.stringify({ id, method, params, sessionId }))
})
const once = method => new Promise(resolve => waiters.set(method, resolve))

try {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
  const eq = cookie.indexOf('=')
  await send('Network.enable', {}, sessionId)
  await send('Network.setCookie', {
    name: cookie.slice(0, eq), value: cookie.slice(eq + 1), url: new URL(url).origin, path: '/',
  }, sessionId)
  // The window cannot be narrower than 500px, so the viewport is set here.
  await send('Emulation.setDeviceMetricsOverride', {
    width: Number(width), height: 900, deviceScaleFactor: 1, mobile: Number(width) < 768,
  }, sessionId)
  // The app follows the system's colour scheme, so name it here or the picture depends on this machine.
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] }, sessionId)
  await send('Page.enable', {}, sessionId)
  const loaded = once('Page.loadEventFired')
  await send('Page.navigate', { url }, sessionId)
  await loaded
  await new Promise(r => setTimeout(r, 1500)) // charts and streamed sections settle
  const { result } = await send('Runtime.evaluate', { expression: 'location.pathname + location.search' }, sessionId)
  const { cssContentSize } = await send('Page.getLayoutMetrics', {}, sessionId)
  const { data } = await send('Page.captureScreenshot', {
    format: 'png', captureBeyondViewport: true,
    clip: { x: 0, y: 0, width: cssContentSize.width, height: cssContentSize.height, scale: 1 },
  }, sessionId)
  writeFileSync(out, Buffer.from(data, 'base64'))
  console.log(`saved ${out} (${Math.round(cssContentSize.width)}x${Math.round(cssContentSize.height)}, ${scheme}, landed on ${result.value})`)
  finish(0)
} catch (e) {
  finish(1, `shot failed: ${e.message}`)
}
