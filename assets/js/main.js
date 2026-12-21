/* ==========================================================================
   SSTG TECH — site scripts
   - mobile navigation
   - WhatsApp quote / application forms (no server involved)
   ========================================================================== */

(function () {
  "use strict";

  var PHONE_INTL = "918220732684";

  /* ----------------------------------------------------------------------
     Mobile navigation
     ---------------------------------------------------------------------- */

  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("primary-nav");

  if (toggle && nav) {
    var setOpen = function (open) {
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      nav.setAttribute("data-open", open ? "true" : "false");
    };

    setOpen(false);

    toggle.addEventListener("click", function () {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });

    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) {
        setOpen(false);
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setOpen(false);
        toggle.focus();
      }
    });

    document.addEventListener("click", function (event) {
      if (
        toggle.getAttribute("aria-expanded") === "true" &&
        !nav.contains(event.target) &&
        !toggle.contains(event.target)
      ) {
        setOpen(false);
      }
    });
  }

  /* ----------------------------------------------------------------------
     WhatsApp forms
     ---------------------------------------------------------------------- */

  function buildMessage(pairs) {
    return pairs
      .filter(function (pair) {
        return pair[1] && String(pair[1]).trim() !== "";
      })
      .map(function (pair) {
        return pair[0] + ": " + String(pair[1]).trim();
      })
      .join("\n");
  }

  function openWhatsApp(text) {
    var url =
      "https://wa.me/" + PHONE_INTL + "?text=" + encodeURIComponent(text);
    window.open(url, "_blank", "noopener,noreferrer");
  }

  function bindForm(form) {
    var status = form.querySelector(".form-status");
    var opener = form.querySelector("[data-wa-open]");

    var say = function (message, state) {
      if (!status) return;
      status.textContent = message;
      status.setAttribute("data-state", state || "");
    };

    form.addEventListener("submit", function (event) {
      event.preventDefault();

      if (!form.reportValidity()) {
        return;
      }

      var data = new FormData(form);
      var lines = [];
      var prefix = form.getAttribute("data-wa-prefix") || "";

      if (prefix) {
        lines.push(prefix, "");
      }

      form.querySelectorAll("[data-wa-field]").forEach(function (field) {
        var label = field.getAttribute("data-wa-field");
        var value = data.get(field.name);
        if (value) {
          lines.push(label + ": " + value);
        }
      });

      var text = lines.join("\n");
      var preview = form.querySelector("[data-wa-preview]");

      if (preview) {
        preview.textContent = text;
        preview.hidden = false;
      }

      say("Opening WhatsApp with your message. Send it there to reach us.", "ok");
      openWhatsApp(text);
    });

    if (opener) {
      opener.addEventListener("click", function () {
        openWhatsApp(
          buildMessage([["Hello SSTG TECH", "I would like to know more about your services."]])
        );
      });
    }
  }

  document.querySelectorAll("[data-wa-form]").forEach(bindForm);
})();
