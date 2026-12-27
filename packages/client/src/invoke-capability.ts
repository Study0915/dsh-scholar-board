import type { ClientCapabilityCall } from './capabilities'
import { clientCapabilityOf } from './capabilities'
import { callInstanceCapability } from './snapshot'

/** 组件和工作台快捷入口共用声明检查。需人工授权的能力仍走宿主路由（D6、D29）。 */
export async function invokeCapability(call: ClientCapabilityCall): Promise<unknown> {
  if (call.preview) throw new Error('组件库预览里不能调用宿主能力')
  if (call.detached) throw new Error('一次性快照里不能调用宿主能力')
  const { capability, instance, widget, args, signal } = call
  const local = clientCapabilityOf(capability)
  if (!local || !local.available() || local.permission !== undefined) {
    return callInstanceCapability(instance.id, capability, args, signal)
  }
  if (!widget.capabilities?.includes(capability)) throw new Error(`组件没有声明能力 ${capability}`)
  return local.call(call)
}
