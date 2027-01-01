/* Loaded first by every demo. It keeps a demo quiet when nobody is looking, and tells the site when something happens. */
(function () {
  var place = new URLSearchParams(location.search);
  var up = function (message) { try { parent.postMessage(Object.assign({ demo: true }, message), "*"); } catch (e) { /* opened on its own */ } };
  var awake = true;
  var loops = new Set();
  var waits = new Set();
  var ears = {};
  var run = function (loop) { if (awake && loop.on && !loop.id) loop.id = requestAnimationFrame(function step(at) { loop.id = 0; if (!awake || !loop.on) return; loop.fn(at, Math.min(0.05, (at - (loop.was || at)) / 1000)); loop.was = at; run(loop); }); };
  var tick = function (wait) { if (awake && wait.on && !wait.id) wait.id = setTimeout(function () { wait.id = 0; if (!wait.on) return; if (!wait.every) { wait.on = false; waits.delete(wait); } wait.fn(); tick(wait); }, wait.ms); };
  var sleep = function (on) {
    if (awake === !on) return;
    awake = !on;
    loops.forEach(function (loop) { if (on) { cancelAnimationFrame(loop.id); loop.id = 0; loop.was = 0; } else run(loop); });
    waits.forEach(function (wait) { if (on) { clearTimeout(wait.id); wait.id = 0; } else tick(wait); });
    document.documentElement.classList.toggle("resting", on);
    (ears[on ? "rest" : "wake"] || []).forEach(function (fn) { fn(); });
  };
  var wait = function (ms, fn, every) { var one = { ms: ms, fn: fn, every: every, on: true, id: 0 }; waits.add(one); tick(one); return function () { one.on = false; clearTimeout(one.id); waits.delete(one); }; };
  window.Demo = {
    /** "tv": the small television, about 390 to 486 wide and 244 to 306 high. "page": the project's own page. */
    place: place.get("at") === "tv" ? "tv" : "page",
    /** True when the visitor asked for less movement. */
    still: matchMedia("(prefers-reduced-motion: reduce)").matches,
    /** Call fn(now, seconds) every frame. Pauses by itself. Returns a function that stops it. */
    frame: function (fn) { var loop = { fn: fn, on: true, id: 0, was: 0 }; loops.add(loop); run(loop); return function () { loop.on = false; cancelAnimationFrame(loop.id); loops.delete(loop); }; },
    /** setInterval and setTimeout that pause with the demo. Each returns a function that stops it. */
    every: function (ms, fn) { return wait(ms, fn, true); },
    after: function (ms, fn) { return wait(ms, fn, false); },
    /** "rest" and "wake" */
    on: function (what, fn) { (ears[what] = ears[what] || []).push(fn); },
    /** The first picture is on the screen. */
    ready: function () { up({ ready: true }); },
    /** The one thing this demo is about has just happened, so the crew can react. mood: "yes", "no" or "wow". */
    did: function (mood) { up({ did: mood || "yes" }); }
  };
  document.documentElement.dataset.at = window.Demo.place;
  addEventListener("message", function (event) { if (event.source !== parent || !event.data) return; if (event.data.demo === "rest") sleep(true); if (event.data.demo === "wake") sleep(document.hidden); });
  document.addEventListener("visibilitychange", function () { sleep(document.hidden); });
  addEventListener("error", function (event) { if (event.message) up({ failed: String(event.message).slice(0, 200) }); });
  addEventListener("unhandledrejection", function (event) { up({ failed: String(event.reason).slice(0, 200) }); });
  addEventListener("keydown", function (event) { if (event.key === "Escape" && !event.defaultPrevented) up({ escape: true }); });
})();
