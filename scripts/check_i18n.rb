# frozen_string_literal: true

# Checks the Dutch, German, Ukrainian and Hindi strings in _data/i18n and, with --built, the pages Jekyll made from them.
#   ruby scripts/check_i18n.rb            data files only
#   ruby scripts/check_i18n.rb --built    also the built _site (run after `bundle exec jekyll build`)
# An item with no translation is allowed (the page falls back to English) and is only counted; a translation for a url that is
# no longer in catalog.yml, a missing section, or a missing interface string fails.
require "yaml"
require "date"

root = File.expand_path("..", __dir__)
LANGS = %w[nl de uk hi].freeze
UI_KEYS = %w[skip home_label nav_label nav_cli nav_docs hero_before hero_after hero_title hero_title_end hero_sub home_title home_desc skip_ask ask_label ask_ai ask_search tries_label apps_title doors_label door_business door_business_text door_business_go door_developers door_developers_text door_developers_go see_all filter_label filter_placeholder found sections_label empty foot_text foot_edit language].freeze
errors = []

catalog = YAML.safe_load(File.read(File.join(root, "_data/catalog.yml")), permitted_classes: [Date]) # `added:` is a date
sections = catalog["sections"]
urls = sections.flat_map { |s| s["items"].map { |i| i["url"] } }

