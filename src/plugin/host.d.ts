// DSH supplies these runtimes at load time; they are intentionally not bundled.
declare module '@deepseek-ai/dsh-llm' {
  export function createUserMessage(text: string): unknown
}
interface Window {
  __ModuleLoader__: {
    load(definition: { id: string; factory(require: (name: string) => any): unknown }): void
  }
}
