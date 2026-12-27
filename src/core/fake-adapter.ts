import type { InputEvent } from './events'
import { type Capabilities, type InputAdapter, InputSource } from './input-adapter'
export class FakeInputAdapter implements InputAdapter {
  capabilities: Capabilities = { polyphonic: true, source: InputSource.Fake }
  private cb: (e: InputEvent) => void = () => {}
  constructor(private script: InputEvent[]) {}
  onEvent(cb: (e: InputEvent) => void) {
    this.cb = cb
  }
  async start() {}
  stop() {}
  play() {
    for (const e of this.script) this.cb(e)
  }
}
