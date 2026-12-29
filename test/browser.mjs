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
  // Capture the selected filter and progress segments at the end of their transitions.
  const capture = name => page.screenshot({
    path: "docs/evidence/console-" + name + ".png",
    fullPage: true,
    animations: "disabled",
  })
  try {
    // Held Enter generates repeated keydowns on the same button as Start becomes Replace.
    await page.keyboard.press("Tab")
    await page.keyboard.down("Enter")
    await row(1048).getByText("Running").waitFor()
    await page.keyboard.down("Enter")
    await page.keyboard.up("Enter")
    await page.keyboard.press("Shift+Tab")
    await page.keyboard.press("Enter")
    const next = page.getByRole("button", { name: "Start next deployment" })
    await next.waitFor()
    assert.equal(await page.locator("tbody td").first().innerText(), "#1048", "Held Enter replaced the deployment")
    await next.focus()
    await page.keyboard.press("Enter")
    await row(1049).getByText("Running").waitFor()
    await page.keyboard.press("Space")
    await row(1050).getByText("Running").waitFor()
    await page.reload()

    for (const width of [320, 390, 741]) {
      const phone = await browser.newPage({ viewport: { width, height: 812 }, hasTouch: true, isMobile: true })
      phone.on("pageerror", e => errors.push(e.message))
      await phone.goto(server.resolvedUrls.local[0])
      await phone.getByRole("button", { name: "Start deployment" }).tap()
      const cancel = phone.getByRole("button", { name: "Cancel", exact: true })
      await cancel.waitFor()
      const box = await cancel.boundingBox()
      // Tap twice in the lower part of Cancel, where Start next used to move.
      const x = Math.round(box.x + box.width / 2)
      const y = Math.round(box.y + box.height * 0.75)
      await phone.touchscreen.tap(x, y)
      const startNext = phone.getByRole("button", { name: "Start next deployment" })
      await startNext.waitFor()
      const after = await startNext.boundingBox()
      await phone.touchscreen.tap(x, y)
      assert.ok(after.y >= box.y + box.height || after.x >= box.x + box.width, "Start next overlaps Cancel at " + width)
      await startNext.tap()
      await phone.locator("tbody tr").first().getByText("billing-worker").waitFor()
      assert.equal(await phone.locator("tbody td").first().innerText(), "#1049")
      await phone.close()
    }

    await click("Running")
    await page.getByText("No matching deployments").waitFor()
    const target = service => page.getByText("Target · " + service, { exact: true }).waitFor()
    await target("edge-router")
    await click("Start deployment")
    await target("billing-worker")
    await progress(10)
    await progress(50)
    await page.getByRole("log", { name: "Deploy log" }).getByText("Started canary").waitFor()
    await capture("live")
    await click("Replace deployment")
    await row(1048).getByText("Cancelled").waitFor()
    await progress(10)
    await click("Cancel")
    await row(1049).getByText("Cancelled").waitFor()
    await click("Cancelled")
    assert.equal(await page.locator("tbody tr").count(), 3)
    assert.deepEqual(await page.locator('.filters [aria-pressed="true"]').allTextContents(), ["Cancelled"])
    await capture("filtered")
    await target("web-client")
    await click("Start next deployment")
    await row(1050).getByText("web-client").waitFor()
    await row(1050).getByText("Failed").waitFor()
    await row(1049).getByText("Cancelled").waitFor()
    await row(1048).getByText("Cancelled").waitFor()
    await target("events-api")
    await page.getByRole("button", { name: "Start next deployment" }).waitFor()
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
    const history = page.getByRole("region", { name: "Release history" })
    await page.getByRole("button", { name: "Queued" }).focus()
    await page.keyboard.press("Tab")
    assert.equal(await history.evaluate(el => el === document.activeElement && el.scrollWidth > el.clientWidth), true)
    await page.keyboard.press("ArrowRight")
    await page.waitForFunction(() => document.activeElement.scrollLeft > 0)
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
