type MenuPointer = {
  id: number
  absoluteX: number
  absoluteY: number
  x?: number
  y?: number
}
type MenuTouch = { numberOfTouches: number; changedTouches?: MenuPointer[] }

// Registration must not read the current gesture or start a hold during render.
class MenuPressObserver {
  begin!: (event?: unknown) => void
  end!: (event?: unknown, fire?: boolean) => void

  private origin?: MenuPointer

  private pressEvent(event: MenuTouch) {
    const point = event?.changedTouches?.[0] ?? this.origin
    if (!point) return
    return {
      nativeEvent: {
        identifier: point.id,
        pageX: point.absoluteX,
        pageY: point.absoluteY,
        locationX: point.x,
        locationY: point.y,
        timestamp: Date.now(),
      },
    }
  }

  // This observer never activates, so it does not receive a tap recognizer's
  // movement or pointer checks. Use Android's 10 dp hold limit in window
  // coordinates, including when the first displaced sample arrives on UP.
  private accepts(event: MenuTouch) {
    const from = this.origin
    const to = event?.changedTouches?.[0]
    return (
      !from ||
      (to &&
        from.id === to.id &&
        Math.hypot(to.absoluteX - from.absoluteX, to.absoluteY - from.absoluteY) <= 10)
    )
  }

  down = (event: MenuTouch) => {
    // A fresh DOWN can follow an interrupted stream with no final event.
    this.cancel()
    if (event?.numberOfTouches > 1) return
    this.origin = event?.changedTouches?.[0]
    this.begin(this.pressEvent(event))
  }

  move = (event: MenuTouch) => {
    if (event?.numberOfTouches > 1 || !this.accepts(event)) this.cancel()
  }

  up = (event: MenuTouch) => {
    // Android reports how many contacts remain after this release.
    const fire = !event?.numberOfTouches && this.accepts(event)
    const release = this.pressEvent(event)
    this.origin = undefined
    this.end(release, fire)
  }

  cancel = () => {
    this.origin = undefined
    this.end()
  }
}

export function observeMenuPress(
  Gesture: any,
  beginPress: MenuPressObserver['begin'],
  endPress: MenuPressObserver['end']
) {
  const press = new MenuPressObserver()
  const manual = Gesture.Manual()
    .runOnJS(true)
    .manualActivation(true)
    .onTouchesDown(press.down)
    .onTouchesMove(press.move)
    .onTouchesUp(press.up)
    .onTouchesCancelled(press.cancel)
    .onFinalize(press.cancel)
  press.begin = beginPress
  press.end = endPress
  return manual
}

export function observePress(
  Gesture: any,
  beginPress: MenuPressObserver['begin'],
  endPress: MenuPressObserver['end']
) {
  return Gesture.Manual()
    .runOnJS(true)
    .manualActivation(true)
    .onTouchesDown((e: any) => beginPress(e))
    .onTouchesUp((e: any) => {
      endPress(e, true)
    })
    .onTouchesCancelled((e: any) => endPress(e))
    .onFinalize(() => endPress())
}
