const MAX_PER_ROUND = 1000;
const MAX_LOC = 500;
const MAX_TIME = 500;

let deck = [];
let roundIndex = 0;
let totalScore = 0;
let results = [];
let guess = null;
let guessYear = null;

const $ = (id) => document.getElementById(id);

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function formatYear(y) {
  if (y < 0) return `${-y} av. J.-C.`;
  return `an ${y}`;
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function locationScore(km) {
  return Math.round(MAX_LOC * Math.max(0, 1 - km / 4000));
}

function timeScore(guessY, trueY) {
  const tolerance = 500 + Math.abs(trueY);
  const err = Math.abs(guessY - trueY);
  return Math.round(MAX_TIME * Math.max(0, 1 - err / tolerance));
}

function makeMap(elId, center) {
  const map = L.map(elId, {
    center: center || [30, 10],
    zoom: center ? 4 : 2,
    minZoom: 1,
    worldCopyJump: true,
    attributionControl: true,
  });
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 18,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map);
  return map;
}

let map = null;
let marker = null;
let revealMap = null;

function startGame() {
  deck = shuffle(OEUVRES);
  roundIndex = 0;
  totalScore = 0;
  results = [];
  $("start-screen").classList.add("hidden");
  $("end-screen").classList.add("hidden");
  $("game-screen").classList.remove("hidden");
  loadRound();
}

function loadRound() {
  const oeuvre = deck[roundIndex];
  guess = null;
  guessYear = null;

  $("progress").textContent = `Œuvre ${roundIndex + 1} / ${deck.length}`;
  $("score-live").textContent = `${totalScore} pt${totalScore > 1 ? "s" : ""}`;
  $("artwork-img").src = oeuvre.image;
  $("artwork-img").alt = "Œuvre à identifier";

  $("reveal").classList.add("hidden");
  $("map-hint").classList.remove("hidden");
  $("btn-validate").disabled = true;
  $("year-slider").value = 1500;
  updateYearDisplay();

  if (!map) {
    map = makeMap("map");
    map.on("click", onMapClick);
  } else {
    map.setView([30, 10], 2);
    if (marker) {
      map.removeLayer(marker);
      marker = null;
    }
    setTimeout(() => map.invalidateSize(), 50);
  }
}

function onMapClick(e) {
  guess = { lat: e.latlng.lat, lon: e.latlng.lng };
  if (!marker) {
    marker = L.marker([guess.lat, guess.lon], { draggable: true }).addTo(map);
    marker.on("dragend", () => {
      const p = marker.getLatLng();
      guess = { lat: p.lat, lon: p.lng };
    });
  } else {
    marker.setLatLng([guess.lat, guess.lon]);
  }
  $("map-hint").classList.add("hidden");
  $("btn-validate").disabled = false;
}

function updateYearDisplay() {
  $("year-display").textContent = formatYear(parseInt($("year-slider").value, 10));
}

function validate() {
  guessYear = parseInt($("year-slider").value, 10);
  const oeuvre = deck[roundIndex];

  const km = haversineKm(guess.lat, guess.lon, oeuvre.lat, oeuvre.lon);
  const sLoc = locationScore(km);
  const sTime = timeScore(guessYear, oeuvre.annee);
  const sRound = sLoc + sTime;
  totalScore += sRound;

  results.push({
    oeuvre,
    km: Math.round(km),
    yearError: Math.abs(guessYear - oeuvre.annee),
    sLoc,
    sTime,
    sRound,
  });

  $("score-live").textContent = `${totalScore} pt${totalScore > 1 ? "s" : ""}`;

  if (revealMap) {
    revealMap.remove();
  }
  revealMap = makeMap("reveal-map", [(guess.lat + oeuvre.lat) / 2, (guess.lon + oeuvre.lon) / 2]);
  L.marker([oeuvre.lat, oeuvre.lon], {
    icon: L.divIcon({ className: "", html: '<div style="font-size:26px">📍</div>', iconSize: [26, 26], iconAnchor: [13, 26] }),
  }).addTo(revealMap).bindTooltip("Réponse");
  L.circleMarker([guess.lat, guess.lon], { radius: 8, color: "#c25b4e", fillOpacity: 0.9 })
    .addTo(revealMap)
    .bindTooltip("Votre guess");
  L.polyline([[guess.lat, guess.lon], [oeuvre.lat, oeuvre.lon]], {
    color: "#d4a24a",
    dashArray: "6 8",
  }).addTo(revealMap);
  setTimeout(() => revealMap.invalidateSize(), 50);

  $("reveal-title").textContent = oeuvre.titre;
  $("reveal-answer").textContent =
    `Réponse : ${oeuvre.provenance}, ${oeuvre.datation} — votre pin était à ${Math.round(km).toLocaleString("fr-FR")} km, votre date à ${Math.abs(guessYear - oeuvre.annee)} an${Math.abs(guessYear - oeuvre.annee) > 1 ? "s" : ""}.`;
  $("reveal-desc").textContent = oeuvre.description;
  $("reveal-loc-score").textContent = `${sLoc} / ${MAX_LOC}`;
  $("reveal-time-score").textContent = `${sTime} / ${MAX_TIME}`;
  $("reveal-total-score").textContent = `${sRound} / ${MAX_PER_ROUND}`;
  $("btn-next").textContent = roundIndex + 1 < deck.length ? "Œuvre suivante →" : "Voir le score final →";
  $("reveal").classList.remove("hidden");
  $("reveal").scrollIntoView({ behavior: "smooth" });
}

function nextRound() {
  roundIndex++;
  if (roundIndex < deck.length) {
    loadRound();
  } else {
    endGame();
  }
}

function endGame() {
  $("game-screen").classList.add("hidden");
  $("end-screen").classList.remove("hidden");
  $("final-score").textContent = totalScore.toLocaleString("fr-FR");

  const max = deck.length * MAX_PER_ROUND;
  const ratio = totalScore / max;
  $("final-message").textContent =
    ratio >= 0.8 ? "Conservateur en chef ! Impressionnant." :
    ratio >= 0.6 ? "Très belle culture artistique." :
    ratio >= 0.4 ? "Bon apprenti archéologue." :
    "Le musée vous attend pour de nouvelles visites.";

  const rows = results
    .map(
      (r) =>
        `<tr><td>${r.oeuvre.titre}</td><td>${r.oeuvre.provenance}, ${r.oeuvre.datation}</td><td>${r.sRound} / ${MAX_PER_ROUND}</td></tr>`
    )
    .join("");
  $("summary").innerHTML =
    `<tr><th>Œuvre</th><th>Réponse</th><th>Points</th></tr>${rows}`;

  const best = Number(localStorage.getItem("museum-best") || 0);
  if (totalScore > best) {
    localStorage.setItem("museum-best", String(totalScore));
  }
  showBestScore();
}

function showBestScore() {
  const best = localStorage.getItem("museum-best");
  $("best-score").textContent = best ? `Meilleur score : ${Number(best).toLocaleString("fr-FR")} pts` : "";
}

$("btn-start").addEventListener("click", startGame);
$("btn-replay").addEventListener("click", startGame);
$("btn-validate").addEventListener("click", validate);
$("btn-next").addEventListener("click", nextRound);
$("year-slider").addEventListener("input", updateYearDisplay);
showBestScore();
