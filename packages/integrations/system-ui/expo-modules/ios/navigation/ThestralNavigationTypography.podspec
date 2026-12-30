require 'json'

package = JSON.parse(File.read(File.join(__dir__, '../..', 'package.json')))

Pod::Spec.new do |s|
  s.name = 'ThestralNavigationTypography'
  s.version = package['version']
  s.summary = 'Native navigation typography for ThestralUI'
  s.homepage = 'https://github.com/roopism/thestralUI'
  s.author = 'ThestralUI'
  s.license = { :type => package['license'], :file => '../../LICENSE' }
  s.source = { :git => 'https://github.com/roopism/thestralUI.git' }
  s.platform = :ios, '16.4'
  s.static_framework = true
  s.source_files = '*.swift'
  s.dependency 'ExpoModulesCore'
  s.dependency 'React-Core'
end
