// Run with Playwright, esbuild, React 19 and react-dom installed in a scratch directory.
// Pass that directory as TEST_DEPS. No Hermes profile or gateway is accessed.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
const deps = resolve(process.env.TEST_DEPS || '.', 'node_modules')
const load = createRequire(resolve(deps, 'test.cjs'))
const { chromium } = load('playwright-core')
const source = readFileSync(new URL('../desktop/plugin.js', import.meta.url), 'utf8')
const fixture = `
import { createRoot } from 'react-dom/client'
import { createElement } from 'react'
const atom = value => ({ get: () => value, set: v => {value = v}, subscribe: () => () => {} })
const host = {state: {gateway: atom('closed'), focusedStoredSessionId: atom(null)}}
const THEMES_AREA = 'themes', ROUTES_AREA = 'routes', PALETTE_AREA = 'commands'
const SIDEBAR_NAV_AREA = 'nav', SIDEBAR_NAV_PREFS_AREA = 'prefs', SESSION_ROW_AREAS = { leading: 'leading' }
const ListRow = ({action}) => action, Input = 'input', useValue = a => a.get()
const themes = new Map(), cleanups = [], prefs = new Map()
let selected, page
const root = createRoot(document.querySelector('#settings'))
function requestTheme(name) {
  selected = name
  document.querySelector('#paint').textContent = themes.get(name).customCSS
  root.render(page.render())
  return true
}
const useTheme = () => ({themeName: selected, setTheme: requestTheme})
function register({area,data}) {
  if(area === THEMES_AREA) themes.set(data.name, data)
  return () => themes.delete(data?.name)
}
const context = {
  storage: {get:(k,d)=>prefs.get(k) ?? d, set:(k,v)=>prefs.set(k,v)},
  register: row => cleanups.push(register(row)), registerMany: rows => { const off = rows.map(register); return () => off.forEach(f=>f()) },
  registerSettingsPage: p => {page=p}, onDispose: f => cleanups.push(f),
  addEventListener() {}, setInterval() {}
}
window.start = () => plugin.register(context)
window.stop = () => {root.unmount(); cleanups.forEach(f=>f())}
window.snapshot = () => [selected, themes.size, ...Array.from(themes.values(), t=>t.customCSS.includes('aui_thread-content'))]
`
const bundle = load('esbuild').buildSync({
  stdin: { contents: fixture + source.replace(/import \{[^}]+\} from '@hermes\/plugin-sdk'/, '').replace('export default {','const plugin = {'), resolveDir: deps },
  bundle: true, write: false, nodePaths: [deps], platform: 'browser'
})
const browser = await chromium.launch({executablePath: process.env.CHROME, args: ['--disable-gpu']})
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.setDefaultTimeout(3500)
  await page.setContent(`<style id="paint"></style><div id="settings"></div>
    <aside data-tour="sessions-sidebar"><ul data-slot="sidebar-menu"><li><button data-sidebar="menu-button"><span data-tour="sidebar-nav-new-session">New</span></button></li></ul></aside>
    <div data-slot="aui_thread-content"></div><div class="composer-human-message"></div>`)
  await page.addScriptTag({content:bundle.outputFiles[0].text})
  await page.evaluate(()=>window.start())
  const select = page.getByLabel('Layout skin')
  assert.equal(await select.inputValue(), 'hermthropic')
  const widths = []
  for (const name of ['hermthropic','hermthropic-studio','hermthropic-slate','hermthropic']) {
    await select.selectOption(name)
    const [id, count, ...layouts] = await page.evaluate(()=>window.snapshot())
    assert.equal(id, name)
    assert.equal(count, 3)
    const [width, nav, stripe] = await page.evaluate(()=>['[data-slot=aui_thread-content]','ul','.composer-human-message'].map((s,i)=>getComputedStyle(document.querySelector(s))[['maxWidth','display','borderLeftWidth'][i]]))
    widths.push(width)
    assert.equal(nav === 'grid', name.endsWith('studio'))
    assert.equal(stripe === '3px', name.endsWith('slate'))
  }
  assert.deepEqual(widths,['680px','880px','1120px','680px'])
  for (const shell of ['portal','classic']) {
    await page.evaluate(v=>{document.documentElement.dataset.shell=v},shell)
    assert.deepEqual(await page.evaluate(()=>window.snapshot().slice(2)), shell==='portal'?[false,false,false]:[true,true,true])
    assert.equal(await page.evaluate(()=>document.querySelectorAll('style').length),2)
  }
  await page.evaluate(()=>window.stop())
  assert.equal(await page.evaluate(()=>document.documentElement.hasAttribute('data-ht-home') || document.documentElement.hasAttribute('data-ht-less') || !!document.documentElement.style.getPropertyValue('--ht-greeting') || document.querySelectorAll('style').length !== 1),false)
  assert.equal(await page.evaluate(()=>window.snapshot()[1]),0)
  assert.deepEqual(errors,[])
  console.log('PASS: React picker, navigation, message geometry, shell fallback and plugin cleanup', widths)
} finally {await browser.close()}
