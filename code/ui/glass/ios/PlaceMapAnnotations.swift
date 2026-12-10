import MapKit

final class PlaceMapAnnotations: NSObject, MKMapViewDelegate {
  let map = MKMapView(frame: .zero)
  var onSelect: ((String) -> Void)?
  var onClusterCounts: (([Int]) -> Void)?
  private var pins: [String: PlacePin] = [:]
  private var requestedCounts = Set<Int>()
  private var countsScheduled = false
  private var clusterLabels: [String: String] = [:]
  private let clusters = NSHashTable<PlaceClusterView>.weakObjects()

  override init() {
    super.init()
    map.delegate = self
  }

  func updatePlaces(_ places: [[String: Any]]) {
    var current = Set<String>()
    for place in places {
      guard let id = place["id"] as? String, let title = place["title"] as? String,
            let lat = place["latitude"] as? Double, let lon = place["longitude"] as? Double else { continue }
      let coordinate = CLLocationCoordinate2D(latitude: lat, longitude: lon)
      guard CLLocationCoordinate2DIsValid(coordinate), current.insert(id).inserted else { continue }
      if let pin = pins[id] {
        if pin.title != title { pin.title = title }
        if pin.coordinate.latitude != lat || pin.coordinate.longitude != lon { pin.coordinate = coordinate }
      } else {
        let pin = PlacePin(id: id, title: title, coordinate: coordinate)
        pins[id] = pin
        map.addAnnotation(pin)
      }
    }
    for key in Set(pins.keys).subtracting(current) {
      if let pin = pins.removeValue(forKey: key) { map.removeAnnotation(pin) }
    }
  }

  func mapView(_ mapView: MKMapView, viewFor annotation: MKAnnotation) -> MKAnnotationView? {
    if let cluster = annotation as? MKClusterAnnotation,
       mapView.traitCollection.preferredContentSizeCategory.isAccessibilityCategory {
      let view = mapView.dequeueReusableAnnotationView(withIdentifier: "accessible-cluster") as? PlaceClusterView
        ?? PlaceClusterView(annotation: cluster, reuseIdentifier: "accessible-cluster")
      let count = cluster.memberAnnotations.count
      view.configure(cluster, traits: mapView.traitCollection, label: clusterLabels[String(count)])
      clusters.add(view)
      if requestedCounts.insert(count).inserted && !countsScheduled {
        countsScheduled = true
        DispatchQueue.main.async { [weak self] in
          guard let self else { return }
          countsScheduled = false
          onClusterCounts?(requestedCounts.sorted())
        }
      }
      view.expand = { [weak self] group in self?.expand(group) ?? false }
      return view
    }
    guard let pin = annotation as? PlacePin else { return nil }
    let view = mapView.dequeueReusableAnnotationView(withIdentifier: "place") as? PlaceMarkerView
      ?? PlaceMarkerView(annotation: pin, reuseIdentifier: "place")
    view.annotation = pin
    view.clusteringIdentifier = "places"
    view.openPlace = { [weak self] pin in self?.select(pin) ?? false }
    view.accessibilityIdentifier = "map-pin-" + pin.id
    view.accessibilityTraits.insert(.button)
    return view
  }

  func mapView(_ mapView: MKMapView, didSelect view: MKAnnotationView) {
    if let group = view.annotation as? MKClusterAnnotation {
      _ = expand(group)
      return
    }
    guard let pin = view.annotation as? PlacePin else { return }
    _ = select(pin)
  }

  func refreshClusters() {
    let existing = Array(pins.values)
    map.removeAnnotations(existing)
    map.addAnnotations(existing)
  }

  func updateClusterLabels(_ labels: [String: String]) {
    clusterLabels = labels
    for view in clusters.allObjects {
      guard let group = view.annotation as? MKClusterAnnotation else { continue }
      view.name(group, label: labels[String(group.memberAnnotations.count)])
    }
  }

  private func expand(_ group: MKClusterAnnotation) -> Bool {
    let members = group.memberAnnotations.compactMap { $0 as? PlacePin }.filter { pins[$0.id] === $0 }
    guard !members.isEmpty else { return false }
    map.deselectAnnotation(group, animated: false)
    map.showAnnotations(members, animated: !UIAccessibility.isReduceMotionEnabled)
    return true
  }

  private func select(_ pin: PlacePin) -> Bool {
    guard pins[pin.id] === pin, let onSelect else { return false }
    onSelect(pin.id)
    map.deselectAnnotation(pin, animated: false)
    return true
  }
}

private final class PlaceClusterView: MKAnnotationView {
  private let count = UILabel()
  var expand: ((MKClusterAnnotation) -> Bool)?

  override init(annotation: MKAnnotation?, reuseIdentifier: String?) {
    super.init(annotation: annotation, reuseIdentifier: reuseIdentifier)
    isAccessibilityElement = true
    accessibilityTraits = .button
    collisionMode = .circle
    displayPriority = .defaultHigh
    backgroundColor = .systemRed
    count.isAccessibilityElement = false
    count.textAlignment = .center
    count.textColor = .black
    count.adjustsFontForContentSizeCategory = true
    addSubview(count)
  }

  required init?(coder: NSCoder) { fatalError("init(coder:) is unavailable") }

  func configure(_ group: MKClusterAnnotation, traits: UITraitCollection, label: String?) {
    annotation = group
    let value = NumberFormatter.localizedString(from: NSNumber(value: group.memberAnnotations.count), number: .decimal)
    count.text = value
    let font = UIFont.preferredFont(forTextStyle: .headline, compatibleWith: traits)
    count.font = font
    let width = (value as NSString).size(withAttributes: [.font: font]).width
    let margin = PlatformLayout.accessoryGap
    let height = max(PlatformLayout.minimumHitTarget, ceil(font.lineHeight) + margin)
    bounds.size = CGSize(width: max(height, ceil(width) + margin + margin), height: height)
    count.frame = bounds
    layer.cornerRadius = height / 2
    name(group, label: label)
    accessibilityValue = value
    accessibilityIdentifier = "map-cluster-" + (group.memberAnnotations.compactMap { ($0 as? PlacePin)?.id }.min() ?? value)
  }

  func name(_ group: MKClusterAnnotation, label: String?) {
    let members = group.memberAnnotations.compactMap { ($0 as? PlacePin)?.title }.sorted()
    let title = label.flatMap { $0.isEmpty ? nil : $0 } ?? members.prefix(2).joined(separator: ", ")
    // MapKit can present either the annotation's geographic feature or its view to the reader.
    if group.title != title { group.title = title }
    accessibilityLabel = title
  }

  override func accessibilityActivate() -> Bool {
    guard let group = annotation as? MKClusterAnnotation else { return false }
    return expand?(group) ?? false
  }
}

final class PlacePin: MKPointAnnotation {
  let id: String
  init(id: String, title: String, coordinate: CLLocationCoordinate2D) {
    self.id = id
    super.init()
    self.title = title
    self.coordinate = coordinate
  }
}

private final class PlaceMarkerView: MKMarkerAnnotationView {
  var openPlace: ((PlacePin) -> Bool)?

  override var accessibilityLabel: String? {
    get { (annotation as? PlacePin)?.title ?? super.accessibilityLabel }
    set { super.accessibilityLabel = newValue }
  }

  override func accessibilityActivate() -> Bool {
    guard let pin = annotation as? PlacePin else { return false }
    return openPlace?(pin) ?? false
  }
}
