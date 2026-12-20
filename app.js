import { parseKeyValues, extractItems } from "./parser/cfg-parser.js";

import { parseRules, cardsFor, ruleCards } from "./parser/ff2.mjs";
import { describe } from "./parser/stats.mjs";
let configError="";
const [defaultConfig, weaponsData, bossesData, commandsData, changelogData, mapsData, mapImagesData] = await Promise.all([
  fetch("./data/weapon_rewrite.cfg",{cache:"no-store"}).then(r=>{
    if(!r.ok) throw Error("weapon_rewrite.cfg HTTP "+r.status);
    return r.text();
  }).catch(e=>{configError=e.message; return ""}),
  fetch("./data/weapons.json", { cache: "no-store" }).then(r => r.json()).catch(()=>[]),
  fetch("./data/bosses.json", { cache: "no-store" }).then(r => r.json()),
  fetch("./data/commands.json", { cache: "no-store" }).then(r => r.json()),
  fetch("./data/changelog.json", { cache: "no-store" }).then(r => r.json()),
  fetch("./data/maps.json", { cache: "no-store" }).then(r => r.json()),
  fetch("./data/map-images.json", { cache: "no-store" })
    .then(r => r.ok ? r.json() : {})
    .catch(() => ({}))
]);

const weapons = Array.isArray(weaponsData) && weaponsData.every(w=>Array.isArray(w.classes)&&Array.isArray(w.defindexes)) ? weaponsData : [];
const bosses = {
  solo: Array.isArray(bossesData?.solo) ? bossesData.solo : [],
  duos: Array.isArray(bossesData?.duos) ? bossesData.duos : []
};
const commands = Array.isArray(commandsData) ? commandsData : [commandsData];
const changelog = Array.isArray(changelogData) ? changelogData : [changelogData];
const maps = Array.isArray(mapsData) ? mapsData : [];
const mapImages = mapImagesData && typeof mapImagesData === "object" && !Array.isArray(mapImagesData)
  ? mapImagesData
  : {};

const views = [...document.querySelectorAll(".view")];

