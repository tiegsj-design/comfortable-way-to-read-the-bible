// Longs Peak, drawn from real elevation data. See tools/mountain.
"use strict";
// Feet above sea level in a straight line from the Longs Peak trailhead to the summit.
const GROUND = [9391,9429,9457,9500,9550,9627,9729,9837,9935,9999,10036,10081,10144,10236,10288,10365,10405,10403,10472,10554,10544,10520,10518,10522,10576,10619,10675,10706,10738,10783,10842,10881,10906,10914,10921,10938,10952,10950,10951,10950,10954,10994,11038,11090,11221,11293,11305,11311,11317,11514,11553,11582,11636,11805,11794,11794,11794,11794,11851,11891,11906,11975,12138,12226,12290,12411,12899,13984,14251,14259];
const LIGHT = [-10, 15, 25, 36, 50, 68, 112]; // how far down the picture the sunrise reaches after 0 to 6 readings
function peak(count, label, before = count) {
  return `<div class="peak" data-lit="${count}" role="img" aria-label="${label}" style="--p:${LIGHT[count]}%;--from:${LIGHT[before]}%;--sky:${count / 6}">
    <i class="sky"></i><img class="land" src="images/longs-peak-before-dawn.webp" width="1800" height="925" alt=""><img class="land sun${before < count ? " rise" : ""}" src="images/longs-peak-sunrise.webp" width="1800" height="925" alt=""></div>`;
}
// The year as a climb. part: 0 at the trailhead, 1 on the summit.
function climb(part) {
  const at = part * (GROUND.length - 1), k = Math.min(Math.floor(at), GROUND.length - 2), feet = GROUND[k] + (GROUND[k + 1] - GROUND[k]) * (at - k);
  const X = i => 10 + i / (GROUND.length - 1) * 680, Y = f => 172 - (f - 9300) / 5000 * 140, line = GROUND.map((f, i) => `${X(i).toFixed(1)} ${Y(f).toFixed(1)}`).join("L");
  const shape = `M${X(0)} 180L${line}L${X(GROUND.length - 1)} 180Z`, here = part === 1 ? "14,259" : Math.max(9400, Math.round(feet / 10) * 10).toLocaleString("en-US"); // the trailhead is about 9,400
  return `<figure class="climb"><svg viewBox="0 0 700 190" role="img" aria-label="Your climb: about ${here} feet, on the way to the summit at 14,259 feet"><defs><clipPath id="done"><path d="M0 0H${X(at).toFixed(1)}V190H0Z"/></clipPath></defs><path class="todo" d="${shape}"/><path class="did" clip-path="url(#done)" d="${shape}"/><circle cx="${X(at).toFixed(1)}" cy="${Y(feet).toFixed(1)}" r="9"/></svg>
    <figcaption><span>Trailhead, about 9,400 ft</span><b>${part === 1 ? "You are on the summit" : part === 0 ? "You are at the trailhead" : "You are at about " + here + " ft"}</b><span>Summit, 14,259 ft</span></figcaption></figure>`;
}
