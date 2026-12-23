<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="1.0"
  xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
  xmlns:s="http://www.sitemaps.org/schemas/sitemap/0.9"
  xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <xsl:output method="html" encoding="UTF-8" indent="yes"/>
  <xsl:template match="/">
    <html lang="en">
      <head>
        <meta charset="utf-8"/>
        <meta name="robots" content="noindex"/>
        <title>Sitemap · flisk.si</title>
        <link rel="stylesheet" href="/assets/fonts/flisk-sans.css?v=2"/>
        <style>
          body { font: 400 14px/1.5 "Flisk Sans", system-ui, sans-serif; margin: 2rem; color: #222; }
          h1 { font-size: 1.25rem; font-weight: 450; letter-spacing: -0.016em; }
          table { border-collapse: collapse; width: 100%; }
          th, td { text-align: left; padding: .35rem .6rem; border-bottom: 1px solid #ddd; vertical-align: top; }
          th { background: #f5f5f5; }
          td.alt { color: #666; font-size: 12px; }
          a { color: #2F7D4A; }
        </style>
      </head>
      <body>
        <h1>Sitemap for flisk.si (<xsl:value-of select="count(s:urlset/s:url)"/> URLs)</h1>
        <p>This file is read by search engines. Each row is one page.</p>
        <table>
          <tr><th>Page</th><th>Last change</th><th>Language versions</th></tr>
          <xsl:for-each select="s:urlset/s:url">
            <tr>
              <td><a href="{s:loc}"><xsl:value-of select="s:loc"/></a></td>
              <td><xsl:value-of select="s:lastmod"/></td>
              <td class="alt">
                <xsl:for-each select="xhtml:link">
                  <xsl:value-of select="@hreflang"/><xsl:text> </xsl:text>
                </xsl:for-each>
              </td>
            </tr>
          </xsl:for-each>
        </table>
      </body>
    </html>
  </xsl:template>
</xsl:stylesheet>
