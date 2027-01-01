import PencilKit
import UIKit
import XCTest
#if canImport(ThestralGlass)
@testable import ThestralGlass
#endif

final class ThestralInkTests: XCTestCase {
  private let path = [CGPoint(x: 0.125, y: 0.25), CGPoint(x: 0.5, y: 0.75)]

  @MainActor func testDirectTouchPublishesOnceAndCancelsOnReplacement() {
    let surface = InkSurface(frame: CGRect(x: 0, y: 0, width: 320, height: 160))
    var received: [[CGPoint]] = []
    surface.complete = { _, points in received.append(points) }
    surface.configure(revision: 1, enabled: true, previewOnly: true, paths: [])
    XCTAssertTrue(surface.beginFinger(at: CGPoint(x: 40, y: 40)))
    XCTAssertFalse(surface.canvas.drawingGestureRecognizer.isEnabled)
    surface.extendFinger(to: CGPoint(x: 160, y: 120))
    surface.canvasViewDidBeginUsingTool(surface.canvas)
    surface.endFinger()
    surface.endFinger()
    XCTAssertEqual(received, [path])
    surface.configure(revision: 2, enabled: true, previewOnly: false, paths: [path])
    XCTAssertTrue(surface.canvas.drawingGestureRecognizer.isEnabled)
    XCTAssertTrue(surface.beginFinger(at: .zero))
    surface.configure(revision: 3, enabled: false, previewOnly: false, paths: [path])
    surface.endFinger()
    XCTAssertFalse(surface.beginFinger(at: .zero))
    XCTAssertEqual(received, [path])
  }

  @MainActor func testDirectTouchStaysOnPaperWhenItLeavesAndReturns() {
    let surface = InkSurface(frame: CGRect(x: 0, y: 0, width: 320, height: 160))
    var points: [CGPoint] = []
    surface.complete = { _, samples in points = samples }
    surface.configure(revision: 1, enabled: true, previewOnly: false, paths: [])
    XCTAssertTrue(surface.beginFinger(at: .zero))
    surface.extendFinger(to: CGPoint(x: 480, y: -10))
    surface.extendFinger(to: CGPoint(x: 510, y: -15))
    surface.extendFinger(to: CGPoint(x: 160, y: 80))
    surface.endFinger()
    XCTAssertEqual(points, [.zero, CGPoint(x: 1, y: 0), CGPoint(x: 0.5, y: 0.5)])
  }

  @MainActor func testTransformedPathRoundTripsAtTwoSizesAndClipsToPaper() throws {
    for size in [CGSize(width: 320, height: 160), CGSize(width: 480, height: 240)] {
      var stroke = try XCTUnwrap(InkPaths.drawing([path], size: size).strokes.first)
      XCTAssertEqual(InkPaths.points(stroke, size: size), path)
      stroke.transform = CGAffineTransform(translationX: size.width / 4, y: size.height / 2)
      XCTAssertEqual(InkPaths.points(stroke, size: size),
        [CGPoint(x: 0.375, y: 0.75), CGPoint(x: 0.75, y: 1)])
      XCTAssertNil(InkPaths.points(stroke, size: .zero))
    }
  }

  @MainActor func testOnlyAnEndedStrokeCanCompleteAndRejectionRestoresTheOwner() {
    let surface = InkSurface(frame: CGRect(x: 0, y: 0, width: 320, height: 160))
    var received: [[CGPoint]] = []
    surface.complete = { revision, points in
      XCTAssertEqual(revision, 7)
      received.append(points)
    }
    surface.configure(revision: 7, enabled: true, previewOnly: false, paths: [path])
    let canvas = surface.canvas
    XCTAssertFalse(canvas.isScrollEnabled)
    XCTAssertEqual(canvas.drawingPolicy, .anyInput)
    surface.canvasViewDrawingDidChange(canvas)
    surface.canvasViewDidBeginUsingTool(canvas)
    surface.canvasViewDidEndUsingTool(canvas)
    XCTAssertTrue(received.isEmpty)
    canvas.drawing = InkPaths.drawing([path, path], size: surface.bounds.size)
    surface.canvasViewDrawingDidChange(canvas)
    surface.canvasViewDrawingDidChange(canvas)
    XCTAssertEqual(received, [path])
    XCTAssertFalse(canvas.isUserInteractionEnabled)
    surface.configure(revision: 8, enabled: true, previewOnly: false, paths: [path])
    XCTAssertEqual(surface.canvas.drawing.strokes.count, 1)
    XCTAssertTrue(surface.canvas.isUserInteractionEnabled)
    surface.canvasViewDrawingDidChange(surface.canvas)
    XCTAssertEqual(received.count, 1)
  }

  @MainActor func testLateDrawingCannotCompleteAReplacementAndPreviewHasNoSavedInk() {
    let surface = InkSurface(frame: CGRect(x: 0, y: 0, width: 320, height: 160))
    var revisions: [Int] = []
    surface.complete = { revision, _ in revisions.append(revision) }
    surface.configure(revision: 1, enabled: true, previewOnly: true, paths: [])
    let old = surface.canvas
    surface.canvasViewDidBeginUsingTool(old)
    surface.canvasViewDidEndUsingTool(old)
    surface.configure(revision: 2, enabled: true, previewOnly: true, paths: [path])
    let current = surface.canvas
    XCTAssertFalse(old === current)
    XCTAssertTrue(current.drawing.strokes.isEmpty)
    surface.canvasViewDidBeginUsingTool(current)
    surface.canvasViewDidEndUsingTool(current)
    old.drawing = InkPaths.drawing([path], size: surface.bounds.size)
    surface.canvasViewDrawingDidChange(old)
    XCTAssertTrue(revisions.isEmpty)
    current.drawing = InkPaths.drawing([path], size: surface.bounds.size)
    surface.canvasViewDrawingDidChange(current)
    XCTAssertEqual(revisions, [2])
    surface.configure(revision: 3, enabled: false, previewOnly: true, paths: [])
    XCTAssertTrue(surface.canvas.drawing.strokes.isEmpty)
    XCTAssertFalse(surface.canvas.isUserInteractionEnabled)
  }

  @MainActor func testRotationCancelsAnUnfinishedStrokeAndRedrawsAcceptedPoints() throws {
    let surface = InkSurface(frame: CGRect(x: 0, y: 0, width: 320, height: 160))
    var reasons: [String] = []
    surface.cancel = { revision, reason in
      XCTAssertEqual(revision, 4)
      reasons.append(reason)
    }
    surface.configure(revision: 4, enabled: true, previewOnly: false, paths: [path])
    surface.canvasViewDidBeginUsingTool(surface.canvas)
    surface.frame.size = CGSize(width: 480, height: 240)
    surface.setNeedsLayout()
    surface.layoutIfNeeded()
    XCTAssertEqual(reasons, ["cancel"])
    let stroke = try XCTUnwrap(surface.canvas.drawing.strokes.first)
    XCTAssertEqual(InkPaths.points(stroke, size: surface.bounds.size), path)
  }
}