function showView(id){
  views.forEach(v => v.classList.toggle("active", v.id === id));
  document.querySelectorAll(".nav-btn").forEach(
    b => b.classList.toggle("active", b.dataset.view === id)
  );
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll("[data-view]").forEach(
  b => b.addEventListener("click", () => showView(b.dataset.view))
);
document.querySelectorAll("[data-view-link]").forEach(
  b => b.addEventListener("click", () => showView(b.dataset.viewLink))
);

const el=id=>document.getElementById(id);
let source=null;
const search=el('weapon-search'), filter=el('weapon-class-filter'), mode=el('ff-mode');
const list=el('weapon-list'), status=el('ff-status');
function loadConfig(text,name){
  try{
    const parsed=parseRules(text);
    source=parsed;
    status.textContent=name+' · '+parsed.all.length+' rules'+(parsed.other.length?' · Other sections skipped: '+parsed.other.join(', '):'');
    renderWeapons();
  }catch(e){
    source=null;
    status.textContent='Cannot read '+name+' — '+e.message;
    list.replaceChildren();
    el('weapon-result-count').textContent='0';
  }
}
function sourceName(v){
  return v.rule?[v.rule.section,v.rule.key,v.sub].filter(Boolean).join(' → '):'No rule matched';
}
function rowHtml(r){
  const d=describe(r);
  return `<div class="player-attribute-row attribute-${d.kind}">
    <span class="player-attribute-label">${escapeHtml(d.label)}</span>
    <strong class="player-attribute-value">${escapeHtml(d.value)}</strong>
    ${d.note?'<small class="player-attribute-note">'+escapeHtml(d.note)+'</small>':''}
    </div>`;
}
function variantHtml(v){
  const rows=v.rows||[], title=[v.label,v.slot].filter(Boolean).join(' · ');
  return `<section class="weapon-rule ${v.rule?.section==='Classnames'?'classname-rule':''}">
    <div class="weapon-rule-head"><div><strong>${escapeHtml(title)}</strong>
    ${v.classname?'<code>'+escapeHtml(v.classname)+'</code>':''}
    <code>${escapeHtml(sourceName(v))}</code></div></div>
    ${rows.length?`<div class="player-attribute-list">${rows.map(rowHtml).join('')}</div>
    <details class="technical-values"><summary>Exact CFG values (${rows.length})</summary>
      ${rows.map(r=>`<div class="attribute-row"><span>${escapeHtml(r.group)} · ${escapeHtml(r.key)}</span><code>${escapeHtml(r.value)}</code></div>`).join('')}
    </details>`:'<p class="weapon-no-change">No FF2 changes for this class.</p>'}
  </section>`;
}
function renderWeapons(){
  if(!source) return;
  const raw=mode.value==='rules';
  filter.disabled=raw;
  const query=search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  let cards=raw?ruleCards(source,weapons):cardsFor(source,weapons,filter.value);
  const items=cards.map(w=>{
    const ids=[...new Set(w.variants.flatMap(v=>v.ids||[]))];
    const title=w.variants.length===1 && !raw?[w.variants[0].label,w.variants[0].slot].join(' · '):w.classes.join(' / ');
    const terms=[w.name,title,...ids.map(x=>'#'+x),...w.variants.flatMap(v=>[v.label,v.slot,v.classname,sourceName(v),
      ...(v.rows||[]).flatMap(r=>[r.key,r.value,...Object.values(describe(r))])])].join(' ').toLowerCase();
    if(!query.every(q=>terms.includes(q))) return '';
    const n=w.variants.reduce((total,v)=>total+(v.rows?.length||0),0);
    const summary=!raw && w.variants.length===1 && !search.value.trim()
      ? (w.variants[0].rows||[]).filter(r=>r.group!=='Setting' && !describe(r).note.startsWith('Raw')).slice(0,2).map(rowHtml).join(''):'';
    const picture=w.image?`<img class="item-img" loading="lazy" src="${escapeHtml(w.image)}" alt="" onerror="this.hidden=true">`:'';
    return `<article class="item-card weapon-card">${picture}
    <div class="weapon-card-head"><h3>${escapeHtml(w.name)}</h3>
    <span class="weapon-count-badge">${n} ${n===1?'entry':'entries'}</span></div>
    <p>${escapeHtml(title)}</p>
    <div class="weapon-badges">${ids.map(id=>'<span class="tag">#'+escapeHtml(id)+'</span>').join('')}</div>
    <details class="weapon-details" ${query.length?'open':''}><summary>${raw?'Inspect rule':'Show FF2 changes'}</summary>
    <div class="weapon-details-body">${w.variants.map(variantHtml).join('')}</div>
    ${w.raw?`<details class="technical-values"><summary>All source fields</summary><pre>${escapeHtml(JSON.stringify(w.raw,null,2))}</pre></details>`:''}
    </details>${summary?'<div class="player-attribute-list ff-summary">'+summary+'</div>':''}</article>`;
  }).filter(Boolean);
  el('weapon-result-count').textContent=items.length;
  el('ff-unit').textContent=raw?'rules shown':'weapons shown';
  list.innerHTML=items.join('')||'<div class="empty-state">No matches. Try another name, attribute or item index.</div>';
}
mode.addEventListener('change',renderWeapons);
search.addEventListener('input',renderWeapons);
filter.addEventListener('change',renderWeapons);
let request=0;
el('ff-file').addEventListener('change',async e=>{
  const file=e.target.files[0];
  if(!file) return;
  const id=++request;
  try {
    const text=await file.text();
    if(request===id) loadConfig(text,'Local preview · '+file.name);
  }catch(e){if(request===id) status.textContent=e.message}
  e.target.value='';
});
function resetCfg(){
  request++;
  if(!weapons.length){status.textContent='Weapon catalog unavailable. Check data/weapons.json.';return}
  if(configError){status.textContent=configError;return}
  loadConfig(defaultConfig,'weapon_rewrite.cfg');
}
el('ff-reset').addEventListener('click',resetCfg);
resetCfg();

function renderBossNameList(names, targetSelector){
  const target = document.querySelector(targetSelector);
  if(!target) return;

  target.innerHTML = names.map(name => `
    <div class="boss-name-item">${escapeHtml(name)}</div>
  `).join("") || `<div class="empty-state">No bosses found.</div>`;
}

function renderBosses(query = ""){
  const q = query.toLowerCase().trim();

  const soloList = bosses.solo
    .filter(name => String(name).toLowerCase().includes(q))
    .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));

  const duoList = bosses.duos
    .filter(name => String(name).toLowerCase().includes(q))
    .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));

  renderBossNameList(soloList, "#solo-boss-list");
  renderBossNameList(duoList, "#duo-boss-list");

  const soloCount = document.querySelector("#solo-boss-count");
  const duoCount = document.querySelector("#duo-boss-count");

  if(soloCount) soloCount.textContent = soloList.length;
  if(duoCount) duoCount.textContent = duoList.length;
}

