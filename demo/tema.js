"use strict";

(function() {
  var t = "dark";
  try {
    if (JSON.parse(localStorage.getItem("pcpdemo.theme") || "null") === "light") t = "light";
  } catch (e) {}
  document.documentElement.setAttribute("data-theme", t);
})();