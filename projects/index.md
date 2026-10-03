---
title: Projects
description: Funded research projects led and joined by the SPS Lab.
nav:
  order: 4
  tooltip: 프로젝트
---

{%- comment -%}
이 페이지의 내용은 \_data/projects.yaml 에서 자동으로 만들어집니다.
과제를 추가/수정/삭제하려면 \_data/projects.yaml 만 고치면 됩니다.
{%- endcomment -%}

{%- assign groups = "ssu|Soongsil University,snu|Seoul National University" | split: "," -%}

<h1><i class="fas fa-folder-open section-icon"></i> Research Projects</h1>

{% include section.html %}

<div class="pj-page">
{%- for g in groups %}
  {%- assign key = g | split: "|" | first -%}
  {%- assign label = g | split: "|" | last -%}
  {%- assign items = site.data.projects[key] %}

  <div class="list-head">
    <span class="list-head_title">{{ label }}</span>
    <span class="list-head_count">{{ items | size }}</span>
  </div>

  {%- for p in items %}
  <article class="pj{% unless p.image %} pj--noimg{% endunless %}">
    <ul class="pj_meta">
      <li class="pj_period"><i class="far fa-calendar"></i> {{ p.period }}</li>
      <li><i class="fas {% case p.sponsor_type %}{% when 'company' %}fa-building{% when 'school' %}fa-school{% else %}fa-landmark{% endcase %}"></i> {{ p.sponsor }}</li>
      {%- if p.role %}
      <li><i class="fas fa-user"></i> <span class="pj_role">{{ p.role }}</span></li>
      {%- endif %}
    </ul>
    <div class="pj_body">
      <div class="pj_title">{{ p.title }}</div>
      {%- if p.description %}
      <p class="pj_desc">{{ p.description }}</p>
      {%- endif %}
      {%- if p.tags %}
      <div class="pj_tags">{% include research-tags.html tags=p.tags %}</div>
      {%- endif %}
    </div>
    {%- if p.image %}
    <figure class="pj_fig">
      <img src="{{ p.image | relative_url }}" alt="" loading="lazy">
    </figure>
    {%- endif %}
  </article>
  {%- endfor %}
{%- endfor %}
</div>
