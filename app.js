(function () {
  "use strict";

  var CFG = window.CRYSTAL_CONFIG || {};
  var keys = { customers: "crystal_customers", bookings: "crystal_bookings", events: "crystal_events", inspiration: "crystal_inspiration", captions: "crystal_captions", products: "crystal_products", story: "crystal_story", home: "crystal_home", accounts: "crystal_accounts", cart: "crystal_cart", rememberedEmail: "crystal_remembered_email" };
  var supabaseRememberKey = "crystal_remember_online_session";
  var currencyPreferenceKey = "crystal_display_currency";
  var supportedCurrencies = ["NGN", "EUR", "USD", "GBP"];
  var selectedCurrency = "NGN";
  var exchangeRates = { NGN: 1 };
  var exchangeRateError = "";
  var consultationFeeNgn = Number(CFG.consultationFeeNgn) || 15000;
  var consultationFeeError = "";
  var publishedContent = {};
  var publishedContentLoaded = false;
  var publishedContentError = "";
  var githubToken = "";
  var supabaseClient = null;
  var passwordRecoveryActive = new URLSearchParams(location.hash.slice(1)).get("type") === "recovery"
    || new URLSearchParams(location.search).get("type") === "recovery";
  var turnstileScriptPromise = null;
  var supabaseUser = null;
  var supabaseProfile = null;
  var supabaseSavedIds = [];
  var supabaseCartRows = [];
  var supabaseInitializationError = "";
  var supabaseAccountError = "";
  var works = [
    { id: "afterglow", name: "Afterglow", category: "Evening", image: "assets/img-2.jpg", tagline: "A little midnight magic.", recipient: "the woman who owns the room.", description: "An emerald lace silhouette with thoughtful details for the moments that deserve a little extra sparkle.", relatedAccessories: ["aso-oke-clutch", "cowrie-necklace", "beaded-headwrap"] },
    { id: "aster", name: "Aster", category: "Celebration", image: "assets/img-1iu.jpg", images: ["assets/img-1iu.jpg", "assets/img-1.jpg"], tagline: "The joy is in the details.", recipient: "her next beautiful beginning.", description: "A playful, sculpted look made for dancing, celebrating, and feeling completely yourself.", relatedAccessories: ["ankara-scrunchies", "beaded-headwrap", "cowrie-necklace"] },
    { id: "solenne", name: "Solenne", category: "Occasion", image: "assets/img-1.jpg", images: ["assets/img-1.jpg", "assets/img-1iu.jpg"], tagline: "Colour with a point of view.", recipient: "the woman who brings the colour.", description: "A bold print and a beautifully considered shape, designed to turn an entrance into a moment.", relatedAccessories: ["adire-tote", "ankara-scrunchies", "aso-oke-clutch"] },
    { id: "celeste", name: "Celeste", category: "Celebration", image: "assets/img-3.jpg", tagline: "Softness, with a little fire.", recipient: "the one celebrating herself.", description: "Romantic lace and a confident silhouette, balanced with the details that make it yours.", relatedAccessories: ["beaded-headwrap", "cowrie-necklace", "aso-oke-clutch"] },
    { id: "sunday-light", name: "Sunday Light", category: "Occasion", image: "assets/img-1iu.jpg", images: ["assets/img-1iu.jpg", "assets/img-1.jpg"], tagline: "A reason to make a memory.", recipient: "a day she’ll talk about forever.", description: "A made-to-measure occasion look with a graceful line and room for your own signature.", relatedAccessories: ["cowrie-necklace", "ankara-scrunchies", "adire-tote"] },
    { id: "the-gathering", name: "The Gathering", category: "Evening", image: "assets/img-2.jpg", tagline: "Made for all the right reasons.", recipient: "the woman bringing everyone together.", description: "A statement-making evening piece, imagined around your occasion, your palette, and your point of view.", relatedAccessories: ["aso-oke-clutch", "adire-tote", "beaded-headwrap"] }
  ];
  var accessories = [
    { id: "aso-oke-clutch", name: "Aso Oke Clutch", category: "Bags", type: "clutch", price: 18000, tagline: "A little heirloom in the making." },
    { id: "beaded-headwrap", name: "Beaded Headwrap", category: "Hair", type: "headwrap", price: 9500, tagline: "A sparkle for your everyday." },
    { id: "adire-tote", name: "Adire Tote", category: "Bags", type: "tote", price: 16500, tagline: "Carry a little colour with you." },
    { id: "cowrie-necklace", name: "Cowrie Statement Necklace", category: "Jewellery", type: "necklace", price: 12000, tagline: "A keepsake with a story." },
    { id: "ankara-scrunchies", name: "Ankara Scrunchie Set", category: "Hair", type: "scrunchie", price: 6500, tagline: "Small joy, tied up in a bow." }
  ];
  var storyDefaults = {
    copy: {
      heroEyebrow: "OUR STORY · BUKOLA CRYSTAL ATELIER",
      heroTitle: "The woman is the beginning.",
      heroTitleAccent: "The story is the design.",
      heroIntro: "Every look starts with a person, a moment and the feeling she wants to carry with her.",
      ribbon: "HER STORY ✦ YOUR MOMENT ✦ MADE WITH CARE ✦ A LITTLE SPARKLE ✦ HER STORY ✦ YOUR MOMENT ✦ MADE WITH CARE ✦ A LITTLE SPARKLE ✦",
      chapterOneEyebrow: "HOW IT BEGINS",
      chapterOneHeading: "First, we listen to",
      chapterOneAccent: "your story.",
      chapterOneParagraphOne: "A celebration, a new beginning, or a day you simply want to feel like yourself—what matters to you is where the design starts.",
      chapterOneParagraphTwo: "We talk through the occasion, the details you love and how you want to feel. From there, your idea begins to take shape as a custom look made around you.",
      chapterOneImageNote: "A moment\nmade hers.",
      chapterOneLink: "Bring us your idea",
      chapterTwoEyebrow: "THE CRAFT",
      chapterTwoHeading: "From the first idea",
      chapterTwoAccent: "to the final fitting.",
      chapterTwoParagraphOne: "We bring your inspiration into the design process, shaping the silhouette, colour and details around the person who will wear it.",
      chapterTwoParagraphTwo: "Each fitting gives us a chance to refine the feel and finish, so your custom piece feels considered, comfortable and unmistakably yours.",
      chapterTwoImageNote: "Thought through.\nMade with care.",
      chapterTwoLink: "Plan a fitting",
      chapterThreeEyebrow: "THE FINISHING TOUCH",
      chapterThreeHeading: "Details that feel",
      chapterThreeAccent: "like you.",
      chapterThreeParagraphOne: "The right finishing touch can bring the whole look together. Explore thoughtful accessories, or tell us what would make your outfit feel complete.",
      chapterThreeParagraphTwo: "Whether you have a clear picture in mind or are still finding the words for it, there is room to make something personal.",
      chapterThreeImageNote: "The little things\nmake it yours.",
      chapterThreeLink: "Explore accessories",
      valueOneTitle: "Designed around you",
      valueOneText: "Your occasion, your point of view.",
      valueTwoTitle: "Made with care",
      valueTwoText: "Thoughtful details at every fitting.",
      valueThreeTitle: "Finished with feeling",
      valueThreeText: "A look that stays with you.",
      journeyEyebrow: "A CUSTOM LOOK, STEP BY STEP",
      journeyHeading: "From your first thought",
      journeyAccent: "to your moment.",
      stepOneTitle: "Share the idea",
      stepOneText: "Tell us what you are celebrating and what you have in mind.",
      stepTwoTitle: "Shape the design",
      stepTwoText: "We talk through the silhouette, details and direction together.",
      stepThreeTitle: "Make it yours",
      stepThreeText: "At your fitting, we refine the look around you.",
      stepFourTitle: "Step into the moment",
      stepFourText: "Your finished look is ready for the story ahead.",
      closingEyebrow: "WHEN YOU’RE READY",
      closingHeading: "Your story belongs",
      closingAccent: "in the details.",
      closingIntro: "Start with a fitting or tell us what you would love to create.",
      closingFittingLink: "Book a fitting",
      closingDesignLink: "Start a custom design"
    },
    images: {
      chapterOneImage: "assets/img-2.jpg",
      chapterTwoImage: "assets/img-1iu.jpg",
      chapterThreeImage: "assets/img-3.jpg"
    },
    alts: {
      chapterOneAlt: "An occasion look created for a memorable moment",
      chapterTwoAlt: "A colourful custom outfit with carefully finished details",
      chapterThreeAlt: "A softly detailed occasionwear look from the atelier"
    }
  };
  var homeDefaults = {
    hero: {
      eyebrow: "BUKOLA CRYSTAL ATELIER · LAGOS",
      title: "Modern Femininity",
      titleAccent: "sculpted in luxury",
      primaryLabel: "Explore the collection",
      primaryHref: "women.html",
      secondaryLabel: "Book a fitting",
      secondaryHref: "book.html",
      slides: [
        { image: "assets/hero-gown.jpg", alt: "A sparkling white beaded couture gown", caption: "A little magic, stitched by hand." },
        { image: "assets/admin-upload-mwx1va7o-xampu0.jpg", alt: "A custom occasion look from the atelier", caption: "Made for her moment." },
        { image: "assets/admin-upload-mwxs3seu-l1htqf.jpg", alt: "A richly detailed evening look", caption: "Details worth remembering." },
        { image: "assets/admin-upload-mwxun5a6-mpaptk.jpg", alt: "A colourful made-to-measure design", caption: "Colour with a point of view." },
        { image: "assets/admin-upload-mwxv8smo-sjs6dg.jpg", alt: "A graceful occasionwear silhouette", caption: "Thoughtfully made, just for her." }
      ]
    },
    intro: {
      eyebrow: "BUKOLA CRYSTAL, IN A NUTSHELL",
      title: "For the woman who was",
      titleAccent: "never meant to blend in.",
      video: "",
      poster: "assets/img-2.jpg"
    },
    wornSparkle: {
      eyebrow: "WORN IN SPARKLE",
      title: "Real moments,",
      titleAccent: "made unforgettable.",
      intro: "",
      linkLabel: "Explore the collection",
      linkHref: "women.html",
      looks: [
        { id: "atelier-muse", name: "The Atelier Muse", detail: "A custom look for her moment", image: "assets/admin-upload-mwx1va7o-xampu0.jpg", alt: "A custom Bukola Crystal occasion look" },
        { id: "celebration-muse", name: "The Celebration Muse", detail: "Made to move, made to remember", image: "assets/admin-upload-mwxun5a6-mpaptk.jpg", alt: "A colourful made-to-measure Bukola Crystal look" },
        { id: "evening-muse", name: "The Evening Muse", detail: "A little sparkle, all her own", image: "assets/admin-upload-mwxs3seu-l1htqf.jpg", alt: "An evening look from Bukola Crystal Atelier" }
      ]
    }
  };
  var accessoryPlaceholderImages = ["assets/img-1.jpg", "assets/img-1iu.jpg", "assets/img-2.jpg", "assets/img-3.jpg"];
  var $ = function (selector, root) { return (root || document).querySelector(selector); };
  var $$ = function (selector, root) { return Array.prototype.slice.call((root || document).querySelectorAll(selector)); };

  function read(key, fallback) {
    if (publishedContentLoaded) {
      var contentKey = key === keys.products ? "products" : key === keys.story ? "story" : key === keys.home ? "home" : key === keys.captions ? "captions" : "";
      if (contentKey && Object.prototype.hasOwnProperty.call(publishedContent, contentKey)) return publishedContent[contentKey];
    }
    try {
      var value = localStorage.getItem(key);
      return value ? JSON.parse(value) : fallback;
    } catch (error) {
      return fallback;
    }
  }
  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      return false;
    }
  }
  function contentApiUrl(path) {
    var github = CFG.github || {};
    var encodedPath = path.split("/").map(encodeURIComponent).join("/");
    return "https://api.github.com/repos/" + encodeURIComponent(github.owner || "") + "/" + encodeURIComponent(github.repository || "") + "/contents/" + encodedPath;
  }
  function loadPublishedContent() {
    var file = (CFG.github && CFG.github.contentFile) || "site-content.json";
    return fetch(file, { cache: "no-store" }).then(function (response) {
      if (!response.ok) throw new Error("Could not load shared site content (" + response.status + ").");
      return response.json();
    }).then(function (content) {
      if (!content || typeof content !== "object" || Array.isArray(content)) throw new Error("The shared site content file is not valid JSON data.");
      publishedContent = content;
      publishedContentLoaded = true;
    });
  }
  function githubApiRequest(method, path, body) {
    var headers = {
      Accept: "application/vnd.github+json",
      Authorization: "Bearer " + githubToken,
      "X-GitHub-Api-Version": "2022-11-28"
    };
    var options = { method: method, headers: headers };
    if (method === "GET") options.cache = "no-store";
    if (body) {
      headers["Content-Type"] = "application/json";
      options.body = JSON.stringify(body);
    }
    return fetch(path, options).then(function (response) {
      return response.text().then(function (text) {
        var result = {};
        if (text) {
          try { result = JSON.parse(text); }
          catch (error) { result = { message: text }; }
        }
        if (!response.ok) {
          var failure = new Error(result.message || "GitHub rejected the request (" + response.status + ").");
          failure.status = response.status;
          throw failure;
        }
        return result;
      });
    });
  }
  function getGitHubFile(path) {
    var branch = (CFG.github && CFG.github.branch) || "main";
    return githubApiRequest("GET", contentApiUrl(path) + "?ref=" + encodeURIComponent(branch));
  }
  function supabaseIsConfigured() {
    var config = CFG.supabase || {};
    return !!(config.url && config.publishableKey);
  }
  function loadSupabaseSdk() {
    if (window.supabase && typeof window.supabase.createClient === "function") return Promise.resolve();
    return new Promise(function (resolve, reject) {
      var script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
      script.onload = function () {
        if (window.supabase && typeof window.supabase.createClient === "function") resolve();
        else reject(new Error("The Supabase client library did not load correctly."));
      };
      script.onerror = function () { reject(new Error("Could not load the Supabase client library.")); };
      document.head.appendChild(script);
    });
  }
  function supabaseAuthStorage() {
    return localStorage.getItem(supabaseRememberKey) === "false" ? sessionStorage : localStorage;
  }
  var supabaseSessionStorage = {
    getItem: function (key) {
      return supabaseAuthStorage().getItem(key);
    },
    setItem: function (key, value) {
      var remember = localStorage.getItem(supabaseRememberKey) !== "false";
      var destination = remember ? localStorage : sessionStorage;
      var other = remember ? sessionStorage : localStorage;
      other.removeItem(key);
      destination.setItem(key, value);
    },
    removeItem: function (key) {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    }
  };
  function setSupabaseRememberPreference(form) {
    var checkbox = $('input[name="rememberMe"]', form);
    localStorage.setItem(supabaseRememberKey, String(!!(checkbox && checkbox.checked)));
  }
  function addRememberMeCheckbox(form, checked) {
    if (!form) return;
    var label = document.createElement("label");
    label.className = "consent-row";
    var checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.name = "rememberMe";
    checkbox.checked = !!checked;
    var text = document.createElement("span");
    text.textContent = "Remember me";
    label.appendChild(checkbox);
    label.appendChild(text);
    var submit = $('button[type="submit"]', form) || $("button", form);
    if (submit) form.insertBefore(label, submit);
  }
  function initializeSupabase() {
    if (!supabaseIsConfigured()) return Promise.resolve();
    return loadSupabaseSdk().then(function () {
      var config = CFG.supabase;
      supabaseClient = window.supabase.createClient(config.url, config.publishableKey, {
        auth: { persistSession: true, storage: supabaseSessionStorage }
      });
      return supabaseClient.auth.getSession();
    }).then(function (result) {
      if (result.error) throw result.error;
      supabaseUser = result.data.session ? result.data.session.user : null;
      if (supabaseUser) return loadSupabaseAccountData();
    });
  }
  function loadSupabaseAccountData() {
    if (!supabaseClient || !supabaseUser) return Promise.resolve();
    return Promise.all([
      supabaseClient.from("profiles").select("full_name, phone, street_address, landmark, city, region, postal_code, country, measurement_unit, measurements").eq("id", supabaseUser.id).maybeSingle(),
      supabaseClient.from("saved_inspiration").select("product_id").eq("user_id", supabaseUser.id),
      supabaseClient.from("cart_items").select("product_id, quantity").eq("user_id", supabaseUser.id)
    ]).then(function (results) {
      results.forEach(function (result) { if (result.error) throw result.error; });
      supabaseProfile = results[0].data || { full_name: "", phone: "", street_address: "", landmark: "", city: "", region: "", postal_code: "", country: "Nigeria", measurement_unit: "cm", measurements: {} };
      supabaseSavedIds = (results[1].data || []).map(function (row) { return row.product_id; });
      supabaseCartRows = results[2].data || [];
      updateCartBadge();
    });
  }
  function utf8Base64(value) {
    var bytes = new TextEncoder().encode(value);
    var binary = "";
    bytes.forEach(function (byte) { binary += String.fromCharCode(byte); });
    return window.btoa(binary);
  }
  function parseGitHubContentFile(file) {
    if (!file || !file.content) throw new Error("GitHub did not return the shared content file.");
    var binary = window.atob(file.content.replace(/\s/g, ""));
    var bytes = new Uint8Array(binary.length);
    for (var index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    var content = JSON.parse(new TextDecoder().decode(bytes));
    if (!content || typeof content !== "object" || Array.isArray(content)) throw new Error("The shared content file is not valid JSON data.");
    return content;
  }
  function normalizeAccessoryImages() {
    accessories.forEach(function (item, index) {
      var images = itemImages(item).filter(function (image, imageIndex, allImages) {
        return allImages.indexOf(image) === imageIndex;
      });
      for (var offset = 0; images.length < 3 && offset < accessoryPlaceholderImages.length; offset += 1) {
        var placeholder = accessoryPlaceholderImages[(index + offset) % accessoryPlaceholderImages.length];
        if (images.indexOf(placeholder) === -1) images.push(placeholder);
      }
      item.images = images;
      if (images.length) item.image = images[0];
    });
  }
  function installPublishedContent(content) {
    publishedContent = content;
    publishedContentLoaded = true;
    var catalog = read(keys.products, null);
    if (catalog && Array.isArray(catalog.works) && Array.isArray(catalog.accessories)) {
      works = catalog.works;
      accessories = catalog.accessories;
    }
    normalizeAccessoryImages();
  }
  function saveGitHubFile(path, content, message) {
    var branch = (CFG.github && CFG.github.branch) || "main";
    function put(sha) {
      var body = {
        message: message,
        content: utf8Base64(content),
        branch: branch
      };
      if (sha) body.sha = sha;
      return githubApiRequest("PUT", contentApiUrl(path), body);
    }
    return getGitHubFile(path).then(function (file) {
      return put(file.sha);
    }, function (error) {
      if (error.status !== 404) throw error;
      return put("");
    }).catch(function (error) {
      if (error.status !== 409) throw error;
      return getGitHubFile(path).then(function (file) {
        return put(file.sha);
      });
    });
  }
  function publishMedia(source) {
    var mediaData = /^data:(image\/jpeg|video\/mp4|video\/webm);base64,([A-Za-z0-9+/=]+)$/.exec(source);
    if (!mediaData) return Promise.resolve(source);
    var github = CFG.github || {};
    var extension = mediaData[1] === "video/mp4" ? "mp4" : mediaData[1] === "video/webm" ? "webm" : "jpg";
    var path = "assets/admin-upload-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8) + "." + extension;
    var branch = github.branch || "main";
    return githubApiRequest("PUT", contentApiUrl(path), {
      message: "Add media uploaded from studio admin",
      content: mediaData[2],
      branch: branch
    }).then(function () { return path; });
  }
  function publishImages(value, uploaded) {
    if (typeof value === "string" && /^data:(image\/jpeg|video\/mp4|video\/webm);base64,/.test(value)) {
      if (!uploaded[value]) {
        uploaded[value] = publishMedia(value);
      }
      return uploaded[value];
    }
    if (Array.isArray(value)) {
      var result = [];
      return value.reduce(function (chain, entry, index) {
        return chain.then(function () {
          return publishImages(entry, uploaded).then(function (published) {
            result[index] = published;
          });
        });
      }, Promise.resolve()).then(function () { return result; });
    }
    if (value && typeof value === "object") {
      var result = {};
      return Object.keys(value).reduce(function (chain, key) {
        return chain.then(function () {
          return publishImages(value[key], uploaded).then(function (published) { result[key] = published; });
        });
      }, Promise.resolve()).then(function () { return result; });
    }
    return Promise.resolve(value);
  }
  function publishSiteContent(changes) {
    if (!githubToken) return Promise.reject(new Error("Connect GitHub before saving changes to the live site."));
    var content = {
      products: { works: works, accessories: accessories },
      story: getStoryContent(),
      home: getHomeContent(),
      captions: read(keys.captions, {})
    };
    Object.keys(changes).forEach(function (key) { content[key] = changes[key]; });
    var file = (CFG.github && CFG.github.contentFile) || "site-content.json";
    return publishImages(content, {}).then(function (published) {
      return saveGitHubFile(file, JSON.stringify(published, null, 2) + "\n", "Publish studio content changes").then(function () {
        var storedContent = published;
        publishedContent = storedContent;
        publishedContentLoaded = true;
        if (storedContent.products) {
          works = storedContent.products.works;
          accessories = storedContent.products.accessories;
          write(keys.products, storedContent.products);
        }
        if (storedContent.story) write(keys.story, storedContent.story);
        if (storedContent.home) write(keys.home, storedContent.home);
        if (storedContent.captions) write(keys.captions, storedContent.captions);
        applyHomeContent();
        return storedContent;
      });
    });
  }
  function setGitHubStatus(message) {
    var status = $("#github-publish-status");
    if (status) status.textContent = message;
  }
  function setAdminAccess(connected) {
    var root = $("#admin-root");
    if (!root) return;
    var activeTab = $(".admin-tab.active", root);
    var ordersTab = $('.admin-tab[data-tab="orders"]', root);
    if (!connected && supabaseIsConfigured() && ordersTab) {
      activeTab = ordersTab;
      $$(".admin-tab", root).forEach(function (tab) {
        tab.classList.toggle("active", tab === ordersTab);
        var visible = tab === ordersTab;
        tab.hidden = !visible;
        tab.style.display = visible ? "" : "none";
      });
    } else {
      $$(".admin-tab", root).forEach(function (tab) {
        tab.hidden = false;
        tab.style.display = "";
      });
    }
    var ordersSelected = activeTab && activeTab.dataset.tab === "orders";
    Array.prototype.slice.call(root.children).forEach(function (element) {
      if (element.classList.contains("admin-section")) {
        var visible = (connected && activeTab && element.id === "admin-" + activeTab.dataset.tab)
          || (!connected && ordersSelected && element.id === "admin-orders");
        element.hidden = !visible;
        element.style.display = visible ? "" : "none";
      } else if (element.classList.contains("admin-tabs")) {
        var tabsVisible = connected || supabaseIsConfigured();
        element.hidden = !tabsVisible;
        element.style.display = tabsVisible ? "" : "none";
      } else if (element.classList.contains("admin-head") || element.classList.contains("admin-note")) {
        element.hidden = !connected;
        element.style.display = connected ? "" : "none";
      }
    });
  }
  function setupGitHubPublisher(root) {
    var github = CFG.github || {};
    root.insertAdjacentHTML("afterbegin", '<section class="admin-panel github-publisher"><p class="eyebrow">LIVE STOREFRONT PUBLISHING</p><h2>Connect to GitHub</h2><p class="catalog-help">Enter a fine-grained token with <b>Contents: read and write</b> access to ' + escapeHtml((github.owner || "") + "/" + (github.repository || "")) + ' on <b>' + escapeHtml(github.branch || "main") + '</b> to access the dashboard and publish changes. The token stays in this tab’s memory and is cleared when you disconnect or close the page; it is never saved to the site.</p><p class="admin-note">GitHub Pages cannot provide server-side authentication. Anyone with this token can publish to the repository, so use a narrowly scoped token only on a trusted device.</p><form id="github-publisher-form" class="product-form"><label>Fine-grained GitHub token<input name="token" type="password" autocomplete="new-password" spellcheck="false" required></label><div class="product-form-actions"><button class="button" type="submit">Connect <span>↗</span></button><button class="admin-btn" id="github-disconnect" type="button" hidden>Disconnect</button><span id="github-publish-status" aria-live="polite">' + escapeHtml(publishedContentError || "Dashboard locked. Connect GitHub to continue.") + '</span></div></form></section>');
    var form = $("#github-publisher-form", root);
    var disconnect = $("#github-disconnect", root);
    var connectButton = $('button[type="submit"]', form);
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var token = String(form.elements.token.value || "").trim();
      if (!token) return;
      githubToken = token;
      form.elements.token.value = "";
      connectButton.disabled = true;
      setGitHubStatus("Checking repository access…");
      getGitHubFile(github.contentFile || "site-content.json").then(function (file) {
        installPublishedContent(parseGitHubContentFile(file));
        renderCollection();
        applyHomeContent();
        applyStoryContent();
        refreshAdmin();
        renderCatalogEditor();
        renderCaptionEditor();
        renderStoryEditor();
        renderHomeEditor();
        setAdminAccess(true);
        disconnect.hidden = false;
        form.elements.token.required = false;
        connectButton.textContent = "Connected";
        setGitHubStatus("Connected to " + (github.owner || "") + "/" + (github.repository || "") + ". Read access verified; write access is checked when publishing.");
      }).catch(function (error) {
        githubToken = "";
        disconnect.hidden = true;
        form.elements.token.required = true;
        connectButton.disabled = false;
        connectButton.textContent = "Connect";
        setGitHubStatus("Could not connect: " + error.message);
      });
    });
    disconnect.addEventListener("click", function () {
      githubToken = "";
      disconnect.hidden = true;
      form.elements.token.required = true;
      connectButton.disabled = false;
      connectButton.textContent = "Connect";
      setAdminAccess(false);
      setGitHubStatus("Disconnected. Connect again to publish changes.");
    });
  }
  function compressImageFile(file) {
    return new Promise(function (resolve, reject) {
      var image = new Image();
      var objectUrl = URL.createObjectURL(file);
      function release() { URL.revokeObjectURL(objectUrl); }
      image.onload = function () {
        try {
          var scale = Math.min(1, 1200 / Math.max(image.width, image.height));
          var canvas = document.createElement("canvas");
          canvas.width = Math.round(image.width * scale);
          canvas.height = Math.round(image.height * scale);
          var context = canvas.getContext("2d");
          if (!context) throw new Error("Image processing is unavailable in this browser.");
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          var imageData = canvas.toDataURL("image/jpeg", 0.84);
          release();
          resolve(imageData);
        } catch (error) {
          release();
          reject(error);
        }
      };
      image.onerror = function () {
        release();
        reject(new Error("The selected file could not be read as an image."));
      };
      image.src = objectUrl;
    });
  }
  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  }
  function paymentErrorMessage(error) {
    var fallback = error && error.message ? error.message : "The payment request failed.";
    var context = error && error.context;
    if (!context || typeof context.clone !== "function") return Promise.resolve(fallback);
    return Promise.resolve().then(function () {
      return context.clone().json();
    }).then(function (body) {
      return body && typeof body.error === "string" && body.error.trim() ? body.error : fallback;
    }).catch(function () {
      return fallback;
    });
  }
  function diamondOMarkup() {
    return '<span class="diamond-o" role="img" aria-label="O"><svg viewBox="0 0 20 24" aria-hidden="true"><path d="M4 2h12l4 6-10 14L0 8z" fill="#a2475d"/><path d="M4 2 7 8h6l3-6M0 8h20M7 8l3 14 3-14" fill="none" stroke="#f4efe6" stroke-width="1"/></svg></span>';
  }
  function brandTextMarkup(value) {
    return escapeHtml(value).replace(/\b(Bukola|Halima)\b/gi, function (word) {
      var uppercase = word === word.toUpperCase();
      var capitalized = word.charAt(0) === word.charAt(0).toUpperCase();
      return (uppercase ? "BUK" : capitalized ? "Buk" : "buk") + diamondOMarkup() + (uppercase ? "LA" : "la");
    });
  }
  function record(type, item, extra) {
    var events = read(keys.events, []);
    events.push({ type: type, item: item || "", page: document.body.dataset.page || "", at: new Date().toISOString(), extra: extra || "" });
    return write(keys.events, events.slice(-5000));
  }
  function saveCustomer(details, source) {
    var customers = read(keys.customers, []);
    var email = (details.email || "").trim().toLowerCase();
    var phone = (details.phone || "").replace(/\s+/g, "");
    var found = customers.find(function (customer) {
      return (email && customer.email.toLowerCase() === email) || (phone && customer.phone.replace(/\s+/g, "") === phone);
    });
    if (found) {
      found.name = details.name.trim();
      if (email) found.email = email;
      if (phone) found.phone = details.phone.trim();
      found.updatedAt = new Date().toISOString();
      if (source && String(found.source || "").indexOf(source) === -1) found.source = found.source ? found.source + ", " + source : source;
      if (details.emailOptIn) found.emailOptInAt = new Date().toISOString();
    } else {
      found = {
        id: "c-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        name: details.name.trim(),
        email: email,
        phone: details.phone.trim(),
        source: source || "Website",
        emailOptInAt: details.emailOptIn ? new Date().toISOString() : "",
        createdAt: new Date().toISOString()
      };
      customers.unshift(found);
    }
    if (!write(keys.customers, customers)) return null;
    return found;
  }
  function getAccounts() { return read(keys.accounts, []); }
  function currentAccount() {
    var email = sessionStorage.getItem("crystal_current_email") || localStorage.getItem(keys.rememberedEmail) || "";
    return getAccounts().find(function (account) { return account.email === email; }) || null;
  }
  function currentInspiration() {
    if (supabaseUser) return supabaseSavedIds.slice();
    var account = currentAccount();
    return account ? (Array.isArray(account.inspiration) ? account.inspiration : []) : [];
  }
  function wornLookInspirationId(look) { return "worn-look-" + look.id; }
  function savedInspirationItems(ids) {
    return {
      products: works.concat(accessories).filter(function (item) { return ids.indexOf(item.id) !== -1; }),
      wornLooks: getHomeContent().wornSparkle.looks.filter(function (look) {
        return look.image && validStoryImageSource(look.image) && ids.indexOf(wornLookInspirationId(look)) !== -1;
      })
    };
  }
  function savedInspirationCards(saved, badge) {
    return saved.products.map(function (item) {
      return card(item, accessories.indexOf(item) !== -1, badge);
    }).join("") + saved.wornLooks.map(function (look) {
      var id = wornLookInspirationId(look);
      return '<article class="work-card worn-saved-card"><div class="work-image"><img src="' + escapeHtml(look.image) + '" alt="' + escapeHtml(look.alt || look.name) + '" loading="lazy"><span class="work-badge">WORN IN SPARKLE</span><button class="save-inspiration saved" type="button" data-save="' + escapeHtml(id) + '" aria-label="Remove from inspiration" aria-pressed="true">♥</button></div><div class="work-meta"><div class="work-title-row"><h3 class="work-title">' + escapeHtml(look.name) + '</h3></div><p class="work-tagline">' + escapeHtml(look.detail) + '</p></div></article>';
    }).join("");
  }
  function allInspirations() {
    var saved = [];
    getAccounts().forEach(function (account) {
      if (Array.isArray(account.inspiration)) saved = saved.concat(account.inspiration);
    });
    return saved;
  }
  function useAccount(account, remember) {
    account.inspiration = Array.isArray(account.inspiration) ? account.inspiration : [];
    if (!write(keys.accounts, getAccounts().map(function (entry) { return entry.email === account.email ? account : entry; }))) {
      return false;
    }
    try {
      if (remember) {
        localStorage.setItem(keys.rememberedEmail, account.email);
        sessionStorage.removeItem("crystal_current_email");
      } else {
        sessionStorage.setItem("crystal_current_email", account.email);
        localStorage.removeItem(keys.rememberedEmail);
      }
    } catch (error) {
      return false;
    }
    updateCartBadge();
    return true;
  }
  function clearLocalAccountSession() {
    sessionStorage.removeItem("crystal_current_email");
    localStorage.removeItem(keys.rememberedEmail);
    updateCartBadge();
  }
  function passwordHash(password, salt) {
    var bytes = new TextEncoder().encode(password);
    var saltBytes = new TextEncoder().encode(salt);
    return window.crypto.subtle.importKey("raw", bytes, "PBKDF2", false, ["deriveBits"]).then(function (key) {
      return window.crypto.subtle.deriveBits({ name: "PBKDF2", salt: saltBytes, iterations: 120000, hash: "SHA-256" }, key, 256);
    }).then(function (digest) {
      return Array.prototype.map.call(new Uint8Array(digest), function (byte) {
        return byte.toString(16).padStart(2, "0");
      }).join("");
    });
  }
  function newPasswordSalt() {
    var bytes = window.crypto.getRandomValues(new Uint8Array(16));
    return Array.prototype.map.call(bytes, function (byte) {
      return byte.toString(16).padStart(2, "0");
    }).join("");
  }
  function brand() { return CFG.brand || "Bukola Crystal Atelier"; }
  function loadConsultationFee() {
    if (!supabaseClient) return Promise.resolve(false);
    return supabaseClient.from("site_settings")
      .select("value")
      .eq("key", "consultation_fee_ngn")
      .single()
      .then(function (result) {
        if (result.error) throw result.error;
        var fee = Number(result.data && result.data.value);
        if (!Number.isFinite(fee) || fee <= 0) throw new Error("The consultation fee setting is invalid.");
        consultationFeeNgn = fee;
        consultationFeeError = "";
        return true;
      })
      .catch(function (error) {
        consultationFeeError = error.message || "The consultation fee is unavailable.";
        console.error("Could not load consultation fee:", error);
        return false;
      });
  }
  function loadExchangeRates() {
    try {
      var savedCurrency = localStorage.getItem(currencyPreferenceKey);
      if (supportedCurrencies.indexOf(savedCurrency) !== -1) selectedCurrency = savedCurrency;
    } catch (error) {
      exchangeRateError = "Currency preference storage is unavailable.";
    }
    if (!supabaseClient) {
      selectedCurrency = "NGN";
      exchangeRateError = exchangeRateError || "Configure Supabase to load studio-managed exchange rates.";
      return Promise.resolve(false);
    }
    return supabaseClient.functions.invoke("exchange-rates", { method: "GET" }).then(function (result) {
      if (result.error) throw result.error;
      var data = result.data;
      if (!data || !data.rates || Number(data.rates.NGN) !== 1) {
        throw new Error("The studio exchange-rate response is incomplete.");
      }
      exchangeRates = { NGN: 1 };
      supportedCurrencies.forEach(function (currency) {
        var rate = Number(data.rates[currency]);
        if (currency !== "NGN" && Number.isFinite(rate) && rate > 0) exchangeRates[currency] = rate;
      });
      if (selectedCurrency !== "NGN" && !exchangeRates[selectedCurrency]) selectedCurrency = "NGN";
      exchangeRateError = data.missing && data.missing.length
        ? "The studio has not entered today's rate for " + data.missing.join(", ") + "."
        : "";
      return true;
    }).catch(function (error) {
      exchangeRateError = error.message || "Studio-managed exchange rates are unavailable.";
      selectedCurrency = "NGN";
      console.error("Could not load studio exchange rates:", error);
      return false;
    });
  }
  function convertAmount(amount, fromCurrency, toCurrency) {
    var amountNumber = Number(amount);
    var fromRate = Number(exchangeRates[fromCurrency || "NGN"]);
    var toRate = Number(exchangeRates[toCurrency || "NGN"]);
    if (!Number.isFinite(amountNumber) || !Number.isFinite(fromRate) || !Number.isFinite(toRate) || toRate <= 0) return null;
    return amountNumber * fromRate / toRate;
  }
  function formatPrice(value) {
    var currency = exchangeRates[selectedCurrency] ? selectedCurrency : "NGN";
    var amount = convertAmount(value, "NGN", currency);
    if (amount === null) {
      currency = "NGN";
      amount = Number(value);
    }
    return new Intl.NumberFormat(currency === "NGN" ? "en-NG" : "en", {
      style: "currency",
      currency: currency,
      maximumFractionDigits: currency === "NGN" ? 0 : 2
    }).format(amount);
  }
  function formatPaymentAmount(value, currency) {
    var code = supportedCurrencies.indexOf(currency) !== -1 ? currency : "NGN";
    return new Intl.NumberFormat(code === "NGN" ? "en-NG" : "en", {
      style: "currency",
      currency: code,
      maximumFractionDigits: code === "NGN" ? 0 : 2
    }).format(Number(value));
  }
  function paymentMethodsMarkup() {
    var paystackUnavailable = selectedCurrency !== "NGN";
    return '<fieldset class="payment-methods"><legend>Choose payment method</legend><label class="payment-method"><input type="radio" name="paymentProvider" value="flutterwave" checked><span><b>Flutterwave</b><small>Secure online checkout</small></span></label><label class="payment-method' + (paystackUnavailable ? " is-unavailable" : "") + '"><input type="radio" name="paymentProvider" value="paystack"' + (paystackUnavailable ? " disabled" : "") + '><span><b>Paystack</b><small>' + (paystackUnavailable ? "Available for NGN checkout only" : "Secure NGN checkout") + '</small></span></label><label class="payment-method is-unavailable"><input type="radio" name="paymentProvider" value="wise" disabled><span><b>Wise</b><small>Unavailable until Wise Platform is connected</small></span></label></fieldset>';
  }
  function caption(item, field) {
    var captions = read(keys.captions, {});
    return captions[item.id] && captions[item.id][field] ? captions[item.id][field] : item[field];
  }
  function currencySelectorMarkup() {
    var currencyNames = { NGN: "Nigerian naira", EUR: "Euro", USD: "US dollar", GBP: "British pound" };
    var options = supportedCurrencies.map(function (currency) {
      var isAvailable = currency === "NGN" || !!exchangeRates[currency];
      return '<button class="currency-option" type="button" data-currency="' + currency + '"' + (currency === selectedCurrency ? ' aria-pressed="true"' : ' aria-pressed="false"') + (!isAvailable ? " disabled" : "") + '><span class="currency-option-code">' + currency + '</span><span class="currency-option-name">' + currencyNames[currency] + '</span><span class="currency-option-check" aria-hidden="true">✓</span></button>';
    }).join("");
    var hasUnavailableCurrencies = supportedCurrencies.some(function (currency) {
      return currency !== "NGN" && !exchangeRates[currency];
    });
    return '<div class="currency-widget" id="currency-widget"><button class="currency-toggle" id="currency-toggle" type="button" aria-label="Choose pricing currency; currently ' + selectedCurrency + '" aria-controls="currency-menu" aria-expanded="false" title="Pricing currency: ' + selectedCurrency + '"><span class="currency-toggle-code">' + selectedCurrency + '</span></button><div class="currency-menu" id="currency-menu" role="group" aria-label="Pricing currency options" hidden><p class="currency-menu-title">Prices shown in</p>' + options + (hasUnavailableCurrencies ? '<p class="currency-menu-note">' + escapeHtml(exchangeRateError || "Today’s studio rates have not been set for all currencies.") + '</p>' : "") + '</div></div>';
  }

  function header() {
    var current = document.body.dataset.page || "";
    var links = [
      ["index.html", "Home", "home"], ["women.html", "Collection", "women"], ["accessories.html", "Accessories", "accessories"],
      ["design.html", "Custom design", "design"], ["story.html", "Our story", "story"], ["book.html", "Book a fitting", "book"],
      ["account.html", "My inspiration", "account"],
      ["account.html#cart-section", 'My bag <span class="nav-cart-count">' + cartItemCount(currentCartRows()) + "</span>", "cart"]
    ];
    var signedIn = !!(supabaseUser || currentAccount());
    var navLinks = links.map(function (link) {
      var active = current === link[2] || (link[2] === "cart" && current === "account");
      var isCartLink = link[2] === "cart";
      var classes = (active ? "active " : "") + (isCartLink ? "nav-cart-link" : "");
      return '<a href="' + link[0] + '"' + (classes ? ' class="' + classes.trim() + '"' : "") + (isCartLink && !signedIn ? " hidden" : "") + ">" + link[1] + "</a>";
    }).join("");
    var logo = '<a class="brand" href="index.html" aria-label="' + escapeHtml(brand()) + ' home"><span class="brand-mark">✧</span><span class="brand-name">' + brandTextMarkup(brand().replace(/\s+Atelier$/i, "")) + '<small>Atelier · Lagos</small></span></a>';
    var host = $("#site-header");
    if (!host) return;
    host.innerHTML = '<div class="nav-wrap">' + logo + '<nav class="main-nav" aria-label="Main navigation">' + navLinks + '</nav><div class="nav-actions"><a class="nav-signup" href="signup.html">A note from us ✧</a><button class="nav-menu" type="button" aria-label="Open menu" aria-expanded="false">☰</button></div></div><nav class="mobile-nav" aria-label="Mobile navigation">' + navLinks + '<a href="signup.html">Sign up for atelier notes</a></nav>';
    var existingCurrencyWidget = $("#currency-widget");
    if (existingCurrencyWidget) existingCurrencyWidget.remove();
    var currencyContainer = document.createElement("div");
    currencyContainer.innerHTML = currencySelectorMarkup();
    document.body.appendChild(currencyContainer.firstElementChild);
    var currencyWidget = $("#currency-widget");
    var currencyToggle = $("#currency-toggle", currencyWidget);
    var currencyMenu = $("#currency-menu", currencyWidget);
    currencyToggle.addEventListener("click", function () {
      var isOpen = currencyToggle.getAttribute("aria-expanded") === "true";
      currencyToggle.setAttribute("aria-expanded", String(!isOpen));
      currencyMenu.hidden = isOpen;
    });
    $$(".currency-option", currencyWidget).forEach(function (option) {
      option.addEventListener("click", function () {
        var nextCurrency = option.getAttribute("data-currency");
        if (supportedCurrencies.indexOf(nextCurrency) === -1 || !exchangeRates[nextCurrency]) return;
        if (nextCurrency === selectedCurrency) {
          currencyMenu.hidden = true;
          currencyToggle.setAttribute("aria-expanded", "false");
          return;
        }
        try {
          localStorage.setItem(currencyPreferenceKey, nextCurrency);
        } catch (error) {
          window.alert("Your currency preference could not be saved in this browser.");
          return;
        }
        selectedCurrency = nextCurrency;
        window.location.reload();
      });
    });
    document.addEventListener("click", function (event) {
      if (!currencyWidget.contains(event.target)) {
        currencyMenu.hidden = true;
        currencyToggle.setAttribute("aria-expanded", "false");
      }
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && currencyToggle.getAttribute("aria-expanded") === "true") {
        currencyMenu.hidden = true;
        currencyToggle.setAttribute("aria-expanded", "false");
        currencyToggle.focus();
      }
    });
    var menu = $(".nav-menu", host);
    menu.addEventListener("click", function () {
      var panel = $(".mobile-nav", host);
      var open = panel.classList.toggle("open");
      menu.setAttribute("aria-expanded", String(open));
      menu.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      menu.textContent = open ? "×" : "☰";
    });
    var mobileNav = $(".mobile-nav", host);
    $$("a", mobileNav).forEach(function (link) {
      link.addEventListener("click", function () {
        mobileNav.classList.remove("open");
        menu.setAttribute("aria-expanded", "false");
        menu.setAttribute("aria-label", "Open menu");
        menu.textContent = "☰";
      });
    });
  }
  function footer() {
    var host = $("#site-footer");
    if (!host) return;
    var instagram = CFG.instagram || "https://www.instagram.com/";
    host.innerHTML = '<div class="footer-main"><div class="footer-about"><a class="brand" href="index.html" aria-label="' + escapeHtml(brand()) + ' home"><span class="brand-mark">✧</span><span class="brand-name">' + brandTextMarkup(brand().replace(/\s+Atelier$/i, "")) + '<small>Atelier · Lagos</small></span></a><p>One-of-one occasionwear and thoughtful finishing touches, made with feeling.</p></div><div class="footer-column"><b>Find your way</b><a href="women.html">Collection</a><a href="accessories.html">Accessories</a><a href="design.html">Custom design</a><a href="account.html">My inspiration</a></div><div class="footer-column"><b>Let’s talk</b><a href="book.html">Book a fitting</a><a href="mailto:' + escapeHtml(CFG.email || "hello@example.com") + '">Email the atelier</a><a href="' + escapeHtml(instagram) + '" target="_blank" rel="noopener noreferrer">Instagram ↗</a></div><div class="footer-column"><b>Come say hello</b><span>' + escapeHtml(CFG.studio || "Lagos, Nigeria") + '</span><span>' + escapeHtml(CFG.hours || "Monday–Saturday, 10am–6pm") + '</span></div></div><div class="footer-bottom"><span>© ' + new Date().getFullYear() + " " + brandTextMarkup(brand()) + '</span><span>Made with care, and a little sparkle. <a href="admin.html">Studio</a></span></div>';
  }

  function accessoryArtwork(item) {
    return '<div class="accessory-artwork art-' + item.type + '"><span class="art-halo"></span><span class="art-object"></span><span class="art-stone"></span><span class="art-copy">' + escapeHtml(item.category) + '</span></div>';
  }
  function hasProductPrice(item) {
    return item.price !== null && item.price !== undefined && String(item.price).trim() !== ""
      && Number.isFinite(Number(item.price)) && Number(item.price) >= 0;
  }
  function salePrice(item) {
    if (!hasProductPrice(item) || item.salePrice === null || item.salePrice === undefined || String(item.salePrice).trim() === "") return null;
    var regularPrice = Number(item.price);
    var discountedPrice = Number(item.salePrice);
    return regularPrice > 0 && Number.isFinite(discountedPrice) && discountedPrice >= 0 && discountedPrice < regularPrice
      ? discountedPrice
      : null;
  }
  function productPriceMarkup(item) {
    var discountedPrice = salePrice(item);
    if (discountedPrice !== null) {
      return '<span class="product-sale-price">' + formatPrice(discountedPrice) + '</span> <del class="product-former-price">' + formatPrice(item.price) + '</del>';
    }
    return hasProductPrice(item) ? formatPrice(item.price) : '<span class="price-on-request">Price on request</span>';
  }
  function productById(id) {
    return works.concat(accessories).find(function (item) { return item.id === id; }) || null;
  }
  function effectiveProductPrice(item) {
    var discountedPrice = salePrice(item);
    return discountedPrice === null ? Number(item.price || 0) : discountedPrice;
  }
  function productStockLimit(item) {
    if (item.quantity === null || item.quantity === undefined || String(item.quantity).trim() === "") return 99;
    var quantity = Number(item.quantity);
    return Number.isInteger(quantity) && quantity >= 0 ? Math.min(99, quantity) : 99;
  }
  function localCartRows() {
    var rows = read(keys.cart, []);
    return Array.isArray(rows) ? rows : [];
  }
  function currentCartRows() {
    return supabaseUser ? supabaseCartRows : localCartRows();
  }
  function cartItemCount(rows) {
    return rows.reduce(function (total, row) { return total + Number(row.quantity || 0); }, 0);
  }
  function cartSubtotal(rows) {
    return rows.reduce(function (total, row) {
      var item = productById(row.product_id);
      return total + (item && hasProductPrice(item) ? effectiveProductPrice(item) * Number(row.quantity || 0) : 0);
    }, 0);
  }
  function updateCartBadge() {
    var count = cartItemCount(currentCartRows());
    $$(".nav-cart-count").forEach(function (badge) { badge.textContent = String(count); });
    $$(".account-cart-count").forEach(function (badge) { badge.textContent = String(count); });
    var signedIn = !!(supabaseUser || currentAccount());
    $$(".nav-cart-link").forEach(function (link) { link.hidden = !signedIn; });
  }
  function cartButtonMarkup(item) {
    if (!hasProductPrice(item)) return '<span class="cart-unavailable">Add a price before ordering</span>';
    if (productStockLimit(item) === 0) {
      return '<span class="cart-unavailable">Currently out of stock</span>';
    }
    return '<button class="add-to-cart-button" type="button" data-cart-add="' + escapeHtml(item.id) + '">Add to bag</button>';
  }
  function showCartFeedback(message) {
    var toast = $("#cart-feedback");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "cart-feedback";
      toast.className = "cart-feedback";
      toast.setAttribute("role", "status");
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add("visible");
    window.clearTimeout(toast.hideTimer);
    toast.hideTimer = window.setTimeout(function () { toast.classList.remove("visible"); }, 2600);
  }
  function addToCart(id, button) {
    var item = productById(id);
    if (!item || !hasProductPrice(item)) {
      showCartFeedback("This piece needs a price before it can be ordered.");
      return Promise.resolve();
    }
    if (!supabaseUser && !currentAccount()) {
      showCartAuthPrompt();
      return Promise.resolve();
    }
    var rows = currentCartRows().slice();
    var existing = rows.find(function (row) { return row.product_id === id; });
    var quantity = existing ? Number(existing.quantity) + 1 : 1;
    if (quantity > productStockLimit(item)) {
      showCartFeedback("That quantity isn’t available.");
      return Promise.resolve();
    }
    if (button) button.disabled = true;
    var save;
    if (supabaseUser && supabaseClient) {
      save = supabaseClient.from("cart_items").upsert({
        user_id: supabaseUser.id,
        product_id: id,
        quantity: quantity
      }).then(function (result) {
        if (result.error) throw result.error;
        return loadSupabaseAccountData();
      });
    } else {
      if (existing) existing.quantity = quantity;
      else rows.push({ product_id: id, quantity: quantity });
      if (!write(keys.cart, rows)) return Promise.reject(new Error("Your browser couldn’t save the cart."));
      save = Promise.resolve();
    }
    return save.then(function () {
      updateCartBadge();
      showCartFeedback(item.name + " added to your bag.");
      if (document.body.dataset.page === "account") renderAccount();
    }).catch(function (error) {
      showCartFeedback("Couldn’t add this item: " + error.message);
    }).then(function () {
      if (button) button.disabled = false;
    });
  }
  function setCartQuantity(id, quantity) {
    var item = productById(id);
    if (!item) return Promise.reject(new Error("This product is no longer available."));
    if (quantity > productStockLimit(item)) {
      return Promise.reject(new Error("That quantity isn’t available."));
    }
    var save;
    if (supabaseUser && supabaseClient) {
      if (quantity < 1) {
        save = supabaseClient.from("cart_items").delete().eq("user_id", supabaseUser.id).eq("product_id", id);
      } else {
        save = supabaseClient.from("cart_items").upsert({ user_id: supabaseUser.id, product_id: id, quantity: quantity });
      }
      save = save.then(function (result) {
        if (result.error) throw result.error;
        return loadSupabaseAccountData();
      });
    } else {
      var rows = localCartRows().filter(function (row) { return row.product_id !== id; });
      if (quantity > 0) rows.push({ product_id: id, quantity: quantity });
      if (!write(keys.cart, rows)) return Promise.reject(new Error("Your browser couldn’t update the cart."));
      save = Promise.resolve();
    }
    return save.then(function () {
      updateCartBadge();
      if (document.body.dataset.page === "account") renderAccount();
    });
  }
  function syncLocalCartToSupabase() {
    var localRows = localCartRows();
    if (!supabaseClient || !supabaseUser || !localRows.length) return Promise.resolve();
    var quantities = {};
    supabaseCartRows.forEach(function (row) { quantities[row.product_id] = Number(row.quantity); });
    localRows.forEach(function (row) {
      quantities[row.product_id] = Math.min(99, (quantities[row.product_id] || 0) + Number(row.quantity || 0));
    });
    var rows = Object.keys(quantities).map(function (id) {
      return { user_id: supabaseUser.id, product_id: id, quantity: quantities[id] };
    });
    return supabaseClient.from("cart_items").upsert(rows).then(function (result) {
      if (result.error) throw result.error;
      localStorage.removeItem(keys.cart);
      return loadSupabaseAccountData();
    });
  }
  function cartRowsMarkup(rows) {
    if (!rows.length) return '<p class="empty-state">Your bag is empty. Add a priced piece from the collection or accessories.</p>';
    return '<div class="account-cart-list">' + rows.map(function (row) {
      var item = productById(row.product_id);
      var label = item ? item.name : "Product unavailable";
      var unitPrice = item && hasProductPrice(item) ? formatPrice(effectiveProductPrice(item)) : "Unavailable";
      var image = item && item.image
        ? '<img class="account-cart-image" src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(label) + '" loading="lazy">'
        : '<span class="account-cart-image account-cart-image-empty" aria-hidden="true"></span>';
      return '<article class="account-cart-row"><div class="account-cart-product">' + image + '<div class="account-cart-product-details"><b>' + escapeHtml(label) + '</b><span>' + escapeHtml(unitPrice) + ' each</span>' + (item ? '<small class="fulfillment-label fulfillment-' + productFulfillmentStatus(item, accessories.indexOf(item) !== -1) + '">' + productFulfillmentLabel(item, accessories.indexOf(item) !== -1) + '</small>' : "") + '</div></div><div class="cart-quantity-control"><button type="button" data-cart-change="-1" data-cart-product="' + escapeHtml(row.product_id) + '" aria-label="Decrease quantity">−</button><span>' + Number(row.quantity) + '</span><button type="button" data-cart-change="1" data-cart-product="' + escapeHtml(row.product_id) + '" aria-label="Increase quantity">+</button></div><button class="cart-remove" type="button" data-cart-remove="' + escapeHtml(row.product_id) + '">Remove</button></article>';
    }).join("") + '</div><div class="account-cart-total"><span>Subtotal</span><b>' + formatPrice(cartSubtotal(rows)) + '</b></div>';
  }
  function setupCommerceEvents() {
    document.addEventListener("click", function (event) {
      var addButton = event.target.closest("[data-cart-add]");
      if (addButton) {
        event.preventDefault();
        event.stopPropagation();
        addToCart(addButton.dataset.cartAdd, addButton);
        return;
      }
      var quantityButton = event.target.closest("[data-cart-change]");
      if (quantityButton) {
        event.preventDefault();
        var current = currentCartRows().find(function (row) { return row.product_id === quantityButton.dataset.cartProduct; });
        if (!current) return;
        var next = Number(current.quantity) + Number(quantityButton.dataset.cartChange);
        setCartQuantity(quantityButton.dataset.cartProduct, next).catch(function (error) {
          showCartFeedback("Couldn’t update your bag: " + error.message);
        });
        return;
      }
      var removeButton = event.target.closest("[data-cart-remove]");
      if (removeButton) {
        event.preventDefault();
        setCartQuantity(removeButton.dataset.cartRemove, 0).catch(function (error) {
          showCartFeedback("Couldn’t remove that item: " + error.message);
        });
      }
    });
  }
  function productSizes(item) {
    var values = Array.isArray(item.sizes) ? item.sizes : String(item.sizes || "").split(",");
    return values.map(function (size) { return String(size).trim(); }).filter(Boolean);
  }
  function productStockLabel(item) {
    if (item.quantity === null || item.quantity === undefined || String(item.quantity).trim() === "") return "";
    var quantity = Number(item.quantity);
    if (!Number.isInteger(quantity) || quantity < 0) return "";
    return quantity === 0 ? "Out of stock" : quantity + " in stock";
  }
  function productFulfillmentStatus(item, isAccessory) {
    if (item && (item.fulfillmentStatus === "ready_to_ship" || item.fulfillmentStatus === "made_to_order")) {
      return item.fulfillmentStatus;
    }
    return isAccessory ? "ready_to_ship" : "made_to_order";
  }
  function productFulfillmentLabel(item, isAccessory) {
    return productFulfillmentStatus(item, isAccessory) === "ready_to_ship" ? "Ready to ship" : "Made to order";
  }
  function productDetailsMarkup(item, isAccessory) {
    var status = productFulfillmentStatus(item, isAccessory);
    var details = '<p class="work-for product-price">' + productPriceMarkup(item) + (isAccessory ? ' <b>· Made with care</b>' : "") + '</p><p class="work-for product-spec"><span class="fulfillment-label fulfillment-' + status + '">' + productFulfillmentLabel(item, isAccessory) + '</span></p>';
    if (!isAccessory && item.recipient) details += '<p class="work-for"><b>Made for:</b> ' + escapeHtml(caption(item, "recipient")) + '</p>';
    var sizes = productSizes(item);
    if (sizes.length) details += '<p class="work-for product-spec"><b>Sizes:</b> ' + escapeHtml(sizes.join(", ")) + '</p>';
    var stock = productStockLabel(item);
    if (stock) details += '<p class="work-for product-spec"><b>Availability:</b> ' + escapeHtml(stock) + '</p>';
    return details;
  }
  function card(item, isAccessory, badge) {
    var saved = currentInspiration();
    var isSaved = saved.indexOf(item.id) !== -1;
    var picture = isAccessory && !item.image ? accessoryArtwork(item) : '<img src="' + escapeHtml(item.image || "") + '" alt="' + escapeHtml(item.name + (isAccessory ? " accessory" : " custom occasionwear")) + '" loading="lazy">';
    var sale = salePrice(item) !== null;
    var promo = item.isNew ? (sale ? "NEW · ON SALE" : "NEW") : (sale ? "ON SALE" : "");
    return '<article class="work-card" data-item="' + escapeHtml(item.id) + '" data-accessory="' + (isAccessory ? "true" : "false") + '" tabindex="0" aria-label="View ' + escapeHtml(item.name) + '"><div class="work-image">' + picture + (badge ? '<span class="work-badge">' + escapeHtml(badge) + '</span>' : "") + (promo ? '<span class="work-badge work-badge-promo">' + promo + '</span>' : "") + '<button class="save-inspiration' + (isSaved ? " saved" : "") + '" type="button" data-save="' + escapeHtml(item.id) + '" aria-label="' + (isSaved ? "Remove from" : "Add to") + ' inspiration" aria-pressed="' + isSaved + '">' + (isSaved ? "♥" : "♡") + '</button></div><div class="work-meta"><div class="work-title-row"><h3 class="work-title">' + escapeHtml(item.name) + '</h3><span class="work-category">' + escapeHtml(item.category) + '</span></div><p class="work-tagline">“' + escapeHtml(caption(item, "tagline")) + '”</p>' + productDetailsMarkup(item, isAccessory) + '<span class="view-design">' + (isAccessory ? "View & order" : "View this story") + ' ↗</span>' + cartButtonMarkup(item) + '</div></article>';
  }
  function renderCollection() {
    setupHomeImageCarousels();
    var featuredAccessories = $('[data-collection="featured-accessories"]');
    if (featuredAccessories) featuredAccessories.innerHTML = accessories.map(function (item) { return card(item, true, "HAND FINISHED"); }).join("");
    setupAccessoryCarousel();
    var designGrid = $('[data-collection="designs"]');
    if (designGrid) {
      designGrid.innerHTML = works.map(function (item) { return card(item, false, "MADE TO MEASURE"); }).join("");
      $("#design-count").textContent = works.length + " atelier stories";
      setupFilters("#design-filters", ["All", "Evening", "Celebration", "Occasion"], "designs");
    }
    var accessoryGrid = $('[data-collection="accessories"]');
    if (accessoryGrid) {
      accessoryGrid.innerHTML = accessories.map(function (item) { return card(item, true, "HAND FINISHED"); }).join("");
      $("#accessory-count").textContent = accessories.length + " little treasures";
      setupFilters("#accessory-filters", ["All", "Bags", "Hair", "Jewellery"], "accessories");
    }
    $$(".work-card:not(.worn-saved-card)").forEach(function (element) {
      element.addEventListener("click", function (event) {
        if (event.target.closest("[data-save], [data-cart-add]")) return;
        var id = element.dataset.item;
        var isAccessory = element.dataset.accessory === "true";
        openItem(id, isAccessory);
      });
      element.addEventListener("keydown", function (event) {
        if ((event.key === "Enter" || event.key === " ") && !event.target.closest("[data-save], [data-cart-add]")) {
          event.preventDefault();
          openItem(element.dataset.item, element.dataset.accessory === "true");
        }
      });
    });
    $$("[data-save]:not([data-home-worn-save])").forEach(function (button) {
      button.addEventListener("click", function (event) {
        event.stopPropagation();
        toggleInspiration(button.dataset.save);
      });
    });
  }
  function setupAccessoryCarousel() {
    setupHorizontalCarousel(".accessory-carousel", '[data-collection="featured-accessories"]', ".accessory-scroll");
  }
  function setupHomeImageCarousels() {
    if (document.body.dataset.page !== "home") return;
    var featuredHost = $("[data-home-featured-carousel]");
    var archiveHost = $("[data-home-archive-carousel]");
    var featuredItems = works.filter(function (item) { return item.image && validStoryImageSource(item.image); });
    var archiveItems = featuredItems.filter(function (item) { return item.showOnHome !== false; });
    function imageMarkup(item, index, className) {
      return '<figure class="' + className + (index === 0 ? " is-active" : "") + '" aria-hidden="' + (index === 0 ? "false" : "true") + '"><img src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.name + " occasionwear design") + '" draggable="false" ' + (index ? 'loading="lazy"' : 'fetchpriority="high"') + '></figure>';
    }
    if (featuredHost) {
      if (featuredHost._imageCarouselTimer) window.clearInterval(featuredHost._imageCarouselTimer);
      featuredHost.innerHTML = featuredItems.map(function (item, index) {
        return '<a class="home-featured-slide' + (index === 0 ? " is-active" : "") + '" href="women.html" aria-label="Explore the collection: ' + escapeHtml(item.name) + '" aria-hidden="' + (index === 0 ? "false" : "true") + '" tabindex="' + (index === 0 ? "0" : "-1") + '"><img src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.name + " occasionwear design") + '" ' + (index ? 'loading="lazy"' : 'fetchpriority="high"') + '></a>';
      }).join("");
      var featuredSlides = $$(".home-featured-slide", featuredHost);
      var featuredIndex = 0;
      function showFeatured(index) {
        featuredIndex = index % featuredSlides.length;
        featuredSlides.forEach(function (slide, slideIndex) {
          var active = slideIndex === featuredIndex;
          slide.classList.toggle("is-active", active);
          slide.setAttribute("aria-hidden", active ? "false" : "true");
          slide.tabIndex = active ? 0 : -1;
        });
      }
      var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (featuredSlides.length > 1 && !reduceMotion) {
        featuredHost._imageCarouselTimer = window.setInterval(function () {
          if (!document.hidden && !featuredHost.matches(":hover") && !featuredHost.contains(document.activeElement)) {
            showFeatured(featuredIndex + 1);
          }
        }, 5200);
      }
    }
    if (archiveHost) {
      archiveHost.innerHTML = archiveItems.map(function (item, index) {
        return imageMarkup(item, index, "home-archive-slide");
      }).join("");
      var archiveSlides = $$(".home-archive-slide", archiveHost);
      var archiveIndex = 0;
      function showArchiveNext() {
        if (archiveSlides.length < 2) return;
        archiveSlides[archiveIndex].setAttribute("aria-hidden", "true");
        archiveSlides[archiveIndex].classList.remove("is-active");
        archiveIndex = (archiveIndex + 1) % archiveSlides.length;
        archiveSlides[archiveIndex].setAttribute("aria-hidden", "false");
        archiveSlides[archiveIndex].classList.add("is-active");
      }
      var swipeStart = null;
      archiveHost.onpointerdown = function (event) {
        if (event.isPrimary && (event.pointerType !== "mouse" || event.button === 0)) {
          swipeStart = event.clientX;
          if (archiveHost.setPointerCapture) archiveHost.setPointerCapture(event.pointerId);
        }
      };
      archiveHost.onpointerup = function (event) {
        if (swipeStart === null) return;
        if (event.clientX - swipeStart > 45) showArchiveNext();
        swipeStart = null;
      };
      archiveHost.onpointercancel = function () { swipeStart = null; };
      archiveHost.onkeydown = function (event) {
        if (event.key === "ArrowRight") {
          event.preventDefault();
          showArchiveNext();
        }
      };
    }
  }
  function setupDotCarousel(carousel, track, dots, cardSelector, label) {
    var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function updateDots() {
      var maxScroll = track.scrollWidth - track.clientWidth;
      var cards = $$(cardSelector, track);
      var card = cards[0];
      var gap = parseFloat(window.getComputedStyle(track).columnGap) || 0;
      var step = card ? card.offsetWidth + gap : track.clientWidth;
      var pageCount = maxScroll <= 1 || cards.length <= 1
        ? 1
        : Math.min(cards.length, Math.ceil(maxScroll / Math.max(step, 1)) + 1);
      carousel.classList.toggle("is-static", pageCount <= 1);
      if (dots.children.length !== pageCount) {
        var markup = "";
        for (var index = 0; index < pageCount; index += 1) {
          markup += '<button class="carousel-dot" type="button" data-page="' + index + '" aria-label="' + label + " " + (index + 1) + '" aria-current="false"></button>';
        }
        dots.innerHTML = markup;
      }
      var activePage = Math.min(pageCount - 1, Math.round(track.scrollLeft / Math.max(step, 1)));
      $$(".carousel-dot", dots).forEach(function (dot, index) {
        dot.setAttribute("aria-current", index === activePage ? "true" : "false");
      });
    }
    dots.onclick = function (event) {
      var dot = event.target.closest(".carousel-dot");
      var card = $(cardSelector, track);
      if (!dot || !card) return;
      var gap = parseFloat(window.getComputedStyle(track).columnGap) || 0;
      var step = card.offsetWidth + gap;
      var maxScroll = track.scrollWidth - track.clientWidth;
      track.scrollTo({
        left: Math.min(Number(dot.dataset.page) * step, maxScroll),
        behavior: reduceMotion ? "auto" : "smooth"
      });
    };
    track.onscroll = updateDots;
    if (!carousel._carouselDotsResizeBound) {
      carousel._carouselDotsResizeBound = true;
      window.addEventListener("resize", updateDots);
    }
    updateDots();
  }
  function setupWornCarousel() {
    var carousel = $("[data-worn-carousel]");
    var track = $("[data-worn-sparkle]", carousel || document);
    var dots = $("[data-worn-carousel-dots]", carousel || document);
    if (!carousel || !track || !dots) return;
    setupDotCarousel(carousel, track, dots, ".worn-card", "Show look group");
    var drag = null;
    track.onmousedown = function (event) {
      if (event.button !== 0) return;
      if (event.target.closest("button")) return;
      drag = { x: event.clientX, scrollLeft: track.scrollLeft };
      track.classList.add("is-dragging");
      event.preventDefault();
    };
    track.onmousemove = function (event) {
      if (drag) track.scrollLeft = drag.scrollLeft - (event.clientX - drag.x);
    };
    function stopDrag() {
      drag = null;
      track.classList.remove("is-dragging");
    }
    track.onmouseup = stopDrag;
    track.onmouseleave = stopDrag;
  }
  function setupHorizontalCarousel(carouselSelector, trackSelector, buttonSelector) {
    var carousel = $(carouselSelector);
    var track = $(trackSelector, carousel || document);
    if (!carousel || !track) return;
    $$(buttonSelector, carousel).forEach(function (button) {
      button.addEventListener("click", function () {
        track.scrollBy({
          left: (button.dataset.direction === "left" ? -1 : 1) * track.clientWidth * 0.8,
          behavior: "smooth"
        });
      });
    });
  }
  function setupFilters(selector, categories, target) {
    var host = $(selector);
    if (!host) return;
    host.innerHTML = categories.map(function (category, index) {
      return '<button class="filter-chip' + (index === 0 ? " active" : "") + '" type="button" data-filter="' + escapeHtml(category) + '">' + escapeHtml(category) + '</button>';
    }).join("");
    host.addEventListener("click", function (event) {
      var button = event.target.closest("[data-filter]");
      if (!button) return;
      $$(".filter-chip", host).forEach(function (chip) { chip.classList.toggle("active", chip === button); });
      var list = target === "designs" ? works : accessories;
      var shown = list.filter(function (item) { return button.dataset.filter === "All" || item.category === button.dataset.filter; });
      var grid = $('[data-collection="' + target + '"]');
      grid.innerHTML = shown.map(function (item) {
        return card(item, target === "accessories", target === "accessories" ? "HAND FINISHED" : "MADE TO MEASURE");
      }).join("");
      if (target === "designs") $("#design-count").textContent = shown.length + (shown.length === 1 ? " atelier story" : " atelier stories");
      else $("#accessory-count").textContent = shown.length + (shown.length === 1 ? " little treasure" : " little treasures");
      renderCollectionEvents();
    });
  }
  function renderCollectionEvents() {
    $$(".work-card:not(.worn-saved-card)").forEach(function (element) {
      element.addEventListener("click", function (event) {
        if (!event.target.closest("[data-save], [data-cart-add]")) openItem(element.dataset.item, element.dataset.accessory === "true");
      });
      element.addEventListener("keydown", function (event) {
        if ((event.key === "Enter" || event.key === " ") && !event.target.closest("[data-save], [data-cart-add]")) {
          event.preventDefault();
          openItem(element.dataset.item, element.dataset.accessory === "true");
        }
      });
    });
    $$("[data-save]:not([data-home-worn-save])").forEach(function (button) {
      button.addEventListener("click", function (event) {
        event.stopPropagation();
        toggleInspiration(button.dataset.save);
      });
    });
  }
  function showAccountAuthPrompt(promptId, title, description) {
    var root = $("#modal-root") || document.body;
    if ($("#" + promptId, root)) return;
    var loginTarget = supabaseIsConfigured() ? "#supabase-login-form" : "#login-form";
    var createTarget = supabaseIsConfigured() ? "#supabase-create-form" : "#create-account-form";
    root.insertAdjacentHTML("beforeend", '<div class="auth-prompt" id="' + promptId + '"><section class="auth-prompt-card" role="dialog" aria-modal="true" aria-labelledby="' + promptId + '-title"><button class="auth-prompt-close" type="button" aria-label="Close">×</button><span class="auth-prompt-gem">✧</span><p class="eyebrow">A LITTLE STEP BEFORE WE BEGIN</p><h2 id="' + promptId + '-title">' + title + '</h2><p>' + description + '</p><div class="auth-prompt-actions"><a class="button" href="account.html' + loginTarget + '">Sign in <span>↗</span></a><a class="text-link" href="account.html' + createTarget + '">Create an account <span>↗</span></a></div></section></div>');
    var prompt = $("#" + promptId, root);
    function close() {
      prompt.remove();
      if (!$("#modal-root .modal-backdrop")) document.body.classList.remove("modal-open");
      document.removeEventListener("keydown", handleKeydown);
    }
    function handleKeydown(event) { if (event.key === "Escape") close(); }
    $(".auth-prompt-close", prompt).addEventListener("click", close);
    prompt.addEventListener("click", function (event) { if (event.target === prompt) close(); });
    document.addEventListener("keydown", handleKeydown);
    document.body.classList.add("modal-open");
    $(".auth-prompt-close", prompt).focus();
  }
  function showInspirationAuthPrompt() {
    showAccountAuthPrompt("inspiration-auth-prompt", "Sign in to save this look.", "Sign in or create an atelier account to add looks to your inspiration.");
  }
  function showCartAuthPrompt() {
    showAccountAuthPrompt("cart-auth-prompt", "Sign in to add to your bag.", "Sign in or create an atelier account before adding items to your bag.");
  }
  function toggleInspiration(id) {
    if (supabaseUser && supabaseClient) {
      var liveAdded = supabaseSavedIds.indexOf(id) === -1;
      var liveRequest = liveAdded
        ? supabaseClient.from("saved_inspiration").insert({ user_id: supabaseUser.id, product_id: id })
        : supabaseClient.from("saved_inspiration").delete().eq("user_id", supabaseUser.id).eq("product_id", id);
      liveRequest.then(function (result) {
        if (result.error) throw result.error;
        supabaseSavedIds = liveAdded
          ? supabaseSavedIds.concat([id])
          : supabaseSavedIds.filter(function (value) { return value !== id; });
        record(liveAdded ? "inspiration_saved" : "inspiration_removed", itemName(id));
        updateInspirationButtons(id, liveAdded);
        if (document.body.dataset.page === "account") renderAccount();
      }).catch(function (error) {
        window.alert("We couldn’t update your saved inspiration: " + error.message);
      });
      return;
    }
    var account = currentAccount();
    if (!account) {
      showInspirationAuthPrompt();
      return;
    }
    var list = currentInspiration();
    var added = list.indexOf(id) === -1;
    if (added) list.push(id);
    else list = list.filter(function (value) { return value !== id; });
    var saved = write(keys.accounts, getAccounts().map(function (entry) {
      if (entry.email === account.email) entry.inspiration = list;
      return entry;
    }));
    if (!saved) { window.alert("We couldn’t save this inspiration in your browser. Please check your storage and try again."); return; }
    record(added ? "inspiration_saved" : "inspiration_removed", itemName(id));
    updateInspirationButtons(id, added);
    if (document.body.dataset.page === "account") renderAccount();
  }
  function updateInspirationButtons(id, added) {
    $$('[data-save="' + id + '"]').forEach(function (button) {
      button.classList.toggle("saved", added);
      button.setAttribute("aria-pressed", String(added));
      button.setAttribute("aria-label", (added ? "Remove from" : "Add to") + " inspiration");
      button.textContent = added ? "♥" : "♡";
    });
    var modalSave = $("#modal-save");
    if (modalSave && modalSave.dataset.item === id) {
      modalSave.textContent = added ? "♥ Saved to your inspiration" : "♡ Add to your inspiration";
      modalSave.setAttribute("aria-pressed", String(added));
    }
  }
  function itemName(id) {
    var found = works.concat(accessories).find(function (item) { return item.id === id; });
    if (found) return found.name;
    var wornLook = getHomeContent().wornSparkle.looks.find(function (look) {
      return wornLookInspirationId(look) === id;
    });
    return wornLook ? wornLook.name : id;
  }
  function itemImages(item) {
    var images = Array.isArray(item.images) ? item.images.filter(Boolean) : [];
    if (item.image && images.indexOf(item.image) === -1) images.unshift(item.image);
    return images;
  }
  function wornLookGalleryImages(look) {
    var images = Array.isArray(look.images) ? look.images.slice() : [];
    if (look.image && images.indexOf(look.image) === -1) images.unshift(look.image);
    return images.filter(function (image, index) {
      return image && validStoryImageSource(image) && images.indexOf(image) === index;
    });
  }
  function openWornGallery(gallery) {
    var root = $("#modal-root");
    if (!root || !gallery.images.length) return;
    var images = gallery.images.slice();
    var opener = document.activeElement;
    var index = 0;
    root.innerHTML = '<div class="worn-gallery-backdrop" role="presentation"><section class="worn-gallery-dialog" role="dialog" aria-modal="true" aria-label="Photo angles of ' + escapeHtml(gallery.name) + '" tabindex="-1"><button class="worn-gallery-close" type="button" aria-label="Close photo gallery">×</button><div class="worn-gallery-view" data-worn-gallery-view><img data-worn-gallery-image alt=""><div class="worn-gallery-pagination" aria-hidden="true"></div></div><div class="worn-gallery-caption"><div><h2>' + escapeHtml(gallery.name) + '</h2><p>' + escapeHtml(gallery.detail || "") + '</p></div><span class="worn-gallery-count" aria-live="polite"></span></div></section></div>';
    var backdrop = $(".worn-gallery-backdrop", root);
    var dialog = $(".worn-gallery-dialog", root);
    var image = $("[data-worn-gallery-image]", dialog);
    var pagination = $(".worn-gallery-pagination", dialog);
    var counter = $(".worn-gallery-count", dialog);
    function showImage(nextIndex) {
      index = (nextIndex + images.length) % images.length;
      image.src = images[index];
      image.alt = (gallery.alt || gallery.name) + " — view " + (index + 1);
      counter.textContent = (index + 1) + " / " + images.length;
      pagination.innerHTML = images.map(function (_, dotIndex) {
        return '<span class="worn-gallery-dot' + (dotIndex === index ? " is-active" : "") + '"></span>';
      }).join("");
    }
    function close() {
      root.innerHTML = "";
      document.body.classList.remove("modal-open");
      document.removeEventListener("keydown", handleKeydown);
      if (opener && opener.isConnected) opener.focus();
    }
    function handleKeydown(event) {
      if (event.key === "Escape") close();
      else if (event.key === "ArrowRight" && images.length > 1) showImage(index + 1);
      else if (event.key === "ArrowLeft" && images.length > 1) showImage(index - 1);
    }
    backdrop.addEventListener("click", function (event) { if (event.target === backdrop) close(); });
    $(".worn-gallery-close", dialog).addEventListener("click", close);
    var view = $("[data-worn-gallery-view]", dialog);
    var swipeStart = null;
    view.addEventListener("pointerdown", function (event) {
      swipeStart = event.clientX;
    });
    view.addEventListener("pointerup", function (event) {
      if (swipeStart === null) return;
      var distance = event.clientX - swipeStart;
      swipeStart = null;
      if (Math.abs(distance) > 45 && images.length > 1) showImage(index + (distance < 0 ? 1 : -1));
    });
    view.addEventListener("pointercancel", function () { swipeStart = null; });
    showImage(index);
    document.addEventListener("keydown", handleKeydown);
    document.body.classList.add("modal-open");
    $(".worn-gallery-close", dialog).focus();
  }
  function accessoryPairings(item) {
    if (item.relatedAccessories && item.relatedAccessories.length) {
      return item.relatedAccessories.map(function (id) {
        return accessories.find(function (entry) { return entry.id === id; });
      }).filter(Boolean);
    }
    return accessories.filter(function (entry) { return entry.id !== item.id; }).slice(0, 3);
  }
  function openItem(id, isAccessory) {
    var item = (isAccessory ? accessories : works).find(function (entry) { return entry.id === id; });
    if (!item) return;
    record(isAccessory ? "accessory_view" : "design_view", item.name);
    var root = $("#modal-root");
    var isSaved = currentInspiration().indexOf(id) !== -1;
    var images = itemImages(item);
    var mainImage = isAccessory && !item.image && !images.length
      ? accessoryArtwork(item)
      : '<img id="modal-main-image" src="' + escapeHtml(images[0] || "") + '" alt="' + escapeHtml(item.name) + '">';
    var thumbnails = images.length > 1
      ? '<div class="modal-thumbnails" aria-label="More pictures of ' + escapeHtml(item.name) + '">' + images.map(function (src, index) {
        return '<button class="modal-thumb' + (index === 0 ? " active" : "") + '" type="button" data-gallery-src="' + escapeHtml(src) + '" aria-label="Show picture ' + (index + 1) + '"><img src="' + escapeHtml(src) + '" alt=""></button>';
      }).join("") + "</div>"
      : "";
    var action = "Make a look like this";
    var recommendations = isAccessory ? [] : accessoryPairings(item);
    var primaryAction = isAccessory
      ? cartButtonMarkup(item)
      : '<a class="button" href="design.html?inspiration=' + encodeURIComponent(item.name) + '">' + action + ' <span>↗</span></a>';
    root.innerHTML = '<div class="modal-backdrop" role="presentation"><section class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="modal-title"><button class="modal-close" type="button" aria-label="Close">×</button><div class="modal-gallery"><div class="modal-image">' + mainImage + '</div>' + thumbnails + '</div><div class="modal-copy"><p class="eyebrow">' + escapeHtml(item.category) + (isAccessory ? " · HAND FINISHED" : " · A CUSTOM LOOK") + '</p><h2 class="work-title" id="modal-title">' + escapeHtml(item.name) + '</h2><p class="work-tagline">“' + escapeHtml(caption(item, "tagline")) + '”</p>' + (isAccessory ? '<p>₦' + Number(item.price || 0).toLocaleString("en-NG") + '</p>' : '<p class="work-for"><b>Made for:</b> ' + escapeHtml(caption(item, "recipient")) + '</p>') + '<p>' + escapeHtml(item.description || "A thoughtful finishing touch, made to bring your look together.") + '</p>' + primaryAction + '<button class="modal-save" id="modal-save" data-item="' + escapeHtml(id) + '" aria-pressed="' + isSaved + '">' + (isSaved ? "♥ Saved to your inspiration" : "♡ Add to your inspiration") + '</button></div>' + (recommendations.length ? '<section class="modal-related"><div class="section-heading"><div><p class="eyebrow">A LOVELY PAIRING</p><h3>Accessories to complete the look.</h3></div><a class="text-link" href="accessories.html">See all <span>↗</span></a></div><div class="work-grid related-grid">' + recommendations.map(function (entry) { return card(entry, true, "GOES WITH YOUR LOOK"); }).join("") + '</div></section>' : "") + '</section></div>';
    var modalPriceDetails = $$(".modal-copy > p", root)[2];
    if (modalPriceDetails) {
      var productDetails = document.createElement("div");
      productDetails.className = "product-detail-meta";
      productDetails.innerHTML = productDetailsMarkup(item, isAccessory);
      modalPriceDetails.replaceWith(productDetails);
    }
    var modalStatus = $(".modal-copy .eyebrow", root);
    var onSale = salePrice(item) !== null;
    if (modalStatus && (item.isNew || onSale)) {
      var status = document.createElement("span");
      status.className = "product-promo-status";
      status.textContent = item.isNew ? (onSale ? "New · On sale" : "New") : "On sale";
      modalStatus.insertAdjacentElement("afterend", status);
    }
    var relatedGrid = $(".related-grid", root);
    if (relatedGrid) {
      relatedGrid.tabIndex = 0;
      relatedGrid.setAttribute("aria-label", "Related accessories. Swipe or scroll horizontally to explore.");
    }
    var backdrop = $(".modal-backdrop", root);
    $(".modal-close", root).addEventListener("click", closeModal);
    backdrop.addEventListener("click", function (event) { if (event.target === backdrop) closeModal(); });
    if (!isAccessory && hasProductPrice(item) && productStockLimit(item) > 0) {
      var addToBag = document.createElement("button");
      addToBag.className = "add-to-cart-button modal-add-to-cart";
      addToBag.type = "button";
      addToBag.dataset.cartAdd = item.id;
      addToBag.textContent = "Add to bag";
      $("#modal-save", root).before(addToBag);
    }
    $("#modal-save", root).addEventListener("click", function () { toggleInspiration(id); });
    $$("[data-gallery-src]", root).forEach(function (button) {
      button.addEventListener("click", function () {
        $("#modal-main-image", root).src = button.dataset.gallerySrc;
        $$(".modal-thumb", root).forEach(function (thumb) { thumb.classList.toggle("active", thumb === button); });
      });
    });
    $$(".modal-related .work-card", root).forEach(function (element) {
      element.addEventListener("click", function (event) {
        if (event.target.closest("[data-save], [data-cart-add]")) return;
        closeModal();
        openItem(element.dataset.item, true);
      });
      element.addEventListener("keydown", function (event) {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          closeModal();
          openItem(element.dataset.item, true);
        }
      });
    });
    $$("[data-save]", root).forEach(function (button) {
      button.addEventListener("click", function (event) {
        event.stopPropagation();
        toggleInspiration(button.dataset.save);
      });
    });
    document.addEventListener("keydown", escapeModal);
    document.body.classList.add("modal-open");
    $(".modal-close", root).focus();
  }
  function escapeModal(event) { if (event.key === "Escape") closeModal(); }
  function closeModal() {
    var root = $("#modal-root");
    if (root) root.innerHTML = "";
    document.body.classList.remove("modal-open");
    document.removeEventListener("keydown", escapeModal);
  }
  function protectRequestForm(form) {
    if (!form) return false;
    var gate = form.parentNode.querySelector("[data-auth-gate]");
    var account = supabaseUser ? {
      name: (supabaseProfile && supabaseProfile.full_name) || (supabaseUser.user_metadata && supabaseUser.user_metadata.full_name) || "",
      phone: (supabaseProfile && supabaseProfile.phone) || (supabaseUser.user_metadata && supabaseUser.user_metadata.phone) || "",
      email: supabaseUser.email || ""
    } : null;
    if (account) {
      if (gate) gate.remove();
      form.hidden = false;
      ["name", "phone", "email"].forEach(function (field) {
        if (form.elements[field] && account[field]) form.elements[field].value = account[field];
      });
      return true;
    }
    form.hidden = true;
    if (!gate) {
      var destination = location.pathname.split("/").pop() + location.search;
      gate = document.createElement("section");
      gate.className = "auth-gate";
      gate.setAttribute("data-auth-gate", "");
      gate.innerHTML = '<p class="eyebrow">A LITTLE STEP BEFORE WE BEGIN</p><h2>Sign in to continue.</h2><p>Paid consultations require an online account so your request and payment status can be saved securely. Create an account or sign in to continue.</p><a class="button" href="account.html?return=' + encodeURIComponent(destination) + '">Sign in or create an account <span>↗</span></a>';
      form.parentNode.insertBefore(gate, form);
    }
    return false;
  }
  function startConsultationPayment(form, request) {
    var message = $(".form-message", form);
    var submit = $('button[type="submit"]', form);
    var provider = String(new FormData(form).get("paymentProvider") || "flutterwave");
    if (consultationFeeError) {
      message.textContent = "The consultation fee is unavailable right now. Please try again later.";
      return;
    }
    if (!supabaseClient || !supabaseUser) {
      message.textContent = "Sign in to your online account before paying for a consultation.";
      return;
    }
    var checkoutWindow = window.open("about:blank", "_blank");
    submit.disabled = true;
    message.textContent = "Preparing secure payment…";
    supabaseClient.functions.invoke("create-payment", {
      body: { kind: "consultation", currency: selectedCurrency, provider: provider, request: request }
    }).then(function (result) {
      if (result.error) throw result.error;
      if (!result.data || !result.data.checkout_url) throw new Error("The payment provider did not return a checkout link.");
      if (checkoutWindow) {
        checkoutWindow.opener = null;
        checkoutWindow.location.href = result.data.checkout_url;
        message.textContent = "Complete the " + formatPaymentAmount(result.data.amount, result.data.currency) + " consultation payment with " + (provider === "paystack" ? "Paystack" : "Flutterwave") + " in the new window.";
      } else {
        window.location.assign(result.data.checkout_url);
      }
    }).catch(function (error) {
      if (checkoutWindow) checkoutWindow.close();
      return paymentErrorMessage(error).then(function (detail) {
        message.textContent = "We couldn’t start payment: " + detail;
      });
    }).then(function () {
      submit.disabled = false;
    });
  }
  function setupForms() {
    var today = new Date();
    var dateInput = $('#booking-form input[name="date"]');
    if (dateInput) dateInput.min = today.getFullYear() + "-" + String(today.getMonth() + 1).padStart(2, "0") + "-" + String(today.getDate()).padStart(2, "0");

    var bookingForm = $("#booking-form");
    if (bookingForm) {
      var bookingPhoneLabel = bookingForm.elements.phone && bookingForm.elements.phone.closest("label");
      if (bookingPhoneLabel && bookingPhoneLabel.firstChild) bookingPhoneLabel.firstChild.textContent = "Phone";
      var bookingSubmit = $('button[type="submit"]', bookingForm);
      bookingSubmit.innerHTML = 'Continue to consultation payment <span>↗</span>';
      bookingSubmit.disabled = !!consultationFeeError;
      var bookingFeeCopy = consultationFeeError
        ? "The consultation fee is unavailable; requests cannot be submitted right now."
        : "Consultation fee: " + escapeHtml(formatPrice(consultationFeeNgn)) + ". Payment is required to submit your request. Email notifications are not active until an email provider is configured.";
      bookingSubmit.insertAdjacentHTML("beforebegin", '<label>Consultation method<select name="consultationMode"><option value="in_person">In person · Lagos atelier</option><option value="video_call">Video call · outside Nigeria or by preference</option></select></label>' + paymentMethodsMarkup() + '<p class="checkout-note">' + bookingFeeCopy + '</p>');
      var bookingPromise = $(".booking-promise p");
      if (bookingPromise) bookingPromise.innerHTML = "<b>A personal welcome</b><br>Your paid request will be saved in your online account. Email confirmations will begin after the atelier configures email delivery.";
      var bookingFootnote = $(".form-footnote", bookingForm);
      if (bookingFootnote) bookingFootnote.textContent = "Payment confirms your request. Check your online account for its status; email confirmations will begin after email delivery is configured.";
      protectRequestForm(bookingForm);
      bookingForm.addEventListener("submit", function (event) {
        event.preventDefault();
        if (!protectRequestForm(bookingForm)) return;
        var form = new FormData(bookingForm);
        var day = String(form.get("date") || "");
        var selected = new Date(day + "T00:00:00");
        var message = $(".form-message", bookingForm);
        if (!day) { message.textContent = "Please choose a preferred date."; return; }
        if (selected < new Date(today.getFullYear(), today.getMonth(), today.getDate())) { message.textContent = "Please choose a date from today onwards."; return; }
        if (selected.getDay() === 0) { message.textContent = "We’re closed on Sundays. Please choose another day."; return; }
        startConsultationPayment(bookingForm, {
          request_type: "fitting",
          consultation_mode: String(form.get("consultationMode") || "in_person"),
          name: String(form.get("name") || "").trim(),
          phone: String(form.get("phone") || "").trim(),
          preferred_date: day,
          preferred_time: String(form.get("time") || ""),
          details: {
            service: String(form.get("service") || ""),
            notes: String(form.get("notes") || "").trim()
          }
        });
      });
    }

    var signupForm = $("#signup-form");
    if (signupForm) signupForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var form = new FormData(signupForm);
      var details = { name: String(form.get("name") || "").trim(), email: String(form.get("email") || "").trim(), phone: String(form.get("phone") || "").trim(), emailOptIn: form.get("consent") === "on" };
      if (!saveCustomer(details, "Atelier notes")) { $(".form-message", signupForm).textContent = "We couldn’t save your details on this device. Please try again."; return; }
      record("signup", "", details.email);
      $(".form-message", signupForm).textContent = "You’re on the list. We’ll keep a little sparkle aside for you.";
      signupForm.reset();
    });

    var customForm = $("#custom-form");
    if (customForm) {
      var customPhoneLabel = customForm.elements.phone && customForm.elements.phone.closest("label");
      if (customPhoneLabel && customPhoneLabel.firstChild) customPhoneLabel.firstChild.textContent = "Phone";
      var customSubmit = $('button[type="submit"]', customForm);
      customSubmit.innerHTML = 'Continue to consultation payment <span>↗</span>';
      customSubmit.disabled = !!consultationFeeError;
      var customFeeCopy = consultationFeeError
        ? "The consultation fee is unavailable; requests cannot be submitted right now."
        : "Consultation fee: " + escapeHtml(formatPrice(consultationFeeNgn)) + ". Payment is required to submit your request. Email notifications are not active until an email provider is configured.";
      customSubmit.insertAdjacentHTML("beforebegin", '<label>Consultation method<select name="consultationMode"><option value="in_person">In person · Lagos atelier</option><option value="video_call">Video call · outside Nigeria or by preference</option></select></label>' + paymentMethodsMarkup() + '<p class="checkout-note">' + customFeeCopy + '</p>');
      var referenceNote = $(".upload-label small", customForm);
      if (referenceNote) referenceNote.innerHTML = 'Reference photos are not uploaded with this request. Email them to <a href="mailto:' + escapeHtml(CFG.email || "") + '">' + escapeHtml(CFG.email || "the atelier") + '</a> after payment.';
      protectRequestForm(customForm);
      var inspiredBy = new URLSearchParams(location.search).get("inspiration");
      var reference = works.find(function (item) { return item.name === inspiredBy; });
      if (reference) {
        customForm.elements.recipient.value = caption(reference, "recipient");
        customForm.elements.idea.value = "I’m inspired by " + reference.name + " and would love to create a look that feels like my own.";
      }
      customForm.addEventListener("submit", function (event) {
        event.preventDefault();
        if (!protectRequestForm(customForm)) return;
        var form = new FormData(customForm);
        var file = form.get("reference");
        record("custom_design_inquiry", String(form.get("piece") || ""), String(form.get("name") || "").trim());
        startConsultationPayment(customForm, {
          request_type: "custom_design",
          consultation_mode: String(form.get("consultationMode") || "in_person"),
          name: String(form.get("name") || "").trim(),
          phone: String(form.get("phone") || "").trim(),
          details: {
            recipient: String(form.get("recipient") || "").trim(),
            piece: String(form.get("piece") || ""),
            occasion: String(form.get("occasion") || "").trim(),
            idea: String(form.get("idea") || "").trim(),
            reference_file_name: file && file.name ? file.name : ""
          }
        });
      });
    }
    if (new URLSearchParams(location.search).get("payment") === "returned" && (bookingForm || customForm)) {
      var activeMessage = $(".form-message", bookingForm || customForm);
      if (activeMessage) activeMessage.textContent = "You returned from checkout. Payment is being verified; check your online account for the updated request status.";
    }
  }
  function setupSignupPopup() {
    var page = document.body.dataset.page;
    if (page !== "home") return;
    var root = $("#modal-root");
    var seenKey = "crystal_signup_seen_v2";
    if (!root || sessionStorage.getItem(seenKey)) return;
    var markup = '<div class="signup-pop" id="signup-pop" hidden><section class="signup-pop-card" role="dialog" aria-modal="true" aria-labelledby="pop-title"><button class="pop-close" aria-label="Close" type="button">×</button><span class="pop-gem">✧</span><p class="eyebrow">A LITTLE NOTE FROM US</p><h2 id="pop-title">Save a little room<br><em>for sparkle.</em></h2><p>Sign up for new designs, lovely studio moments and first peeks at our next creations.</p><a class="button" href="signup.html">Sign up for atelier notes <span>↗</span></a></section></div>';
    root.insertAdjacentHTML("beforeend", markup);
    var modal = $("#signup-pop", root);
    var close = function () { modal.hidden = true; document.body.classList.remove("modal-open"); };
    $(".pop-close", modal).addEventListener("click", close);
    modal.addEventListener("click", function (event) { if (event.target === modal) close(); });
    window.setTimeout(function () {
      if (!$("#modal-root .modal-backdrop")) {
        modal.hidden = false;
        document.body.classList.add("modal-open");
        sessionStorage.setItem(seenKey, "1");
      }
    }, 5000);
  }

  function getStoryContent() {
    var stored = read(keys.story, {}) || {};
    function merge(defaults, values) {
      var source = values && typeof values === "object" ? values : {};
      var result = {};
      Object.keys(defaults).forEach(function (key) {
        result[key] = typeof source[key] === "string" ? source[key] : defaults[key];
      });
      return result;
    }
    return {
      copy: merge(storyDefaults.copy, stored.copy),
      images: merge(storyDefaults.images, stored.images),
      alts: merge(storyDefaults.alts, stored.alts)
    };
  }
  function getHomeContent() {
    var stored = read(keys.home, {}) || {};
    function merge(defaults, values) {
      var source = values && typeof values === "object" ? values : {};
      var result = {};
      Object.keys(defaults).forEach(function (key) {
        result[key] = typeof source[key] === "string" ? source[key] : defaults[key];
      });
      return result;
    }
    var hero = merge(homeDefaults.hero, stored.hero);
    hero.slides = homeDefaults.hero.slides.map(function (fallback, index) {
      var supplied = stored.hero && Array.isArray(stored.hero.slides) ? stored.hero.slides[index] : null;
      return merge(fallback, supplied);
    });
    var intro = merge(homeDefaults.intro, stored.intro);
    var wornSparkle = merge(homeDefaults.wornSparkle, stored.wornSparkle);
    var suppliedLooks = stored.wornSparkle && Array.isArray(stored.wornSparkle.looks) ? stored.wornSparkle.looks : homeDefaults.wornSparkle.looks;
    wornSparkle.looks = suppliedLooks.slice(0, 8).map(function (look, index) {
      var result = merge(homeDefaults.wornSparkle.looks[index] || { id: "look-" + (index + 1), name: "", detail: "", image: "", alt: "" }, look);
      var images = look && Array.isArray(look.images)
        ? look.images.filter(function (image) { return typeof image === "string" && image; })
        : (works.find(function (item) { return item.image === result.image; }) || {}).images;
      result.images = Array.isArray(images) ? images.slice() : [];
      if (result.image && result.images.indexOf(result.image) === -1) result.images.unshift(result.image);
      return result;
    });
    return { hero: hero, intro: intro, wornSparkle: wornSparkle };
  }
  function validStoryImageSource(source) {
    return !/^(javascript|file|http):/i.test(source)
      && (!/^data:/i.test(source) || /^data:image\/jpeg;base64,/i.test(source));
  }
  function validHomeVideoSource(source) {
    return !/^(javascript|file|http|data):/i.test(source)
      && (!source || /\.(mp4|webm)(?:[?#].*)?$/i.test(source));
  }
  function validSiteLink(source) {
    return !/^(javascript|data|file|http):/i.test(source);
  }
  function setupHeroHeaderGlass() {
    if (document.body.dataset.page !== "home") return;
    var headerElement = $("#site-header");
    var hero = $(".hero");
    if (!headerElement || !hero) return;
    var scheduled = false;
    function updateGlass() {
      scheduled = false;
      var headerRect = headerElement.getBoundingClientRect();
      var heroRect = hero.getBoundingClientRect();
      var overlaps = heroRect.top < headerRect.bottom && heroRect.bottom > headerRect.top;
      if (!overlaps) {
        headerElement.classList.remove("hero-underlay");
        return;
      }
      headerElement.classList.add("hero-underlay");
    }
    function scheduleUpdate() {
      if (scheduled) return;
      scheduled = true;
      window.requestAnimationFrame(updateGlass);
    }
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);
    updateGlass();
  }
  function setupHomeSlideshow(slides) {
    var host = $("[data-home-slides]");
    var controls = $("[data-home-slide-controls]");
    var indexDisplay = $(".hero-index");
    if (!host || !controls) return;
    if (host._slideTimer) window.clearInterval(host._slideTimer);
    var available = slides.filter(function (slide) { return slide.image && validStoryImageSource(slide.image); });
    if (!available.length) available = homeDefaults.hero.slides;
    var current = 0;
    var paused = false;
    host.innerHTML = available.map(function (slide, index) {
      return '<figure class="hero-slide"><img src="' + escapeHtml(slide.image) + '" alt="' + escapeHtml(slide.alt) + '" ' + (index ? 'loading="lazy"' : 'fetchpriority="high"') + '><figcaption>' + escapeHtml(slide.caption) + '</figcaption></figure>';
    }).join("");
    controls.innerHTML = available.map(function (_, index) {
      return '<button type="button" class="hero-slide-dot" data-slide-index="' + index + '" aria-label="Show look ' + (index + 1) + '"></button>';
    }).join("");
    var figures = $$(".hero-slide", host);
    var dots = $$(".hero-slide-dot", controls);
    function paint() {
      figures.forEach(function (figure, index) {
        figure.classList.toggle("is-active", index === current);
        figure.classList.toggle("is-before", index === (current - 1 + figures.length) % figures.length);
        figure.classList.toggle("is-after", index === (current + 1) % figures.length);
      });
      dots.forEach(function (dot, index) {
        var active = index === current;
        dot.classList.toggle("is-active", active);
        dot.setAttribute("aria-current", active ? "true" : "false");
      });
      if (indexDisplay) indexDisplay.innerHTML = String(current + 1).padStart(2, "0") + ' <span>—</span> ' + String(available.length).padStart(2, "0");
    }
    function moveTo(index) {
      current = (index + available.length) % available.length;
      paint();
    }
    controls.onclick = function (event) {
      var button = event.target.closest("button[data-slide-index]");
      if (button) moveTo(Number(button.dataset.slideIndex));
    };
    host.onmouseenter = function () { paused = true; };
    host.onmouseleave = function () { paused = false; };
    host.onfocusin = function () { paused = true; };
    host.onfocusout = function () { paused = false; };
    var pointerStart = null;
    host.onpointerdown = function (event) { pointerStart = event.clientX; };
    host.onpointerup = function (event) {
      if (pointerStart === null) return;
      var distance = event.clientX - pointerStart;
      pointerStart = null;
      if (Math.abs(distance) > 45) moveTo(current + (distance < 0 ? 1 : -1));
    };
    paint();
    var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (available.length > 1 && !reduceMotion) {
      host._slideTimer = window.setInterval(function () {
        if (!paused) moveTo(current + 1);
      }, 4800);
    }
  }
  function applyHomeContent() {
    if (document.body.dataset.page !== "home") return;
    var content = getHomeContent();
    $$("[data-home-copy]").forEach(function (element) {
      var section = element.dataset.homeCopy.indexOf("worn") === 0 || element.dataset.homeCopy === "wornIntro" ? content.wornSparkle
        : element.dataset.homeCopy.indexOf("intro") === 0 ? content.intro : content.hero;
      var field = element.dataset.homeCopy.replace(/^hero|^intro|^worn/, "");
      field = field.charAt(0).toLowerCase() + field.slice(1);
      var value = section[field] || "";
      element.innerHTML = brandTextMarkup(value);
      if (element.dataset.homeCopy === "wornIntro") element.hidden = !value;
    });
    $$("[data-home-link]").forEach(function (link) {
      var group = link.dataset.homeLink === "wornLink" ? content.wornSparkle : content.hero;
      var href = link.dataset.homeLink === "wornLink" ? group.linkHref
        : link.dataset.homeLink === "heroPrimary" ? group.primaryHref : group.secondaryHref;
      link.href = validSiteLink(href) ? href : "women.html";
    });
    var poster = $("[data-home-poster]");
    var video = $("[data-home-video]");
    if (poster) {
      var posterSource = validStoryImageSource(content.intro.poster) ? content.intro.poster : homeDefaults.intro.poster;
      poster.src = posterSource;
    }
    var introVisuals = $("[data-home-intro-visuals]");
    if (introVisuals) {
      introVisuals.innerHTML = content.hero.slides.filter(function (slide) {
        return slide.image && validStoryImageSource(slide.image);
      }).map(function (slide, index) {
        return '<img src="' + escapeHtml(slide.image) + '" alt="" style="animation-delay:-' + (index * 5) + 's">';
      }).join("");
    }
    if (video) {
      var videoSource = content.intro.video.trim();
      if (!validHomeVideoSource(videoSource)) videoSource = "";
      var introSection = $("[data-home-intro]");
      if (introSection) introSection.classList.toggle("has-video", !!videoSource);
      video.onerror = function () {
        if (introSection) introSection.classList.remove("has-video");
        console.error("Could not load the homepage intro video:", video.error || new Error("The video source is unavailable."));
      };
      if (video.getAttribute("src") !== videoSource) {
        video.pause();
        if (videoSource) {
          video.src = videoSource;
          video.hidden = false;
          video.load();
          var playback = video.play();
          if (playback && typeof playback.catch === "function") playback.catch(function (error) {
            console.error("Could not start the homepage intro video:", error);
          });
        } else {
          video.removeAttribute("src");
          video.hidden = true;
        }
      }
    }
    var worn = $("[data-worn-sparkle]");
    var wornGalleries = [];
    if (worn) worn.innerHTML = content.wornSparkle.looks.filter(function (look) {
      return look.image && validStoryImageSource(look.image);
    }).map(function (look) {
      var id = wornLookInspirationId(look);
      var saved = currentInspiration().indexOf(id) !== -1;
      var galleryIndex = wornGalleries.push({
        name: look.name,
        detail: look.detail,
        alt: look.alt,
        images: wornLookGalleryImages(look)
      }) - 1;
      return '<article class="worn-card" role="listitem"><span class="worn-hanger" aria-hidden="true"><svg viewBox="0 0 30 20" focusable="false"><path d="M14 8c1.4-2.2 4.5-2.4 4.5-5a2.5 2.5 0 0 0-5 0M14 8 27 18H3L14 8Z"></path></svg></span><div class="worn-image"><button class="worn-gallery-open" type="button" data-worn-gallery="' + galleryIndex + '" aria-label="View photo angles of ' + escapeHtml(look.name) + '"><img src="' + escapeHtml(look.image) + '" alt="' + escapeHtml(look.alt || look.name) + '" loading="lazy" draggable="false"></button><span class="worn-gem">✧</span><button class="save-inspiration' + (saved ? " saved" : "") + '" type="button" data-save="' + escapeHtml(id) + '" data-home-worn-save aria-label="' + (saved ? "Remove from" : "Add to") + ' inspiration" aria-pressed="' + saved + '">' + (saved ? "♥" : "♡") + '</button></div><div class="worn-meta"><h3>' + brandTextMarkup(look.name) + '</h3><p>' + brandTextMarkup(look.detail) + '</p></div></article>';
    }).join("");
    if (worn) $$("[data-worn-gallery]", worn).forEach(function (button) {
      button.addEventListener("click", function () {
        openWornGallery(wornGalleries[Number(button.dataset.wornGallery)]);
      });
    });
    if (worn) $$("[data-save]", worn).forEach(function (button) {
      button.addEventListener("click", function (event) {
        event.stopPropagation();
        toggleInspiration(button.dataset.save);
      });
    });
    setupWornCarousel();
    setupHomeSlideshow(content.hero.slides);
  }
  function applyStoryContent() {
    if (document.body.dataset.page !== "story") return;
    var content = getStoryContent();
    $$("[data-story-copy]").forEach(function (element) {
      element.innerHTML = brandTextMarkup(content.copy[element.dataset.storyCopy]);
    });
    $$("[data-story-image]").forEach(function (element) {
      var key = element.dataset.storyImage;
      var source = content.images[key];
      if (!source) element.removeAttribute("src");
      else element.src = validStoryImageSource(source) ? source : storyDefaults.images[key];
      element.alt = content.alts[element.dataset.storyAlt] || "";
    });
  }
  function setupStoryMotion() {
    if (document.body.dataset.page !== "story") return;
    var revealElements = [];
    $$(".story-chapter").forEach(function (section) {
      var reverse = section.classList.contains("story-chapter-reverse");
      var image = $(".story-image", section);
      var copy = $(".story-copy", section);
      if (image) {
        image.classList.add("story-reveal", reverse ? "story-reveal-right" : "story-reveal-left");
        revealElements.push(image);
      }
      if (copy) {
        copy.classList.add("story-reveal", reverse ? "story-reveal-left" : "story-reveal-right");
        revealElements.push(copy);
      }
    });
    [
      ".story-hero > .eyebrow",
      ".story-hero > p:not(.eyebrow)",
      ".values-band > div",
      ".story-journey > .eyebrow",
      ".story-journey > h2",
      ".story-timeline > div",
      ".story-bottom-cta > .eyebrow",
      ".story-bottom-cta > h2",
      ".story-bottom-cta > p:not(.eyebrow)",
      ".story-bottom-cta .story-cta-actions"
    ].forEach(function (selector) {
      $$(selector).forEach(function (element) {
        element.classList.add("story-reveal");
        revealElements.push(element);
      });
    });
    var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion || !("IntersectionObserver" in window)) {
      revealElements.forEach(function (element) { element.classList.add("is-visible"); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.14 });
    revealElements.forEach(function (element) { observer.observe(element); });
  }

  function loadTurnstile() {
    if (window.turnstile && typeof window.turnstile.render === "function") {
      return Promise.resolve(window.turnstile);
    }
    if (turnstileScriptPromise) return turnstileScriptPromise;
    turnstileScriptPromise = new Promise(function (resolve, reject) {
      var script = document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.defer = true;
      script.onload = function () {
        if (window.turnstile && typeof window.turnstile.render === "function") resolve(window.turnstile);
        else reject(new Error("Cloudflare Turnstile did not load correctly."));
      };
      script.onerror = function () {
        reject(new Error("Could not load Cloudflare Turnstile."));
      };
      document.head.appendChild(script);
    });
    return turnstileScriptPromise;
  }
  function setupAuthTurnstile(form) {
    var host = form && $("[data-auth-turnstile]", form);
    var siteKey = CFG.supabase && typeof CFG.supabase.turnstileSiteKey === "string"
      ? CFG.supabase.turnstileSiteKey.trim()
      : "";
    var state = {
      enabled: Boolean(siteKey),
      error: "",
      token: "",
      widgetId: null,
      ready: Promise.resolve()
    };
    if (!state.enabled) {
      if (host) host.hidden = true;
      return state;
    }
    if (!host) {
      state.error = "The security check is unavailable. Refresh the page and try again.";
      state.ready = Promise.resolve();
      return state;
    }
    host.hidden = false;
    host.textContent = "Loading security check…";
    state.ready = loadTurnstile().then(function (turnstile) {
      host.textContent = "";
      state.widgetId = turnstile.render(host, {
        sitekey: siteKey,
        callback: function (token) {
          state.token = token;
          state.error = "";
        },
        "expired-callback": function () {
          state.token = "";
        },
        "error-callback": function () {
          state.token = "";
          state.error = "The security check failed to load. Refresh the page and try again.";
        }
      });
    }).catch(function () {
      state.error = "The security check could not load. Check your connection and refresh the page.";
      host.textContent = state.error;
    });
    return state;
  }
  function getAuthCaptchaToken(state) {
    if (!state.enabled) return Promise.resolve("");
    return state.ready.then(function () {
      if (state.error) throw new Error(state.error);
      if (!state.token) throw new Error("Complete the security check before continuing.");
      return state.token;
    });
  }
  function resetAuthTurnstile(state, form) {
    state.token = "";
    state.error = "";
    if (state.widgetId !== null && form && document.documentElement.contains(form) && window.turnstile) {
      window.turnstile.reset(state.widgetId);
    }
  }
  function supabaseAccountAuthMarkup() {
    if (!supabaseIsConfigured()) {
      return '<div class="supabase-auth-note"><b>Online customer accounts are not connected yet.</b> The local preview below is saved only in this browser.</div>';
    }
    if (!supabaseClient) {
      return '<div class="supabase-auth-note"><b>Online accounts are unavailable.</b> ' + escapeHtml(supabaseInitializationError || "Check the Supabase URL and publishable key in config.js.") + '</div>';
    }
    return '<section class="supabase-auth-panel"><p class="eyebrow">SECURE ONLINE ACCOUNT · SYNCED ACROSS DEVICES</p><div class="supabase-auth-grid"><form class="paper-form" id="supabase-create-form"><h2>Create your online account</h2><label>Your name<input name="name" autocomplete="name" required></label><label>Phone<input name="phone" type="tel" autocomplete="tel" required></label><label>Email address<input name="email" type="email" autocomplete="email" required></label><label>Password<input name="password" type="password" autocomplete="new-password" minlength="8" required></label><div class="auth-turnstile" data-auth-turnstile hidden></div><button class="button" type="submit">Create account <span>↗</span></button><p class="form-message" aria-live="polite"></p></form><form class="paper-form" id="supabase-login-form"><h2>Sign in to your online account</h2><label>Email address<input name="email" type="email" autocomplete="username" required></label><label>Password<input name="password" type="password" autocomplete="current-password" required></label><div class="auth-turnstile" data-auth-turnstile hidden></div><button class="button" type="submit">Sign in <span>↗</span></button><button class="text-link" type="button" data-show-password-reset>Forgot password?</button><p class="form-message" aria-live="polite"></p></form></div><p class="account-local-note">Online orders and saved inspiration sync across devices. Your old local preview account remains separate.</p></section>';
  }
  function renderPasswordResetRequest(root) {
    root.innerHTML = '<section class="supabase-auth-panel"><p class="eyebrow">ACCOUNT RECOVERY</p><form class="paper-form password-recovery-form" id="supabase-reset-form"><h2>Reset your password</h2><p>Enter the email address for your online account. We’ll send a secure reset link if it matches an account.</p><label>Email address<input name="email" type="email" autocomplete="email" required></label><div class="auth-turnstile" data-auth-turnstile hidden></div><button class="button" type="submit">Send reset link <span>↗</span></button><button class="text-link" type="button" data-return-to-login>Back to sign in</button><p class="form-message" aria-live="polite"></p></form></section>';
    var form = $("#supabase-reset-form", root);
    var captcha = setupAuthTurnstile(form);
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var message = $(".form-message", form);
      var button = $('button[type="submit"]', form);
      var email = String(new FormData(form).get("email") || "").trim().toLowerCase();
      button.disabled = true;
      getAuthCaptchaToken(captcha).then(function (captchaToken) {
        var options = { redirectTo: new URL("account.html", location.href).href };
        if (captchaToken) options.captchaToken = captchaToken;
        return supabaseClient.auth.resetPasswordForEmail(email, options);
      }).then(function (result) {
        if (result.error) throw result.error;
        message.textContent = "If an online account uses that email, a password reset link has been sent.";
      }).catch(function (error) {
        message.textContent = "We couldn’t send the reset link: " + error.message;
      }).then(function () {
        resetAuthTurnstile(captcha, form);
        button.disabled = false;
      });
    });
    $("[data-return-to-login]", form).addEventListener("click", function () { renderAccount(); });
  }
  function renderPasswordRecovery(root) {
    root.innerHTML = '<section class="supabase-auth-panel"><p class="eyebrow">ACCOUNT RECOVERY</p><form class="paper-form password-recovery-form" id="supabase-update-password"><h2>Choose a new password</h2><label>New password<input name="password" type="password" autocomplete="new-password" minlength="8" required></label><label>Confirm new password<input name="confirm_password" type="password" autocomplete="new-password" minlength="8" required></label><button class="button" type="submit">Update password <span>↗</span></button><p class="form-message" aria-live="polite"></p></form></section>';
    var form = $("#supabase-update-password", root);
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var data = new FormData(form);
      var message = $(".form-message", form);
      var button = $('button[type="submit"]', form);
      var password = String(data.get("password") || "");
      if (password !== String(data.get("confirm_password") || "")) {
        message.textContent = "The passwords do not match.";
        return;
      }
      button.disabled = true;
      message.textContent = "Updating your password…";
      supabaseClient.auth.updateUser({ password: password }).then(function (result) {
        if (result.error) throw result.error;
        passwordRecoveryActive = false;
        history.replaceState(null, "", location.pathname);
        message.textContent = "Your password has been updated. You can continue to your account.";
        window.setTimeout(function () { renderAccount(); }, 900);
      }).catch(function (error) {
        message.textContent = "We couldn’t update your password: " + error.message;
        button.disabled = false;
      });
    });
  }
  function activateSupabaseUser(user) {
    supabaseUser = user;
    supabaseAccountError = "";
    sessionStorage.removeItem("crystal_current_email");
    return loadSupabaseAccountData().then(function () {
      return syncLocalCartToSupabase();
    }).catch(function (error) {
      supabaseAccountError = error.message || "Your online account could not be loaded.";
    });
  }
  function setupSupabaseAuthForms(root) {
    if (!supabaseClient) return;
    var createForm = $("#supabase-create-form", root);
    var loginForm = $("#supabase-login-form", root);
    var resetButton = $("[data-show-password-reset]", root);
    if (resetButton) resetButton.addEventListener("click", function () { renderPasswordResetRequest(root); });
    var createCaptcha = setupAuthTurnstile(createForm);
    var loginCaptcha = setupAuthTurnstile(loginForm);
    addRememberMeCheckbox(createForm, localStorage.getItem(supabaseRememberKey) === "true");
    addRememberMeCheckbox(loginForm, localStorage.getItem(supabaseRememberKey) === "true");
    if (createForm) createForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var message = $(".form-message", createForm);
      var data = new FormData(createForm);
      var submit = $('button[type="submit"]', createForm);
      submit.disabled = true;
      getAuthCaptchaToken(createCaptcha).then(function (captchaToken) {
        setSupabaseRememberPreference(createForm);
        var options = {
          emailRedirectTo: new URL("account.html", location.href).href,
          data: { full_name: String(data.get("name") || "").trim(), phone: String(data.get("phone") || "").trim() }
        };
        if (captchaToken) options.captchaToken = captchaToken;
        return supabaseClient.auth.signUp({
          email: String(data.get("email") || "").trim().toLowerCase(),
          password: String(data.get("password") || ""),
          options: options
        });
      }).then(function (result) {
        if (result.error) throw result.error;
        if (!result.data.session || !result.data.user) {
          message.textContent = "Check your email to confirm your account, then sign in here.";
          return;
        }
        return activateSupabaseUser(result.data.user).then(function () { renderAccount(); });
      }).catch(function (error) {
        message.textContent = "We couldn’t create your online account: " + error.message;
      }).then(function () {
        resetAuthTurnstile(createCaptcha, createForm);
        submit.disabled = false;
      });
    });
    if (loginForm) loginForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var message = $(".form-message", loginForm);
      var data = new FormData(loginForm);
      var submit = $('button[type="submit"]', loginForm);
      submit.disabled = true;
      getAuthCaptchaToken(loginCaptcha).then(function (captchaToken) {
        setSupabaseRememberPreference(loginForm);
        var credentials = {
          email: String(data.get("email") || "").trim().toLowerCase(),
          password: String(data.get("password") || "")
        };
        if (captchaToken) credentials.options = { captchaToken: captchaToken };
        return supabaseClient.auth.signInWithPassword(credentials);
      }).then(function (result) {
        if (result.error) throw result.error;
        return activateSupabaseUser(result.data.user).then(function () { renderAccount(); });
      }).catch(function (error) {
        message.textContent = "We couldn’t sign in: " + error.message;
      }).then(function () {
        resetAuthTurnstile(loginCaptcha, loginForm);
        submit.disabled = false;
      });
    });
  }
  function syncCatalogToSupabase() {
    if (!supabaseClient || !supabaseUser) return Promise.reject(new Error("Sign in to the online admin account first."));
    var products = works.concat(accessories).map(function (item) {
      return {
        id: item.id,
        name: item.name,
        kind: accessories.some(function (entry) { return entry.id === item.id; }) ? "accessory" : "design",
        price: hasProductPrice(item) ? Number(item.price) : null,
        salePrice: salePrice(item),
        fulfillmentStatus: productFulfillmentStatus(item, accessories.indexOf(item) !== -1),
        image: item.image || ""
      };
    });
    return supabaseClient.rpc("sync_store_products", { p_products: products }).then(function (result) {
      if (result.error) throw result.error;
    });
  }
  function syncCatalogIfAdmin() {
    if (!supabaseClient || !supabaseUser) return Promise.resolve(false);
    return supabaseClient.rpc("is_admin").then(function (result) {
      if (result.error) throw result.error;
      if (result.data !== true) return false;
      return syncCatalogToSupabase().then(function () { return true; });
    });
  }
  function accountReturnTarget() {
    var target = new URLSearchParams(location.search).get("return");
    if (!target) return "";
    var destination = new URL(target, location.href);
    var filename = destination.pathname.split("/").pop();
    return destination.origin === location.origin && (filename === "book.html" || filename === "design.html")
      ? destination.href
      : "";
  }
  function finishAccountAccess(account, remember) {
    if (!useAccount(account, remember)) return false;
    record("account_login", "", account.email);
    var destination = accountReturnTarget();
    if (destination) location.assign(destination);
    else renderAccount();
    return true;
  }
  function orderStatusLabel(status) {
    return {
      placed: "Order placed",
      received: "Order received",
      payment_confirmed: "Payment confirmed",
      shipped: "Shipped",
      delivered: "Received by customer",
      cancelled: "Cancelled"
    }[status] || status;
  }
  function cancellationDetailsMarkup(kind, item) {
    var status = item.cancellation_status || "none";
    var refundEligible = item.cancellation_refund_eligible === true;
    if (status === "requested") {
      return '<p class="cancellation-status"><b>Cancellation requested.</b> ' + (refundEligible ? "Your request is eligible for a full refund and is awaiting atelier review." : "This request is not eligible for a refund under the 24-hour policy and is awaiting atelier review.") + '</p>';
    }
    if (status === "approved") {
      var resolution = item.payment_status === "refunded"
        ? "Your refund has been recorded."
        : (refundEligible ? "The atelier will issue your full refund and update this status." : "The payment is non-refundable because the request was made after 24 hours.");
      return '<p class="cancellation-status"><b>Cancellation approved.</b> ' + resolution + '</p>';
    }
    if (status === "declined") {
      return '<p class="cancellation-status">The atelier could not approve this cancellation. Please contact the studio if you need help.</p>';
    }
    if (item.payment_status !== "paid") return "";
    if (kind === "order" && ["shipped", "delivered", "cancelled"].indexOf(item.status) !== -1) return "";
    if (kind === "consultation" && ["completed", "cancelled"].indexOf(item.status) !== -1) return "";
    var heading = kind === "order" ? "Request order cancellation" : "Request consultation cancellation";
    var policy = kind === "order"
      ? "Request within 24 hours of payment for a full refund. After 24 hours, cancellation may be approved without a refund. Orders can’t be cancelled after shipment."
      : "Cancel within 24 hours of payment for a full refund. After 24 hours, the fee is non-refundable. Requests are reviewed by the atelier.";
    return '<details class="cancellation-request"><summary>' + heading + '</summary><p>' + policy + '</p><form data-cancellation-request="' + kind + '" data-cancellation-id="' + escapeHtml(item.id) + '"><label>Reason<textarea name="reason" rows="2" maxlength="500" required></textarea></label><button class="admin-btn" type="submit">Send cancellation request</button><span class="form-message" aria-live="polite"></span></form></details>';
  }
  function adminCancellationMarkup(kind, item) {
    var status = item.cancellation_status || "none";
    if (status === "none") return "";
    var eligible = item.cancellation_refund_eligible === true;
    var details = item.cancellation_reason
      ? '<p><b>Customer reason:</b> ' + escapeHtml(item.cancellation_reason) + '</p>'
      : "";
    if (status === "requested") {
      var decision = '<button class="admin-btn" type="button" data-admin-cancellation-kind="' + kind + '" data-admin-cancellation-id="' + escapeHtml(item.id) + '" data-admin-cancellation-action="decline">Decline request</button><button class="admin-btn" type="button" data-admin-cancellation-kind="' + kind + '" data-admin-cancellation-id="' + escapeHtml(item.id) + '" data-admin-cancellation-action="approve">Approve cancellation</button>';
      return '<section class="admin-cancellation-panel"><h4>Cancellation request awaiting review</h4>' + details + '<p>' + (eligible ? "Eligible for a full refund (requested within 24 hours of payment)." : "Not eligible for a refund under the 24-hour policy.") + '</p><div class="admin-order-actions">' + decision + '</div></section>';
    }
    if (status === "approved" && eligible && item.payment_status === "paid") {
      return '<section class="admin-cancellation-panel"><h4>Cancellation approved · refund required</h4>' + details + '<p>Issue the full refund in ' + escapeHtml(item.payment_provider === "paystack" ? "Paystack" : item.payment_provider === "wise" ? "Wise" : "Flutterwave") + ', then record it here.</p><button class="admin-btn" type="button" data-admin-cancellation-kind="' + kind + '" data-admin-cancellation-provider="' + escapeHtml(item.payment_provider || "flutterwave") + '" data-admin-cancellation-id="' + escapeHtml(item.id) + '" data-admin-cancellation-action="refund">Mark refund processed</button></section>';
    }
    var statusText = status === "approved"
      ? (item.payment_status === "refunded" ? "Cancellation approved · refund recorded." : "Cancellation approved · no refund is due under the 24-hour policy.")
      : "Cancellation request declined.";
    return '<section class="admin-cancellation-panel"><h4>' + statusText + '</h4>' + details + '</section>';
  }
  function customerProfileMarkup(profile, email) {
    var measurements = profile.measurements && typeof profile.measurements === "object" ? profile.measurements : {};
    var measurementFields = [
      ["bust", "Bust"], ["waist", "Waist"], ["hip", "Hip"], ["shoulder", "Shoulder"],
      ["sleeve", "Sleeve length"], ["dress_length", "Dress length"], ["height", "Height"]
    ];
    var measurementInputs = measurementFields.map(function (field) {
      return '<label>' + field[1] + '<input name="measurement_' + field[0] + '" type="number" min="0.1" max="400" step="0.1" value="' + escapeHtml(measurements[field[0]] || "") + '"></label>';
    }).join("");
    return '<section class="account-profile"><div class="section-heading"><div><p class="eyebrow">YOUR DETAILS</p><h2>Customer profile</h2></div><span class="collection-count">Private to your account</span></div><form class="profile-form" id="customer-profile-form"><div class="profile-contact-grid"><label>Full name<input name="full_name" autocomplete="name" maxlength="120" value="' + escapeHtml(profile.full_name || "") + '" required></label><label>Email<input type="email" value="' + escapeHtml(email || "") + '" readonly></label><label>Phone<input name="phone" type="tel" autocomplete="tel" maxlength="40" value="' + escapeHtml(profile.phone || "") + '" required></label></div><h3>Saved delivery address</h3><div class="profile-address-grid"><label>Street name and number<input name="street_address" autocomplete="street-address" maxlength="240" value="' + escapeHtml(profile.street_address || "") + '"></label><label>Landmark / nearby place<input name="landmark" maxlength="160" value="' + escapeHtml(profile.landmark || "") + '"></label><label>City<input name="city" autocomplete="address-level2" maxlength="100" value="' + escapeHtml(profile.city || "") + '"></label><label>State / region<input name="region" autocomplete="address-level1" maxlength="100" value="' + escapeHtml(profile.region || "") + '"></label><label>Postcode<input name="postal_code" autocomplete="postal-code" maxlength="24" value="' + escapeHtml(profile.postal_code || "") + '"></label><label>Country<input name="country" autocomplete="country-name" maxlength="80" value="' + escapeHtml(profile.country || "Nigeria") + '" required></label></div><details class="profile-measurements"><summary>Optional made-to-measure measurements</summary><p>Enter measurements only if you would like the atelier to keep them for your requests. You can leave any field blank.</p><label>Units<select name="measurement_unit"><option value="cm"' + ((profile.measurement_unit || "cm") === "cm" ? " selected" : "") + '>Centimetres</option><option value="in"' + (profile.measurement_unit === "in" ? " selected" : "") + '>Inches</option></select></label><div class="profile-measurement-grid">' + measurementInputs + '</div></details><div class="product-form-actions"><button class="button" type="submit">Save profile <span>↗</span></button><span class="form-message" aria-live="polite"></span></div></form></section>';
  }
  function checkoutAddressMarkup(profile) {
    var fields = [
      ["street_address", "Street name and number", "street-address", 240],
      ["landmark", "Landmark / nearby place", "", 160],
      ["city", "City", "address-level2", 100],
      ["region", "State / region", "address-level1", 100],
      ["postal_code", "Postcode", "postal-code", 24],
      ["country", "Country", "country-name", 80]
    ];
    return '<div class="checkout-address-grid">' + fields.map(function (field) {
      return '<label>' + field[1] + '<input name="' + field[0] + '"' + (field[2] ? ' autocomplete="' + field[2] + '"' : "") + ' maxlength="' + field[3] + '" value="' + escapeHtml(profile[field[0]] || (field[0] === "country" ? "Nigeria" : "")) + '" required></label>';
    }).join("") + '</div>';
  }
  function formatDeliveryAddress(data) {
    return [
      ["Street", "street_address"],
      ["Landmark", "landmark"],
      ["City", "city"],
      ["State / region", "region"],
      ["Postcode", "postal_code"],
      ["Country", "country"]
    ].map(function (field) {
      var value = String(data.get(field[1]) || "").trim();
      return value ? field[0] + ": " + value : "";
    }).filter(Boolean).join("\n");
  }
  function setupCustomerProfile(root) {
    var form = $("#customer-profile-form", root);
    if (!form) return;
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var data = new FormData(form);
      var message = $(".form-message", form);
      var button = $('button[type="submit"]', form);
      var measurements = {};
      var invalidMeasurements = false;
      ["bust", "waist", "hip", "shoulder", "sleeve", "dress_length", "height"].forEach(function (key) {
        var rawValue = String(data.get("measurement_" + key) || "").trim();
        if (!rawValue) return;
        var value = Number(rawValue);
        if (!Number.isFinite(value) || value <= 0 || value > 400) {
          invalidMeasurements = true;
          return;
        }
        measurements[key] = value;
      });
      if (invalidMeasurements) {
        message.textContent = "Enter measurements between 0.1 and 400, or leave the field blank.";
        return;
      }
      var addressFields = ["street_address", "landmark", "city", "region", "postal_code", "country"];
      var profile = {
        full_name: String(data.get("full_name") || "").trim(),
        phone: String(data.get("phone") || "").trim(),
        measurement_unit: String(data.get("measurement_unit") || "cm"),
        measurements: measurements,
        updated_at: new Date().toISOString()
      };
      addressFields.forEach(function (field) {
        profile[field] = String(data.get(field) || "").trim();
      });
      if (!profile.full_name || !profile.phone || !profile.country) {
        message.textContent = "Add your full name, phone, and country.";
        return;
      }
      button.disabled = true;
      message.textContent = "Saving your profile…";
      supabaseClient.from("profiles").update(profile).eq("id", supabaseUser.id).select("id").single().then(function (result) {
        if (result.error) throw result.error;
        supabaseProfile = Object.assign({}, supabaseProfile || {}, profile);
        message.textContent = "Your profile has been saved.";
        var checkout = $("#checkout-form", root);
        if (checkout) {
          checkout.elements.name.value = profile.full_name;
          checkout.elements.phone.value = profile.phone;
          addressFields.forEach(function (field) {
            checkout.elements[field].value = profile[field] || "";
          });
        }
      }).catch(function (error) {
        message.textContent = "We couldn’t save your profile: " + error.message;
      }).then(function () {
        button.disabled = false;
      });
    });
  }
  function setupCancellationRequests(root) {
    $$("[data-cancellation-request]", root).forEach(function (form) {
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        var data = new FormData(form);
        var message = $(".form-message", form);
        var button = $('button[type="submit"]', form);
        var kind = form.dataset.cancellationRequest;
        var rpc = kind === "order" ? "request_order_cancellation" : "request_consultation_cancellation";
        var idField = kind === "order" ? "p_order_id" : "p_consultation_id";
        button.disabled = true;
        message.textContent = "Sending your request…";
        supabaseClient.rpc(rpc, {
          [idField]: form.dataset.cancellationId,
          p_reason: String(data.get("reason") || "").trim()
        }).then(function (result) {
          if (result.error) throw result.error;
          renderSupabaseAccount(root);
        }).catch(function (error) {
          message.textContent = "We couldn’t send your cancellation request: " + error.message;
          button.disabled = false;
        });
      });
    });
  }
  function renderSupabaseAccount(root) {
    root.innerHTML = '<div class="account-loading" role="status">Loading your online account…</div>';
    return Promise.all([
      loadSupabaseAccountData(),
      supabaseClient.from("orders").select("id, status, payment_status, payment_provider, payment_currency, payment_amount, paid_at, refunded_at, cancellation_status, cancellation_requested_at, cancellation_reason, cancellation_refund_eligible, courier, tracking_number, tracking_url, customer_name, phone, shipping_address, subtotal, created_at, order_items(product_name, product_kind, fulfillment_status, image, quantity, unit_price, line_total), order_status_history(status, created_at)").order("created_at", { ascending: false }),
      supabaseClient.from("consultation_requests").select("id, request_type, consultation_mode, preferred_date, preferred_time, payment_status, payment_provider, payment_currency, payment_amount, paid_at, refunded_at, cancellation_status, cancellation_requested_at, cancellation_reason, cancellation_refund_eligible, status, created_at").order("created_at", { ascending: false })
    ]).then(function (results) {
      if (results[1].error) throw results[1].error;
      if (results[2].error) throw results[2].error;
      var orders = results[1].data || [];
      var consultations = results[2].data || [];
      var profile = supabaseProfile || {};
      var customerName = profile.full_name || (supabaseUser.user_metadata && supabaseUser.user_metadata.full_name) || supabaseUser.email || "there";
      var saved = savedInspirationItems(supabaseSavedIds);
      var savedCount = saved.products.length + saved.wornLooks.length;
      var orderMarkup = orders.length ? '<div class="account-order-list">' + orders.map(function (order) {
        var items = order.order_items || [];
        var timeline = (order.order_status_history || []).map(function (entry) {
          return '<li><span>' + escapeHtml(orderStatusLabel(entry.status)) + '</span><time>' + escapeHtml(formatDate(entry.created_at)) + '</time></li>';
        }).join("");
        var trackingMarkup = order.tracking_number
          ? '<p class="account-order-tracking">Courier: ' + escapeHtml(order.courier || "—") + ' · Tracking: ' + escapeHtml(order.tracking_number) + (order.tracking_url ? ' · <a href="' + escapeHtml(order.tracking_url) + '" target="_blank" rel="noopener noreferrer">Track delivery ↗</a>' : "") + "</p>"
          : "";
        var paymentMarkup = order.payment_status === "paid"
          ? '<p class="account-order-payment">Paid with ' + (order.payment_provider === "paystack" ? "Paystack" : order.payment_provider === "wise" ? "Wise" : "Flutterwave") + ' · ' + escapeHtml(formatPaymentAmount(order.payment_amount, order.payment_currency)) + '</p>'
          : order.payment_status === "refunded"
            ? '<p class="account-order-payment">Refund recorded · ' + escapeHtml(formatPaymentAmount(order.payment_amount, order.payment_currency)) + '</p>'
            : '<p class="account-order-payment">Payment pending</p>';
        return '<article class="account-order-card"><div class="account-order-heading"><div><p class="eyebrow">ORDER ' + escapeHtml(order.id.slice(0, 8).toUpperCase()) + '</p><h3>' + escapeHtml(orderStatusLabel(order.status)) + '</h3></div><time>' + escapeHtml(formatDate(order.created_at)) + '</time></div><ul class="account-order-items">' + items.map(function (item) {
          var image = item.image ? '<img class="order-item-image" src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.product_name) + '" loading="lazy">' : '<span class="order-item-image order-item-image-empty" aria-hidden="true"></span>';
          return '<li><span class="order-item-product">' + image + '<span>' + escapeHtml(item.product_name) + ' × ' + Number(item.quantity) + '<small class="order-item-fulfillment">' + (item.fulfillment_status === "ready_to_ship" ? "Ready to ship" : "Made to order") + '</small></span></span><b>' + formatPrice(item.line_total) + '</b></li>';
        }).join("") + '</ul><div class="account-order-total"><span>Total</span><b>' + formatPrice(order.subtotal) + '</b></div>' + paymentMarkup + trackingMarkup + cancellationDetailsMarkup("order", order) + '<details class="order-status-history"><summary>Status updates</summary><ol>' + timeline + '</ol></details></article>';
      }).join("") + '</div>' : '<p class="empty-state">Your order history will appear here after you place an order.</p>';
      var consultationMarkup = consultations.length ? consultations.map(function (consultation) {
        var method = consultation.consultation_mode === "video_call" ? "Video consultation" : "In-person consultation";
        var dateText = consultation.preferred_date ? " · " + escapeHtml(consultation.preferred_date) + (consultation.preferred_time ? " · " + escapeHtml(consultation.preferred_time) : "") : "";
        return '<article class="account-order-card"><div class="account-order-heading"><h3>' + escapeHtml(consultation.request_type === "fitting" ? "Fitting" : "Custom design") + ' · ' + escapeHtml(consultation.status.replace(/_/g, " ")) + '</h3><time>' + escapeHtml(formatDate(consultation.created_at)) + '</time></div><p>' + method + dateText + '</p><p>Consultation payment: ' + (consultation.payment_status === "paid" ? (consultation.payment_provider === "paystack" ? "Paystack · " : consultation.payment_provider === "wise" ? "Wise · " : "Flutterwave · ") + escapeHtml(formatPaymentAmount(consultation.payment_amount, consultation.payment_currency)) : consultation.payment_status === "refunded" ? "Refund recorded" : "Pending") + '</p>' + cancellationDetailsMarkup("consultation", consultation) + '</article>';
      }).join("") : '<p class="empty-state">Your consultation requests will appear here after payment.</p>';
      var paymentNotice = new URLSearchParams(location.search).get("payment") === "returned"
        ? '<p class="checkout-note" role="status">Checkout returned to the site. Payment is being verified; your order or consultation will update after confirmation. <button class="text-link" id="refresh-payment-status" type="button">Refresh status</button></p>'
        : "";
      root.innerHTML = '<section class="account-dashboard"><div class="account-heading"><div><p class="eyebrow">YOUR ONLINE ATELIER ACCOUNT</p><h1>Welcome, <em>' + escapeHtml(customerName.split(" ")[0]) + '.</em></h1><p>Your bag, saved inspiration and order updates sync with your account.</p></div><button class="admin-btn" id="supabase-signout" type="button">Sign out</button></div><div class="account-shortcuts"><a class="button" href="book.html">Book a fitting <span>↗</span></a><a class="text-link" href="design.html">Start a custom design <span>↗</span></a><a class="text-link" href="#cart-section">View your bag · <span class="account-cart-count">' + cartItemCount(supabaseCartRows) + '</span></a></div>' + customerProfileMarkup(profile, supabaseUser.email) + paymentNotice + (supabaseAccountError ? '<p class="account-error" role="alert">' + escapeHtml(supabaseAccountError) + '</p>' : '') + '<section class="account-cart" id="cart-section"><div class="section-heading"><div><p class="eyebrow">YOUR BAG</p><h2>Items to order</h2></div><span class="collection-count"><span class="account-cart-count">' + cartItemCount(supabaseCartRows) + '</span> items</span></div>' + cartRowsMarkup(supabaseCartRows) + (supabaseCartRows.length ? '<form class="checkout-form" id="checkout-form"><h3>Delivery details</h3><div class="form-pair"><label>Name<input name="name" autocomplete="name" value="' + escapeHtml(profile.full_name || customerName) + '" required></label><label>Phone<input name="phone" type="tel" autocomplete="tel" value="' + escapeHtml(profile.phone || "") + '" required></label></div><label>Delivery address<textarea name="address" rows="3" autocomplete="street-address" required>' + escapeHtml([profile.street_address, profile.city, profile.region, profile.postal_code, profile.country].filter(Boolean).join(", ")) + '</textarea></label>' + paymentMethodsMarkup() + '<p class="checkout-note">Choose Flutterwave or Paystack for secure payment. Paystack is available in NGN only; Wise will be enabled after Wise Platform access is connected. Prices use current exchange rates and checkout charges in ' + escapeHtml(selectedCurrency) + '.</p><button class="button" type="submit">Pay and place order <span>↗</span></button><p class="form-message" aria-live="polite"></p></form>' : '') + '</section><section class="account-orders"><div class="section-heading"><div><p class="eyebrow">YOUR PURCHASES</p><h2>Order history</h2></div><span class="collection-count">' + orders.length + (orders.length === 1 ? " order" : " orders") + '</span></div>' + orderMarkup + '</section><section class="account-consultations"><div class="section-heading"><div><p class="eyebrow">YOUR APPOINTMENTS</p><h2>Consultations</h2></div><span class="collection-count">' + consultations.length + (consultations.length === 1 ? " request" : " requests") + '</span></div>' + consultationMarkup + '</section><section class="account-saved"><div class="section-heading"><div><p class="eyebrow">YOUR LITTLE COLLECTION</p><h2>Liked inspiration</h2></div><span class="collection-count">' + savedCount + (savedCount === 1 ? " saved piece" : " saved pieces") + '</span></div>' + (savedCount ? '<div class="work-grid">' + savedInspirationCards(saved, "SAVED FOR YOU") + '</div>' : '<p class="empty-state">Tap the heart on a look, design, or accessory to keep it here.</p>') + '</section></section>';
      var checkoutAddress = $('textarea[name="address"]', root);
      if (checkoutAddress) checkoutAddress.outerHTML = checkoutAddressMarkup(profile);
      var refreshPaymentStatus = $("#refresh-payment-status", root);
      if (refreshPaymentStatus) refreshPaymentStatus.addEventListener("click", function () { renderSupabaseAccount(root); });
      setupCustomerProfile(root);
      setupCancellationRequests(root);
      setupSupabaseCheckout(root);
      renderCollectionEvents();
      $("#supabase-signout", root).addEventListener("click", function () {
        supabaseClient.auth.signOut().then(function (result) {
          if (result.error) throw result.error;
          supabaseUser = null;
          supabaseProfile = null;
          supabaseSavedIds = [];
          supabaseCartRows = [];
          updateCartBadge();
          renderAccount();
        }).catch(function (error) {
          window.alert("We couldn’t sign out: " + error.message);
        });
      });
    }).catch(function (error) {
      supabaseAccountError = error.message || "Your online account could not be loaded.";
      root.innerHTML = '<section class="account-dashboard"><p class="account-error" role="alert">Couldn’t load your online account: ' + escapeHtml(supabaseAccountError) + '</p><button class="admin-btn" id="account-retry-load" type="button">Try again</button></section>';
      $("#account-retry-load", root).addEventListener("click", function () { renderSupabaseAccount(root); });
    });
  }
  function setupSupabaseCheckout(root) {
    var form = $("#checkout-form", root);
    if (!form) return;
    var pendingOrderId = "";
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var message = $(".form-message", form);
      var submit = $('button[type="submit"]', form);
      if (!supabaseCartRows.length) { message.textContent = "Your bag is empty."; return; }
      var checkoutWindow = window.open("about:blank", "_blank");
      submit.disabled = true;
      message.textContent = "Preparing your secure checkout…";
      var data = new FormData(form);
      var provider = String(data.get("paymentProvider") || "flutterwave");
      var orderPromise = pendingOrderId
        ? Promise.resolve({ data: pendingOrderId })
        : supabaseClient.rpc("create_order", {
          p_items: supabaseCartRows.map(function (row) { return { product_id: row.product_id, quantity: Number(row.quantity) }; }),
          p_customer_name: String(data.get("name") || "").trim(),
          p_phone: String(data.get("phone") || "").trim(),
          p_shipping_address: formatDeliveryAddress(data)
        });
      orderPromise.then(function (result) {
        if (result.error) throw result.error;
        pendingOrderId = result.data;
        return supabaseClient.functions.invoke("create-payment", {
          body: { kind: "order", order_id: pendingOrderId, currency: selectedCurrency, provider: provider }
        });
      }).then(function (result) {
        if (result.error) throw result.error;
        if (!result.data || !result.data.checkout_url) throw new Error("The payment provider did not return a checkout link.");
        if (checkoutWindow) {
          checkoutWindow.opener = null;
          checkoutWindow.location.href = result.data.checkout_url;
          message.textContent = "Complete payment of " + formatPaymentAmount(result.data.amount, result.data.currency) + " with " + (provider === "paystack" ? "Paystack" : "Flutterwave") + " in the new window.";
        } else {
          window.location.assign(result.data.checkout_url);
        }
      }).catch(function (error) {
        if (checkoutWindow) checkoutWindow.close();
        return paymentErrorMessage(error).then(function (detail) {
          message.textContent = "We couldn’t start payment: " + detail;
        });
      }).then(function () {
        submit.disabled = false;
      });
    });
  }
  function renderAccount() {
    var root = $("#account-root");
    if (!root) return;
    if (passwordRecoveryActive && supabaseClient) {
      renderPasswordRecovery(root);
      return;
    }
    if (supabaseUser && supabaseClient) {
      renderSupabaseAccount(root);
      return;
    }
    var account = currentAccount();
    if (account) {
      var saved = savedInspirationItems(currentInspiration());
      var savedCount = saved.products.length + saved.wornLooks.length;
      root.innerHTML = '<section class="account-dashboard"><div class="account-heading"><div><p class="eyebrow">YOUR ATELIER ACCOUNT</p><h1>Welcome, <em>' + escapeHtml(account.name.split(" ")[0]) + '.</em></h1><p>Your saved designs and finishing touches live here.</p></div><button class="admin-btn" id="account-signout" type="button">Sign out</button></div><div class="account-shortcuts"><a class="button" href="book.html">Book a fitting <span>↗</span></a><a class="text-link" href="design.html">Start a custom design <span>↗</span></a></div><section class="account-saved"><div class="section-heading"><div><p class="eyebrow">YOUR LITTLE COLLECTION</p><h2>Saved inspiration</h2></div><span class="collection-count">' + savedCount + (savedCount === 1 ? " saved piece" : " saved pieces") + '</span></div>' + (savedCount ? '<div class="work-grid">' + savedInspirationCards(saved, "SAVED FOR YOU") + '</div>' : '<p class="empty-state">You haven’t saved anything yet. Tap the heart on a look, design, or accessory to keep it here.</p>') + '</section></section>';
      if (supabaseIsConfigured()) {
        $(".account-shortcuts", root).insertAdjacentHTML("beforeend", '<a class="text-link" href="account.html">Sign in to online orders <span>↗</span></a>');
      }
      var localCartSection = document.createElement("section");
      localCartSection.id = "cart-section";
      localCartSection.className = "account-cart";
      localCartSection.innerHTML = '<div class="section-heading"><div><p class="eyebrow">LOCAL PREVIEW BAG</p><h2>Items to order</h2></div><span class="collection-count"><span class="account-cart-count">' + cartItemCount(localCartRows()) + '</span> items</span></div>' + cartRowsMarkup(localCartRows()) + '<p class="account-local-note">This preview bag is saved only on this device. Sign in to an online account to place an order and sync order history.</p>';
      $(".account-shortcuts", root).insertAdjacentElement("afterend", localCartSection);
      $("#account-signout", root).addEventListener("click", function () {
        clearLocalAccountSession();
        renderAccount();
      });
      renderCollectionEvents();
      return;
    }
    root.innerHTML = '<section class="account-auth"><div class="account-intro"><p class="eyebrow">LOCAL PREVIEW · THIS DEVICE ONLY</p><h1>Keep the pieces<br><em>that feel like you.</em></h1><p>Sign in to your preview account for saved inspiration on this device.</p><span>✧</span></div><div class="account-forms"><form class="paper-form" id="create-account-form"><p class="eyebrow">LOCAL PREVIEW ACCOUNT</p><h2>Create a preview account</h2><label>Your name<input name="name" autocomplete="name" required></label><label>Phone or WhatsApp <span>(optional)</span><input name="phone" type="tel" autocomplete="tel"></label><label>Email address<input name="email" type="email" autocomplete="email" required></label><label>Password <span>(at least 8 characters)</span><input name="password" type="password" autocomplete="new-password" minlength="8" required></label><button class="button" type="submit">Create preview account <span>↗</span></button><p class="form-message" aria-live="polite"></p></form><form class="paper-form" id="login-form"><p class="eyebrow">LOCAL PREVIEW</p><h2>Sign in</h2><label>Email address<input name="email" type="email" autocomplete="username" required></label><label>Password<input name="password" type="password" autocomplete="current-password" required></label><button class="button" type="submit">Sign in <span>↗</span></button><p class="form-message" aria-live="polite"></p></form><p class="account-local-note">Preview accounts, saved inspiration, and cart are stored only in this browser. Online orders require a Supabase account.</p></div></section>';
    root.insertAdjacentHTML("afterbegin", supabaseAccountAuthMarkup());
    setupSupabaseAuthForms(root);
    var createForm = $("#create-account-form", root);
    var loginForm = $("#login-form", root);
    addRememberMeCheckbox(createForm, false);
    addRememberMeCheckbox(loginForm, false);
    createForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var message = $(".form-message", createForm);
      if (!window.crypto || !window.crypto.subtle || !window.TextEncoder) {
        message.textContent = "Secure account sign-in is unavailable in this browser preview.";
        return;
      }
      var data = new FormData(createForm);
      var email = String(data.get("email") || "").trim().toLowerCase();
      var accounts = getAccounts();
      if (accounts.some(function (entry) { return entry.email === email; })) {
        message.textContent = "An account already uses this email. Please sign in instead.";
        return;
      }
      var salt = newPasswordSalt();
      passwordHash(String(data.get("password") || ""), salt).then(function (hash) {
        var account = {
          id: "a-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
          name: String(data.get("name") || "").trim(),
          phone: String(data.get("phone") || "").trim(),
          email: email,
          passwordSalt: salt,
          passwordHash: hash,
          inspiration: [],
          createdAt: new Date().toISOString()
        };
        accounts.unshift(account);
        if (!write(keys.accounts, accounts)) { message.textContent = "We couldn’t create an account in this browser. Check storage and try again."; return; }
        if (!saveCustomer(account, "Account sign-up")) {
          write(keys.accounts, accounts.filter(function (entry) { return entry.email !== email; }));
          message.textContent = "We couldn’t save your account details. Please try again.";
          return;
        }
        record("account_signup", "", email);
        if (!finishAccountAccess(account, data.get("rememberMe") === "on")) message.textContent = "We couldn’t start your account session. Please try again.";
      }).catch(function () {
        message.textContent = "We couldn’t create your account in this browser. Please try again.";
      });
    });
    [createForm, loginForm].forEach(function (form) {
      $(".form-message", form).insertAdjacentHTML("beforebegin", '<div class="google-auth-divider"><span>or</span></div><button class="google-auth-button" type="button" data-google-auth><span class="google-auth-mark" aria-hidden="true">G</span>Continue with Google</button>');
      $(".google-auth-button", form).addEventListener("click", function () {
        $(".form-message", form).textContent = "Google sign-in will be connected when secure account services are set up.";
      });
    });
    loginForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var message = $(".form-message", loginForm);
      if (!window.crypto || !window.crypto.subtle || !window.TextEncoder) {
        message.textContent = "Secure account sign-in is unavailable in this browser preview.";
        return;
      }
      var data = new FormData(loginForm);
      var email = String(data.get("email") || "").trim().toLowerCase();
      var account = getAccounts().find(function (entry) { return entry.email === email; });
      if (!account) { message.textContent = "We couldn’t find an account with that email."; return; }
      passwordHash(String(data.get("password") || ""), account.passwordSalt).then(function (hash) {
        if (hash !== account.passwordHash) { message.textContent = "That password doesn’t match this account."; return; }
        if (!finishAccountAccess(account, data.get("rememberMe") === "on")) message.textContent = "We couldn’t start your account session. Please try again.";
      }).catch(function () {
        message.textContent = "We couldn’t sign you in from this browser. Please try again.";
      });
    });
  }

  function formatDate(value) {
    var date = new Date(value);
    return isNaN(date.getTime()) ? "—" : date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  }
  function admin() {
    var root = $("#admin-root");
    if (!root) return;
  
    root.innerHTML = '<div class="admin-head"><div><p class="eyebrow">ATELIER NOTES · LOCAL PREVIEW</p><h1>Your studio, at a glance.</h1><p>Bookings and interest recorded on this browser.</p></div><div class="admin-tools"><button class="admin-btn" id="admin-export">Export bookings CSV</button><button class="admin-btn" id="admin-clear">Clear preview data</button></div></div><div class="admin-note"><b>Preview mode:</b> data is saved in this browser’s local storage and is not shared with other visitors or devices. To collect live customer data across devices, connect a secure backend before publishing.</div><nav class="admin-tabs" aria-label="Dashboard sections"><button class="admin-tab active" data-tab="overview">Overview</button><button class="admin-tab" data-tab="bookings">Fitting requests</button><button class="admin-tab" data-tab="customers">Registered customers</button><button class="admin-tab" data-tab="interest">Most viewed & saved</button><button class="admin-tab" data-tab="captions">Design captions</button><button class="admin-tab" data-tab="story">Our story</button><button class="admin-tab" data-tab="home">Homepage</button></nav><section class="admin-section" id="admin-overview"></section><section class="admin-section" id="admin-bookings" hidden></section><section class="admin-section" id="admin-customers" hidden></section><section class="admin-section" id="admin-interest" hidden></section><section class="admin-section" id="admin-captions" hidden></section><section class="admin-section" id="admin-story" hidden></section><section class="admin-section" id="admin-home" hidden></section>';
    root.innerHTML = root.innerHTML
      .replace("ATELIER NOTES · LOCAL PREVIEW", "STUDIO ADMIN · GITHUB PAGES")
      .replace("Bookings and interest recorded on this browser.", "Storefront edits publish to GitHub; visitor activity is local to this browser.")
      .replace("Preview mode:</b> data is saved in this browser’s local storage and is not shared with other visitors or devices. To collect live customer data across devices, connect a secure backend before publishing.", "Visitor activity, customer records and bookings are still saved only in this browser. Product, caption and story edits publish to the shared storefront.");
    setupGitHubPublisher(root);
    $(".admin-tabs", root).insertAdjacentHTML("beforeend", '<button class="admin-tab" data-tab="catalog">Products</button>');
    root.insertAdjacentHTML("beforeend", '<section class="admin-section" id="admin-catalog" hidden></section>');
    $(".admin-tabs", root).insertAdjacentHTML("beforeend", '<button class="admin-tab" data-tab="orders">Orders</button>');
    root.insertAdjacentHTML("beforeend", '<section class="admin-section" id="admin-orders" hidden></section>');
    setAdminAccess(false);
    if (supabaseIsConfigured()) renderAdminOrders();
    refreshAdmin();
    renderCaptionEditor();
    renderStoryEditor();
    renderHomeEditor();
    renderCatalogEditor();
    $$(".admin-tab", root).forEach(function (tab) {
      tab.addEventListener("click", function () {
        if (!githubToken && tab.dataset.tab !== "orders") return;
        $$(".admin-tab", root).forEach(function (button) { button.classList.toggle("active", button === tab); });
        $$(".admin-section", root).forEach(function (section) {
          var visible = section.id === "admin-" + tab.dataset.tab;
          section.hidden = !visible;
          section.style.display = visible ? "" : "none";
        });
        if (tab.dataset.tab === "orders") renderAdminOrders();
      });
    });
    $("#admin-export").addEventListener("click", exportBookings);
    $("#admin-clear").addEventListener("click", function () {
      if (!window.confirm("Clear all preview bookings, customer records and analytics from this browser?")) return;
      [keys.customers, keys.bookings, keys.events, keys.inspiration, keys.accounts].forEach(function (key) { localStorage.removeItem(key); });
      clearLocalAccountSession();
      refreshAdmin();
    });
  }
  function countsBy(events, type) {
    var result = {};
    events.filter(function (event) { return event.type === type && event.item; }).forEach(function (event) {
      result[event.item] = (result[event.item] || 0) + 1;
    });
    return Object.keys(result).map(function (name) { return [name, result[name]]; }).sort(function (a, b) { return b[1] - a[1]; });
  }
  function rankHtml(rows, empty) {
    if (!rows.length) return '<p class="empty-state">' + empty + '</p>';
    return '<ol class="rank-list">' + rows.map(function (row) { return "<li><span>" + escapeHtml(row[0]) + "</span><b>" + row[1] + "</b></li>"; }).join("") + "</ol>";
  }
  function renderCatalogEditor(selectedKind) {
    var host = $("#admin-catalog");
    if (!host) return;
    var activeKind = selectedKind === "accessory" ? "accessory" : "design";
    var sectionName = activeKind === "accessory" ? "accessories" : "collection";
    var minImageSlots = 3;
    var products = (activeKind === "accessory" ? accessories : works).map(function (item) {
      return { item: item, kind: activeKind };
    });
    var rows = products.map(function (entry) {
      return '<tr><td>' + escapeHtml(entry.item.name) + '</td><td>' + (entry.kind === "design" ? "Custom design" : "Accessory") + '</td><td>' + escapeHtml(entry.item.category) + '</td><td>' + productFulfillmentLabel(entry.item, entry.kind === "accessory") + '</td><td><button class="admin-btn" type="button" data-product-edit="' + entry.kind + ':' + escapeHtml(entry.item.id) + '">Edit</button> <button class="admin-btn" type="button" data-product-delete="' + entry.kind + ':' + escapeHtml(entry.item.id) + '">Remove</button></td></tr>';
    }).join("");
    host.innerHTML = '<div class="admin-panel"><p class="eyebrow">KEEP THE COLLECTION CURRENT</p><h2>Add or edit products</h2><p class="catalog-help">Changes publish to the shared storefront through GitHub Pages. Use image paths in the site assets folder or HTTPS image URLs; uploaded images are added to the repository.</p><form id="product-form" class="product-form"><input type="hidden" name="id"><div class="product-editor-grid"><label>Product type<select name="kind"><option value="design">Custom design</option><option value="accessory">Accessory</option></select></label><label>Name<input name="name" required></label><label>Category<input name="category" required placeholder="Evening, Bags, Hair…"></label><label>Main image path<input name="image" placeholder="assets/my-design.jpg"></label><label class="product-extra-images">More picture paths<input name="images" placeholder="assets/detail-1.jpg, assets/detail-2.jpg"></label><label data-product-field="design">Made for<textarea name="recipient" rows="2"></textarea></label><label data-product-field="accessory">Accessory artwork<select name="type"><option value="clutch">Clutch</option><option value="headwrap">Headwrap</option><option value="tote">Tote</option><option value="necklace">Necklace</option><option value="scrunchie">Scrunchie</option></select></label><label data-product-field="accessory">Price in ₦<input name="price" type="number" min="0" step="1"></label><label>Tagline<input name="tagline"></label><label class="product-description">Description<textarea name="description" rows="3"></textarea></label></div><div class="product-form-actions"><button class="button" type="submit">Publish product <span>↗</span></button><button class="admin-btn" id="product-cancel-edit" type="button" hidden>Cancel edit</button><span class="product-save-message" aria-live="polite"></span></div></form></div><div class="admin-panel"><h2>Current products · ' + products.length + '</h2>' + (products.length ? '<div class="admin-table-wrap"><table class="admin-table product-admin-table"><thead><tr><th>Name</th><th>Type</th><th>Category</th><th>Fulfilment</th><th>Actions</th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<p class="empty-state">No products in the catalog yet.</p>') + '</div>';
    var panels = $$(".admin-panel", host);
    $("h2", panels[0]).textContent = "Add or edit " + sectionName;
    $("h2", panels[1]).textContent = (activeKind === "accessory" ? "Current accessories" : "Current collection products") + " · " + products.length;
    var typeTabs = document.createElement("nav");
    typeTabs.className = "catalog-kind-tabs";
    typeTabs.setAttribute("aria-label", "Product type");
    typeTabs.innerHTML = '<button class="catalog-kind-tab' + (activeKind === "design" ? " active" : "") + '" type="button" data-catalog-kind="design" aria-pressed="' + (activeKind === "design") + '">Collection</button><button class="catalog-kind-tab' + (activeKind === "accessory" ? " active" : "") + '" type="button" data-catalog-kind="accessory" aria-pressed="' + (activeKind === "accessory") + '">Accessories</button>';
    host.insertBefore(typeTabs, host.firstChild);
    var form = $("#product-form", host);
    form.elements.kind.value = activeKind;
    form.elements.kind.parentNode.hidden = true;
    var oldMainImageField = form.elements.image.parentNode;
    var oldGalleryField = $(".product-extra-images", form);
    var imageManager = document.createElement("div");
    imageManager.className = "product-image-manager";
    imageManager.innerHTML = '<div class="product-image-heading"><span>First picture is the cover shown in the collection.</span></div><div class="product-image-list"></div><button class="admin-btn product-add-image" type="button">+ Add picture</button>';
    oldMainImageField.replaceWith(imageManager);
    if (oldGalleryField) oldGalleryField.remove();
    var imageList = $(".product-image-list", imageManager);
    $(".catalog-help", host).textContent = "Edit product names, descriptions, regular and sale prices, sizes, stock, new status and photos here. Choose whether a design appears in the homepage collection. Leave sale price blank when the item is not discounted. Accessory galleries start with placeholder atelier photos; replace them with product photos. Save to commit changes to GitHub; GitHub Pages deploys them to the live site.";
    var message = $(".product-save-message", host);
    var submit = $('button[type="submit"]', form);
    var editKind = "";
    var editorGrid = $(".product-editor-grid", form);
    var editorFields = {
      kind: form.elements.kind.parentNode,
      name: form.elements.name.parentNode,
      category: form.elements.category.parentNode,
      recipient: form.elements.recipient.parentNode,
      type: form.elements.type.parentNode,
      price: form.elements.price.parentNode,
      tagline: form.elements.tagline.parentNode,
      description: form.elements.description.parentNode
    };
    editorFields.price.removeAttribute("data-product-field");
    editorFields.price.firstChild.textContent = "Regular price in NGN";
    function productInputField(labelText, name, type, placeholder) {
      var label = document.createElement("label");
      label.appendChild(document.createTextNode(labelText));
      var input = document.createElement("input");
      input.name = name;
      input.type = type;
      input.placeholder = placeholder || "";
      if (type === "number") {
        input.min = "0";
        input.step = "1";
      }
      label.appendChild(input);
      return label;
    }
    var salePriceField = productInputField("Sale price in ₦ (optional)", "salePrice", "number", "Leave blank when not discounted");
    var priceCurrencyField = document.createElement("label");
    priceCurrencyField.appendChild(document.createTextNode("Price currency"));
    var priceCurrencySelect = document.createElement("select");
    priceCurrencySelect.name = "priceCurrency";
    supportedCurrencies.forEach(function (currency) {
      var option = document.createElement("option");
      option.value = currency;
      option.textContent = currency;
      option.disabled = currency !== "NGN" && !exchangeRates[currency];
      priceCurrencySelect.appendChild(option);
    });
    priceCurrencyField.appendChild(priceCurrencySelect);
    function updatePriceCurrencyLabels() {
      editorFields.price.firstChild.textContent = "Regular price in " + priceCurrencySelect.value;
      salePriceField.firstChild.textContent = "Sale price in " + priceCurrencySelect.value + " (optional)";
    }
    form.elements.price.step = "0.01";
    $("input", salePriceField).step = "0.01";
    updatePriceCurrencyLabels();
    priceCurrencySelect.addEventListener("change", function () {
      var previousCurrency = priceCurrencySelect.dataset.previousCurrency || "NGN";
      ["price", "salePrice"].forEach(function (fieldName) {
        var field = form.elements[fieldName];
        if (String(field.value).trim() === "") return;
        var converted = convertAmount(Number(field.value), previousCurrency, priceCurrencySelect.value);
        if (converted !== null) field.value = converted.toFixed(2);
      });
      priceCurrencySelect.dataset.previousCurrency = priceCurrencySelect.value;
      updatePriceCurrencyLabels();
    });
    var sizesField = productInputField("Available sizes (comma-separated)", "sizes", "text", "XS, S, M, L, XL");
    var quantityField = productInputField("Quantity in stock (optional)", "quantity", "number", "Leave blank if not tracked");
    var fulfillmentField = document.createElement("label");
    fulfillmentField.appendChild(document.createTextNode("Fulfilment"));
    var fulfillmentSelect = document.createElement("select");
    fulfillmentSelect.name = "fulfillmentStatus";
    fulfillmentSelect.innerHTML = '<option value="made_to_order">Made to order</option><option value="ready_to_ship">Ready to ship</option>';
    fulfillmentSelect.value = activeKind === "accessory" ? "ready_to_ship" : "made_to_order";
    fulfillmentField.appendChild(fulfillmentSelect);
    var isNewField = document.createElement("label");
    isNewField.className = "product-new-field";
    var isNewInput = document.createElement("input");
    isNewInput.type = "checkbox";
    isNewInput.name = "isNew";
    isNewField.appendChild(isNewInput);
    isNewField.appendChild(document.createTextNode(" Mark this product as new"));
    var homeCollectionField = document.createElement("label");
    homeCollectionField.className = "product-new-field";
    homeCollectionField.dataset.productField = "design";
    var homeCollectionInput = document.createElement("input");
    homeCollectionInput.type = "checkbox";
    homeCollectionInput.name = "showOnHome";
    homeCollectionInput.checked = true;
    homeCollectionField.appendChild(homeCollectionInput);
    homeCollectionField.appendChild(document.createTextNode(" Show this design in the homepage collection"));
    var initialShowOnHome = homeCollectionInput.checked;
    function editorSection(title, fields, sectionClass) {
      var section = document.createElement("section");
      section.className = "product-editor-section" + (sectionClass ? " " + sectionClass : "");
      var heading = document.createElement("h3");
      heading.textContent = title;
      var content = document.createElement("div");
      content.className = "product-editor-section-fields";
      fields.forEach(function (field) { content.appendChild(field); });
      section.appendChild(heading);
      section.appendChild(content);
      return section;
    }
    editorGrid.className = "product-editor-sections";
    editorGrid.innerHTML = "";
    editorGrid.appendChild(editorSection("Basics", [editorFields.kind, editorFields.name, editorFields.category], "product-editor-basics"));
    editorGrid.appendChild(editorSection("Pricing and availability", [priceCurrencyField, editorFields.price, salePriceField, sizesField, quantityField, fulfillmentField, isNewField], "product-editor-pricing"));
    editorGrid.appendChild(editorSection("Details", [editorFields.recipient, homeCollectionField, editorFields.type, editorFields.tagline, editorFields.description], "product-editor-details"));
    editorGrid.appendChild(editorSection("Pictures", [imageManager], "product-editor-pictures"));
    function updateImageRows() {
      $$(".product-image-row", imageList).forEach(function (row, index) {
        var source = row.dataset.imageSource || $(".product-image-path", row).value.trim();
        var title = index === 0 ? "Main picture" : "Picture " + (index + 1);
        row.dataset.imageSource = source;
        $(".product-image-title", row).textContent = title;
        $(".product-image-preview img", row).alt = title;
        $(".product-image-preview img", row).hidden = !source;
        $(".product-image-empty", row).hidden = !!source;
        if (source) $(".product-image-preview img", row).src = source;
        else $(".product-image-preview img", row).removeAttribute("src");
        $(".product-image-upload-text", row).textContent = source ? "Replace" : "Add";
        $(".product-image-remove", row).hidden = !source;
        $(".product-image-main", row).hidden = index === 0 || !source;
      });
    }
    function addImageRow(src) {
      var row = document.createElement("div");
      row.className = "product-image-row";
      row.dataset.imageSource = src || "";
      var title = document.createElement("b");
      title.className = "product-image-title";
      var preview = document.createElement("div");
      preview.className = "product-image-preview";
      var previewImage = document.createElement("img");
      previewImage.alt = "";
      previewImage.hidden = true;
      var emptyPreview = document.createElement("span");
      emptyPreview.className = "product-image-empty";
      emptyPreview.textContent = "No picture";
      previewImage.addEventListener("error", function () {
        previewImage.hidden = true;
        emptyPreview.hidden = false;
        emptyPreview.textContent = "Preview unavailable";
      });
      preview.appendChild(previewImage);
      preview.appendChild(emptyPreview);
      var label = document.createElement("label");
      label.className = "product-image-path-label";
      var labelText = document.createElement("span");
      labelText.textContent = "Image path or URL";
      var input = document.createElement("input");
      input.className = "product-image-path";
      title.textContent = "Product image";
      input.type = "text";
      input.name = "productImage";
      input.placeholder = "assets/product-detail.jpg";
      input.value = src && src.indexOf("data:image/jpeg;base64,") === 0 ? "" : (src || "");
      input.addEventListener("input", function () {
        row.dataset.imageSource = input.value.trim();
        updateImageRows();
      });
      label.appendChild(labelText);
      label.appendChild(input);
      var uploadButton = document.createElement("button");
      uploadButton.type = "button";
      uploadButton.className = "admin-btn product-image-upload";
      var uploadText = document.createElement("span");
      uploadText.className = "product-image-upload-text";
      var fileInput = document.createElement("input");
      fileInput.type = "file";
      fileInput.accept = "image/*";
      fileInput.hidden = true;
      uploadButton.appendChild(uploadText);
      uploadButton.addEventListener("click", function () { fileInput.click(); });
      fileInput.addEventListener("change", function () {
        var file = fileInput.files && fileInput.files[0];
        if (!file) return;
        if (file.type.indexOf("image/") !== 0) {
          message.textContent = "Choose an image file to add to the gallery.";
          fileInput.value = "";
          return;
        }
        message.textContent = "Preparing picture…";
        compressImageFile(file).then(function (imageData) {
          row.dataset.imageSource = imageData;
          input.value = "";
          updateImageRows();
          message.textContent = "Picture ready. Save the product to keep it.";
        }).catch(function (error) {
          message.textContent = "We couldn’t prepare that picture: " + error.message;
        }).then(function () {
          fileInput.value = "";
        });
      });
      var makeMain = document.createElement("button");
      makeMain.type = "button";
      makeMain.className = "admin-btn product-image-main";
      makeMain.textContent = "Make main";
      makeMain.addEventListener("click", function () {
        imageList.insertBefore(row, imageList.firstChild);
        updateImageRows();
      });
      var remove = document.createElement("button");
      remove.type = "button";
      remove.className = "admin-btn product-image-remove";
      remove.textContent = "Remove";
      remove.addEventListener("click", function () {
        if ($$(".product-image-row", imageList).length <= minImageSlots) {
          row.dataset.imageSource = "";
          input.value = "";
          updateImageRows();
          message.textContent = "Picture removed. This slot is ready for another photo.";
          return;
        }
        row.remove();
        updateImageRows();
      });
      var controls = document.createElement("div");
      controls.className = "product-image-controls";
      controls.appendChild(uploadButton);
      controls.appendChild(fileInput);
      controls.appendChild(makeMain);
      controls.appendChild(remove);
      row.appendChild(title);
      row.appendChild(preview);
      row.appendChild(label);
      row.appendChild(controls);
      imageList.appendChild(row);
      updateImageRows();
    }
    function setImageRows(images) {
      imageList.innerHTML = "";
      var slots = images.slice();
      while (slots.length < minImageSlots) slots.push("");
      slots.forEach(addImageRow);
    }
    $(".product-add-image", imageManager).addEventListener("click", function () { addImageRow(""); });
    setImageRows([]);
    var updateFields = function () {
      form.elements.kind.value = editKind || activeKind;
      var isAccessory = form.elements.kind.value === "accessory";
      $$("[data-product-field]", form).forEach(function (field) {
        field.hidden = field.dataset.productField !== (isAccessory ? "accessory" : "design");
      });
    };
    form.elements.kind.addEventListener("change", updateFields);
    updateFields();
    function hasUnsavedProductChanges() {
      if (form.elements.id.value || isNewInput.checked) return true;
      if (homeCollectionInput.checked !== initialShowOnHome) return true;
      if (fulfillmentSelect.value !== (activeKind === "accessory" ? "ready_to_ship" : "made_to_order")) return true;
      var names = ["name", "category", "recipient", "price", "salePrice", "sizes", "quantity", "tagline", "description"];
      if (names.some(function (name) { return String(form.elements[name].value || "").trim() !== ""; })) return true;
      return $$(".product-image-row", imageList).some(function (row) {
        return (row.dataset.imageSource || $(".product-image-path", row).value.trim()) !== "";
      });
    }
    $$(".catalog-kind-tab", typeTabs).forEach(function (button) {
      button.addEventListener("click", function () {
        var nextKind = button.dataset.catalogKind;
        if (nextKind === activeKind) return;
        if (hasUnsavedProductChanges() && !window.confirm("Switching sections will discard this unsaved product. Continue?")) return;
        renderCatalogEditor(nextKind);
      });
    });
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!githubToken) { message.textContent = "Connect GitHub above before publishing products."; return; }
      var data = new FormData(form);
      var kind = String(data.get("kind") || "design");
      var name = String(data.get("name") || "").trim();
      var category = String(data.get("category") || "").trim();
      var rawPrice = String(data.get("price") || "").trim();
      var rawSalePrice = String(data.get("salePrice") || "").trim();
      var priceCurrency = String(data.get("priceCurrency") || "NGN");
      var rawQuantity = String(data.get("quantity") || "").trim();
      var regularPrice = rawPrice === "" ? null : Number(rawPrice);
      var discountedPrice = rawSalePrice === "" ? null : Number(rawSalePrice);
      var quantity = rawQuantity === "" ? null : Number(rawQuantity);
      var sizes = String(data.get("sizes") || "").split(",").map(function (size) { return size.trim(); }).filter(Boolean);
      var allImages = $$(".product-image-row", imageList).map(function (row) {
        return row.dataset.imageSource || $(".product-image-path", row).value.trim();
      }).filter(Boolean);
      var id = String(data.get("id") || "");
      var nextWorks = works.slice();
      var nextAccessories = accessories.slice();
      var target = kind === "accessory" ? nextAccessories : nextWorks;
      if (!name || !category) { message.textContent = "Add a product name and category."; return; }
      if (kind === "accessory" && regularPrice === null) { message.textContent = "Add a regular price for this accessory."; return; }
      if (regularPrice !== null && (!Number.isFinite(regularPrice) || regularPrice < 0)) { message.textContent = "Enter a valid regular price."; return; }
      if (discountedPrice !== null && (!Number.isFinite(discountedPrice) || regularPrice === null || regularPrice <= 0 || discountedPrice < 0 || discountedPrice >= regularPrice)) {
        message.textContent = "Sale price must be lower than the regular price.";
        return;
      }
      var regularPriceNgn = regularPrice === null ? null : convertAmount(regularPrice, priceCurrency, "NGN");
      var discountedPriceNgn = discountedPrice === null ? null : convertAmount(discountedPrice, priceCurrency, "NGN");
      if ((regularPrice !== null && regularPriceNgn === null) || (discountedPrice !== null && discountedPriceNgn === null)) {
        message.textContent = "Today's studio rate is unavailable for the selected currency. Select NGN or try again later.";
        return;
      }
      if (regularPriceNgn !== null) regularPriceNgn = Math.round(regularPriceNgn);
      if (discountedPriceNgn !== null) discountedPriceNgn = Math.round(discountedPriceNgn);
      if (quantity !== null && (!Number.isInteger(quantity) || quantity < 0)) { message.textContent = "Enter a whole number for quantity."; return; }
      if (kind === "design" && !allImages.length) { message.textContent = "Add a cover image path for a custom design."; return; }
      if (allImages.some(function (src) {
        return /^(javascript|file):/i.test(src) || (/^data:/i.test(src) && !/^data:image\/jpeg;base64,/i.test(src));
      })) {
        message.textContent = "Use an image uploaded from your device, a site asset path, or an HTTPS image URL.";
        return;
      }
      if (!id) {
        id = kind + "-" + name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        var baseId = id;
        var suffix = 2;
        while (works.concat(accessories).some(function (item) { return item.id === id; })) id = baseId + "-" + suffix++;
      }
        var index = target.findIndex(function (entry) { return entry.id === id; });
      var item = {
        id: id,
        name: name,
        category: category,
        image: allImages[0] || "",
        images: allImages,
        tagline: String(data.get("tagline") || "").trim(),
        description: String(data.get("description") || "").trim(),
        price: regularPriceNgn,
        salePrice: discountedPriceNgn,
        priceCurrency: priceCurrency,
        sizes: sizes,
        quantity: quantity,
        fulfillmentStatus: String(data.get("fulfillmentStatus") || (kind === "accessory" ? "ready_to_ship" : "made_to_order")),
        isNew: data.get("isNew") === "on"
      };
      if (kind === "design") {
        item.recipient = String(data.get("recipient") || "").trim();
        item.showOnHome = data.get("showOnHome") === "on";
        if (index !== -1) item.relatedAccessories = target[index].relatedAccessories || [];
      }
      else {
        item.type = String(data.get("type") || "clutch");
      }
      if (index === -1) target.unshift(item);
      else target[index] = item;
      message.textContent = "Publishing product to GitHub…";
      publishSiteContent({ products: { works: nextWorks, accessories: nextAccessories } }).then(function () {
        return syncCatalogIfAdmin().then(function () { return ""; }).catch(function (error) {
          return error.message || "The online order catalog could not be updated.";
        });
      }).then(function (syncError) {
        record(index === -1 ? "product_added" : "product_updated", item.name);
        renderCatalogEditor(activeKind);
        renderCaptionEditor();
        setGitHubStatus(syncError
          ? "Product published to the storefront, but the online order catalog could not be updated: " + syncError
          : "Product published to GitHub. GitHub Pages will update after deployment finishes.");
      }).catch(function (error) {
        message.textContent = "We couldn’t publish this product: " + error.message;
      });
    });
    $("#product-cancel-edit", host).addEventListener("click", function () { renderCatalogEditor(activeKind); });
    $$("[data-product-edit]", host).forEach(function (button) {
      button.addEventListener("click", function () {
        var parts = button.dataset.productEdit.split(":");
        var list = parts[0] === "accessory" ? accessories : works;
        var item = list.find(function (entry) { return entry.id === parts[1]; });
        if (!item) return;
        editKind = parts[0];
        form.elements.id.value = item.id;
        form.elements.kind.value = parts[0];
        form.elements.name.value = item.name;
        form.elements.category.value = item.category;
        setImageRows(itemImages(item));
        priceCurrencySelect.value = supportedCurrencies.indexOf(item.priceCurrency) !== -1 && exchangeRates[item.priceCurrency] ? item.priceCurrency : "NGN";
        priceCurrencySelect.dataset.previousCurrency = priceCurrencySelect.value;
        updatePriceCurrencyLabels();
        form.elements.recipient.value = item.recipient || "";
        form.elements.type.value = item.type || "clutch";
        homeCollectionInput.checked = item.showOnHome !== false;
        initialShowOnHome = homeCollectionInput.checked;
        form.elements.price.value = item.price === null || item.price === undefined ? "" : (convertAmount(item.price, "NGN", priceCurrencySelect.value) || 0).toFixed(2);
        form.elements.salePrice.value = item.salePrice === null || item.salePrice === undefined ? "" : (convertAmount(item.salePrice, "NGN", priceCurrencySelect.value) || 0).toFixed(2);
        form.elements.sizes.value = productSizes(item).join(", ");
        form.elements.quantity.value = item.quantity === null || item.quantity === undefined ? "" : item.quantity;
        fulfillmentSelect.value = productFulfillmentStatus(item, parts[0] === "accessory");
        form.elements.isNew.checked = item.isNew === true;
        form.elements.tagline.value = item.tagline || "";
        form.elements.description.value = item.description || "";
        submit.innerHTML = 'Save changes <span>↗</span>';
        $("#product-cancel-edit", host).hidden = false;
        updateFields();
        form.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
    $$("[data-product-delete]", host).forEach(function (button) {
      button.addEventListener("click", function () {
        if (!window.confirm("Remove this product from the storefront catalog?")) return;
        var parts = button.dataset.productDelete.split(":");
        if (!githubToken) {
          setGitHubStatus("Connect GitHub above before removing products.");
          return;
        }
        var nextWorks = works.filter(function (item) { return !(parts[0] === "design" && item.id === parts[1]); });
        var nextAccessories = accessories.filter(function (item) { return !(parts[0] === "accessory" && item.id === parts[1]); });
        publishSiteContent({ products: { works: nextWorks, accessories: nextAccessories } }).then(function () {
          return syncCatalogIfAdmin().then(function () { return ""; }).catch(function (error) {
            return error.message || "The online order catalog could not be updated.";
          });
        }).then(function (syncError) {
          record("product_removed", itemName(parts[1]));
          renderCatalogEditor(activeKind);
          renderCaptionEditor();
          setGitHubStatus(syncError
            ? "Product removed from the storefront, but the online order catalog could not be updated: " + syncError
            : "Product removed from the live catalog. GitHub Pages will update after deployment finishes.");
        }).catch(function (error) {
          setGitHubStatus("Could not remove product: " + error.message);
        });
      });
    });
  }
  function bookingTable(bookings) {
    if (!bookings.length) return '<p class="empty-state">No fitting requests yet. New requests will appear here.</p>';
    return '<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Customer</th><th>Contact</th><th>Service</th><th>Preferred appointment</th><th>Requested</th></tr></thead><tbody>' + bookings.map(function (booking) {
      return "<tr><td><b>" + escapeHtml(booking.name) + "</b></td><td>" + escapeHtml(booking.phone) + (booking.email ? "<br>" + escapeHtml(booking.email) : "") + "</td><td>" + escapeHtml(booking.service) + (booking.notes ? "<br><span style=\"color:#888\">" + escapeHtml(booking.notes) + "</span>" : "") + "</td><td>" + escapeHtml(formatDate(booking.date)) + "<br>" + escapeHtml(booking.time) + "</td><td>" + escapeHtml(formatDate(booking.createdAt)) + "</td></tr>";
    }).join("") + "</tbody></table></div>";
  }
  function refreshAdmin() {
    var customers = read(keys.customers, []);
    var bookings = read(keys.bookings, []);
    var events = read(keys.events, []);
    var designsViewed = countsBy(events, "design_view");
    var accessoriesViewed = countsBy(events, "accessory_view");
    var inspiration = allInspirations().map(function (id) { return [itemName(id), 1]; });
    $("#admin-overview").innerHTML = '<div class="stat-grid"><div class="stat-card"><span>Page views</span><b>' + events.filter(function (event) { return event.type === "page_view"; }).length + '</b></div><div class="stat-card"><span>Fitting requests</span><b>' + bookings.length + '</b></div><div class="stat-card"><span>Registered customers</span><b>' + customers.length + '</b></div><div class="stat-card"><span>Design views</span><b>' + events.filter(function (event) { return event.type === "design_view"; }).length + '</b></div><div class="stat-card"><span>Saved inspirations</span><b>' + events.filter(function (event) { return event.type === "inspiration_saved"; }).length + '</b></div></div><div class="admin-columns"><article class="admin-panel"><h2>Latest fitting requests</h2>' + bookingTable(bookings.slice(0, 5)) + '</article><article class="admin-panel"><h2>Most viewed designs</h2>' + rankHtml(designsViewed.slice(0, 5), "Design views will appear when someone opens a design story.") + '<h3 style="margin-top:19px">Most viewed accessories</h3>' + rankHtml(accessoriesViewed.slice(0, 5), "Accessory views will appear here.") + '</article></div><div class="admin-panel"><h2>Recent customer sign-ups</h2>' + customerTable(customers.slice(0, 5)) + '</div>';
    $("#admin-bookings").innerHTML = '<div class="admin-panel"><h2>Fitting requests · ' + bookings.length + '</h2>' + bookingTable(bookings) + '</div>';
    $("#admin-customers").innerHTML = '<div class="admin-panel"><h2>Registered customers · ' + customers.length + '</h2>' + customerTable(customers) + '</div>';
    $("#admin-interest").innerHTML = '<div class="admin-columns"><article class="admin-panel"><h2>Most viewed designs</h2>' + rankHtml(designsViewed, "Open a design to begin seeing interest.") + '</article><article class="admin-panel"><h2>Most viewed accessories</h2>' + rankHtml(accessoriesViewed, "Open an accessory to see its views.") + '</article></div><div class="admin-panel"><h2>Saved to inspiration</h2>' + rankHtml(inspiration, "No designs saved to inspiration yet.") + '</div><div class="admin-note">Popularity counts reflect detail views and saves made from this browser only. The site does not use third-party analytics.</div>';
  }
  function customerTable(customers) {
    if (!customers.length) return '<p class="empty-state">No customers yet. Sign-ups and fitting requests will appear here.</p>';
    return '<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Joined</th><th>Email updates</th><th>Source</th></tr></thead><tbody>' + customers.map(function (customer) {
      return "<tr><td><b>" + escapeHtml(customer.name) + "</b></td><td>" + escapeHtml(customer.email || "—") + "</td><td>" + escapeHtml(customer.phone || "—") + "</td><td>" + escapeHtml(formatDate(customer.createdAt)) + "</td><td>" + (customer.emailOptInAt ? "Yes" : "No") + "</td><td>" + escapeHtml(customer.source || "Website") + "</td></tr>";
    }).join("") + "</tbody></table></div>";
  }
  function onlineCustomerTable(customers) {
    if (!customers.length) return '<p class="empty-state">No online customer accounts have registered yet.</p>';
    return '<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Registered</th></tr></thead><tbody>' + customers.map(function (customer) {
      return "<tr><td><b>" + escapeHtml(customer.full_name || "Customer") + "</b></td><td>" + escapeHtml(customer.email || "—") + "</td><td>" + escapeHtml(customer.phone || "—") + "</td><td>" + escapeHtml(formatDate(customer.registered_at)) + "</td></tr>";
    }).join("") + '</tbody></table></div>';
  }
  function renderAdminOrders() {
    var host = $("#admin-orders");
    if (!host) return;
    if (!supabaseIsConfigured()) {
      host.innerHTML = '<div class="admin-panel"><h2>Customer orders</h2><p class="account-local-note">Configure Supabase using SUPABASE_SETUP.md to enable shared orders.</p></div>';
      return;
    }
    if (!supabaseClient) {
      host.innerHTML = '<div class="admin-panel"><h2>Customer orders</h2><p class="account-error" role="alert">' + escapeHtml(supabaseInitializationError || "Supabase is not available. Check the project URL and publishable key.") + '</p></div>';
      return;
    }
    if (!supabaseUser) {
      host.innerHTML = '<div class="admin-panel"><p class="eyebrow">ONLINE ORDER MANAGEMENT</p><h2>Sign in as the studio admin</h2><p class="catalog-help">Use the Supabase account that has been granted admin access. This is separate from the GitHub publishing token.</p><form class="admin-supabase-login" id="admin-supabase-login"><div class="admin-supabase-login-fields"><label>Email<input name="email" type="email" autocomplete="username" inputmode="email" autocapitalize="none" spellcheck="false" required></label><label>Password<input name="password" type="password" autocomplete="current-password" required></label></div><div class="auth-turnstile" data-auth-turnstile hidden></div><div class="admin-supabase-login-actions"><button class="button" type="submit">Sign in <span aria-hidden="true">↗</span></button><span class="form-message" role="status" aria-live="polite"></span></div></form></div>';
      var loginForm = $("#admin-supabase-login", host);
      var loginCaptcha = setupAuthTurnstile(loginForm);
      loginForm.addEventListener("submit", function (event) {
        event.preventDefault();
        var data = new FormData(loginForm);
        var message = $(".form-message", loginForm);
        var button = $('button[type="submit"]', loginForm);
        button.disabled = true;
        getAuthCaptchaToken(loginCaptcha).then(function (captchaToken) {
          var credentials = {
            email: String(data.get("email") || "").trim().toLowerCase(),
            password: String(data.get("password") || "")
          };
          if (captchaToken) credentials.options = { captchaToken: captchaToken };
          return supabaseClient.auth.signInWithPassword(credentials);
        }).then(function (result) {
          if (result.error) throw result.error;
          supabaseUser = result.data.user;
          return loadSupabaseAccountData().then(function () { renderAdminOrders(); });
        }).catch(function (error) {
          message.textContent = "Couldn’t sign in to order management: " + error.message;
        }).then(function () {
          resetAuthTurnstile(loginCaptcha, loginForm);
          button.disabled = false;
        });
      });
      return;
    }
    host.innerHTML = '<div class="admin-panel"><p class="eyebrow">ONLINE ORDER MANAGEMENT</p><h2>Checking admin access…</h2><p class="catalog-help">Your order data is private to the customer and authorized studio admins.</p></div>';
    supabaseClient.rpc("is_admin").then(function (access) {
      if (access.error) throw access.error;
      if (access.data !== true) throw new Error("This Supabase account is not listed as a studio admin.");
      return syncCatalogToSupabase();
    }).then(function () {
      return Promise.all([
        supabaseClient.from("orders").select("id, status, payment_status, payment_provider, payment_currency, payment_amount, paid_at, refunded_at, cancellation_status, cancellation_requested_at, cancellation_reason, cancellation_refund_eligible, courier, tracking_number, tracking_url, customer_name, customer_email, phone, shipping_address, subtotal, created_at, order_items(product_name, product_kind, fulfillment_status, image, quantity, line_total), order_status_history(status, created_at)").order("created_at", { ascending: false }),
        supabaseClient.from("consultation_requests").select("id, request_type, consultation_mode, customer_name, customer_email, phone, preferred_date, preferred_time, details, fee_ngn, payment_provider, payment_currency, payment_amount, payment_status, paid_at, refunded_at, cancellation_status, cancellation_requested_at, cancellation_reason, cancellation_refund_eligible, status, created_at").order("created_at", { ascending: false }),
        supabaseClient.from("site_settings").select("value").eq("key", "consultation_fee_ngn").single(),
        supabaseClient.rpc("admin_list_customers"),
        supabaseClient.from("site_settings").select("key, value, updated_at").in("key", ["exchange_rate_usd", "exchange_rate_eur", "exchange_rate_gbp"])
      ]);
    }).then(function (results) {
      if (results[0].error) throw results[0].error;
      if (results[1].error) throw results[1].error;
      if (results[2].error) throw results[2].error;
      if (results[4].error) throw results[4].error;
      var orders = results[0].data || [];
      var consultations = results[1].data || [];
      var customers = results[3].data || [];
      var rateRows = results[4].data || [];
      var customersMarkup = results[3].error
        ? '<section class="admin-online-customers"><div class="section-heading"><div><p class="eyebrow">ONLINE CUSTOMER ACCOUNTS</p><h2>Registered customers</h2></div></div><p class="account-error" role="alert">Couldn’t load online customer accounts: ' + escapeHtml(results[3].error.message) + '</p></section>'
        : '<section class="admin-online-customers"><div class="section-heading"><div><p class="eyebrow">ONLINE CUSTOMER ACCOUNTS</p><h2>Registered customers · ' + customers.length + '</h2></div></div><p class="catalog-help">Online sign-ups from Supabase. Browser-only preview accounts are not included.</p>' + onlineCustomerTable(customers) + '</section>';
      var configuredConsultationFee = Number(results[2].data && results[2].data.value);
      if (!Number.isFinite(configuredConsultationFee) || configuredConsultationFee <= 0) {
        throw new Error("The consultation fee setting is invalid.");
      }
      consultationFeeNgn = configuredConsultationFee;
      var rateValues = {};
      var rateKeys = { USD: "exchange_rate_usd", EUR: "exchange_rate_eur", GBP: "exchange_rate_gbp" };
      Object.keys(rateKeys).forEach(function (currency) {
        var row = rateRows.find(function (entry) { return entry.key === rateKeys[currency]; });
        rateValues[currency] = row ? row.value : "";
      });
      function lagosDate(value) {
        var parts = new Intl.DateTimeFormat("en", {
          timeZone: "Africa/Lagos",
          year: "numeric",
          month: "2-digit",
          day: "2-digit"
        }).formatToParts(new Date(value));
        return parts.find(function (part) { return part.type === "year"; }).value + "-"
          + parts.find(function (part) { return part.type === "month"; }).value + "-"
          + parts.find(function (part) { return part.type === "day"; }).value;
      }
      function formatLagosTimestamp(value) {
        return new Intl.DateTimeFormat("en", {
          timeZone: "Africa/Lagos",
          dateStyle: "medium",
          timeStyle: "short"
        }).format(new Date(value)) + " (Lagos time)";
      }
      var todayInLagos = lagosDate(new Date());
      var ratesCurrent = Object.keys(rateKeys).every(function (currency) {
        var row = rateRows.find(function (entry) { return entry.key === rateKeys[currency]; });
        return !!row && Number.isFinite(Number(row.value)) && Number(row.value) > 0
          && !!row.updated_at && lagosDate(row.updated_at) === todayInLagos;
      });
      var latestRateUpdate = rateRows.reduce(function (latest, row) {
        return row.updated_at && (!latest || new Date(row.updated_at) > new Date(latest)) ? row.updated_at : latest;
      }, "");
      var rateStatus = ratesCurrent
        ? "Last saved " + formatLagosTimestamp(latestRateUpdate) + "."
        : "Today’s rates are not complete yet. Foreign currencies stay disabled until all three are saved.";
      var exchangeRateForm = '<form class="admin-exchange-rate-form" id="admin-exchange-rate-form"><h3>Daily exchange rates</h3><p>Enter how many Nigerian naira equal one unit of each currency. These rates expire at midnight Lagos time.</p><div class="exchange-rate-inputs">' + ["USD", "EUR", "GBP"].map(function (currency) {
        return '<label>' + currency + ' · NGN per 1 ' + currency + '<input name="' + currency + '" type="number" min="0.01" max="10000000" step="0.01" value="' + escapeHtml(rateValues[currency]) + '" required></label>';
      }).join("") + '</div><div class="admin-consultation-fee-actions"><button class="admin-btn" type="submit">Save today’s rates</button><span class="form-message" role="status" aria-live="polite"></span></div><p class="catalog-help" id="exchange-rate-status" role="status">' + escapeHtml(rateStatus) + '</p></form>';
      var cards = orders.map(function (order) {
        var items = (order.order_items || []).map(function (item) {
          var image = item.image ? '<img class="order-item-image" src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.product_name) + '" loading="lazy">' : '<span class="order-item-image order-item-image-empty" aria-hidden="true"></span>';
          return '<li><span class="order-item-product">' + image + '<span>' + escapeHtml(item.product_name) + ' × ' + Number(item.quantity) + '<small class="order-item-fulfillment">' + (item.fulfillment_status === "ready_to_ship" ? "Ready to ship" : "Made to order") + '</small></span></span><b>' + formatPrice(item.line_total) + '</b></li>';
        }).join("");
        var history = (order.order_status_history || []).map(function (entry) {
          return '<li>' + escapeHtml(orderStatusLabel(entry.status)) + ' · ' + escapeHtml(formatDate(entry.created_at)) + '</li>';
        }).join("");
        var actionMarkup = "";
        var next = order.payment_status === "paid" && !["requested", "approved"].includes(order.cancellation_status) ? {
          payment_confirmed: ["received", "Accept paid order"],
          shipped: ["delivered", "Confirm customer received item"]
        }[order.status] : null;
        if (next) {
          actionMarkup += '<button class="admin-btn" type="button" data-admin-order-status="' + next[0] + '" data-admin-order-id="' + escapeHtml(order.id) + '">' + next[1] + '</button>';
        }
        if (order.payment_status === "paid" && order.status === "received") {
          actionMarkup += '<form class="tracking-update-form" data-order-shipping="' + escapeHtml(order.id) + '"><label>Courier<input name="courier" value="' + escapeHtml(order.courier || "") + '" required></label><label>Tracking number<input name="tracking_number" value="' + escapeHtml(order.tracking_number || "") + '" required></label><label>Tracking link (optional)<input name="tracking_url" type="url" value="' + escapeHtml(order.tracking_url || "") + '" placeholder="https://"></label><button class="admin-btn" type="submit">Save tracking and mark shipped</button><span class="form-message" aria-live="polite"></span></form>';
        }
        if (!["delivered", "cancelled"].includes(order.status) && order.cancellation_status !== "requested") {
          actionMarkup += '<button class="admin-btn" type="button" data-admin-order-status="cancelled" data-admin-order-id="' + escapeHtml(order.id) + '">Cancel order</button>';
        }
        var trackingMarkup = order.tracking_number
          ? '<p>Courier: ' + escapeHtml(order.courier || "—") + ' · Tracking: ' + escapeHtml(order.tracking_number) + (order.tracking_url ? ' · <a href="' + escapeHtml(order.tracking_url) + '" target="_blank" rel="noopener noreferrer">Track ↗</a>' : "") + "</p>"
          : "";
        var paymentMarkup = order.payment_status === "paid"
          ? '<p class="account-order-payment">Payment confirmed: ' + escapeHtml(formatPaymentAmount(order.payment_amount, order.payment_currency)) + '</p>'
          : order.payment_status === "refunded"
            ? '<p class="account-order-payment">Refund recorded</p>'
            : '<p class="account-order-payment">Payment pending</p>';
        return '<article class="admin-order-card"><div class="admin-order-heading"><div><p class="eyebrow">ORDER ' + escapeHtml(order.id.slice(0, 8).toUpperCase()) + '</p><h3>' + escapeHtml(orderStatusLabel(order.status)) + '</h3></div><time>' + escapeHtml(formatDate(order.created_at)) + '</time></div><div class="admin-order-customer"><b>' + escapeHtml(order.customer_name) + '</b><a href="mailto:' + escapeHtml(order.customer_email) + '">' + escapeHtml(order.customer_email) + '</a><a href="tel:' + escapeHtml(order.phone) + '">' + escapeHtml(order.phone) + '</a><p>' + escapeHtml(order.shipping_address) + '</p></div><ul class="account-order-items">' + items + '</ul><div class="account-order-total"><span>Total</span><b>' + formatPrice(order.subtotal) + '</b></div>' + paymentMarkup + trackingMarkup + adminCancellationMarkup("order", order) + '<details class="order-status-history"><summary>Status updates</summary><ol>' + history + '</ol></details><div class="admin-order-actions">' + actionMarkup + '</div></article>';
      }).join("");
      var consultationCards = consultations.map(function (consultation) {
        var details = consultation.details && typeof consultation.details === "object" ? consultation.details : {};
        var detailLabels = { service: "Service", notes: "Notes", recipient: "For", piece: "Piece", occasion: "Occasion", idea: "Design idea" };
        var detailMarkup = Object.keys(detailLabels).map(function (key) {
          var value = details[key];
          return typeof value === "string" && value.trim()
            ? '<p><b>' + detailLabels[key] + ':</b> ' + escapeHtml(value) + '</p>'
            : "";
        }).join("");
        var mode = consultation.consultation_mode === "video_call" ? "Video call" : "In person · Lagos";
        var preferredTime = consultation.preferred_time ? " · " + escapeHtml(consultation.preferred_time) : "";
        var appointment = consultation.preferred_date ? escapeHtml(consultation.preferred_date) + preferredTime : "Date not selected";
        var payment = consultation.payment_status === "paid"
          ? "Paid " + formatPaymentAmount(consultation.payment_amount, consultation.payment_currency)
          : consultation.payment_status === "refunded" ? "Refund recorded" : "Payment pending";
        return '<article class="admin-order-card"><div class="admin-order-heading"><div><p class="eyebrow">' + escapeHtml(consultation.request_type.replace(/_/g, " ")) + ' · ' + escapeHtml(consultation.status.replace(/_/g, " ")) + '</p><h3>' + escapeHtml(consultation.customer_name) + '</h3></div><time>' + escapeHtml(formatDate(consultation.created_at)) + '</time></div><div class="admin-order-customer"><a href="mailto:' + escapeHtml(consultation.customer_email) + '">' + escapeHtml(consultation.customer_email) + '</a><a href="tel:' + escapeHtml(consultation.phone) + '">' + escapeHtml(consultation.phone) + '</a><p>' + mode + ' · ' + appointment + '</p><p>Consultation fee: ' + escapeHtml(payment) + '</p>' + detailMarkup + '</div>' + adminCancellationMarkup("consultation", consultation) + '</article>';
      }).join("");
      host.innerHTML = '<div class="admin-panel"><div class="admin-order-toolbar"><div><p class="eyebrow">CUSTOMER PURCHASES</p><h2>Orders · ' + orders.length + '</h2></div><button class="admin-btn" id="admin-order-refresh" type="button">Refresh orders</button><button class="admin-btn" id="admin-order-signout" type="button">Sign out of online admin</button></div>' + exchangeRateForm + '<form class="admin-consultation-fee-form" id="admin-consultation-fee-form"><label>Consultation fee (NGN)<input name="fee_ngn" type="number" min="1" step="1" value="' + configuredConsultationFee + '" required></label><div class="admin-consultation-fee-actions"><button class="admin-btn" type="submit">Save consultation fee</button><span class="form-message" role="status" aria-live="polite"></span></div></form><p class="catalog-help">New consultation payments will use this fee. Email notifications are queued but will not be delivered until an email provider is configured.</p>' + (orders.length ? '<div class="admin-order-list">' + cards + '</div>' : '<p class="empty-state">No customer orders have been placed yet.</p>') + '<div class="section-heading"><div><p class="eyebrow">CONSULTATION REQUESTS</p><h2>Consultations · ' + consultations.length + '</h2></div></div>' + (consultations.length ? '<div class="admin-order-list">' + consultationCards + '</div>' : '<p class="empty-state">No consultation requests yet.</p>') + customersMarkup + '</div>';
      $("#admin-order-refresh", host).addEventListener("click", renderAdminOrders);
      $("#admin-exchange-rate-form", host).addEventListener("submit", function (event) {
        event.preventDefault();
        var form = event.currentTarget;
        var data = new FormData(form);
        var button = $('button[type="submit"]', form);
        var message = $(".form-message", form);
        var rates = { USD: Number(data.get("USD")), EUR: Number(data.get("EUR")), GBP: Number(data.get("GBP")) };
        if (Object.keys(rates).some(function (currency) { return !Number.isFinite(rates[currency]) || rates[currency] <= 0; })) {
          message.textContent = "Enter a positive rate for USD, EUR, and GBP.";
          return;
        }
        button.disabled = true;
        message.textContent = "Saving today’s rates…";
        supabaseClient.rpc("admin_set_exchange_rates", { p_rates: rates }).then(function (result) {
          if (result.error) throw result.error;
          message.textContent = "All three rates saved. Reload the storefront to apply them.";
          $("#exchange-rate-status", host).textContent = "Last saved " + formatLagosTimestamp(new Date()) + ".";
        }).catch(function (error) {
          message.textContent = "Couldn’t save exchange rates: " + error.message;
        }).then(function () {
          button.disabled = false;
        });
      });
      $("#admin-consultation-fee-form", host).addEventListener("submit", function (event) {
        event.preventDefault();
        var form = event.currentTarget;
        var fee = Number(new FormData(form).get("fee_ngn"));
        var button = $('button[type="submit"]', form);
        var message = $(".form-message", form);
        if (!Number.isInteger(fee) || fee <= 0) {
          message.textContent = "Enter a whole-naira consultation fee greater than zero.";
          return;
        }
        button.disabled = true;
        message.textContent = "Saving consultation fee…";
        supabaseClient.rpc("admin_set_consultation_fee", { p_fee_ngn: fee }).then(function (result) {
          if (result.error) throw result.error;
          consultationFeeNgn = fee;
          consultationFeeError = "";
          message.textContent = "New consultation fee saved: " + formatPaymentAmount(fee, "NGN") + ".";
        }).catch(function (error) {
          message.textContent = "Couldn’t save consultation fee: " + error.message;
        }).then(function () {
          button.disabled = false;
        });
      });
      $("#admin-order-signout", host).addEventListener("click", function () {
        supabaseClient.auth.signOut().then(function (result) {
          if (result.error) throw result.error;
          supabaseUser = null;
          supabaseProfile = null;
          supabaseSavedIds = [];
          supabaseCartRows = [];
          updateCartBadge();
          renderAdminOrders();
        }).catch(function (error) {
          window.alert("Couldn’t sign out of order management: " + error.message);
        });
      });
      $$("[data-admin-order-status]", host).forEach(function (button) {
        button.addEventListener("click", function () {
          var nextStatus = button.dataset.adminOrderStatus;
          var confirmText = nextStatus === "cancelled" ? "Cancel this purchase?" : "Update this order to " + orderStatusLabel(nextStatus) + "?";
          if (!window.confirm(confirmText)) return;
          button.disabled = true;
          supabaseClient.rpc("admin_set_order_status", {
            p_order_id: button.dataset.adminOrderId,
            p_status: nextStatus
          }).then(function (updated) {
            if (updated.error) throw updated.error;
            renderAdminOrders();
          }).catch(function (error) {
            button.disabled = false;
            window.alert("Couldn’t update order status: " + error.message);
          });
        });
      });
      $$(".tracking-update-form", host).forEach(function (trackingForm) {
        trackingForm.addEventListener("submit", function (event) {
          event.preventDefault();
          var data = new FormData(trackingForm);
          var message = $(".form-message", trackingForm);
          var button = $('button[type="submit"]', trackingForm);
          button.disabled = true;
          supabaseClient.rpc("admin_set_order_shipping", {
            p_order_id: trackingForm.dataset.orderShipping,
            p_courier: String(data.get("courier") || "").trim(),
            p_tracking_number: String(data.get("tracking_number") || "").trim(),
            p_tracking_url: String(data.get("tracking_url") || "").trim()
          }).then(function (updated) {
            if (updated.error) throw updated.error;
            renderAdminOrders();
          }).catch(function (error) {
            message.textContent = "Couldn’t save tracking details: " + error.message;
            button.disabled = false;
          });
        });
      });
      $$("[data-admin-cancellation-action]", host).forEach(function (button) {
        button.addEventListener("click", function () {
          var action = button.dataset.adminCancellationAction;
          var kind = button.dataset.adminCancellationKind;
          var isOrder = kind === "order";
          var id = button.dataset.adminCancellationId;
          var rpc;
          var args;
          if (action === "refund") {
            var providerName = button.dataset.adminCancellationProvider === "paystack"
              ? "Paystack"
              : button.dataset.adminCancellationProvider === "wise" ? "Wise" : "Flutterwave";
            if (!window.confirm("Only continue after issuing the full refund in " + providerName + ". Mark the refund as processed?")) return;
            rpc = isOrder ? "admin_mark_order_refunded" : "admin_mark_consultation_refunded";
            args = isOrder ? { p_order_id: id } : { p_consultation_id: id };
          } else {
            var approve = action === "approve";
            var decisionText = approve
              ? "Approve this cancellation? Any eligible refund must be issued manually in the payment provider."
              : "Decline this cancellation request?";
            if (!window.confirm(decisionText)) return;
            rpc = isOrder ? "admin_resolve_order_cancellation" : "admin_resolve_consultation_cancellation";
            args = isOrder
              ? { p_order_id: id, p_approve: approve }
              : { p_consultation_id: id, p_approve: approve };
          }
          button.disabled = true;
          supabaseClient.rpc(rpc, args).then(function (result) {
            if (result.error) throw result.error;
            renderAdminOrders();
          }).catch(function (error) {
            button.disabled = false;
            window.alert("Couldn’t update the cancellation: " + error.message);
          });
        });
      });
    }).catch(function (error) {
      host.innerHTML = '<div class="admin-panel"><p class="eyebrow">ONLINE ORDER MANAGEMENT</p><h2>Order dashboard unavailable</h2><p class="account-error" role="alert">' + escapeHtml(error.message || "Could not load orders.") + '</p><button class="admin-btn" id="admin-order-retry" type="button">Try again</button></div>';
      $("#admin-order-retry", host).addEventListener("click", renderAdminOrders);
    });
  }
  function renderHomeEditor() {
    var host = $("#admin-home");
    if (!host) return;
    var content = getHomeContent();
    function field(path, label, value, multiline) {
      var control = multiline
        ? '<textarea rows="3" data-home-field="' + path + '">' + escapeHtml(value) + '</textarea>'
        : '<input type="text" data-home-field="' + path + '" value="' + escapeHtml(value) + '">';
      return '<label class="story-admin-field">' + escapeHtml(label) + control + '</label>';
    }
    function imageEditor(path, source, label) {
      return '<div class="home-admin-image" data-home-image-editor><div class="story-admin-image-preview"><img data-home-image-preview' + (source ? ' src="' + escapeHtml(source) + '"' : ' hidden') + ' alt=""><span data-home-image-empty' + (source ? ' hidden' : '') + '>Image preview</span></div><div class="story-admin-image-fields"><label>' + escapeHtml(label) + '<input type="text" data-home-image="' + path + '" value="' + escapeHtml(source) + '" placeholder="assets/photo.jpg"></label><div class="story-admin-image-actions"><button class="admin-btn" type="button" data-home-image-pick>Choose photo</button><input type="file" accept="image/*" data-home-image-file hidden></div></div></div>';
    }
    function lookAngleMarkup(lookIndex, imageIndex, source) {
      return '<div class="home-admin-look-angle" data-home-look-angle>' + imageEditor("wornSparkle.looks." + lookIndex + ".images." + imageIndex, source, "Photo angle " + (imageIndex + 1)) + '<button class="admin-btn home-admin-look-angle-remove" type="button" data-home-look-angle-remove>Remove angle</button></div>';
    }
    function lookMarkup(look, index) {
      var angles = Array.isArray(look.images) ? look.images.slice(1) : [];
      while (angles.length < 2) angles.push("");
      return '<article class="home-admin-look" data-home-look><div class="home-admin-look-heading"><h3>Worn look ' + (index + 1) + '</h3><button class="admin-btn" type="button" data-home-look-remove>Remove look</button></div><div class="story-admin-fields"><input type="hidden" data-home-field="wornSparkle.looks.' + index + '.id" value="' + escapeHtml(look.id) + '">' + field("wornSparkle.looks." + index + ".name", "Person or look name", look.name) + field("wornSparkle.looks." + index + ".detail", "Occasion / caption", look.detail) + field("wornSparkle.looks." + index + ".alt", "Photo description", look.alt) + '</div>' + imageEditor("wornSparkle.looks." + index + ".image", look.image, "Look photograph") + '<div class="home-admin-look-angles" data-home-look-angles>' + angles.map(function (source, angleIndex) { return lookAngleMarkup(index, angleIndex + 1, source); }).join("") + '</div><button class="admin-btn" type="button" data-home-look-add-angle>+ Add photo angle</button></article>';
    }
    var slideEditors = content.hero.slides.map(function (slide, index) {
      return '<details class="story-admin-group"' + (index === 0 ? " open" : "") + '><summary>Slideshow image ' + (index + 1) + '</summary><div class="story-admin-group-content"><div class="story-admin-fields">' + field("hero.slides." + index + ".alt", "Image description", slide.alt) + field("hero.slides." + index + ".caption", "Image caption", slide.caption) + '</div>' + imageEditor("hero.slides." + index + ".image", slide.image, "Slide photograph") + '</div></details>';
    }).join("");
    host.innerHTML = '<div class="admin-panel"><p class="eyebrow">MAKE THE FIRST IMPRESSION YOURS</p><h2>Edit the homepage</h2><p class="catalog-help">Manage the five-image hero slideshow, intro video and Worn in Sparkle features. Image and video uploads are added to the repository when you publish.</p><form id="home-editor-form" class="story-admin-form"><details class="story-admin-group" open><summary>Hero words and calls to action</summary><div class="story-admin-group-content"><div class="story-admin-fields">' +
      field("hero.eyebrow", "Eyebrow", content.hero.eyebrow) +
      field("hero.title", "Headline", content.hero.title) +
      field("hero.titleAccent", "Highlighted headline", content.hero.titleAccent) +
      field("hero.primaryLabel", "Main button", content.hero.primaryLabel) +
      field("hero.primaryHref", "Main button link", content.hero.primaryHref) +
      field("hero.secondaryLabel", "Second button", content.hero.secondaryLabel) +
      field("hero.secondaryHref", "Second button link", content.hero.secondaryHref) +
      '</div></div></details><details class="story-admin-group"><summary>Automated slideshow · 5 images</summary><div class="story-admin-group-content home-admin-slides">' + slideEditors + '</div></details><details class="story-admin-group"><summary>Intro video and wording</summary><div class="story-admin-group-content"><div class="story-admin-fields">' +
      field("intro.eyebrow", "Section label", content.intro.eyebrow) +
      field("intro.title", "Headline", content.intro.title) +
      field("intro.titleAccent", "Highlighted headline", content.intro.titleAccent) +
      '</div><div class="home-admin-video"><label class="story-admin-field">Video path or HTTPS MP4/WebM URL<input type="text" data-home-video value="' + escapeHtml(content.intro.video) + '" placeholder="assets/atelier-intro.mp4"></label><div class="story-admin-image-actions"><button class="admin-btn" type="button" data-home-video-pick>Upload intro video</button><input type="file" accept="video/mp4,video/webm" data-home-video-file hidden><span class="catalog-help">MP4 or WebM, up to 15 MB. A still image remains visible until a video is added.</span></div></div>' + imageEditor("intro.poster", content.intro.poster, "Video poster / fallback image") + '</div></details><details class="story-admin-group"><summary>Worn in Sparkle · copy and featured looks</summary><div class="story-admin-group-content"><div class="story-admin-fields">' +
      field("wornSparkle.eyebrow", "Section label", content.wornSparkle.eyebrow) +
      field("wornSparkle.title", "Headline", content.wornSparkle.title) +
      field("wornSparkle.titleAccent", "Highlighted headline", content.wornSparkle.titleAccent) +
      field("wornSparkle.intro", "Optional introduction", content.wornSparkle.intro, true) +
      field("wornSparkle.linkLabel", "Button label", content.wornSparkle.linkLabel) +
      field("wornSparkle.linkHref", "Button link", content.wornSparkle.linkHref) +
      '</div><div class="home-admin-looks" data-home-looks>' + content.wornSparkle.looks.map(lookMarkup).join("") + '</div><button class="admin-btn home-admin-add-look" type="button" data-home-look-add>Add a worn look</button></div></details><div class="product-form-actions"><button class="button" type="submit">Publish homepage changes <span>↗</span></button><span class="home-save-message" aria-live="polite"></span></div></form></div>';
    var form = $("#home-editor-form", host);
    var message = $(".home-save-message", form);
    function updateImagePreview(editor) {
      var input = $("[data-home-image]", editor);
      var preview = $("[data-home-image-preview]", editor);
      var emptyPreview = $("[data-home-image-empty]", editor);
      var source = input.value.trim();
      if (source && validStoryImageSource(source)) {
        preview.src = source;
        preview.hidden = false;
        emptyPreview.hidden = true;
      } else {
        preview.removeAttribute("src");
        preview.hidden = true;
        emptyPreview.hidden = false;
        emptyPreview.textContent = source ? "Preview unavailable" : "Image preview";
      }
    }
    function bindImageEditors(root) {
      $$("[data-home-image-editor]", root).forEach(function (editor) {
        var input = $("[data-home-image]", editor);
        var preview = $("[data-home-image-preview]", editor);
        var fileInput = $("[data-home-image-file]", editor);
        $("[data-home-image-pick]", editor).onclick = function () { fileInput.click(); };
        input.oninput = function () { updateImagePreview(editor); };
        preview.onerror = function () {
          preview.hidden = true;
          $("[data-home-image-empty]", editor).hidden = false;
          $("[data-home-image-empty]", editor).textContent = "Preview unavailable";
        };
        fileInput.onchange = function () {
          var file = fileInput.files && fileInput.files[0];
          if (!file) return;
          if (file.type.indexOf("image/") !== 0) {
            message.textContent = "Choose an image file for this homepage photo.";
            fileInput.value = "";
            return;
          }
          message.textContent = "Preparing photo…";
          compressImageFile(file).then(function (imageData) {
            input.value = imageData;
            updateImagePreview(editor);
            message.textContent = "Photo ready. Publish the homepage changes to keep it.";
          }).catch(function (error) {
            message.textContent = "We couldn’t prepare that photo: " + error.message;
          }).then(function () { fileInput.value = ""; });
        };
      });
    }
    bindImageEditors(form);
    var addLook = $("[data-home-look-add]", form);
    addLook.onclick = function () {
      var looks = $("[data-home-looks]", form);
      if ($$("[data-home-look]", looks).length >= 8) {
        message.textContent = "You can feature up to eight worn looks.";
        return;
      }
      var index = $$("[data-home-look]", looks).length;
      var id = "custom-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      looks.insertAdjacentHTML("beforeend", lookMarkup({ id: id, name: "", detail: "", image: "", images: [], alt: "" }, index));
      bindImageEditors(looks.lastElementChild);
    };
    form.onclick = function (event) {
      var addAngle = event.target.closest("[data-home-look-add-angle]");
      if (addAngle) {
        var look = addAngle.closest("[data-home-look]");
        var lookIndex = $$("[data-home-look]", form).indexOf(look);
        var angles = $("[data-home-look-angles]", look);
        var imageIndex = $$("[data-home-look-angle]", angles).length + 1;
        angles.insertAdjacentHTML("beforeend", lookAngleMarkup(lookIndex, imageIndex, ""));
        bindImageEditors(angles.lastElementChild);
        return;
      }
      var removeAngle = event.target.closest("[data-home-look-angle-remove]");
      if (removeAngle) {
        var angleLook = removeAngle.closest("[data-home-look]");
        var angleLookIndex = $$("[data-home-look]", form).indexOf(angleLook);
        var angleList = $("[data-home-look-angles]", angleLook);
        removeAngle.closest("[data-home-look-angle]").remove();
        $$("[data-home-look-angle]", angleList).forEach(function (angle, index) {
          $("[data-home-image]", angle).dataset.homeImage = "wornSparkle.looks." + angleLookIndex + ".images." + (index + 1);
        });
        return;
      }
      var remove = event.target.closest("[data-home-look-remove]");
      if (!remove) return;
      remove.closest("[data-home-look]").remove();
      $$("[data-home-look]", form).forEach(function (look, index) {
        $("h3", look).textContent = "Worn look " + (index + 1);
        $$("[data-home-field]", look).forEach(function (input) {
          input.dataset.homeField = input.dataset.homeField.replace(/wornSparkle\.looks\.\d+\./, "wornSparkle.looks." + index + ".");
        });
        $$("[data-home-image]", look).forEach(function (image) {
          image.dataset.homeImage = image.dataset.homeImage.replace(/wornSparkle\.looks\.\d+\./, "wornSparkle.looks." + index + ".");
        });
      });
    };
    var videoInput = $("[data-home-video]", form);
    var videoFile = $("[data-home-video-file]", form);
    $("[data-home-video-pick]", form).onclick = function () { videoFile.click(); };
    videoFile.onchange = function () {
      var file = videoFile.files && videoFile.files[0];
      if (!file) return;
      if (!/^video\/(mp4|webm)$/.test(file.type) || file.size > 15 * 1024 * 1024) {
        message.textContent = "Choose an MP4 or WebM video no larger than 15 MB.";
        videoFile.value = "";
        return;
      }
      var reader = new FileReader();
      reader.onload = function () {
        videoInput.value = String(reader.result || "");
        message.textContent = "Video ready. Publish the homepage changes to upload it.";
      };
      reader.onerror = function () { message.textContent = "The selected video could not be read."; };
      reader.readAsDataURL(file);
      videoFile.value = "";
    };
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!githubToken) { message.textContent = "Connect GitHub above before publishing homepage changes."; return; }
      var updated = getHomeContent();
      function setPath(target, path, value) {
        var parts = path.split(".");
        var cursor = target;
        parts.slice(0, -1).forEach(function (part) { cursor = cursor[part]; });
        cursor[parts[parts.length - 1]] = value;
      }
      updated.wornSparkle.looks = $$("[data-home-look]", form).map(function () {
        return { id: "", name: "", detail: "", image: "", images: [], alt: "" };
      });
      $$("[data-home-field]", form).forEach(function (input) {
        setPath(updated, input.dataset.homeField, input.value.trim());
      });
      var invalidImage = false;
      $$("[data-home-image]", form).forEach(function (input) {
        var source = input.value.trim();
        if (source && !validStoryImageSource(source)) {
          invalidImage = true;
          input.focus();
          return;
        }
        setPath(updated, input.dataset.homeImage, source);
      });
      if (invalidImage) {
        message.textContent = "Use a site asset path, HTTPS image URL, or uploaded image.";
        return;
      }
      updated.wornSparkle.looks.forEach(function (look) {
        var additionalAngles = Array.isArray(look.images) ? look.images.slice(1).filter(Boolean) : [];
        look.images = [look.image].concat(additionalAngles).filter(Boolean);
      });
      var videoSource = videoInput.value.trim();
      if (videoSource && !/^data:video\/(mp4|webm);base64,[A-Za-z0-9+/=]+$/.test(videoSource) && !validHomeVideoSource(videoSource)) {
        message.textContent = "Use an uploaded MP4/WebM file or a direct HTTPS / site-asset video path ending in .mp4 or .webm.";
        videoInput.focus();
        return;
      }
      updated.intro.video = videoSource;
      if (!validSiteLink(updated.hero.primaryHref) || !validSiteLink(updated.hero.secondaryHref) || !validSiteLink(updated.wornSparkle.linkHref)) {
        message.textContent = "Button links must use a site path or a secure HTTPS URL.";
        return;
      }
      message.textContent = "Publishing homepage changes to GitHub…";
      publishSiteContent({ home: updated }).then(function () {
        renderHomeEditor();
        record("home_content_updated");
        $(".home-save-message", $("#home-editor-form")).textContent = "Published. The homepage will update after GitHub Pages finishes deploying.";
        setGitHubStatus("Homepage changes committed. GitHub Pages deployment is in progress.");
      }).catch(function (error) {
        message.textContent = "We couldn’t publish the homepage changes: " + error.message;
      });
    });
  }
  function renderStoryEditor() {
    var host = $("#admin-story");
    if (!host) return;
    var content = getStoryContent();
    var groups = [
      {
        title: "Opening",
        fields: [
          { key: "heroEyebrow", label: "Eyebrow" },
          { key: "heroTitle", label: "Headline line 1" },
          { key: "heroTitleAccent", label: "Headline line 2" },
          { key: "heroIntro", label: "Introduction", type: "textarea" },
          { key: "ribbon", label: "Moving ribbon text", type: "textarea" }
        ]
      },
      {
        title: "Chapter 1 · How it begins",
        imageKey: "chapterOneImage",
        altKey: "chapterOneAlt",
        fields: [
          { key: "chapterOneEyebrow", label: "Section label" },
          { key: "chapterOneHeading", label: "Heading line 1" },
          { key: "chapterOneAccent", label: "Highlighted heading" },
          { key: "chapterOneParagraphOne", label: "Paragraph 1", type: "textarea" },
          { key: "chapterOneParagraphTwo", label: "Paragraph 2", type: "textarea" },
          { key: "chapterOneImageNote", label: "Photo caption", type: "textarea" },
          { key: "chapterOneLink", label: "Link label" }
        ]
      },
      {
        title: "Chapter 2 · The craft",
        imageKey: "chapterTwoImage",
        altKey: "chapterTwoAlt",
        fields: [
          { key: "chapterTwoEyebrow", label: "Section label" },
          { key: "chapterTwoHeading", label: "Heading line 1" },
          { key: "chapterTwoAccent", label: "Highlighted heading" },
          { key: "chapterTwoParagraphOne", label: "Paragraph 1", type: "textarea" },
          { key: "chapterTwoParagraphTwo", label: "Paragraph 2", type: "textarea" },
          { key: "chapterTwoImageNote", label: "Photo caption", type: "textarea" },
          { key: "chapterTwoLink", label: "Link label" }
        ]
      },
      {
        title: "Chapter 3 · The finishing touch",
        imageKey: "chapterThreeImage",
        altKey: "chapterThreeAlt",
        fields: [
          { key: "chapterThreeEyebrow", label: "Section label" },
          { key: "chapterThreeHeading", label: "Heading line 1" },
          { key: "chapterThreeAccent", label: "Highlighted heading" },
          { key: "chapterThreeParagraphOne", label: "Paragraph 1", type: "textarea" },
          { key: "chapterThreeParagraphTwo", label: "Paragraph 2", type: "textarea" },
          { key: "chapterThreeImageNote", label: "Photo caption", type: "textarea" },
          { key: "chapterThreeLink", label: "Link label" }
        ]
      },
      {
        title: "Atelier values",
        fields: [
          { key: "valueOneTitle", label: "Value 1 title" },
          { key: "valueOneText", label: "Value 1 description", type: "textarea" },
          { key: "valueTwoTitle", label: "Value 2 title" },
          { key: "valueTwoText", label: "Value 2 description", type: "textarea" },
          { key: "valueThreeTitle", label: "Value 3 title" },
          { key: "valueThreeText", label: "Value 3 description", type: "textarea" }
        ]
      },
      {
        title: "Custom design journey",
        fields: [
          { key: "journeyEyebrow", label: "Section label" },
          { key: "journeyHeading", label: "Heading line 1" },
          { key: "journeyAccent", label: "Highlighted heading" },
          { key: "stepOneTitle", label: "Step 1 title" },
          { key: "stepOneText", label: "Step 1 description", type: "textarea" },
          { key: "stepTwoTitle", label: "Step 2 title" },
          { key: "stepTwoText", label: "Step 2 description", type: "textarea" },
          { key: "stepThreeTitle", label: "Step 3 title" },
          { key: "stepThreeText", label: "Step 3 description", type: "textarea" },
          { key: "stepFourTitle", label: "Step 4 title" },
          { key: "stepFourText", label: "Step 4 description", type: "textarea" }
        ]
      },
      {
        title: "Closing call to action",
        fields: [
          { key: "closingEyebrow", label: "Section label" },
          { key: "closingHeading", label: "Heading line 1" },
          { key: "closingAccent", label: "Highlighted heading" },
          { key: "closingIntro", label: "Introduction", type: "textarea" },
          { key: "closingFittingLink", label: "Fitting button label" },
          { key: "closingDesignLink", label: "Design button label" }
        ]
      }
    ];
    function renderField(field) {
      var value = content.copy[field.key];
      var control = field.type === "textarea"
        ? '<textarea rows="3" data-story-copy-field="' + field.key + '">' + escapeHtml(value) + "</textarea>"
        : '<input type="text" data-story-copy-field="' + field.key + '" value="' + escapeHtml(value) + '">';
      return '<label class="story-admin-field' + (field.type === "textarea" ? " story-admin-field-wide" : "") + '">' + escapeHtml(field.label) + control + "</label>";
    }
    function renderImageEditor(group) {
      return '<div class="story-admin-image-editor" data-story-image-editor><div class="story-admin-image-preview"><img data-story-image-preview alt=""><span data-story-image-empty>Photo preview</span></div><div class="story-admin-image-fields"><label>Photo path or HTTPS URL<input type="text" data-story-image-input="' + group.imageKey + '" value="' + escapeHtml(content.images[group.imageKey]) + '" placeholder="assets/story-photo.jpg"></label><label>Photo description (alt text)<input type="text" data-story-alt-input="' + group.altKey + '" value="' + escapeHtml(content.alts[group.altKey]) + '"></label><div class="story-admin-image-actions"><button class="admin-btn" type="button" data-story-image-pick>Choose photo</button><input type="file" accept="image/*" data-story-file-input hidden><button class="admin-btn" type="button" data-story-image-remove>Remove photo</button></div></div></div>';
    }
    host.innerHTML = '<div class="admin-panel"><p class="eyebrow">SHAPE THE STORY</p><h2>Edit the Our Story page</h2><p class="catalog-help">Update page copy, captions and photographs. Save to publish the changes to the live site.</p><form id="story-editor-form" class="story-admin-form">' + groups.map(function (group, index) {
      return '<details class="story-admin-group"' + (index === 0 ? " open" : "") + '><summary>' + escapeHtml(group.title) + '</summary><div class="story-admin-group-content"><div class="story-admin-fields">' + group.fields.map(renderField).join("") + '</div>' + (group.imageKey ? renderImageEditor(group) : "") + '</div></details>';
    }).join("") + '<div class="product-form-actions"><button class="button" type="submit">Save story changes <span>↗</span></button><span class="story-save-message" aria-live="polite"></span></div></form></div>';
    var form = $("#story-editor-form", host);
    var message = $(".story-save-message", form);
    $$("[data-story-image-editor]", form).forEach(function (editor) {
      var input = $("[data-story-image-input]", editor);
      var altInput = $("[data-story-alt-input]", editor);
      var preview = $("[data-story-image-preview]", editor);
      var emptyPreview = $("[data-story-image-empty]", editor);
      var fileInput = $("[data-story-file-input]", editor);
      var pickButton = $("[data-story-image-pick]", editor);
      var removeButton = $("[data-story-image-remove]", editor);
      function updatePreview() {
        var source = input.value.trim();
        if (source && validStoryImageSource(source)) {
          preview.src = source;
          preview.hidden = false;
          emptyPreview.hidden = true;
        } else {
          preview.removeAttribute("src");
          preview.hidden = true;
          emptyPreview.hidden = false;
          emptyPreview.textContent = source ? "Preview unavailable" : "Photo preview";
        }
        pickButton.textContent = source ? "Replace photo" : "Choose photo";
      }
      input.addEventListener("input", updatePreview);
      altInput.addEventListener("input", function () { preview.alt = altInput.value; });
      preview.addEventListener("error", function () {
        preview.hidden = true;
        emptyPreview.hidden = false;
        emptyPreview.textContent = "Preview unavailable";
      });
      pickButton.addEventListener("click", function () { fileInput.click(); });
      fileInput.addEventListener("change", function () {
        var file = fileInput.files && fileInput.files[0];
        if (!file) return;
        if (file.type.indexOf("image/") !== 0) {
          message.textContent = "Choose an image file for the story page.";
          fileInput.value = "";
          return;
        }
        message.textContent = "Preparing photo…";
        compressImageFile(file).then(function (imageData) {
          input.value = imageData;
          updatePreview();
          message.textContent = "Photo ready. Save the story page to keep it.";
        }).catch(function (error) {
          message.textContent = "We couldn’t prepare that photo: " + error.message;
        }).then(function () {
          fileInput.value = "";
        });
      });
      removeButton.addEventListener("click", function () {
        input.value = "";
        updatePreview();
      });
      preview.alt = altInput.value;
      updatePreview();
    });
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!githubToken) { message.textContent = "Connect GitHub above before publishing story changes."; return; }
      var copy = {};
      var images = {};
      var alts = {};
      var invalidImageField = null;
      $$("[data-story-copy-field]", form).forEach(function (field) { copy[field.dataset.storyCopyField] = field.value.trim(); });
      $$("[data-story-image-input]", form).forEach(function (field) {
        var source = field.value.trim();
        if (source && !validStoryImageSource(source)) {
          invalidImageField = field;
          return;
        }
        images[field.dataset.storyImageInput] = source;
      });
      if (invalidImageField) {
        message.textContent = "Use an image uploaded from your device, a site asset path, or an HTTPS image URL.";
        invalidImageField.focus();
        return;
      }
      if (Object.keys(images).length !== Object.keys(storyDefaults.images).length) return;
      $$("[data-story-alt-input]", form).forEach(function (field) { alts[field.dataset.storyAltInput] = field.value.trim(); });
      message.textContent = "Publishing story changes to GitHub…";
      publishSiteContent({ story: { copy: copy, images: images, alts: alts } }).then(function () {
        var storedStory = read(keys.story, {});
        $$("[data-story-image-input]", form).forEach(function (field) {
          field.value = storedStory.images[field.dataset.storyImageInput];
          field.dispatchEvent(new Event("input"));
        });
        record("story_content_updated");
        message.textContent = "Published. The live page will update after GitHub Pages finishes deploying.";
        setGitHubStatus("Story changes committed. GitHub Pages deployment is in progress.");
      }).catch(function (error) {
        message.textContent = "We couldn’t publish the story changes: " + error.message;
      });
    });
  }
  function renderCaptionEditor() {
    var host = $("#admin-captions");
    if (!host) return;
    var captions = read(keys.captions, {});
    host.innerHTML = '<div class="admin-panel"><p class="eyebrow">THE WORDS THAT MAKE IT HERS</p><h2>Design captions</h2><p style="font-size:11px;color:var(--muted)">Personalise each design’s tagline and who it was made for. Save to publish changes to the live site.</p><form id="caption-form">' + works.map(function (item) {
      var text = captions[item.id] || {};
      return '<div class="caption-editor"><h3>' + escapeHtml(item.name) + '</h3><label>Tagline<input data-caption="' + item.id + '" data-field="tagline" value="' + escapeHtml(text.tagline || item.tagline) + '"></label><label>Who it’s for<textarea data-caption="' + item.id + '" data-field="recipient" rows="2">' + escapeHtml(text.recipient || item.recipient) + '</textarea></label></div>';
    }).join("") + '<button class="button" type="submit">Save design captions <span>↗</span></button><span class="caption-save-message" aria-live="polite"></span></form></div>';
    $("#caption-form").addEventListener("submit", function (event) {
      event.preventDefault();
      var updated = {};
      $$("[data-caption]", host).forEach(function (input) {
        var id = input.dataset.caption;
        if (!updated[id]) updated[id] = {};
        updated[id][input.dataset.field] = input.value.trim();
      });
      var message = $(".caption-save-message", host);
      if (!githubToken) { message.textContent = "Connect GitHub above before publishing captions."; return; }
      message.textContent = "Publishing captions to GitHub…";
      publishSiteContent({ captions: updated }).then(function () {
        record("captions_updated");
        message.textContent = "Published. Your design captions will update after GitHub Pages deploys.";
        setGitHubStatus("Design captions committed. GitHub Pages deployment is in progress.");
      }).catch(function (error) {
        message.textContent = "Could not publish captions: " + error.message;
      });
    });
  }
  function exportBookings() {
    var bookings = read(keys.bookings, []);
    var columns = ["Name", "Phone", "Email", "Service", "Preferred date", "Preferred time", "Notes", "Status", "Requested at"];
    var rows = bookings.map(function (booking) {
      return [booking.name, booking.phone, booking.email, booking.service, booking.date, booking.time, booking.notes, booking.status, booking.createdAt];
    });
    var csv = [columns].concat(rows).map(function (row) {
      return row.map(function (value) { return '"' + String(value || "").replace(/"/g, '""') + '"'; }).join(",");
    }).join("\r\n");
    var url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    var link = document.createElement("a");
    link.href = url;
    link.download = "crystal-atelier-fitting-requests.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  function initializeApp() {
    var catalog = read(keys.products, null);
    if (catalog && Array.isArray(catalog.works) && Array.isArray(catalog.accessories)) {
      works = catalog.works;
      accessories = catalog.accessories;
    }
    normalizeAccessoryImages();
    applyHomeContent();
    applyStoryContent();
    setupCommerceEvents();
    header();
    footer();
    renderCollection();
    setupForms();
    setupHeroHeaderGlass();
    record("page_view", document.body.dataset.page || "");
    if (document.body.dataset.page === "admin") admin();
    if (document.body.dataset.page === "account") renderAccount();
    setupSignupPopup();
    setupStoryMotion();
  }
  loadPublishedContent().catch(function (error) {
    publishedContentError = error.message;
    publishedContent = {};
    publishedContentLoaded = false;
    console.error("Could not load shared site content:", error);
  }).then(function () {
    return initializeSupabase();
  }).catch(function (error) {
    supabaseInitializationError = error.message || "Could not initialize Supabase.";
    console.error("Could not initialize Supabase:", error);
  }).then(function () {
    return Promise.all([loadExchangeRates(), loadConsultationFee()]);
  }).then(function () {
    return syncLocalCartToSupabase().catch(function (error) {
      supabaseAccountError = error.message || "The local bag could not be synced to your online account.";
    });
  }).then(function () {
    initializeApp();
  });
}());
