import { Html } from "@effect/ui/html"
import { UiSchema } from "@effect/ui"
const Msg = UiSchema.TaggedEnum({ Deploy: {} })
const OtherMsg = UiSchema.TaggedEnum({ Oops: {} })
type Msg = typeof Msg.Type
declare const h: Html.H<Msg>
import { Context } from "effect"
class AuditService extends Context.Service<AuditService, { record(): void }>()("AuditService") {}
declare function AuditPanel(): Html.Element<Msg, AuditService>
export const wrong = h.button.on("click", OtherMsg.Oops()).children("Deploy")
export const nested = h.main.children(h.div.children(AuditPanel()))
const plain = h.main.children("ready")
export const clean: typeof plain = nested
export const badVoid = h.input.children("Illegal")
export const badAttr = h.div.modal(true)
export const tag: "button" = h.div["~Tag"]!
