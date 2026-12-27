import assert from "node:assert/strict"
import { chromium } from "playwright"
import { preview } from "vite"

const server = await preview({ preview: { host: "127.0.0.1", port: 4173, strictPort: true } })
let browser
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  const page = await browser.newPage({ viewport: { width: 1360, height: 1024 }, deviceScaleFactor: 1.5 })
  const errors = []
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()) })
  page.on("pageerror", e => errors.push(e.message))
  page.setDefaultTimeout(13000)
  await page.goto(server.resolvedUrls.local[0])
  const click = name => page.getByRole("button", { name, exact: true }).click()
  const progress = value => page.locator('[role=progressbar][aria-valuenow="' + value + '"]').waitFor()
  const row = id => page.locator("tbody tr").filter({ hasText: "#" + id })
  const capture = name => page.screenshot({ path: "docs/evidence/console-" + name + ".png", fullPage: true })
  try {
    await click("Running")
    await page.getByText("No matching deployments").waitFor()
    await click("Start deployment")
    await progress(10)
    await progress(50)
    await page.getByRole("log").getByText("Started canary").waitFor()
    await capture("live")
    await click("Replace deployment")
    await row(1048).getByText("Cancelled").waitFor()
    await progress(10)
    await click("Cancel")
    await row(1049).getByText("Cancelled").waitFor()
    await click("Cancelled")
    assert.equal(await page.locator("tbody tr").count(), 3)
    await capture("filtered")
    await click("Restart deployment")
    await row(1050).getByText("Failed").waitFor()
    await row(1049).getByText("Cancelled").waitFor()
    await row(1048).getByText("Cancelled").waitFor()
    await page.setViewportSize({ width: 320, height: 800 })
    await page.emulateMedia({ reducedMotion: "reduce" })
    await click("Running")
    await page.getByText("No matching deployments").waitFor()
    assert.equal(await page.locator(".filters").evaluate(el => el.scrollWidth <= el.clientWidth), true)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    assert.equal(await page.locator(".track i").first().evaluate(el => getComputedStyle(el).transitionDuration), "0s")
    await page.keyboard.press("Tab")
    await page.keyboard.press("Enter")
    await row(1047).getByText("Succeeded").waitFor()
    assert.deepEqual(errors, [])
    console.log("Chromium", browser.version(), "live ticks, replacement, cancellation, filter, failure. Zero console/page errors.")
  } catch (error) {
    console.error(errors, await page.locator("body").innerText())
    throw error
  }
} finally {
  await browser?.close()
  await server.close()
}
