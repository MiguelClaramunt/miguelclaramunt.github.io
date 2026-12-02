---
regenerate: true
layout: page
permalink: /publications-talks/
title: publications & talks
nav: true
nav_order: 2
# round 3 (R3-4): 800 was "too narrow ... weird on fullscreen" — 1000px reading column
measure: 1000
# the floating right toc sidebar (a 2-link anchor list) ate 3/12 of the column
# and left the bibliography at ~624px; the sections are already labelled, so
# the page reads better as one clean 1000px column.
toc: false
hide_title: true
---

<!-- DURE (round 5, S1): the page title leads, the filter follows — the search
     bar rendered ABOVE the h1 (search-first, title-second) and read wrong. -->
<h1 class="section-title page-heading">Publications &amp; Talks</h1>

{% include bib_search.liquid %}

{% comment %} Capture both bibliographies first so we can decide whether to show a spacer between sections {% endcomment %}

{% capture papers_bib %}{% bibliography -f papers %}{% endcapture %}
{% assign papers_bib_str = papers_bib | strip %}

{% capture talks_bib %}{% bibliography -f talks %}{% endcapture %}
{% assign talks_bib_str = talks_bib | strip %}

{% if papers_bib_str != "" %}

<section class="bib-section" data-section="publications">
  <h2 class="section-title">publications</h2>

  <div class="publications">
    <div class="bib-entries">
      {{ papers_bib }}
    </div>
  </div>
</section>
{% endif %}

{% comment %} show spacer only if both sections have server-rendered content {% endcomment %}
{% if papers_bib_str != "" and talks_bib_str != "" %}

  <div class="bib-spacer" aria-hidden="true"></div>
{% endif %}

{% if talks_bib_str != "" %}

<section class="bib-section" data-section="talks">
  <h2 class="section-title">talks</h2>

  <div class="publications">
    <div class="bib-entries">
      {{ talks_bib }}
    </div>
  </div>
</section>
{% endif %}