let mapSearchQuery = "";
let mapViewerIndex = -1;
let mapViewerAnimating = false;

function renderMaps(query = mapSearchQuery){
  mapSearchQuery = query;

  const q = query.toLowerCase().trim();

  const list = maps
    .map((map, cycleIndex) => ({ map, cycleIndex }))
    .filter(({ map }) => String(map).toLowerCase().includes(q));

  const count = document.querySelector("#map-result-count");
  if(count) count.textContent = list.length;

  const target = document.querySelector("#map-list");
  if(!target) return;

  target.innerHTML = list.map(({ map, cycleIndex }) => `
    <article class="map-entry">
      <button
        class="map-name-item map-toggle"
        type="button"
        data-map-open="${cycleIndex}"
        aria-haspopup="dialog"
        aria-label="Open preview for ${escapeAttr(map)}"
      >
        <span class="map-number">${cycleIndex + 1}</span>
        <code>${escapeHtml(map)}</code>
        <span class="map-view-label">View</span>
        <span class="map-toggle-indicator" aria-hidden="true">↗</span>
      </button>
    </article>
  `).join("") || `<div class="empty-state">No maps found.</div>`;
}

function ensureMapViewer(){
  let viewer = document.querySelector("#map-viewer");
  if(viewer) return viewer;

  viewer = document.createElement("div");
  viewer.id = "map-viewer";
  viewer.className = "map-viewer";
  viewer.hidden = true;
  viewer.setAttribute("aria-hidden", "true");

  viewer.innerHTML = `
    <div class="map-viewer-backdrop" data-map-viewer-close></div>

    <div
      class="map-viewer-shell"
      role="dialog"
      aria-modal="true"
      aria-labelledby="map-viewer-title"
    >
      <header class="map-viewer-header">
        <div class="map-viewer-heading">
          <span id="map-viewer-counter" class="map-viewer-counter"></span>
          <code id="map-viewer-title" class="map-viewer-title"></code>
        </div>

        <button
          class="map-viewer-close"
          type="button"
          data-map-viewer-close
          aria-label="Close map preview"
        >×</button>
      </header>

      <button
        class="map-viewer-nav map-viewer-prev"
        type="button"
        data-map-viewer-prev
        aria-label="Previous map"
      >
        <span class="map-viewer-arrow" aria-hidden="true">‹</span>
        <span class="map-viewer-nav-label">Previous</span>
      </button>

      <div class="map-viewer-stage">
        <div id="map-viewer-slide" class="map-viewer-slide">
          <img
            id="map-viewer-image"
            class="map-viewer-image"
            alt=""
            decoding="async"
          >
          <div id="map-viewer-fallback" class="map-viewer-fallback" hidden></div>
        </div>
      </div>

      <button
        class="map-viewer-nav map-viewer-next"
        type="button"
        data-map-viewer-next
        aria-label="Next map"
      >
        <span class="map-viewer-nav-label">Next</span>
        <span class="map-viewer-arrow" aria-hidden="true">›</span>
      </button>

      <div class="map-viewer-hint">
        <span>← / → Next map</span>
        <span>Esc Close</span>
      </div>
    </div>
  `;

  document.body.appendChild(viewer);

  viewer.querySelectorAll("[data-map-viewer-close]").forEach(button => {
    button.addEventListener("click", closeMapViewer);
  });

  viewer.querySelector("[data-map-viewer-prev]").addEventListener("click", () => {
    changeMapViewer(-1);
  });

  viewer.querySelector("[data-map-viewer-next]").addEventListener("click", () => {
    changeMapViewer(1);
  });

  return viewer;
}

