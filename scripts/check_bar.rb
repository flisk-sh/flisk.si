#!/usr/bin/env ruby
# Checks the free API key entry of the shared bar. assets/bar.js is loaded by every Flisk site, so this runs on the
# built file (_site/assets/bar.js) when it exists, else on the source. It checks that:
#   - the link goes to inference.flisk.si/?section=keys with utm_source (this page's host), utm_medium=bar, utm_campaign=free-key,
#   - the entry is left out on inference.flisk.si itself,
#   - the compact bar hides the pill and shows the same entry in the Products menu,
#   - the Dutch and German bars have the label.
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
check.(src.scan("t('Get a free API key')").size >= 2, 'the key link and the Products menu item must both use the translated label')
check.(src.include?('keyItem}'), 'the Products menu must carry the free key item')
check.(src.match?(/@media \(max-width: 760px\) \{[^@]*?\.key \{ display: none; \}/m), 'the key link must be hidden on a phone')
check.(src.include?('nav.tight .key { display: none; }') || src.include?('nav.tight .key {'), 'the key link must be hidden on the compact (.tight) bar')
check.(src.scan(/\.item\.keyitem \{ display: flex; \}/).size >= 2, 'the Products menu item must show on the phone bar and on the .tight bar')
# The last-resort steps of the narrow bar: without them the profile icon is clipped on a 375px product bar.
check.(src.include?("for (const step of ['tight', 'tighter', 'tightest'])"), 'fit() must try tight, tighter, then tightest')
check.(src.include?("nav.classList.remove('tight', 'tighter', 'tightest')"), 'fit() must clear all three steps before measuring')
check.(src.include?('nav.tighter .menu.acct { margin-left: 0; margin-right: 0; }'), 'the tighter bar must drop the margins between its controls')
check.(src.include?('nav.tightest .first { display: none; }'), 'the tightest bar must drop the first-product link')
%w[nl de hi].each do |lang|
  check.(src.match?(/^\s*#{lang}: \{.*?'Get a free API key': '[^']+'/m), "the #{lang} bar words must translate 'Get a free API key'")
end
# The AI chat peek card: each idea is a link that opens chat with the question typed (?q=), built with the URL API and
# wrapped in the same tracking and look carry as every other bar link. Plain text lines silently drop the feature.
check.(src.include?("u.searchParams.set('q', text)"), 'peek ideas must set q with the URL API, never by string concatenation')
check.(src.include?('carry(tracked(peekAsk('), 'peek idea links must go through carry(tracked(...))')
check.(src.include?('!isHere(firstUrl) ? `<div class="peek"'), 'the peek card must be left out on the flagship itself')
check.(!src.include?('`<li>${esc(t(x))}</li>`'), 'peek ideas must be links, not inert list items')
check.(src.include?('.peek li a { display: flex;'), 'the peek link must own the pill styling so the whole row is clickable')

if errors.empty?
  puts "ok: free key entry in #{path}"
else
  puts errors.map { |e| "FAIL: #{e}" }
  exit 1
end
