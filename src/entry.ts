import { BrowserHost } from "@effect/ui/html"
import { Effect, Layer } from "effect"
import { WebConsole } from "./WebConsole.vibex"

Effect.runFork(Layer.launch(BrowserHost.mount(WebConsole, {}, document.getElementById("root")!)))