LANGS.each do |lang|
  t = YAML.safe_load(File.read(File.join(root, "_data/i18n/#{lang}.yml")))
  errors << "#{lang}: code must be #{lang}" unless t["code"] == lang
  %w[name title description og_alt].each { |k| errors << "#{lang}: missing #{k}" unless t[k].is_a?(String) && !t[k].strip.empty? }
  UI_KEYS.each { |k| errors << "#{lang}: ui.#{k} missing" unless t.dig("ui", k).is_a?(String) && !t["ui"][k].strip.empty? }
  %w[filter_label empty].each { |k| errors << "#{lang}: ui.#{k} needs %d" unless t.dig("ui", k).to_s.include?("%d") }
  errors << "#{lang}: ui.examples needs three sentences" unless t.dig("ui", "examples").is_a?(Array) && t["ui"]["examples"].size == 3
  %w[Search Maps Translate Library Videos Games Studio Chat].each { |a| errors << "#{lang}: ui.apps.#{a} missing" if t.dig("ui", "apps", a).to_s.strip.empty? }
  sections.each do |s|
    st = t.dig("sections", s["id"])
    errors << "#{lang}: section #{s["id"]} needs title and text" unless st.is_a?(Hash) && st["title"].to_s.strip != "" && st["text"].to_s.strip != ""
    # An unquoted comma in a title cuts it there and makes a key of the rest.
    errors << "#{lang}: section #{s["id"]} has more than title and text, quote its texts" if st.is_a?(Hash) && (st.keys - %w[title text]).any?
  end
  (t["sections"] || {}).each_key { |id| errors << "#{lang}: section #{id.inspect} is not in catalog.yml" unless sections.any? { |s| s["id"] == id } }
  items = t["items"] || {}
  items.each do |url, text|
    errors << "#{lang}: translation for #{url} but catalog.yml has no such url" unless urls.include?(url)
    errors << "#{lang}: empty text for #{url}" unless text.is_a?(String) && !text.strip.empty?
  end
  missing = urls - items.keys
  puts "#{lang}: #{items.size}/#{urls.size} item texts translated#{missing.empty? ? "" : " (#{missing.size} fall back to English)"}"
end

if ARGV.include?("--built")
  site = File.join(root, "_site")
  ["", "everything/"].product(["en", *LANGS]).each do |page, lang|
    path = "#{"#{lang}/" unless lang == "en"}#{page}index.html"
    file = File.join(site, path)
    unless File.file?(file)
      errors << "built: #{path} is missing"
      next
    end
    html = File.read(file)
    errors << "built #{path}: <html lang=\"#{lang}\"> missing" unless html.include?("<html lang=\"#{lang}\">")
    locale = { "uk" => "uk_UA", "hi" => "hi_IN" }[lang]
    errors << "built #{path}: og:locale should be #{locale}" if locale && !html.include?("property=\"og:locale\" content=\"#{locale}\"")
    errors << "built #{path}: no redirect by browser language allowed" if html.include?("navigator.language")
    %w[en nl de uk hi x-default].each { |h| errors << "built #{path}: hreflang #{h} missing" unless html.include?("hreflang=\"#{h}\"") }
    canon = "https://flisk.si/#{path.delete_suffix("index.html")}"
    errors << "built #{path}: canonical should be #{canon}" unless html.include?("rel=\"canonical\" href=\"#{canon}\"")
    errors << "built #{path}: language switcher missing" unless html.scan('data-lang="').size == 10
    errors << "built #{path}: header language picker missing" unless html.include?('<details class="lang-pill">')
    errors << "built #{path}: unrendered Liquid or %d left over" if html.include?("{{") || html.include?("%d")
  end
  map = File.read(File.join(site, "sitemap.xml"))
  %w[https://flisk.si/ https://flisk.si/nl/ https://flisk.si/de/ https://flisk.si/uk/ https://flisk.si/hi/ https://flisk.si/everything/ https://flisk.si/nl/everything/ https://flisk.si/de/everything/ https://flisk.si/uk/everything/ https://flisk.si/hi/everything/].each { |u| errors << "built sitemap.xml: #{u} missing" unless map.include?("<loc>#{u}</loc>") }
  locs = map.scan(%r{<loc>([^<]*)</loc>}).flatten
  # The sitemap lists every live Flisk site: the pages of this one, the front page of each other one, then their other pages. GEL
  # writes the part of the other sites (GEL ADR 0066). Google takes other hosts here because Search Console holds flisk.si and flisk.sh.
  own = locs.select { |u| u.start_with?("https://flisk.si/") }
  others = (locs - own).group_by { |u| u[%r{\Ahttps://((?:[a-z0-9-]+\.)?flisk\.sh|[a-z0-9-]+\.flisk\.si)/}, 1] }
  (others.delete(nil) || []).first(3).each { |u| errors << "built sitemap.xml: #{u} is not a Flisk site" }
  others.each { |host, us| errors << "built sitemap.xml: the front page of #{host} is missing" unless us.include?("https://#{host}/") }
  errors << "built sitemap.xml: only #{others.size} other sites, it should list every live one" if others.size < 40
  errors << "built sitemap.xml: #{locs.size} addresses, a sitemap may hold 50,000" if locs.size > 50_000
  own.grep(/\.(md|txt|xml|json|sh)\z/).each { |u| errors << "built sitemap.xml: #{u} is a file, not a page" }
  locs.tally.each { |u, n| errors << "built sitemap.xml: #{u} is listed #{n} times" if n > 1 }
  own.each { |u| rel = u.delete_prefix("https://flisk.si/"); errors << "built sitemap.xml: #{u} is not a page of this site" unless File.file?(File.join(site, rel, "index.html")) }
  Dir.glob("**/index.html", base: site).each do |f|
    html = File.read(File.join(site, f))
    next if html.match?(/<meta[^>]+robots[^>]+noindex/i) || html.match?(/http-equiv="refresh"/i)
    u = "https://flisk.si/#{f.delete_suffix("index.html")}"
    errors << "built sitemap.xml: #{u} is missing" unless locs.include?(u)
  end
  # Chrome shows the XML tree only for a file with no stylesheet and no XHTML element in it, else one run-on line. The language
  # links are in the <head> of each page (checked above), which says the same to a search engine.
  errors << "built sitemap.xml: keep it plain XML, with no stylesheet and no xhtml:link" if map.match?(/xml-stylesheet|xhtml/)
  errors << "built sitemap.xml: must start with <?xml" unless map.start_with?("<?xml ")
  errors << "built sitemap.xml: lastmod must not be the build time" if map.include?("<lastmod>")
  robots = File.read(File.join(site, "robots.txt"))
  maps = robots.scan(/^Sitemap: (\S+)$/).flatten
  errors << "built robots.txt: one Sitemap line per product expected, found #{maps.size}" if maps.size < 20 || maps.uniq.size != maps.size
  errors << "built robots.txt: a Sitemap line is malformed" unless maps.all? { |u| u.match?(%r{\Ahttps://[a-z0-9.-]+/sitemap\.xml\z}) }
  errors << "built robots.txt: /hi/ must not be disallowed" if robots.match?(%r{^Disallow:\s*/(hi/?)?\s*$})
end

if errors.empty?
  puts "i18n: ok"
else
  puts errors.map { |e| "FAIL: #{e}" }
  exit 1
end
