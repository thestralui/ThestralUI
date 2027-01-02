import PencilKit
import UIKit

#if canImport(ExpoModulesCore)
import ExpoModulesCore

private struct InkPoint: Record {
  @Field var x = 0.0
  @Field var y = 0.0
}

private struct InkConfig: Record {
  @Field var revision = 0
  @Field var enabled = false
  @Field var previewOnly = false
  @Field var strokes: [[InkPoint]] = []
}

public final class ThestralInkModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ThestralInk")
    View(ThestralInkView.self) {
      Events("onComplete", "onCancel")
      Prop("configuration") { (view, config: InkConfig) in
        view.surface.configure(revision: config.revision, enabled: config.enabled,
          previewOnly: config.previewOnly, paths: config.strokes.map { stroke in
            stroke.map { CGPoint(x: $0.x, y: $0.y) }
          })
      }
    }
  }
}

final class ThestralInkView: ExpoView {
  let onComplete = EventDispatcher()
  let onCancel = EventDispatcher()
  let surface = InkSurface()

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    surface.complete = { [weak self] revision, points in
      self?.onComplete(["revision": revision, "points": points.map { ["x": $0.x, "y": $0.y] }])
    }
    surface.cancel = { [weak self] revision, reason in
      self?.onCancel(["revision": revision, "reason": reason])
    }
    addSubview(surface)
    let finger = FingerInput(target: nil, action: nil)
    finger.allowedTouchTypes = [NSNumber(value: UITouch.TouchType.direct.rawValue)]
    finger.surface = surface
    addGestureRecognizer(finger)
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    surface.frame = bounds
  }
}

// A direct touch in a scrolling form can reach the host without starting
// a PencilKit tool session. Own that stream locally and leave Pencil to the canvas.
private final class FingerInput: UIGestureRecognizer {
  weak var surface: InkSurface?
  private var active: UITouch?

  override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent) {
    if active == nil { active = touches.min { $0.timestamp < $1.timestamp } }
    for extra in touches where extra !== active { ignore(extra, for: event) }
    guard state == .possible, let active else { return }
    guard surface?.beginFinger(at: active.location(in: surface)) == true else {
      state = .failed
      return
    }
    state = .began
  }

  override func touchesMoved(_ touches: Set<UITouch>, with event: UIEvent) {
    guard let touch = active, touches.contains(touch) else { return }
    for sample in event.coalescedTouches(for: touch) ?? [touch] {
      surface?.extendFinger(to: sample.location(in: surface))
    }
    state = .changed
  }

  override func touchesEnded(_ touches: Set<UITouch>, with event: UIEvent) {
    guard let active, touches.contains(active) else { return }
    surface?.extendFinger(to: active.location(in: surface))
    surface?.endFinger()
    state = .ended
  }

  override func touchesCancelled(_ touches: Set<UITouch>, with event: UIEvent) {
    guard let active, touches.contains(active) else { return }
    state = .cancelled
  }

  override func reset() {
    active = nil
    surface?.endFinger(cancelled: true)
    super.reset()
  }
}
#endif

enum InkPaths {
  static let color = UIColor(red: 22 / 255, green: 24 / 255, blue: 28 / 255, alpha: 1)

  // Live ink and restored strokes use the same normalized canvas coordinates.
  static func penWidth(for size: CGSize) -> CGFloat {
    max(0.1, size.width * 0.006)
  }

  static func drawing(_ paths: [[CGPoint]], size: CGSize) -> PKDrawing {
    guard size.width > 0, size.height > 0 else { return PKDrawing() }
    // PencilKit's pen tip includes a two-point inset on each radius.
    // Convert the visible diameter back into a control point's tip size.
    let tip = 2 + penWidth(for: size) / 2
    return PKDrawing(strokes: paths.filter { !$0.isEmpty }.map { points in
      let samples = points.enumerated().map { index, point in
        PKStrokePoint(location: CGPoint(x: point.x * size.width, y: point.y * size.height),
          timeOffset: Double(index) / 120, size: CGSize(width: tip, height: tip),
          opacity: 1, force: 1, azimuth: 0, altitude: .pi / 2)
      }
      let path = PKStrokePath(controlPoints: samples, creationDate: Date(timeIntervalSince1970: 0))
      return PKStroke(ink: PKInk(.pen, color: color), path: path)
    })
  }

  static func points(_ stroke: PKStroke, size: CGSize) -> [CGPoint]? {
    guard size.width > 0, size.height > 0, !stroke.path.isEmpty else { return nil }
    var points: [CGPoint] = []
    for sample in stroke.path {
      let p = sample.location.applying(stroke.transform)
      guard p.x.isFinite, p.y.isFinite else { return nil }
      points.append(CGPoint(x: min(1, max(0, p.x / size.width)), y: min(1, max(0, p.y / size.height))))
    }
    return points
  }
}

final class InkSurface: UIView, PKCanvasViewDelegate {
  private enum Phase { case idle, finger, drawing, finishing, waiting }
  private var phase = Phase.idle
  private var revision: Int?
  private var enabled = false
  private var accepted: [[CGPoint]] = []
  private var timeout: Task<Void, Never>?
  private let preview = CAShapeLayer()
  private var path = CGMutablePath()
  private var samples: [CGPoint] = []
  private(set) var canvas = PKCanvasView()
  var complete: ((Int, [CGPoint]) -> Void)?
  var cancel: ((Int, String) -> Void)?