function openMapViewer(index){
  if(!maps.length) return;

  mapViewerIndex = Math.max(0, Math.min(Number(index) || 0, maps.length - 1));

  const viewer = ensureMapViewer();
  viewer.hidden = false;
  viewer.setAttribute("aria-hidden", "false");
  document.body.classList.add("map-viewer-open");

  setMapViewerContent(mapViewerIndex, 0);

  requestAnimationFrame(() => {
    viewer.classList.add("map-viewer-visible");
    viewer.querySelector(".map-viewer-close")?.focus({ preventScroll: true });
  });
}

function closeMapViewer(){
  const viewer = document.querySelector("#map-viewer");
  if(!viewer || viewer.hidden) return;

  viewer.classList.remove("map-viewer-visible");
  document.body.classList.remove("map-viewer-open");
  mapViewerAnimating = false;

  window.setTimeout(() => {
    if(!viewer.classList.contains("map-viewer-visible")){
      viewer.hidden = true;
      viewer.setAttribute("aria-hidden", "true");
    }
  }, 180);
}

function changeMapViewer(direction){
  if(mapViewerAnimating || !maps.length) return;

  const nextIndex = (mapViewerIndex + direction + maps.length) % maps.length;
  setMapViewerContent(nextIndex, direction);
}

function setMapViewerContent(index, direction = 0){
  const viewer = ensureMapViewer();
  const slide = viewer.querySelector("#map-viewer-slide");

  if(direction === 0){
    mapViewerIndex = index;
    updateMapViewerMedia(index);
    return;
  }

  mapViewerAnimating = true;

  slide.classList.remove(
    "map-slide-out-left",
    "map-slide-out-right",
    "map-slide-in-left",
    "map-slide-in-right"
  );

  slide.classList.add(direction > 0 ? "map-slide-out-left" : "map-slide-out-right");

  window.setTimeout(() => {
    mapViewerIndex = index;
    updateMapViewerMedia(index);

    slide.classList.remove("map-slide-out-left", "map-slide-out-right");
    slide.classList.add(direction > 0 ? "map-slide-in-right" : "map-slide-in-left");

    // Force the incoming transform to apply before animating back to center.
    void slide.offsetWidth;

    requestAnimationFrame(() => {
      slide.classList.remove("map-slide-in-left", "map-slide-in-right");

      window.setTimeout(() => {
        mapViewerAnimating = false;
      }, 190);
    });
  }, 150);
}

function updateMapViewerMedia(index){
  const viewer = ensureMapViewer();
  const map = maps[index];
  const imageUrl = String(mapImages[map] || "").trim();

  const title = viewer.querySelector("#map-viewer-title");
  const counter = viewer.querySelector("#map-viewer-counter");
  const image = viewer.querySelector("#map-viewer-image");
  const fallback = viewer.querySelector("#map-viewer-fallback");

  title.textContent = map;
  counter.textContent = `${index + 1} / ${maps.length}`;

  image.onload = null;
  image.onerror = null;
  image.removeAttribute("src");
  image.alt = `Preview of ${map}`;
  image.hidden = true;
  fallback.hidden = true;
  fallback.textContent = "";

  if(imageUrl){
    image.onload = () => {
      image.hidden = false;
      fallback.hidden = true;
    };

    image.onerror = () => {
      image.hidden = true;
      fallback.textContent = "Image could not be loaded.";
      fallback.hidden = false;
    };

    image.src = imageUrl;

    // Cached images may already be complete before the load handler fires.
    if(image.complete && image.naturalWidth > 0){
      image.hidden = false;
      fallback.hidden = true;
    }
  }else{
    fallback.textContent = "No image available for this map yet.";
    fallback.hidden = false;
  }

  preloadMapViewerNeighbours(index);
}

