import MapKit

private final class SizedMap: MKMapView {
  var category: UIContentSizeCategory = .large
  override var traitCollection: UITraitCollection {
    UITraitCollection(preferredContentSizeCategory: category)
  }
}

@main
struct PlaceMapAnnotationsTests {
  @MainActor static func main() {
    let places = PlaceMapAnnotations()
    var selections: [String] = []
    places.onSelect = { selections.append($0) }
    func entry(_ title: String) -> [String: Any] {
      ["id": "a", "title": title, "latitude": 45.5, "longitude": -73.5]
    }
    places.updatePlaces([entry("First name")])
    let map = places.map
    let pin = map.annotations.compactMap { $0 as? PlacePin }.first!
    let marker = places.mapView(map, viewFor: pin)!
    var failures: [String] = []
    func check(_ condition: Bool, _ message: String) {
      if !condition { failures.append(message) }
    }
    check(marker.accessibilityIdentifier == "map-pin-a", "Missing marker identifier")
    check(marker.accessibilityTraits.contains(.button), "Marker is missing its button trait")
    check(marker.accessibilityActivate() && selections == ["a"], "VoiceOver did not open the current pin once")
    places.updatePlaces([entry("اسم المكان الجديد")])
    check(marker.accessibilityLabel == "اسم المكان الجديد", "Mounted marker still announces its former name")
    places.updatePlaces([])
    let count = selections.count
    check(!marker.accessibilityActivate(), "A removed marker accepted activation")
    places.mapView(map, didSelect: marker)
    check(selections.count == count, "A delayed selection reopened a removed place")
    places.updatePlaces([entry("Replacement")])
    check(!marker.accessibilityActivate(), "An obsolete marker opened the replacement with the same id")
    let replacement = map.annotations.compactMap { $0 as? PlacePin }.first!
    let freshMarker = places.mapView(map, viewFor: replacement)!
    check(freshMarker.accessibilityActivate() && selections.count == count + 1,
          "The replacement marker did not activate")
    var second = entry("Second")
    second["id"] = "b"
    places.updatePlaces([entry("Replacement"), second])
    let members = map.annotations.compactMap { $0 as? PlacePin }
    let group = MKClusterAnnotation(memberAnnotations: members)
    let display = SizedMap(frame: CGRect(x: 0, y: 0, width: 402, height: 320))
    check(places.mapView(display, viewFor: group) == nil, "Standard type must use MapKit's cluster")
    display.category = .accessibilityMedium
    guard let medium = places.mapView(display, viewFor: group) else {
      print("Missing medium accessibility cluster"); exit(EXIT_FAILURE)
    }
    display.category = .accessibilityExtraExtraExtraLarge
    guard let largest = places.mapView(display, viewFor: group) else {
      print("Missing largest accessibility cluster"); exit(EXIT_FAILURE)
    }
    print("Cluster bounds and preferred font", medium.bounds.size, largest.bounds.size,
          UIFont.preferredFont(forTextStyle: .headline, compatibleWith: display.traitCollection).pointSize)
    for marker in [medium, largest] {
      check(marker is MKMarkerAnnotationView && (marker as? MKMarkerAnnotationView)?.glyphText == "2",
            "MapKit must draw both cluster balloons, including the localized count")
    }
    check(largest.accessibilityTraits.contains(.button) && largest.accessibilityValue ==
          NumberFormatter.localizedString(from: 2, number: .decimal), "The cluster must speak its count")
    check(largest.accessibilityLabel == "Replacement, Second" && group.title == largest.accessibilityLabel,
          "The annotation and its view need a usable name before the formatter arrives")
    places.updateClusterLabels(["2": "تكبير مكانين"])
    check(largest.accessibilityLabel == "تكبير مكانين" && group.title == "تكبير مكانين",
          "The native geographic feature and its view must both receive the supplied localized name")
    check(largest.accessibilityIdentifier == "map-cluster-a", "Reuse must retain a deterministic cluster identity")
    check(largest.accessibilityActivate(), "The accessibility action must expand current members")
    places.refreshClusters()
    check(Set(map.annotations.compactMap { ($0 as? PlacePin)?.id }) == Set(["a", "b"]),
          "A size change must preserve pins")
    places.updatePlaces([])
    check(!largest.accessibilityActivate(), "An obsolete cluster must decline activation")
    for failure in failures { print(failure) }
    print("Map marker activation, replacement, scalable cluster counts and stale groups:", failures.count, "failures")
    if !failures.isEmpty { exit(EXIT_FAILURE) }
  }
}