  func configure(revision next: Int, enabled: Bool, previewOnly: Bool, paths: [[CGPoint]]) {
    guard next != revision else { return }
    clearPreview()
    if phase == .drawing || phase == .finishing { retireCanvas() }
    timeout?.cancel()
    phase = .idle
    revision = next
    self.enabled = enabled
    accepted = previewOnly ? [] : paths.filter { !$0.isEmpty }
    restore()
  }

  private func retireCanvas() {
    clearPreview()
    timeout?.cancel()
    phase = .idle
    canvas.delegate = nil
    canvas.drawingGestureRecognizer.removeTarget(self, action: #selector(gestureChanged))
    canvas.removeFromSuperview()
    canvas = PKCanvasView()
  }

  private func restore() {
    if canvas.superview == nil {
      canvas.overrideUserInterfaceStyle = .light
      canvas.isOpaque = false
      canvas.backgroundColor = .clear
      canvas.isScrollEnabled = false
      canvas.bounces = false
      canvas.contentInsetAdjustmentBehavior = .never
      canvas.minimumZoomScale = 1
      canvas.maximumZoomScale = 1
      canvas.isMultipleTouchEnabled = false
      canvas.drawingPolicy = .anyInput
      canvas.drawingGestureRecognizer.addTarget(self, action: #selector(gestureChanged))
      canvas.delegate = self
      addSubview(canvas)
    }
    canvas.frame = bounds
    canvas.tool = PKInkingTool(.pen, color: InkPaths.color, width: InkPaths.penWidth(for: bounds.size))
    canvas.contentSize = bounds.size
    canvas.contentOffset = .zero
    canvas.isUserInteractionEnabled = enabled && phase == .idle
    canvas.drawingGestureRecognizer.isEnabled = canvas.isUserInteractionEnabled
    canvas.drawing = InkPaths.drawing(accepted, size: bounds.size)
  }

  override func didMoveToWindow() {
    super.didMoveToWindow()
    if window == nil { retireCanvas() }
    else if canvas.superview == nil { restore() }
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    guard canvas.frame != bounds else { return }
    if phase == .finger || phase == .drawing || phase == .finishing { reject("cancel") }
    else { restore() }
  }

  private func clearPreview() {
    samples.removeAll(keepingCapacity: true)
    path = CGMutablePath()
    preview.removeFromSuperlayer()
    preview.path = nil
  }

  func beginFinger(at point: CGPoint) -> Bool {
    guard enabled, phase == .idle, bounds.width > 0, bounds.height > 0 else { return false }
    phase = .finger
    canvas.drawingGestureRecognizer.isEnabled = false
    preview.actions = ["path": NSNull()]
    preview.strokeColor = InkPaths.color.cgColor
    preview.fillColor = nil
    preview.lineCap = .round
    preview.lineJoin = .round
    preview.lineWidth = InkPaths.penWidth(for: bounds.size)
    layer.addSublayer(preview)
    extendFinger(to: point)
    return true
  }

  func extendFinger(to point: CGPoint) {
    guard phase == .finger else { return }
    let value = CGPoint(x: min(1, max(0, point.x / bounds.width)),
                        y: min(1, max(0, point.y / bounds.height)))
    guard samples.last != value else { return }
    guard samples.count < 16384 else { reject("limit"); return }
    let clamped = CGPoint(x: value.x * bounds.width, y: value.y * bounds.height)
    if samples.isEmpty { path.move(to: clamped) }
    samples.append(value)
    path.addLine(to: clamped)
    preview.path = path
  }

  func endFinger(cancelled: Bool = false) {
    guard phase == .finger, let revision else { return }
    if cancelled { reject("cancel"); return }
    phase = .waiting
    canvas.isUserInteractionEnabled = false
    complete?(revision, samples)
  }

  func canvasViewDidBeginUsingTool(_ sender: PKCanvasView) {
    guard enabled, sender === canvas, phase == .idle else { return }
    phase = .drawing
  }

  func canvasViewDidEndUsingTool(_ sender: PKCanvasView) {
    guard sender === canvas, phase == .drawing else { return }
    if sender.drawingGestureRecognizer.state == .cancelled { reject("cancel"); return }
    phase = .finishing
    // PencilKit may deliver the path after the tool lifts, once the last
    // Pencil estimates arrive. A cancelled tool may never publish a path.
    timeout = Task { @MainActor [weak self] in
      try? await Task.sleep(nanoseconds: 500_000_000)
      if !Task.isCancelled, self?.phase == .finishing { self?.reject("capture") }
    }
    canvasViewDrawingDidChange(sender)
  }

  func canvasViewDrawingDidChange(_ sender: PKCanvasView) {
    guard sender === canvas, phase == .finishing, let revision else { return }
    let strokes = sender.drawing.strokes
    guard strokes.count > accepted.count, let stroke = strokes.last else { return }
    guard strokes.count == accepted.count + 1 else { reject("capture"); return }
    guard stroke.path.count <= 16384 else { reject("limit"); return }
    guard let points = InkPaths.points(stroke, size: bounds.size) else { reject("capture"); return }
    timeout?.cancel()
    phase = .waiting
    canvas.isUserInteractionEnabled = false
    complete?(revision, points)
  }

  @objc private func gestureChanged(_ gesture: UIGestureRecognizer) {
    guard gesture === canvas.drawingGestureRecognizer, phase == .drawing || phase == .finishing else { return }
    if gesture.state == .cancelled || gesture.state == .failed { reject("cancel") }
  }

  private func reject(_ reason: String) {
    guard let revision else { return }
    // A superseded delegate can still deliver a late drawing. Keep it out
    // of the next capture, even when the accepted stroke count is unchanged.
    retireCanvas()
    phase = .waiting
    restore()
    cancel?(revision, reason)
  }
}
