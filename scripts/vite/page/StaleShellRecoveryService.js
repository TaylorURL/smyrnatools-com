      (function () {
        var KEY = "asset-recovery-attempts";
        // Longer than a page load, so a second reload after this is a new deploy, not a loop.
        var COOLING_MS = 60000;
        var ALLOWANCE = 3;
        // Attempts older than this are forgotten, so a tab kept open for weeks can still reload
        // after later deploys.
        var MEMORY_MS = 600000;
        // A one-off query marker so no cache answers with the old page. It is removed from the
        // address bar as soon as the new page runs.
        var MARKER = "shell";
        function freshAddress() {
          var params = new URLSearchParams(location.search);
          params.set(MARKER, String(Date.now()));
          return location.pathname + "?" + params.toString() + location.hash;
        }
        (function stripMarker() {
          if (location.search.indexOf(MARKER + "=") < 0) return;
          try {
            var params = new URLSearchParams(location.search);
            params.delete(MARKER);
            var query = params.toString();
            history.replaceState(history.state, "", location.pathname + (query ? "?" + query : "") + location.hash);
          } catch (ignored) {}
        })();
        function attempts() {
          try {
            var raw = sessionStorage.getItem(KEY);
            var taken = raw ? JSON.parse(raw) : [];
            if (!taken || typeof taken.length !== "number") return [];
            var now = Date.now();
            var recent = [];
            for (var i = 0; i < taken.length; i += 1) {
              if (typeof taken[i] === "number" && now - taken[i] < MEMORY_MS) recent.push(taken[i]);
            }
            if (recent.length !== taken.length) sessionStorage.setItem(KEY, JSON.stringify(recent));
            return recent;
          } catch (ignored) {
            return null;
          }
        }
        // With no reload left, tell the reader here: without the app code the drawn page looks
        // fine but nothing works, and the app's own error screen is in the missing code.
        var told = false;
        // Set when the missing file is the app code, not a stylesheet, so there is nothing to wait for.
        var bundleLost = false;
        // Time for the app code, which starts after the first paint, to load before speaking.
        var BOOT_GRACE_MS = 4000;
        function tell() {
          if (told) return;
          told = true;
          if (bundleLost || window.__appLost) speak();
          else setTimeout(speak, BOOT_GRACE_MS);
        }
        function speak() {
          // If the app is running and only styles are missing, show nothing: a working page beats
          // covering it.
          if (window.__appBooted) {
            told = false;
            return;
          }
          // Hides the drawn screen with the same marker the prerender uses.
          document.documentElement.setAttribute("data-front-door", "off");
          var notice = document.createElement("div");
          notice.setAttribute("style", "position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147483647;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;padding:24px;text-align:center;background:#0b1220;color:#fff;font:400 16px/1.5 system-ui,-apple-system,sans-serif");
          var words = document.createElement("p");
          words.setAttribute("style", "margin:0;max-width:30rem");
          words.textContent = "This page was open while the app was updated, so part of it could not be loaded. Reloading picks up the current version.";
          var button = document.createElement("button");
          button.type = "button";
          button.textContent = "Reload";
          button.setAttribute("style", "font:600 15px/1 system-ui,-apple-system,sans-serif;color:#fff;background:#1e3a5f;border:0;border-radius:6px;padding:12px 24px;cursor:pointer");
          button.addEventListener("click", function () {
            try {
              sessionStorage.removeItem(KEY);
            } catch (ignored) {}
            location.replace(freshAddress());
          });
          notice.appendChild(words);
          notice.appendChild(button);
          var place = function () { (document.body || document.documentElement).appendChild(notice) };
          // A head stylesheet can fail before the body exists, so wait for it.
          if (document.body) place();
          else document.addEventListener("DOMContentLoaded", place);
        }
        // How long the warm-up request may take before reloading anyway; `fetch` has no timeout.
        var PROBE_DEADLINE_MS = 2500;
        // If the reload hasn't happened by now (offline, or stalled), show the message instead.
        var REPLACEMENT_DEADLINE_MS = 12000;
        // Whether a reload is under way.
        var replacing = false;
        window.__recoverStaleShell = function () {
          // Files fail together; a second failure during a reload needs nothing more.
          if (replacing) return true;
          var taken = attempts();
          var now = Date.now();
          if (!taken || taken.length >= ALLOWANCE || (taken.length && now - taken[taken.length - 1] < COOLING_MS)) {
            tell();
            return false;
          }
          taken.push(now);
          try {
            sessionStorage.setItem(KEY, JSON.stringify(taken));
          } catch (ignored) {
            tell();
            return false;
          }
          replacing = true;
          // Long enough for the error report to send, short enough to feel like a reload.
          setTimeout(function () {
            var address = freshAddress();
            var left = 3;
            var taken = false;
            var again = function () {
              if (taken) return;
              taken = true;
              location.replace(address);
            };
            setTimeout(again, PROBE_DEADLINE_MS);
            var ask = function () {
              if (taken) return;
              left -= 1;
              fetch(address, { cache: "reload", credentials: "same-origin" }).then(again, function () {
                if (left > 0) setTimeout(ask, (3 - left) * 400);
                else again();
              });
            };
            ask();
          }, 500);
          setTimeout(function () {
            if (!replacing) return;
            replacing = false;
            tell();
          }, REPLACEMENT_DEADLINE_MS);
          return true;
        };
        // The main stylesheet loads at low priority and phones often drop it. Ask once more: if the
        // server sends it, re-add it; if not, the file is gone, so reload as above.
        var sheetAsked = {};
        function restyle(href, crossorigin) {
          var again = document.createElement("link");
          again.rel = "stylesheet";
          // Marked so this copy failing isn't counted as a second fault.
          again.setAttribute("data-recovery", "stylesheet");
          if (crossorigin !== null && crossorigin !== undefined) again.setAttribute("crossorigin", crossorigin);
          again.href = href;
          (document.head || document.documentElement).appendChild(again);
        }
        function sheetFailed(target, href) {
          if (replacing) return;
          if (sheetAsked[href]) {
            window.__recoverStaleShell();
            return;
          }
          sheetAsked[href] = true;
          var crossorigin = target.getAttribute ? target.getAttribute("crossorigin") : null;
          var gone = function () { window.__recoverStaleShell() };
          try {
            var request = new XMLHttpRequest();
            request.open("GET", href, true);
            request.onload = function () {
              if (request.status >= 200 && request.status < 400) restyle(href, crossorigin);
              else gone();
            };
            request.onerror = gone;
            request.ontimeout = gone;
            request.timeout = 10000;
            request.send();
          } catch (ignored) {
            gone();
          }
        }
        // A stylesheet and a module preload are ordinary elements, and a stale
        // document fails on those before any import is reached.
        window.addEventListener("error", function (event) {
          var target = event.target;
          if (!target || target === window) return;
          var href = target.src || target.href || "";
          if (href.indexOf(location.origin + "/assets/") !== 0) return;
          if (target.tagName === "LINK" && String(target.rel || "").toLowerCase().indexOf("stylesheet") > -1) {
            if (target.getAttribute && target.getAttribute("data-recovery")) {
              window.__recoverStaleShell();
              return;
            }
            sheetFailed(target, href);
            return;
          }
          bundleLost = true;
          window.__recoverStaleShell();
        }, true);
      })();