function preloadMapViewerNeighbours(index){
  if(maps.length < 2) return;

  const indexes = [
    (index - 1 + maps.length) % maps.length,
    (index + 1) % maps.length
  ];

  indexes.forEach(i => {
    const url = String(mapImages[maps[i]] || "").trim();
    if(!url) return;

    const preload = new Image();
    preload.src = url;
  });
}

function renderCommands(query = ""){
  const q = query.toLowerCase().trim();
  const list = commands.filter(c =>
    `${c.command || ""} ${c.title || ""} ${c.description || ""} ${c.category || ""}`
      .toLowerCase()
      .includes(q)
  );

  document.querySelector("#command-list").innerHTML = list.map(c => `
    <article class="command-card">
      <code>${escapeHtml(c.command)}</code>
      <div>
        <h3>${escapeHtml(c.title)}</h3>
        <p>${escapeHtml(c.description)}</p>
      </div>
      <span class="command-meta">${escapeHtml(c.category)}</span>
    </article>
  `).join("") || `<div class="empty-state">No matching commands found.</div>`;
}

let activeChangeFilter = "all";
let activeActionFilter = "all";
let changelogSearchQuery = "";

function normalizeChangeCategory(value){
  const key = String(value || "").trim().toLowerCase();
  if(key === "bosses") return "boss";
  if(key === "weapons") return "weapon";
  if(key === "map") return "maps";
  return key || "other";
}

function inferLegacyChangeAction(entry){
  const text = `${entry?.title || ""} ${entry?.summary || ""}`.toLowerCase();

  if(/\bre-?added\b|\badded\b|\bintroduced\b/.test(text)) return "added";
  if(/\bremoved\b|\bremoval\b/.test(text)) return "removed";
  if(/\bfixed\b|\bfix\b/.test(text)) return "fixed";
  if(String(entry?.status || "").toLowerCase() === "reference") return "reference";
  return "changed";
}

function normalizeChangelogData(data){
  const list = Array.isArray(data) ? data : [];

  return list.map((entry, index) => {
    if(Array.isArray(entry?.changes)){
      return {
        date: String(entry.date || ""),
        title: String(entry.title || `Update ${index + 1}`),
        status: String(entry.status || ""),
        source: String(entry.source || ""),
        changes: entry.changes.map(change => ({
          type: normalizeChangeCategory(change?.type),
          action: String(change?.action || "changed").toLowerCase(),
          title: String(change?.title || "Change"),
          description: String(change?.description || change?.summary || "")
        }))
      };
    }

    return {
      date: String(entry?.date || ""),
      title: String(entry?.title || `Update ${index + 1}`),
      status: String(entry?.status || ""),
      source: String(entry?.source || ""),
      changes: [{
        type: normalizeChangeCategory(entry?.type),
        action: inferLegacyChangeAction(entry),
        title: String(entry?.title || "Change"),
        description: String(entry?.summary || "")
      }]
    };
  }).sort((a, b) => new Date(`${b.date}T00:00:00`) - new Date(`${a.date}T00:00:00`));
}

const changelogUpdates = normalizeChangelogData(changelog);

