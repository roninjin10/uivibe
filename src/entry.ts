import { BrowserHost } from "@effect/ui/html"
import { Effect, Layer } from "effect"
import { WebConsole } from "./WebConsole.vibex"

const root = document.getElementById("root")!
// The focused Start button becomes Replace before a held Enter key is released.
root.addEventListener("keydown", event => {
  if (event.repeat && event.key === "Enter" && event.target instanceof HTMLButtonElement && event.target.matches(".deploy")) {
    event.preventDefault()
  }
})

Effect.runFork(Layer.launch(BrowserHost.mount(WebConsole, {}, root)))
