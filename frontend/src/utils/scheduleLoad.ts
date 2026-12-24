// Skip requests for effects cleaned up immediately, including Strict Mode remounts.
export function scheduleLoad(load: () => Promise<unknown>) {
  let active = true
  queueMicrotask(() => {
    if (active) void load()
  })
  return () => { active = false }
}
