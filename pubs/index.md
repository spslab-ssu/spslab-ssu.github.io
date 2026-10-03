---
title: Publications
description: Journal articles, conference papers, and works in progress from the SPS Lab.
nav:
  order: 3
  tooltip: 논문
---

{%- comment -%}
이 페이지의 내용은 \_data/publications.yaml 에서 자동으로 만들어집니다.
논문을 추가/수정/삭제하려면 \_data/publications.yaml 만 고치면 되고,
상단의 개수(숫자)도 자동으로 다시 계산됩니다. 이 파일은 보통 건드릴 필요가 없습니다.
{%- endcomment -%}

<h1><i class="fas fa-book-open section-icon"></i> Publications</h1>

<nav class="jump-nav">
  <a class="jump" href="#wip">Works in Progress <span class="jump_count">{{ site.data.publications.wip | size }}</span></a>
  <a class="jump" href="#intl">International <span class="jump_count">{{ site.data.publications.journal_intl | size }}</span></a>
  <a class="jump" href="#domestic">Domestic <span class="jump_count">{{ site.data.publications.journal_dom | size }}</span></a>
  <a class="jump" href="#intl-conf">Int'l Conferences <span class="jump_count">{{ site.data.publications.conf_intl | size }}</span></a>
  <a class="jump" href="#dom-conf">Domestic Conferences <span class="jump_count">{{ site.data.publications.conf_dom | size }}</span></a>
</nav>

<div class="rfilter" role="group" aria-label="Filter by research area">
  <button type="button" class="rtag rtag--all is-active" data-tag="">All</button>
  {%- for t in site.data.research_tags %}
  <button type="button" class="rtag rtag--{{ t[1].kind }}" data-tag="{{ t[0] }}">{{ t[1].label }}</button>
  {%- endfor %}
</div>

{% include section.html %}

<div class="sec-head">
  <h2 id="wip">Works in Progress</h2>
</div>

<ol class="pubs">
{%- for pub in site.data.publications.wip %}
  <li data-tags="{{ pub.tags | join: ' ' }}"><div>
    <div class="pub_title">{{ pub.title }}</div>
    {%- if pub.tags %}
    <div class="pub_tags">{% include research-tags.html tags=pub.tags filter=true %}</div>
    {%- endif %}
    {%- if pub.status == "accepted" %}
    <div class="pub_meta"><span class="pub_tag">accepted</span></div>
    {%- elsif pub.status == "review" %}
    <div class="pub_meta"><span class="pub_tag is-review">under review</span></div>
    {%- endif %}
  </div></li>
{%- endfor %}
</ol>

{% include section.html %}

<div class="sec-head">
  <h2 id="intl">International Publications</h2>
</div>

<ol class="pubs">
{%- for pub in site.data.publications.journal_intl %}
  <li{% if pub.figure or pub.image %} class="has-img"{% endif %} data-tags="{{ pub.tags | join: ' ' }}"><div>
    <div class="pub_title">{{ pub.title }}</div>
    <div class="pub_meta">{% include pub-authors.html list=pub.authors %} · <span class="venue">{{ pub.venue }}</span> {{ pub.detail }}</div>
    <div class="pub_foot">
      {%- if pub.doi %}
      <a class="pub_link" href="https://doi.org/{{ pub.doi }}">on-line link <i class="fas fa-up-right-from-square"></i></a>
      {%- endif %}
      {% include research-tags.html tags=pub.tags filter=true %}
    </div>
  </div>
  {%- if pub.figure %}
  <figure class="pub_fig">{% include pubs/{{ pub.figure }}.svg %}</figure>
  {%- elsif pub.image %}
  <figure class="pub_fig"><img src="{{ pub.image | relative_url }}" alt="" loading="lazy"></figure>
  {%- endif %}
  </li>
{%- endfor %}
</ol>

{% include section.html %}

<div class="sec-head">
  <h2 id="domestic">Domestic Publications</h2>
</div>

<ol class="pubs">
{%- for pub in site.data.publications.journal_dom %}
  <li{% if pub.figure or pub.image %} class="has-img"{% endif %} data-tags="{{ pub.tags | join: ' ' }}"><div>
    <div class="pub_title">{{ pub.title }}</div>
    <div class="pub_meta">{% include pub-authors.html list=pub.authors %} · <span class="venue">{{ pub.venue }}</span> {{ pub.detail }}</div>
    <div class="pub_foot">
      {%- if pub.doi %}
      <a class="pub_link" href="https://doi.org/{{ pub.doi }}">on-line link <i class="fas fa-up-right-from-square"></i></a>
      {%- endif %}
      {% include research-tags.html tags=pub.tags filter=true %}
    </div>
  </div>
  {%- if pub.figure %}
  <figure class="pub_fig">{% include pubs/{{ pub.figure }}.svg %}</figure>
  {%- elsif pub.image %}
  <figure class="pub_fig"><img src="{{ pub.image | relative_url }}" alt="" loading="lazy"></figure>
  {%- endif %}
  </li>
{%- endfor %}
</ol>

{% include section.html %}

<div class="sec-head">
  <h2 id="intl-conf">International Conferences</h2>
</div>

<ol class="pubs">
{%- for pub in site.data.publications.conf_intl %}
  <li><div class="pub_conf"><span class="ptitle">{{ pub.title }}</span> · {% include pub-authors.html list=pub.authors %} · <span class="venue">{{ pub.venue }}</span>, {{ pub.detail }}</div></li>
{%- endfor %}
</ol>

{% include section.html %}

<div class="sec-head">
  <h2 id="dom-conf">Domestic Conferences</h2>
</div>

<ol class="pubs">
{%- for pub in site.data.publications.conf_dom %}
  <li><div class="pub_conf"><span class="ptitle">{{ pub.title }}</span> · {% include pub-authors.html list=pub.authors %} · <span class="venue">{{ pub.venue }}</span>, {{ pub.detail }}</div></li>
{%- endfor %}
</ol>

<script>
// Research-area filter: ?tag=io 로 들어오면 해당 분야 논문만 표시
(function () {
  var buttons = document.querySelectorAll(".rtag[data-tag]");
  var items = document.querySelectorAll("ol.pubs > li");

  function apply(tag) {
    items.forEach(function (li) {
      var tags = (li.dataset.tags || "").split(" ");
      li.hidden = !!tag && tags.indexOf(tag) < 0;
    });
    document.querySelectorAll("ol.pubs").forEach(function (ol) {
      var any = ol.querySelector("li:not([hidden])");
      var sec = ol.closest("section");
      if (sec) sec.hidden = !any;
    });
    document.querySelectorAll(".rfilter .rtag").forEach(function (b) {
      b.classList.toggle("is-active", b.dataset.tag === tag);
    });
    var url = new URL(location.href);
    if (tag) url.searchParams.set("tag", tag); else url.searchParams.delete("tag");
    history.replaceState(null, "", url);
  }

  buttons.forEach(function (b) {
    b.addEventListener("click", function () {
      var active = b.closest(".rfilter") === null && b.classList.contains("is-active");
      apply(active ? "" : b.dataset.tag);
      if (b.closest(".rfilter") === null) document.querySelector(".rfilter").scrollIntoView({ block: "center" });
    });
  });

  apply(new URLSearchParams(location.search).get("tag") || "");
})();
</script>
