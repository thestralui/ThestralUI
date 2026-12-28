Pod::Spec.new do |s|
  s.name = 'VisualFixtures'
  s.version = '1.0.0'
  s.summary = 'UIKit content for native visual tests'
  s.homepage = 'https://github.com/roopism/thestralUI'
  s.author = 'ThestralUI'
  s.license = 'MIT'
  s.source = { :git => 'https://github.com/roopism/thestralUI.git' }
  s.platform = :ios, '17.0'
  s.static_framework = true
  s.source_files = '*.swift'
  s.dependency 'ExpoModulesCore'
end