function changeActionMeta(action){
  const normalized = String(action || "changed").toLowerCase();

  const meta = {
    added:     { symbol: "+", label: "Added" },
    changed:   { symbol: "~", label: "Changed" },
    fixed:     { symbol: "✓", label: "Fixed" },
    removed:   { symbol: "−", label: "Removed" },
    reference: { symbol: "i", label: "Reference" }
  };

  return meta[normalized] || { symbol: "•", label: prettyChangeLabel(normalized) };
}

function prettyChangeLabel(value){
  const text = String(value || "other").replace(/[_-]+/g, " ");
  return text.replace(/\b\w/g, char => char.toUpperCase());
}

function categoryDisplayName(type){
  const names = {
    weapon: "Weapons",
    boss: "Bosses",
    gameplay: "Gameplay",
    maps: "Maps",
    other: "Other"
  };
  return names[normalizeChangeCategory(type)] || prettyChangeLabel(type);
}

function isHttpUrl(value){
  return /^https?:\/\//i.test(String(value || "").trim());
}

function filterChangelogUpdates(){
  const q = changelogSearchQuery.toLowerCase().trim();

  return changelogUpdates.map(update => {
    const updateSearchText = `
      ${update.date}
      ${update.title}
      ${update.status}
      ${update.source}
    `.toLowerCase();

    const updateMatchesQuery = q && updateSearchText.includes(q);

    const changes = update.changes.filter(change => {
      const categoryMatches =
        activeChangeFilter === "all" ||
        normalizeChangeCategory(change.type) === activeChangeFilter;

      const actionMatches =
        activeActionFilter === "all" ||
        String(change.action || "").toLowerCase() === activeActionFilter;

      if(!categoryMatches || !actionMatches) return false;
      if(!q || updateMatchesQuery) return true;

      const changeSearchText = `
        ${change.type}
        ${categoryDisplayName(change.type)}
        ${change.action}
        ${change.title}
        ${change.description}
      `.toLowerCase();

      return changeSearchText.includes(q);
    });

    return { ...update, changes };
  }).filter(update => update.changes.length);
}

function renderLatestChangelogUpdate(){
  const target = document.querySelector("#changelog-latest");
  if(!target) return;

  const latest = changelogUpdates[0];

  if(!latest){
    target.innerHTML = "";
    return;
  }

  const categoryCounts = latest.changes.reduce((counts, change) => {
    const type = normalizeChangeCategory(change.type);
    counts[type] = (counts[type] || 0) + 1;
    return counts;
  }, {});

  const categoryBadges = Object.entries(categoryCounts).map(([type, count]) => `
    <span class="latest-change-stat" data-type="${escapeAttr(type)}">
      <strong>${escapeHtml(count)}</strong>
      ${escapeHtml(categoryDisplayName(type))}
    </span>
  `).join("");

  target.innerHTML = `
    <article class="latest-change-card">
      <div class="latest-change-main">
        <div class="latest-change-topline">
          <span class="latest-change-label">Latest update</span>
          ${latest.status ? `<span class="latest-change-status">${escapeHtml(latest.status)}</span>` : ""}
        </div>

        <time datetime="${escapeAttr(latest.date)}">${escapeHtml(formatDate(latest.date))}</time>
        <h3>${escapeHtml(latest.title)}</h3>

        <div class="latest-change-stats">
          <span class="latest-change-stat total">
            <strong>${latest.changes.length}</strong>
            ${latest.changes.length === 1 ? "Change" : "Changes"}
          </span>
          ${categoryBadges}
        </div>
      </div>

      <button class="latest-change-jump" type="button" data-changelog-jump>
        View update ↓
      </button>
    </article>
  `;
}

