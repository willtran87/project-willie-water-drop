/** Whether every picture of a place on the screen is complete. They stay hidden until then. */
export const isScreenDrawn = () => !document.querySelector('.landscape.opacity-0')

/** Waits for that before doing something that would slow it down. Returns a way to call it off. */
export function whenDrawn(then: () => void): () => void {
  const waiting = setInterval(() => {
    if (!isScreenDrawn()) return
    clearInterval(waiting)
    then()
  }, 100)
  return () => clearInterval(waiting)
}
