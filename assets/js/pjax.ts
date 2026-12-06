/*
MIT License

Copyright (c) 2024 D-Sketon

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
function loadScripts(scripts: HTMLScriptElement[], index: number) {
  if (index < scripts.length) {
    const script = scripts[index];
    const src = script.getAttribute("src");

    const loadScript = (scriptContent?: string) => {
      return new Promise<void>((resolve, reject) => {
        const scriptElement = document.createElement("script");
        if (script.type) {
          scriptElement.type = script.type;
        }
        if (script.src) {
          scriptElement.src = script.src;
          if (script.integrity) {
            scriptElement.integrity = script.integrity;
          }
          if (script.crossOrigin) {
            scriptElement.crossOrigin = script.crossOrigin;
          }
          scriptElement.onload = resolve as any;
          scriptElement.onerror = reject;
        }
        if (scriptContent) {
          scriptElement.text = scriptContent;
        }
        document.head.appendChild(scriptElement);
        if (!script.src) {
          resolve();
        }
      });
    };

    (src ? loadScript() : loadScript(script.text))
      .then(() => loadScripts(scripts, index + 1))
      .catch((error) => {
        console.error(
          `Failed to load script: ${src || "inline script"}`,
          error,
        );
        loadScripts(scripts, index + 1);
      });
  }
}
// Adapted from Reimu's pjax.ts to keep the player across both site languages.
if (window.Pjax) {
  const base = new URL(window.siteConfig.base);
  const basePath = base.pathname.replace(/\/?$/, "/");
  const mobileMenuLinks = "#mobile-nav a.sidebar-menu-link-dummy";
  const isInternalLink = (link: HTMLAnchorElement) => {
    const url = new URL(link.href, location.href);
    // Hugo also emits taxonomy links without a trailing slash.
    const lastSegment = url.pathname.split("/").at(-1);
    return !link.target && !link.hasAttribute("download") &&
      url.origin === location.origin && url.pathname.startsWith(basePath) &&
      (!lastSegment?.includes(".") || lastSegment.endsWith(".html"));
  };
  Pjax.prototype.getElements = function (root: ParentNode) {
    return [...root.querySelectorAll<HTMLAnchorElement>("a[href]")].filter(
      (link) => isInternalLink(link) && !link.matches(mobileMenuLinks),
    );
  };
  const navigation = new window.Pjax({
    selectors: [
      "#header>img",
      "#header>picture",
      "head title",
      'head link[rel="canonical"]',
      "#re1nl-language",
      "#header-nav .main-nav-link-wrap",
      "#sub-nav",
      "#footer-info",
      "#header-title",
      "#subtitle-wrap",
      "#main",
      "#content",
      ".sidebar-widget",
      ".sidebar-wrapper",
      ".sidebar-wrapper-container",
      "#mobile-nav",
      "#lazy-script",
      "#i18n-nav",
    ],
    switches: {
      ".sidebar-wrapper-container": function (oldEl, newEl) {
        oldEl.className = newEl.className;
        this.onSwitch();
      },
      "#content": function (oldEl, newEl) {
        // for sidebar change
        oldEl.className = newEl.className;
        this.onSwitch();
      },
      'head link[rel="canonical"]': Pjax.switches.outerHTML,
      "#re1nl-language": Pjax.switches.outerHTML,
      "#header-nav .main-nav-link-wrap": Pjax.switches.outerHTML,
      "#sub-nav": function (oldEl, newEl) {
        oldEl.querySelector("#nav-rss-link")?.remove();
        const rss = newEl.querySelector("#nav-rss-link");
        if (rss) oldEl.prepend(rss);
        this.onSwitch();
      },
      // Replacing the nodes also clears the previous page's image and inline styles.
      "#header>img": Pjax.switches.outerHTML,
      "#header>picture": Pjax.switches.outerHTML,
      "#header-title": Pjax.switches.outerHTML,
      "#subtitle-wrap": Pjax.switches.outerHTML,
      "#main": function (oldEl, newEl) {
        // The success handler re-executes scripts marked data-pjax after the swap.
        const scripts = [...newEl.querySelectorAll("script:not([data-pjax])")];
        loadScripts(scripts, 0);
        oldEl.outerHTML = newEl.outerHTML;
        this.onSwitch();
      },
      "#mobile-nav": Pjax.switches.outerHTML,
      "#lazy-script": function (oldEl, newEl) {
        const scripts = [...newEl.querySelectorAll("script:not([data-pjax])")];
        loadScripts(scripts, 0);
        oldEl.innerHTML = newEl.innerHTML;
        this.onSwitch();
      },
    },
    cacheBust: false,
  });
  // Reimu rebinds each mobile menu link's click handler after navigation.
  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey ||
        event.ctrlKey || event.shiftKey || event.altKey || !(event.target instanceof Element)) return;
    const link = event.target.closest<HTMLAnchorElement>(mobileMenuLinks);
    if (!link || !isInternalLink(link)) return;
    event.preventDefault();
    if (link.href !== location.href) navigation.loadUrl(link.href, { triggerElement: link });
  });
  window.addEventListener("re1nl:refresh-links", () => navigation.refresh());
}

window.addEventListener("pjax:success", () => {
  _$$("script[data-pjax]").forEach((element) => {
    const {
      textContent,
      parentNode,
      id,
      className,
      type,
      src,
      dataset,
      integrity,
      crossOrigin,
    } = element as HTMLScriptElement;
    const code = textContent || "";
    const script = document.createElement("script");

    id && (script.id = id);
    className && (script.className = className);
    type && (script.type = type);
    dataset.pjax !== undefined && (script.dataset.pjax = "");
    integrity && (script.integrity = integrity);
    crossOrigin && (script.crossOrigin = crossOrigin);

    if (src) {
      script.src = src;
      script.async = false; // Force synchronous loading of peripheral JS
    } else if (code) {
      script.textContent = code;
    }
    parentNode?.replaceChild(script, element);
  });
});
window.addEventListener("pjax:complete", () => {
  _$("#header-nav")?.classList.remove("header-nav-hidden");
  const mode = window.localStorage.getItem("dark_mode");
  document.body.dispatchEvent(
    new CustomEvent("reimu:theme-set", {
      detail: {
        isDark:
          mode === "true" ||
          (mode === "auto" &&
            window.matchMedia("(prefers-color-scheme: dark)").matches),
        mode: mode || "auto",
      },
    })
  );
  // destroy waline
  if (window.walineInstance) {
    window.walineInstance.destroy();
    window.walineInstance = null;
  }
});
window.addEventListener("pjax:send", () => {
  // destroy panZoom
  if (window.__panZoomList) {
    window.__panZoomList.forEach((panZoom) => panZoom.destroy());
    window.__panZoomList = [];
  }
});
if (window.startLoading) window.addEventListener("pjax:send", startLoading!);
if (window.endLoading) window.addEventListener("pjax:complete", endLoading!);
if (window.aosInit) window.addEventListener("pjax:success", aosInit!);
