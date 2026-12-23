import UIKit

@main
struct SystemSliderDomainTests {
  @MainActor static func main() {
    let host = SystemInputContent()
    let reference = UISlider()
    var output: Double?
    host.changed = { output = $0 as? Double }
    var failures = 0
    let cases: [(Double, Double, Double, Double?)] = [
      (0.0, 100.0, 25.0, 1.0), (1_765_000_000_000, 1_765_000_001_000, 1_765_000_000_250, 0.25),
      (25_000_000, 25_000_004, 25_000_001, 1), (-1e40, -5e39, -8.75e39, 1e38),
      (-1.5e308, 1.5e308, -7.5e307, 1e307), (0, 4e-100, 1e-100, 1e-101),
      (1_765_000_000_000, 1_765_000_001_000, 1_765_000_000_250, nil),
    ]
    for (low, high, quarter, step) in cases {
      var config: [String: Any] = ["kind": "slider", "min": low, "max": high,
                                    "value": quarter, "label": "Timeline"]
      config["step"] = step
      host.apply(config)
      let slider = host.widget as! UISlider
      precondition(slider.accessibilityLabel == "Timeline")
      precondition(slider.accessibilityTraits == reference.accessibilityTraits)
      precondition(slider.isAccessibilityElement == reference.isAccessibilityElement)
      let start = slider.minimumValue, end = slider.maximumValue
      let fraction = (slider.value - start) / (end - start)
      if !(start.isFinite && end.isFinite && start < end && abs(fraction - 0.25) < 0.001) {
        print("FAIL input", low, high, "native", start, end, "fraction", fraction); failures += 1; continue
      }
      if low == 0 && high == 100 { precondition(start == 0 && end == 100 && slider.value == 25) }
      for (position, expected) in [(Float(0), low), (0.25, quarter), (1, high)] {
        output = nil
        slider.value = start + (end - start) * position
        for target in slider.allTargets {
          for name in slider.actions(forTarget: target, forControlEvent: .valueChanged) ?? [] {
            _ = (target.base as? NSObject)?.perform(NSSelectorFromString(name), with: slider)
          }
        }
        let received = output ?? .nan
        let exactEndpoint = position == 0 || position == 1
        if !(received == expected || (!exactEndpoint && abs(received - expected) <= expected.ulp * 2)) {
          print("FAIL event", low, high, position, expected, received); failures += 1
        }
      }
      host.apply(config)
      precondition(slider.value == start + (end - start) * 0.25, "A refused edit must restore the controlled position for \(low)...\(high) got \(slider.value) expected \(start + (end-start)*0.25)")
      print("checked", low, high, "native", start, end)
    }
    print("Finite slider domain failures", failures)
    if failures > 0 { exit(EXIT_FAILURE) }
  }
}