function renderChangelog(){
  const list = filterChangelogUpdates();
  const target = document.querySelector("#changelog-list");
  if(!target) return;

  renderLatestChangelogUpdate();

  const totalChanges = list.reduce((sum, update) => sum + update.changes.length, 0);
  const changeCounter = document.querySelector("#changelog-result-count");
  const updateCounter = document.querySelector("#changelog-update-count");

  if(changeCounter) changeCounter.textContent = totalChanges;
  if(updateCounter) updateCounter.textContent = list.length;

  const filtering =
    changelogSearchQuery.trim() ||
    activeChangeFilter !== "all" ||
    activeActionFilter !== "all";

  target.innerHTML = list.map((update, updateIndex) => {
    const groups = update.changes.reduce((result, change) => {
      const type = normalizeChangeCategory(change.type);
      if(!result[type]) result[type] = [];
      result[type].push(change);
      return result;
    }, {});

    const categoryOrder = ["weapon", "boss", "gameplay", "maps", "other"];
    const orderedTypes = [
      ...categoryOrder.filter(type => groups[type]?.length),
      ...Object.keys(groups).filter(type => !categoryOrder.includes(type))
    ];

    const sourceHtml = update.source
      ? isHttpUrl(update.source)
        ? `<a class="change-update-source" href="${escapeAttr(update.source)}" target="_blank" rel="noreferrer">View source ↗</a>`
        : `<span class="change-update-source-note">Source: ${escapeHtml(update.source)}</span>`
      : "";

    const shouldOpen = filtering || updateIndex === 0;

    return `
      <details class="change-update" ${shouldOpen ? "open" : ""}>
        <summary class="change-update-summary">
          <div class="change-update-date">
            <span>${escapeHtml(formatDate(update.date))}</span>
            ${update.status ? `<small>${escapeHtml(update.status)}</small>` : ""}
          </div>

          <div class="change-update-heading">
            <h3>${escapeHtml(update.title)}</h3>
            <span>
              ${update.changes.length}
              ${update.changes.length === 1 ? "change" : "changes"}
            </span>
          </div>

          <span class="change-update-chevron" aria-hidden="true">⌄</span>
        </summary>

        <div class="change-update-body">
          ${orderedTypes.map(type => `
            <section class="change-category-group" data-type="${escapeAttr(type)}">
              <div class="change-category-title">
                <span>${escapeHtml(categoryDisplayName(type))}</span>
                <small>${groups[type].length}</small>
              </div>

              <div class="change-entry-list">
                ${groups[type].map(change => {
                  const action = changeActionMeta(change.action);
                  return `
                    <article class="change-entry" data-action="${escapeAttr(change.action)}">
                      <span class="change-action-symbol" aria-hidden="true">${escapeHtml(action.symbol)}</span>

                      <div class="change-entry-copy">
                        <div class="change-entry-title-row">
                          <span class="change-action-label">${escapeHtml(action.label)}</span>
                          <strong>${escapeHtml(change.title)}</strong>
                        </div>
                        ${change.description ? `<p>${escapeHtml(change.description)}</p>` : ""}
                      </div>
                    </article>
                  `;
                }).join("")}
              </div>
            </section>
          `).join("")}

          ${sourceHtml ? `<div class="change-update-footer">${sourceHtml}</div>` : ""}
        </div>
      </details>
    `;
  }).join("") || `
    <div class="empty-state">
      No changelog entries match the current search and filters.
    </div>
  `;
}

document.querySelector("#boss-search").addEventListener("input", e => renderBosses(e.target.value));
document.querySelector("#map-search")?.addEventListener("input", e => {
  mapSearchQuery = e.target.value;
  renderMaps();
});

document.querySelector("#map-list")?.addEventListener("click", e => {
  const button = e.target.closest("[data-map-open]");
  if(!button) return;

  openMapViewer(Number(button.dataset.mapOpen));
});

document.addEventListener("keydown", e => {
  const viewer = document.querySelector("#map-viewer");
  if(!viewer || viewer.hidden) return;

  if(e.key === "Escape"){
    e.preventDefault();
    closeMapViewer();
    return;
  }

  if(e.key === "ArrowLeft"){
    e.preventDefault();
    changeMapViewer(-1);
    return;
  }

  if(e.key === "ArrowRight"){
    e.preventDefault();
    changeMapViewer(1);
  }
});


document.querySelector("#command-search").addEventListener("input", e => renderCommands(e.target.value));

