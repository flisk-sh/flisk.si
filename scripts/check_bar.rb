#!/usr/bin/env ruby
# Checks the free API key entry and the short menu of the shared bar. assets/bar.js is loaded by every Flisk site, so this runs on the
# built file (_site/assets/bar.js) when it exists, else on the source. It checks that:
#   - the link goes to inference.flisk.si/?section=keys with utm_source (this page's host), utm_medium=bar, utm_campaign=free-key,
#   - the entry is left out on inference.flisk.si itself,
#   - the compact bar hides the pill and shows the same entry in the menu,
#   - every translated bar has its own words for the menu.
# Usage: ruby scripts/check_bar.rb
path = File.exist?('_site/assets/bar.js') ? '_site/assets/bar.js' : 'assets/bar.js'
src = File.read(path, encoding: 'UTF-8')
errors = []
check = ->(ok, msg) { errors << msg unless ok }

check.(src.include?("https://inference.flisk.si/?section=keys&utm_source=${encodeURIComponent(here)}&utm_medium=bar&utm_campaign=free-key"),
       'the free key link must be https://inference.flisk.si/?section=keys&utm_source=${encodeURIComponent(here)}&utm_medium=bar&utm_campaign=free-key')
check.(src.match?(/here === 'inference\.flisk\.si' \? ''/), 'the free key entry must be left out on inference.flisk.si')
check.(src.include?("!('freeKey' in OPT)"), 'the key entry must be opt-in through data-free-key')
check.(src.include?('OPT.keyUrl') && src.include?('u.origin === location.origin'), 'data-key-url must only be honoured for a path on the site\'s own origin')
check.(src.scan("t('Get a free API key')").size >= 2, 'the pill and the menu item must both use the translated label')
check.(src.include?('keyItem}'), 'the menu must carry the free key item')
check.(src.include?('.plat, .key { display: none; }'), 'the pill must be hidden on a phone')
check.(src.include?('nav.tight .plat, nav.tight .key { display: none; }'), 'the pill must be hidden on the compact (.tight) bar')
check.(src.scan(/\.item\.keyitem, (?:nav\.tight )?\.item\.platitem \{ display: flex; \}/).size >= 2, 'the menu items must show on the phone bar and on the .tight bar')
# The last-resort steps of the narrow bar: without them the profile icon is clipped on a 375px product bar.
check.(src.include?("for (const step of ['tight', 'tighter', 'tightest'])"), 'fit() must try tight, tighter, then tightest')
check.(src.include?("nav.classList.remove('tight', 'tighter', 'tightest')"), 'fit() must clear all three steps before measuring')
check.(src.include?('nav.tighter .menu.acct { margin-left: 0; margin-right: 0; }'), 'the tighter bar must drop the margins between its controls')
# The menu is six jobs, one way into Platform and one link to the full list (docs/adr/0004). A label with no translation would stay English.
require 'yaml'
require 'date'
jobs = YAML.safe_load(File.read('_data/catalog.yml'), permitted_classes: [Date]).dig('bar', 'jobs').map { |j| j['label'] }
%w[nl de hi uk].each do |lang|
  words = src[/^    #{lang}: \{.*?\},$/m].to_s
  (jobs + ['All services', 'Open in Platform', 'Get a free API key']).each { |w| check.(words.include?("'#{w}': '"), "the #{lang} bar must translate #{w.inspect}") }
end
if path.start_with?('_site')
  built = src[/const JOBS = \[(.*?)\n  \];/m, 1].to_s
  check.(built.scan(/^    \["/).size == jobs.size, "the built bar must have #{jobs.size} jobs")
  %w[deploy keys visitors checks computers].each { |s| check.(built.include?(%("https://platform.flisk.si/#{s}")), "the job for #{s} must open its screen in Platform") }
end

if errors.empty?
  puts "ok: free key entry and menu in #{path}"
else
  puts errors.map { |e| "FAIL: #{e}" }
  exit 1
end
