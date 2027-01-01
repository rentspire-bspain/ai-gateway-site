/* Runs as the sidebar is parsed, so a visitor who opened the sidebar gets it open with no shift. boundview.com only. */
try { if (localStorage.getItem("bv-rail") === "open" && window.innerWidth > 768) document.getElementById("sidebar").classList.remove("collapsed"); } catch (e) {}