document.querySelector("#changelog-search")?.addEventListener("input", e => {
  changelogSearchQuery = e.target.value;
  renderChangelog();
});

document.querySelectorAll("[data-change-filter]").forEach(btn => {
  btn.addEventListener("click", () => {
    activeChangeFilter = btn.dataset.changeFilter;

    document.querySelectorAll("[data-change-filter]").forEach(
      b => b.classList.toggle("active", b === btn)
    );

    renderChangelog();
  });
});

document.querySelectorAll("[data-action-filter]").forEach(btn => {
  btn.addEventListener("click", () => {
    activeActionFilter = btn.dataset.actionFilter;

    document.querySelectorAll("[data-action-filter]").forEach(
      b => b.classList.toggle("active", b === btn)
    );

    renderChangelog();
  });
});

document.querySelector("#changelog-latest")?.addEventListener("click", e => {
  const button = e.target.closest("[data-changelog-jump]");
  if(!button) return;

  document.querySelector("#changelog-list")?.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
});

const fileInput = document.querySelector("#cfg-file");
const drop = document.querySelector("#dropzone");
const output = document.querySelector("#analysis-output");

fileInput.addEventListener("change", e => e.target.files[0] && analyze(e.target.files[0]));

["dragenter", "dragover"].forEach(ev =>
  drop.addEventListener(ev, e => {
    e.preventDefault();
    drop.classList.add("drag");
  })
);

["dragleave", "drop"].forEach(ev =>
  drop.addEventListener(ev, e => {
    e.preventDefault();
    drop.classList.remove("drag");
  })
);

drop.addEventListener("drop", e => e.dataTransfer.files[0] && analyze(e.dataTransfer.files[0]));

async function analyze(file){
  output.classList.remove("hidden");
  output.innerHTML = `<div class="result"><h3>Parsing configuration…</h3><p>Please wait.</p></div>`;

  try{
    const text = await file.text();
    const root = parseKeyValues(text);
    const items = extractItems(root);

    const custom = items.reduce(
      (n, i) => n + i.blocks.reduce((m, b) => m + b.custom.length, 0),
      0
    );
    const official = items.reduce(
      (n, i) => n + i.blocks.reduce((m, b) => m + b.official.length, 0),
      0
    );

    output.innerHTML = `
      <div class="summary">
        <div class="stat"><b>${items.length}</b><span>Parsed items</span></div>
        <div class="stat"><b>${official}</b><span>Official attributes</span></div>
        <div class="stat"><b>${custom}</b><span>Custom / FF2 attributes</span></div>
        <div class="stat"><b>${items.filter(i => i.blocks.some(b => b.className)).length}</b><span>Class overrides</span></div>
      </div>

      ${items.map(i => `
        <article class="result">
          <h3>${escapeHtml(i.name || i.id)}</h3>
          <p>${escapeHtml(i.id)}</p>

          ${i.blocks.map(b => `
            <div>
              <strong>${b.className ? escapeHtml(b.className) : "Default"}</strong>
              <pre>${escapeHtml([
                ...b.official.map(x => `${x.key}: ${x.value}`),
                ...b.custom.map(x => `${x.key}: ${x.value}`)
              ].join("\n"))}</pre>
            </div>
          `).join("")}
        </article>
      `).join("")}
    `;
  }catch(err){
    output.innerHTML = `
      <div class="result">
        <h3>Could not parse file</h3>
        <p>${escapeHtml(err.message)}</p>
      </div>
    `;
  }
}

function formatDate(value){
  const date = new Date(`${value}T00:00:00`);
  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "short",
    day: "numeric"
  }).format(date);
}

function escapeHtml(value){
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;",
    "<":"&lt;",
    ">":"&gt;",
    "\"":"&quot;",
    "'":"&#39;"
  }[c]));
}

function escapeAttr(value){
  return escapeHtml(value);
}

renderBosses();
renderMaps();
renderCommands();
renderChangelog();
