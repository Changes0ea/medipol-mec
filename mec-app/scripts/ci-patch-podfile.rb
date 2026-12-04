#!/usr/bin/env ruby
# CI yardımcısı: Expo'nun ürettiği ios/Podfile'ı, Swift 6.2 (Xcode 26.2) katı
# eşzamanlılık denetimi yüzünden derlemeyi kırmasın diye yamalar.
#
# Expo SDK 58 / expo-modules-jsi Swift kaynakları Swift 6 dil modunda
# "sending ... risks causing data races" hatası veriyor. Pod hedeflerini
# Swift 5 dil moduna + minimal concurrency denetimine alıyoruz.
#
# Kullanım (expo prebuild sonrası, pod install öncesi):
#   ruby scripts/ci-patch-podfile.rb

path = File.expand_path("../ios/Podfile", __dir__)
abort("Podfile bulunamadı: #{path}") unless File.exist?(path)

MARKER = "CI_SWIFT_CONCURRENCY_PATCH"
src = File.read(path)
if src.include?(MARKER)
  puts "Podfile zaten yamalı, atlanıyor."
  exit 0
end

snippet = <<~RUBY

  # #{MARKER}
  # Xcode 26.2 / Swift 6.2 pod derlemelerinde katı eşzamanlılık hatalarını önler.
  installer.pods_project.targets.each do |target|
    target.build_configurations.each do |config|
      config.build_settings['SWIFT_VERSION'] = '5.0'
      config.build_settings['SWIFT_STRICT_CONCURRENCY'] = 'minimal'
    end
  end
RUBY

unless src =~ /^post_install do \|installer\|/
  abort("Podfile içinde 'post_install do |installer|' bloğu bulunamadı.")
end

patched = src.sub(/^post_install do \|installer\|.*$/) { |line| line + snippet }
File.write(path, patched)
puts "Podfile yamalandı: #{path}"
