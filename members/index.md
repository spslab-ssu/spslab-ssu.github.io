---
title: Members
description: People of the Smart Production Systems Lab at Soongsil University.
nav:
  order: 2
  tooltip: Members
# 예전 학부연구생 개인 페이지 주소는 이 페이지로 연결합니다
redirect_from:
  - /members/donggeun_yoo.html
  - /members/yohan_kim.html
  - /members/hun_seo.html
  - /members/bosung_lee.html
  - /members/donguk_min.html
  - /members/jungwoon_cho.html
  - /members/mingyu_kang.html
  - /members/minyeong_choi.html
  - /members/seongeun_son.html
---

{%- comment -%}
구성원 목록은 \_members/ (교수·대학원생, 개인 페이지 있음) 와 \_undergrads/ (학부연구생, 개인 페이지 없음) 의
파일에서 자동으로 만들어집니다 (role: prof / grad / ug). 파일만 추가하면 되고, 이 파일은 보통 건드릴 필요가 없습니다.
Past Members 는 아래에 직접 적습니다.
{%- endcomment -%}

{%- assign everyone = site.members | concat: site.undergrads -%}
{%- assign groups = "prof|Professor,grad|Graduate Students,ug|Undergraduate Researchers" | split: "," -%}

<h1>Members</h1>

<div class="mb-page">
{%- for g in groups %}
  {%- assign key = g | split: "|" | first -%}
  {%- assign label = g | split: "|" | last -%}
  {%- assign people = everyone | where: "role", key %}
  {%- if people.size > 0 %}
  <div class="mb-row">
    <div class="mb-label">{{ label }}</div>
    <div class="mb-list">
      {%- for m in people %}
      {% include member-card.html member=m %}
      {%- endfor %}
    </div>
  </div>
  {%- endif %}
{%- endfor %}

  <div class="mb-row">
    <div class="mb-label">Past Members</div>
    <ul class="mb-alumni">
      <li><span class="mb-period">2023.07 – 2024.12</span> 강민규 · 이보성 · 민동욱</li>
      <li><span class="mb-period">2025.01 – 2025.12</span> 이혁진 · 최민영 · 조정운 · 손성은</li>
    </ul>
  </div>
</div>
