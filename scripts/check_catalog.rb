# frozen_string_literal: true

# Checks _data/catalog.yml before it goes live on every Flisk site through assets/bar.js:
# the YAML parses, every item has a name, url and text, every `icon:` names a file in assets/icons, every item has a `status:` that is
# one of GEL's phases (flisk-sh/gel guards/status-declared), and an `added:` is a date.
#   ruby scripts/check_catalog.rb
require "yaml"
require "date"

# The phases GEL accepts in a repo's docs/gel.json (guards/status-declared/index.mjs, STATUSES).
STATUSES = %w[production active experimental archived].freeze

root = File.expand_path("..", __dir__)
errors = []

begin
  catalog = YAML.safe_load(File.read(File.join(root, "_data/catalog.yml")), permitted_classes: [Date])
rescue Psych::Exception => e
  abort "catalog.yml does not parse: #{e.message}"
end

sections = catalog.is_a?(Hash) ? catalog["sections"] : nil
abort "catalog.yml has no `sections` list" unless sections.is_a?(Array) && !sections.empty?

sections.each do |section|
  items = section["items"]
  errors << "section #{section["id"].inspect} has no items" unless items.is_a?(Array) && !items.empty?
  Array(items).each do |item|
    label = "#{section["id"]}/#{item.is_a?(Hash) ? item["name"] : item.inspect}"
    unless item.is_a?(Hash)
      errors << "#{label}: item is not a mapping"
      next
    end
    %w[name url text].each do |key|
      errors << "#{label}: missing #{key}" unless item[key].is_a?(String) && !item[key].strip.empty?
    end
    errors << "#{label}: url must start with https://" if item["url"].is_a?(String) && !item["url"].start_with?("https://")
    errors << "#{label}: lab must be true or false" if item.key?("lab") && ![true, false].include?(item["lab"])
    icon = item["icon"]
    if icon.nil?
      errors << "#{label}: missing icon"
    elsif !File.file?(File.join(root, "assets/icons", "#{icon}.svg"))
      errors << "#{label}: assets/icons/#{icon}.svg does not exist"
    end
    # Every item shows its phase as a label, so an item with none would read as stable.
    unless STATUSES.include?(item["status"])
      errors << "#{label}: status #{item["status"].inspect} must be one of #{STATUSES.join(", ")} (GEL's phases)"
    end
    errors << "#{label}: added must be a date like 2026-11-29" if item.key?("added") && !item["added"].is_a?(Date)
  end
end

# The sidebar of a portal draws these, and leaves out a whole list with one bad entry.
family = catalog.dig("bar", "family")
%w[portals more].each do |part|
  list = family.is_a?(Hash) ? family[part] : nil
  errors << "bar.family.#{part}: needs a non-empty list" unless list.is_a?(Array) && !list.empty?
  Array(list).each do |item|
    label = "bar.family.#{part}/#{item["name"]}"
    errors << "#{label}: needs name, about and an https url" unless item["name"].is_a?(String) && item["about"].is_a?(String) && item["url"].to_s.start_with?("https://")
    errors << "#{label}: assets/icons/#{item["icon"]}.svg does not exist" unless File.file?(File.join(root, "assets/icons", "#{item["icon"]}.svg"))
  end
end

# assets/head.js draws these on the sites themselves, so an empty name or a dead link shows at once (docs/adr/0011).
heads = catalog.dig("bar", "heads")
errors << "bar.heads: needs a list" unless heads.is_a?(Array)
Array(heads).each do |head|
  label = "bar.heads/#{head["host"]}"
  errors << "#{label}: needs a host and a name" unless head["host"].to_s.match?(/\A[a-z0-9.-]+\z/) && head["name"].is_a?(String)
  links = Array(head["links"])
  errors << "#{label}: needs 2 to 5 links" unless links.size.between?(2, 5)
  links.each { |l| errors << "#{label}: a link needs a label and an address (/path or https://)" unless l["label"].is_a?(String) && l["url"].to_s.match?(%r{\A(https://|/(?!/))}) }
end
foots = catalog.dig("bar", "foots")
errors << "bar.foots: needs a list of hosts" unless foots.is_a?(Array) && foots.all? { |h| h.to_s.match?(/\A[a-z0-9.-]+\z/) }

# The shared bar names its flagship and menu items by name, so each name must match exactly one catalog item.
names = sections.flat_map { |s| Array(s["items"]).map { |i| i.is_a?(Hash) ? i["name"] : nil } }.compact
bar = catalog["bar"]
if !bar.is_a?(Hash) || !bar["first"].is_a?(String) || !bar["menus"].is_a?(Array) || bar["menus"].empty?
  errors << "bar: needs `first` (an item name) and a non-empty `menus` list"
else
  ([bar["first"]] + bar["menus"].flat_map { |m| Array(m["items"]) }).each do |name|
    count = names.count(name)
    errors << "bar: #{name.inspect} matches #{count} catalog items, needs exactly 1" unless count == 1
  end
  # Sites in no list still show their own card (docs/adr/0003), and an address in two places would make the card a coin toss.
  urls = sections.flat_map { |s| Array(s["items"]).map { |i| i["url"].to_s.chomp("/") if i.is_a?(Hash) } }
  Array(bar["sites"]).each do |site|
    %w[name url icon text].each { |key| errors << "bar.sites: #{site["name"].inspect} is missing #{key}" if site[key].to_s.strip.empty? }
    errors << "bar.sites: assets/icons/#{site["icon"]}.svg does not exist" unless File.file?(File.join(root, "assets/icons", "#{site["icon"]}.svg"))
    errors << "bar.sites: #{site["url"]} is already a catalog item, remove it here" if urls.include?(site["url"].to_s.chomp("/"))
  end
  bar["menus"].each { |m| errors << "bar: a menu has no label" unless m["label"].is_a?(String) && !m["label"].empty? }
  # The AI chat peek card: every idea becomes a ?q= link, so each must be a one-line sentence that reads well as a question.
  [["first_title", bar["first_title"]], ["first_examples", bar["first_examples"]]].each do |key, value|
    if key == "first_title" && !(value.is_a?(String) && !value.strip.empty?)
      errors << "bar: first_title must be a one-line sentence"
    elsif key == "first_examples" && !(value.is_a?(Array) && !value.empty?)
      errors << "bar: first_examples must be a non-empty list of sentences"
    elsif key == "first_examples"
      value.each do |ex|
        errors << "bar: every first_examples entry must be a one-line sentence" unless ex.is_a?(String) && !ex.strip.empty? && !ex.match?(/[\r\n]/)
      end
    end
  end
end

if errors.empty?
  puts "catalog.yml: #{sections.sum { |s| s["items"].size }} items, all icons exist."
else
  puts errors.map { |e| "FAIL: #{e}" }
  exit 1
end
