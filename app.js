(function () {
  "use strict";

  var CFG = window.CRYSTAL_CONFIG || {};
  var keys = { collections: "crystal_collections", leadTimes: "crystal_leadtimes", legal: "crystal_legal", customers: "crystal_customers", bookings: "crystal_bookings", events: "crystal_events", inspiration: "crystal_inspiration", captions: "crystal_captions", products: "crystal_products", story: "crystal_story", home: "crystal_home", accounts: "crystal_accounts", cart: "crystal_cart", rememberedEmail: "crystal_remembered_email" };
  var supabaseRememberKey = "crystal_remember_online_session";
  var currencyPreferenceKey = "crystal_display_currency";
  var supportedCurrencies = ["NGN", "EUR", "USD", "GBP"];
  var selectedCurrency = "NGN";
  var exchangeRates = { NGN: 1 };
  var exchangeRateError = "";
  var consultationFeeNgn = Number(CFG.consultationFeeNgn) || 15000;
  var consultationFeeError = "";
  var publishedContent = {};
  var backendReady = null;
  var backendDone = false;
  var ratesFromCache = false;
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
      video: "",
      looks: [
        { id: "atelier-muse", name: "The Atelier Muse", detail: "A custom look for her moment", image: "assets/admin-upload-mwx1va7o-xampu0.jpg", alt: "A custom Bukola Crystal occasion look" },
        { id: "celebration-muse", name: "The Celebration Muse", detail: "Made to move, made to remember", image: "assets/admin-upload-mwxun5a6-mpaptk.jpg", alt: "A colourful made-to-measure Bukola Crystal look" },
        { id: "evening-muse", name: "The Evening Muse", detail: "A little sparkle, all her own", image: "assets/admin-upload-mwxs3seu-l1htqf.jpg", alt: "An evening look from Bukola Crystal Atelier" }
      ]
    }
  };
  // Three displays of one collection, with a single button. The button link picks the collection.
  homeDefaults.panelButton = { label: "Discover the collection", href: "midnight-glow.html" };
  homeDefaults.panels = [1, 2, 3].map(function () { return { mode: "pictures", video: "", images: [] }; });
  homeDefaults.sections = {
    bloom: { label: "Explore Spring Bloom", href: "spring-bloom.html", media: [] },
    glow: { label: "Explore Midnight Glow", href: "midnight-glow.html", media: [] },
    harmattan: { label: "Explore Golden Harmattan", href: "golden-harmattan.html", media: [] }
  };
  homeDefaults.best = { eyebrow: "Loved by our clients", title: "Best", titleAccent: "sellers.", intro: "The pieces everyone keeps coming back for." };
  homeDefaults.ready = { eyebrow: "No waiting, just wear it", title: "Ready to", titleAccent: "ship.", intro: "Finished pieces from the atelier. Pick your favourite and add it to your bag.", moreLabel: "View more", moreHref: "accessories.html", video: "" };
  homeDefaults.pathway = { eyebrow: "YOUR IDEA, BEAUTIFULLY REALISED", title: "Dream it.", titleAccent: "We’ll make it.", intro: "Bring us a feeling, a sketch, or that one picture you can’t stop thinking about. We’ll shape it into something that feels like you.", buttonLabel: "Start your custom design", buttonHref: "design.html", video: "" };
  homeDefaults.quote = { line: "“A dress is never just a dress.", before: "It’s", accent: "how you feeel", after: "when you walk in.”", video: "" };
  var accessoryPlaceholderImages = ["assets/img-1.jpg", "assets/img-1iu.jpg", "assets/img-2.jpg", "assets/img-3.jpg"];
  var $ = function (selector, root) { return (root || document).querySelector(selector); };
  var $$ = function (selector, root) { return Array.prototype.slice.call((root || document).querySelectorAll(selector)); };

  function read(key, fallback) {
    if (publishedContentLoaded) {
      var contentKey = key === keys.products ? "products" : key === keys.story ? "story" : key === keys.home ? "home" : key === keys.captions ? "captions" : key === keys.legal ? "legal" : key === keys.collections ? "collections" : key === keys.leadTimes ? "leadTimes" : "";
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
    return fetch(file, { cache: "no-cache" }).then(function (response) {
      if (!response.ok) throw new Error("Could not load shared site content (" + response.status + ").");
      return response.json();
    }).then(function (content) {
      if (!content || typeof content !== "object" || Array.isArray(content)) throw new Error("The shared site content file is not valid JSON data.");
      publishedContent = content;
      publishedContentLoaded = true;
    });
  }
  var serverPublishingToken = "__server__";
  function readGitHubResponse(response) {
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
  }
  function serverPublishRequest(method, path, body) {
    if (!supabaseClient) return Promise.reject(new Error("Sign in to the admin account first."));
    var marker = "/contents/";
    var filePath = path.slice(path.indexOf(marker) + marker.length).split("?")[0].split("/").map(decodeURIComponent).join("/");
    return supabaseClient.auth.getSession().then(function (result) {
      var session = result && result.data && result.data.session;
      if (!session) throw new Error("Sign in to the admin account first.");
      return fetch(CFG.supabase.url.replace(/\/+$/, "") + "/functions/v1/publish-site", {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: CFG.supabase.publishableKey, Authorization: "Bearer " + session.access_token },
        body: JSON.stringify({ method: method, path: filePath, message: body && body.message, content: body && body.content, sha: body && body.sha })
      });
    }).then(readGitHubResponse);
  }
  function githubApiRequest(method, path, body) {
    if (githubToken === serverPublishingToken) return serverPublishRequest(method, path, body);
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
    return fetch(path, options).then(readGitHubResponse);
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
  var draftSections = {};
  var draftLabels = { products: "Products", home: "Homepage", story: "Story", captions: "Captions", legal: "Legal", collections: "Collections", leadTimes: "Delivery times" };
  var draftTabs = { products: "catalog", home: "home", story: "story", captions: "captions", legal: "legal", collections: "collections", leadTimes: "leadtimes" };
  function draftCount() { return Object.keys(draftSections).length; }
  function stageSiteContent(changes) {
    Object.keys(changes).forEach(function (key) {
      var value = changes[key];
      draftSections[key] = true;
      if (publishedContentLoaded) publishedContent[key] = value;
      if (key === "products") {
        works = value.works;
        accessories = value.accessories;
        write(keys.products, value);
      } else if (keys[key]) write(keys[key], value);
    });
    applyHomeContent();
    renderDraftBar();
    return Promise.resolve({ staged: true });
  }
  function renderDraftBar() {
    var root = $("#admin-root");
    if (!root) return;
    var bar = $("#draft-bar", root);
    var names = Object.keys(draftSections);
    $$(".admin-tab", root).forEach(function (tab) {
      var pending = names.some(function (key) { return draftTabs[key] === tab.dataset.tab; });
      tab.classList.toggle("has-draft", pending);
    });
    if (!names.length) { if (bar) bar.remove(); return; }
    if (!bar) {
      bar = document.createElement("section");
      bar.id = "draft-bar";
      bar.className = "draft-bar";
      var tabs = $(".admin-tabs", root);
      if (tabs) tabs.parentNode.insertBefore(bar, tabs); else root.insertBefore(bar, root.firstChild);
    }
    bar.innerHTML = '<div><strong>' + names.length + (names.length === 1 ? " section has" : " sections have") + ' changes not yet published</strong><p>Keep editing. Nothing goes live until you press Publish all.</p><p class="draft-list">' + names.map(function (key) { return '<button type="button" class="draft-chip" data-draft-go="' + draftTabs[key] + '">' + escapeHtml(draftLabels[key] || key) + '</button>'; }).join("") + '</p><p class="draft-status" aria-live="polite"></p></div><div class="draft-actions"><button type="button" class="button" id="draft-publish">Publish all changes <span>↗</span></button><button type="button" class="admin-btn" id="draft-discard">Discard all</button></div>';
    $$("[data-draft-go]", bar).forEach(function (chip) {
      chip.addEventListener("click", function () {
        var tab = $('.admin-tab[data-tab="' + chip.dataset.draftGo + '"]', root);
        if (tab) tab.click();
      });
    });
    $("#draft-discard", bar).addEventListener("click", function () {
      if (window.confirm("Throw away all unpublished changes? The page will reload.")) { draftSections = {}; location.reload(); }
    });
    $("#draft-publish", bar).addEventListener("click", function () {
      var status = $(".draft-status", bar);
      var button = $("#draft-publish", bar);
      if (!githubToken) { status.textContent = "Connect GitHub (or use secure server publishing) above first, then press Publish all again."; return; }
      button.disabled = true;
      status.textContent = "Publishing everything…";
      publishSiteContentNow({}).then(function () {
        var hadProducts = !!draftSections.products;
        draftSections = {};
        return (hadProducts ? syncCatalogIfAdmin().then(function () { return ""; }).catch(function (e) { return e.message || "The online order catalog could not be updated."; }) : Promise.resolve("")).then(function (syncError) {
          renderDraftBar();
          renderCatalogEditor(); renderCollectionsEditor(); renderLegalEditor(); renderHomeEditor(); renderCaptionEditor(); renderLeadTimesEditor();
          record("site_published_all");
          setGitHubStatus(syncError ? "Published, but the online order catalog could not be updated: " + syncError : "All changes published. The site updates after the deployment finishes.");
        });
      }).catch(function (error) {
        button.disabled = false;
        status.textContent = "We couldn’t publish: " + error.message + " Your changes are still saved here.";
      });
    });
  }
  window.addEventListener("beforeunload", function (event) {
    if (draftCount()) { event.preventDefault(); event.returnValue = ""; }
  });
  function publishSiteContent(changes) { return stageSiteContent(changes); }
  function publishSiteContentNow(changes) {
    if (!githubToken) return Promise.reject(new Error("Connect GitHub before saving changes to the live site."));
    var content = {
      products: { works: works, accessories: accessories },
      story: getStoryContent(),
      home: getHomeContent(),
      captions: read(keys.captions, {}),
      legal: getLegalContent(),
      collections: getCollections(),
      leadTimes: getLeadTimes()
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
        if (storedContent.legal) write(keys.legal, storedContent.legal);
        if (storedContent.collections) write(keys.collections, storedContent.collections);
        if (storedContent.leadTimes) write(keys.leadTimes, storedContent.leadTimes);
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
        var visible = tab === ordersTab || tab.dataset.tab === "bookings" || tab.dataset.tab === "customers" || tab.dataset.tab === "requests";
        tab.hidden = !visible;
        tab.style.display = visible ? "" : "none";
      });
    } else {
      $$(".admin-tab", root).forEach(function (tab) {
        tab.hidden = false;
        tab.style.display = "";
      });
    }
    var ordersSelected = !!activeTab && onlineTabTarget(activeTab.dataset.tab).section === "orders";
    Array.prototype.slice.call(root.children).forEach(function (element) {
      if (element.classList.contains("admin-section")) {
        var visible = (connected && activeTab && element.id === "admin-" + onlineTabTarget(activeTab.dataset.tab).section)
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
  function onlineTabTarget(tabName) {
    if (!supabaseIsConfigured()) return { section: tabName, part: "" };
    if (tabName === "orders") return { section: "orders", part: "orders" };
    if (tabName === "bookings") return { section: "orders", part: "fittings" };
    if (tabName === "customers") return { section: "orders", part: "signups" };
    if (tabName === "requests") return { section: "orders", part: "requests" };
    return { section: tabName, part: "" };
  }
  function setupGitHubPublisher(root) {
    var github = CFG.github || {};
    root.insertAdjacentHTML("afterbegin", '<section class="admin-panel github-publisher"><p class="eyebrow">LIVE STOREFRONT PUBLISHING</p><h2>Connect to GitHub</h2><p class="catalog-help">Enter a fine-grained token with <b>Contents: read and write</b> access to ' + escapeHtml((github.owner || "") + "/" + (github.repository || "")) + ' on <b>' + escapeHtml(github.branch || "main") + '</b> to access the dashboard and publish changes. The token stays in this tab’s memory and is cleared when you disconnect or close the page; it is never saved to the site.</p><p class="catalog-help"><b>Recommended:</b> once the publishing function is set up on your Supabase project, sign in to the admin account and choose “Use secure server publishing”. No token is needed in the browser.</p><p class="admin-note">GitHub Pages cannot provide server-side authentication. Anyone with this token can publish to the repository, so use a narrowly scoped token only on a trusted device.</p><form id="github-publisher-form" class="product-form"><label>Fine-grained GitHub token<input name="token" type="password" autocomplete="new-password" spellcheck="false" required></label><div class="product-form-actions"><button class="admin-btn" id="github-server" type="button">Use secure server publishing</button><button class="button" type="submit">Connect <span>↗</span></button><button class="admin-btn" id="github-disconnect" type="button" hidden>Disconnect</button><span id="github-publish-status" aria-live="polite">' + escapeHtml(publishedContentError || "Dashboard locked. Connect GitHub to continue.") + '</span></div></form></section>');
    var form = $("#github-publisher-form", root);
    var disconnect = $("#github-disconnect", root);
    var serverButton = $("#github-server", root);
    serverButton.addEventListener("click", function () {
      form.elements.token.value = serverPublishingToken;
      form.requestSubmit();
    });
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
  function currentAccount() { return null; }
  function currentInspiration() {
    if (supabaseUser) return supabaseSavedIds.slice();
    var list = read("crystal_guest_saved", []);
    return Array.isArray(list) ? list : [];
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
      write("crystal_rates", { at: Date.now(), rates: exchangeRates });
      exchangeRateError = data.missing && data.missing.length
        ? "The studio has not entered today's rate for " + data.missing.join(", ") + "."
        : "";
      return true;
    }).catch(function (error) {
      exchangeRateError = error.message || "Studio-managed exchange rates are unavailable.";
      if (!ratesFromCache) selectedCurrency = "NGN";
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
  function termsLineMarkup() {
    var content = getLegalContent();
    var line = escapeHtml(content.notices.agreement);
    ["terms", "privacy", "shipping"].forEach(function (name) {
      line = line.split("{" + name + "}").join('<a href="legal.html#' + name + '" target="_blank" rel="noopener">' + escapeHtml(content[name].title) + '</a>');
    });
    return '<p class="terms-line">' + line + "</p>";
  }
  function paymentMethodsMarkup() {
    var paystackUnavailable = selectedCurrency !== "NGN";
    var cardIcon = '<svg class="pay-card-icon" viewBox="0 0 36 24" aria-hidden="true"><rect x="1" y="1" width="34" height="22" rx="3" fill="#d9d5d2"/><rect x="1" y="5" width="34" height="5" fill="#5d5557"/><rect x="5" y="15" width="10" height="3" fill="#fff"/></svg>';
    // Only Paystack is switched on for now. The other methods stay visible but locked as "Coming soon".
    function option(value, name, note, extra, soon) {
      var classes = "payment-method" + (soon ? " is-coming-soon" : "") + (value === "paystack" && paystackUnavailable ? " is-unavailable" : "");
      return '<label class="' + classes + '"><input type="radio" name="paymentProvider" value="' + value + '"' + (extra || "") + (soon ? " disabled" : "") + '>' + (value === "card" ? cardIcon : '<span class="pay-wordmark" aria-hidden="true">✧</span>') + '<span><b>' + name + '</b><small>' + (soon ? "Coming soon" : note) + '</small></span></label>';
    }
    return '<fieldset class="payment-methods"><legend>Payment</legend><p class="payment-sub">All transactions are secure and encrypted.</p>' + option("card", "Credit card", "Visa · Mastercard · Verve", "", true) + option("flutterwave", "Flutterwave", "Card, bank transfer or USSD", "", true) + option("paystack", "Paystack", paystackUnavailable ? "NGN only" : "Secure NGN checkout", paystackUnavailable ? " disabled" : " checked") + '<p class="card-entry-note">🔒 When you tap Pay now, a secure payment window asks for your <b>card number, expiry date, security code and name on card</b>.</p></fieldset>' + termsLineMarkup();
  }
  function paymentChoice() {
    // Paystack is the only live provider; whatever the form says, nothing else is sent to the server.
    return { provider: "paystack" };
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

  var builtInCollections = [
    { slug: "spring-bloom", name: "Spring Bloom", category: "Celebration", description: "Playful, joyful looks made for celebrating." },
    { slug: "midnight-glow", name: "Midnight Glow", category: "Evening", description: "Evening pieces with a little sparkle after dark." },
    { slug: "golden-harmattan", name: "Golden Harmattan", category: "Occasion", description: "Warm, graceful looks for the occasions you’ll remember." }
  ];
  var collectionThemes = getCollections();
  function getCollections() {
    var stored = keys && publishedContent ? read(keys.collections, []) : [];
    stored = Array.isArray(stored) ? stored.filter(function (entry) { return entry && /^[a-z0-9-]+$/.test(entry.slug) && typeof entry.name === "string" && entry.name; }) : [];
    function complete(entry, builtIn) {
      return { slug: entry.slug, name: entry.name, category: (builtIn && builtIn.category) || entry.category || entry.name, description: typeof entry.description === "string" ? entry.description : "", page: builtIn ? entry.slug + ".html" : "collection.html?c=" + entry.slug, builtIn: !!builtIn };
    }
    var list = builtInCollections.map(function (builtIn) {
      var saved = stored.filter(function (entry) { return entry.slug === builtIn.slug; })[0];
      return complete(saved || builtIn, builtIn);
    });
    stored.forEach(function (entry) {
      if (!builtInCollections.some(function (builtIn) { return builtIn.slug === entry.slug; })) list.push(complete(entry, null));
    });
    return list;
  }
  function currentCollection() {
    var slug = document.body.dataset.theme || new URLSearchParams(location.search).get("c");
    return collectionThemes.filter(function (theme) { return theme.slug === slug; })[0];
  }
  function applyCollectionHeading() {
    var theme = currentCollection();
    var title = $("[data-collection-title]") || (document.body.dataset.theme ? $(".page-hero h1") : null);
    if (!title) return;
    if (!theme) { title.textContent = "Our collection"; return; }
    var words = theme.name.split(" ");
    title.innerHTML = words.length > 1 ? escapeHtml(words.slice(0, -1).join(" ")) + " <em>" + escapeHtml(words[words.length - 1]) + ".</em>" : "<em>" + escapeHtml(theme.name) + ".</em>";
    var text = $("[data-collection-description]") || title.nextElementSibling;
    if (text) text.textContent = theme.description;
    document.title = theme.name + " | " + brand();
  }
  function renderCollectionsEditor() {
    var host = $("#admin-collections");
    if (!host) return;
    function row(theme) {
      return '<div class="home-admin-panel-editor" data-collection-row="' + escapeHtml(theme.slug) + '"><div class="story-admin-fields"><label class="story-admin-field">Collection name<input data-collection-name value="' + escapeHtml(theme.name) + '" maxlength="40" required></label><label class="story-admin-field">Short description<input data-collection-text value="' + escapeHtml(theme.description) + '" maxlength="200"></label></div>' + (theme.page ? '<p class="catalog-help">Page: <a href="' + escapeHtml(theme.page) + '">' + escapeHtml(theme.page) + '</a></p>' : "") + (theme.builtIn ? "" : '<button class="admin-btn" type="button" data-collection-delete>Remove collection</button>') + '</div>';
    }
    host.innerHTML = '<div class="admin-panel"><p class="eyebrow">YOUR COLLECTIONS</p><h2>Name and add collections</h2><p class="catalog-help">Rename a collection, or add a new one. It appears in the menu with its own page. Then pick it as the collection for a piece in the Products tab. To feature it on the homepage, paste its page address into a homepage button link.</p><form id="collections-form" class="story-admin-form"><div data-collection-rows>' + collectionThemes.map(row).join("") + '</div><button class="admin-btn" type="button" data-collection-add>Add a collection</button><div class="product-form-actions"><button class="button" type="submit">Save collections to draft <span>↗</span></button><span class="home-save-message" aria-live="polite"></span></div></form></div>';
    var form = $("#collections-form", host);
    var message = $(".home-save-message", form);
    form.addEventListener("click", function (event) {
      if (event.target.closest("[data-collection-add]")) {
        $("[data-collection-rows]", form).insertAdjacentHTML("beforeend", row({ slug: "", name: "", description: "", builtIn: false }));
        $("[data-collection-rows]", form).lastElementChild.querySelector("input").focus();
      }
      var remove = event.target.closest("[data-collection-delete]");
      if (remove) remove.closest("[data-collection-row]").remove();
    });
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!githubToken) { message.textContent = "Connect GitHub above before publishing collections."; return; }
      var taken = builtInCollections.map(function (entry) { return entry.slug; });
      var names = [], problem = "";
      var updated = $$("[data-collection-row]", form).map(function (element) {
        var name = $("[data-collection-name]", element).value.trim();
        var slug = element.dataset.collectionRow;
        var previous = collectionThemes.filter(function (theme) { return theme.slug === slug; })[0];
        if (names.indexOf(name.toLowerCase()) !== -1) problem = "Two collections have the same name.";
        names.push(name.toLowerCase());
        if (!slug) {
          var base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "collection";
          slug = base;
          var n = 2;
          while (taken.indexOf(slug) !== -1 || collectionThemes.some(function (theme) { return theme.slug === slug; })) slug = base + "-" + n++;
          taken.push(slug);
        }
        return { slug: slug, name: name, category: previous ? previous.category : slug, description: $("[data-collection-text]", element).value.trim() };
      }).filter(function (entry) { return entry.name; });
      if (problem) { message.textContent = problem; return; }
      message.textContent = "Saving to draft…";
      publishSiteContent({ collections: updated }).then(function () {
        collectionThemes = getCollections();
        renderCollectionsEditor();
        renderCatalogEditor();
        renderHomeEditor();
        $(".home-save-message", host).textContent = "Added to your draft. Nothing is live yet. Press Publish all changes at the top when you are done.";
        setGitHubStatus("Collection changes saved to draft.");
      }).catch(function (error) {
        message.textContent = "We couldn’t save the collections: " + error.message;
      });
    });
  }

  var slideInterval = 3000;

  function searchEntries() {
    function product(item, isAccessory) {
      return {
        id: item.id, accessory: isAccessory, name: item.name, image: isVideoSource(item.image) ? "" : item.image,
        note: (isAccessory ? "Accessory" : "Collection") + (item.category ? " · " + item.category : "") + (hasProductPrice(item) ? " · " + formatPrice(effectiveProductPrice(item)) : ""),
        text: [item.name, item.category, caption(item, "tagline"), caption(item, "recipient"), item.description, isAccessory ? "accessory accessories" : "dress gown outfit collection"].join(" ")
      };
    }
    var pages = collectionThemes.map(function (theme) { return [theme.name, theme.page, theme.category + " collection " + theme.description]; }).concat([["Book a fitting", "book.html", "appointment consultation"], ["Custom design", "design.html", "bespoke made to measure"], ["Our story", "story.html", "about atelier"], ["Shipping & returns", "legal.html#shipping", "delivery refund exchange"], ["Privacy policy", "legal.html#privacy", "data"], ["Terms & conditions", "legal.html#terms", "legal"]]);
    return works.map(function (item) { return product(item, false); }).concat(accessories.map(function (item) { return product(item, true); }), pages.map(function (page) { return { name: page[0], href: page[1], note: "Page", text: page[0] + " " + page[2] }; }));
  }
  function openSearch() {
    if ($("#site-search")) return;
    var overlay = document.createElement("div");
    overlay.id = "site-search";
    overlay.innerHTML = '<section role="dialog" aria-modal="true" aria-label="Search the site"><div class="search-bar"><input type="search" placeholder="Search dresses, accessories, pages…" aria-label="Search" autocomplete="off"><button type="button" aria-label="Close search">×</button></div><p class="search-status" aria-live="polite"></p><ul></ul></section>';
    document.body.appendChild(overlay);
    var input = $("input", overlay), list = $("ul", overlay), status = $(".search-status", overlay);
    var entries = searchEntries(), found = [];
    function close() { overlay.remove(); document.removeEventListener("keydown", onKey); }
    function onKey(event) { if (event.key === "Escape") close(); }
    function choose(entry) {
      close();
      if (entry.href) window.location.href = entry.href;
      else openItem(entry.id, entry.accessory);
    }
    function render() {
      var words = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      found = entries.filter(function (entry) {
        var text = String(entry.text).toLowerCase();
        return words.every(function (word) { return text.indexOf(word) !== -1; });
      }).slice(0, words.length ? 20 : 6);
      status.textContent = !words.length ? "Popular right now" : found.length ? "" : "Nothing matches “" + input.value.trim() + "”.";
      list.innerHTML = found.map(function (entry, i) {
        return '<li><button type="button" data-result="' + i + '">' + (entry.image ? '<img src="' + escapeHtml(entry.image) + '" alt="">' : '<span aria-hidden="true">✧</span>') + '<span><b>' + escapeHtml(entry.name) + '</b><small>' + escapeHtml(entry.note) + '</small></span></button></li>';
      }).join("");
    }
    input.addEventListener("input", render);
    input.addEventListener("keydown", function (event) { if (event.key === "Enter" && found.length) { event.preventDefault(); choose(found[0]); } });
    overlay.addEventListener("click", function (event) {
      var result = event.target.closest("[data-result]");
      if (result) choose(found[Number(result.dataset.result)]);
      else if (event.target === overlay || event.target.closest(".search-bar button")) close();
    });
    document.addEventListener("keydown", onKey);
    render();
    input.focus();
  }
  function header() {
    var current = document.body.dataset.page || "";
    var links = [
      ["index.html", "Home", "home"], ["women.html", "Collection", "women"], ["accessories.html", "Accessories", "accessories"],
      ["design.html", "Custom design", "design"], ["story.html", "Our story", "story"],
      ["account.html", "My inspiration", "account"]
    ];
    var signedIn = !!(supabaseUser || currentAccount());
    var submenus = {
      women: [["women.html", "All pieces"]].concat(collectionThemes.map(function (theme) { return [theme.page, escapeHtml(theme.name)]; })),
      design: [["design.html", "Start your design"], ["book.html", "Book a fitting"]]
    };
    var navLinks = links.map(function (link) {
      var active = (link[2] === "design" && current === "book") || current === link[2] || (link[2] === "cart" && current === "account");
      var isCartLink = link[2] === "cart";
      var classes = (active ? "active " : "") + (isCartLink ? "nav-cart-link" : "");
      var anchor = '<a href="' + link[0] + '"' + (classes ? ' class="' + classes.trim() + '"' : "") + (isCartLink && !signedIn ? " hidden" : "") + ">" + link[1] + "</a>";
      var items = submenus[link[2]];
      if (!items) return anchor;
      return '<div class="nav-group">' + anchor + '<div class="nav-sub">' + items.map(function (item) { return '<a href="' + item[0] + '">' + item[1] + "</a>"; }).join("") + "</div></div>";
    }).join("");
    var logo = '<a class="brand" href="index.html" aria-label="' + escapeHtml(brand()) + ' home"><span class="brand-mark">✧</span><span class="brand-name">' + brandTextMarkup(brand().replace(/\s+Atelier$/i, "")) + '<small>Atelier · Lagos</small></span></a>';
    var host = $("#site-header");
    if (!host) return;
    host.innerHTML = '<div class="nav-wrap">' + logo + '<nav class="main-nav" aria-label="Main navigation">' + navLinks + '</nav><div class="nav-actions"><button class="nav-search" type="button" aria-label="Search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M15.5 15.5 21 21" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button><a class="nav-bag" href="account.html#cart-section" aria-label="My bag"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg><span class="nav-cart-count">' + cartItemCount(currentCartRows()) + '</span></a><a class="nav-signup" href="signup.html">A note from us ✧</a><button class="nav-menu" type="button" aria-label="Open menu" aria-expanded="false">☰</button></div></div><nav class="mobile-nav" aria-label="Mobile navigation">' + navLinks + '<a href="signup.html">Sign up for atelier notes</a>' + legalSections.slice().reverse().map(function (name) { return '<a href="legal.html#' + name + '">' + escapeHtml(getLegalContent()[name].title) + '</a>'; }).join("") + '</nav>';
    $(".nav-search", host).addEventListener("click", openSearch);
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
    var groups = $$(".nav-group", host);
    function closeGroups(except) {
      groups.forEach(function (group) {
        if (group === except) return;
        group.classList.remove("open");
        group.firstElementChild.setAttribute("aria-expanded", "false");
      });
    }
    groups.forEach(function (group) {
      var trigger = group.firstElementChild;
      trigger.setAttribute("aria-expanded", "false");
      trigger.addEventListener("click", function (event) {
        event.preventDefault();
        closeGroups(group);
        trigger.setAttribute("aria-expanded", String(group.classList.toggle("open")));
      });
    });
    $$(".nav-sub a", host).forEach(function (link) {
      link.addEventListener("click", function () { closeGroups(); });
    });
    document.addEventListener("click", function (event) {
      if (!event.target.closest(".nav-group")) closeGroups();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeGroups();
    });
    $$("a", mobileNav).forEach(function (link) {
      link.addEventListener("click", function () {
        if (link.hasAttribute("aria-expanded")) return;
        mobileNav.classList.remove("open");
        menu.setAttribute("aria-expanded", "false");
        menu.setAttribute("aria-label", "Open menu");
        menu.textContent = "☰";
      });
    });
  }
  function addConsentRow(form, label) {
    if (!form || $(".privacy-consent", form)) return;
    var row = document.createElement("label");
    row.className = "consent-row privacy-consent";
    row.innerHTML = '<input type="checkbox" name="privacy_consent" required> <span>' + label + ' I have read the <a href="legal.html#privacy" target="_blank" rel="noopener">Privacy policy</a>.</span>';
    var submit = $('button[type="submit"]', form);
    if (submit) submit.parentNode.insertBefore(row, submit); else form.appendChild(row);
  }
  function setupConsentRows() {
    addConsentRow($("#booking-form"), "I agree that Bukola Crystal Atelier may use these details to arrange my fitting and contact me about it.");
    addConsentRow($("#custom-form"), "I agree that Bukola Crystal Atelier may use these details, including any photos I share, to respond to my design request.");
  }
  function whatsappLink(text) {
    var number = String(CFG.whatsapp || "").replace(/\D/g, "");
    if (number.length < 8) return "";
    var message = text === "" ? (CFG.whatsappMessage || "Hello Bukola Crystal, I need some help.") : text;
    return "https://wa.me/" + number + "?text=" + encodeURIComponent(message);
  }
  var careTopics = [
    { label: "Where is my order?", field: "Order ID (from your email or order page)", short: true },
    { label: "Book or change a fitting", field: "Preferred date and time (optional)", short: true },
    { label: "Custom design question", field: "What are you planning? (occasion, date, ideas)" },
    { label: "Payment problem", field: "Order ID and what happened" },
    { label: "Something else", field: "Tell us briefly how we can help" }
  ];
  function customerCareButton() {
    if (document.getElementById("care-fab") || /admin/.test(location.pathname)) return;
    var email = CFG.email;
    if (!whatsappLink("") && !email) return;
    var box = document.createElement("div");
    box.id = "care-fab";
    box.className = "care-fab";
    box.innerHTML = '<div class="care-menu" hidden></div><button type="button" class="care-toggle" aria-expanded="false" aria-label="Customer care">Help</button>';
    document.body.appendChild(box);
    var toggle = $(".care-toggle", box), menu = $(".care-menu", box);
    function head(text) { return '<b>Customer care</b><p>' + escapeHtml(text) + '</p>'; }
    function emailLink() { return email ? '<a class="care-email" href="mailto:' + escapeHtml(email) + '">Prefer email? ' + escapeHtml(email) + '</a>' : ""; }
    function stepOne() {
      menu.innerHTML = head("What do you need help with?") + careTopics.map(function (topic, index) {
        return '<button type="button" class="care-topic" data-care-topic="' + index + '">' + escapeHtml(topic.label) + '</button>';
      }).join("") + '<small>We reply ' + escapeHtml(CFG.hours || "Monday–Saturday, 10am–6pm") + '.</small>' + emailLink();
      $$("[data-care-topic]", menu).forEach(function (button) {
        button.addEventListener("click", function () { stepTwo(careTopics[Number(button.dataset.careTopic)]); });
      });
    }
    function stepTwo(topic) {
      menu.innerHTML = head(topic.label) + '<label>Your name<input type="text" name="name" autocomplete="name"></label><label>' + escapeHtml(topic.field) + (topic.short ? '<input type="text" name="detail">' : '<textarea name="detail" rows="3"></textarea>') + '</label>'
        + (whatsappLink("") ? '<button type="button" class="care-send">Continue on WhatsApp</button>' : "") + '<button type="button" class="care-back">← Back</button>' + emailLink();
      $(".care-back", menu).addEventListener("click", stepOne);
      var send = $(".care-send", menu);
      if (send) send.addEventListener("click", function () {
        var name = $('[name="name"]', menu).value.trim();
        var detail = $('[name="detail"]', menu).value.trim();
        var text = "Hello Bukola Crystal, I need help with: " + topic.label + "." + (name ? "\nName: " + name : "") + (detail ? "\n" + topic.field.replace(/ \(.*\)$/, "") + ": " + detail : "");
        window.open(whatsappLink(text), "_blank", "noopener");
      });
    }
    stepOne();
    toggle.addEventListener("click", function () {
      menu.hidden = !menu.hidden;
      toggle.setAttribute("aria-expanded", String(!menu.hidden));
      if (!menu.hidden) stepOne();
    });
  }
  function cookieNotice() {
    if (/admin/.test(location.pathname) || document.getElementById("cookie-notice")) return;
    try { if (localStorage.getItem("crystal_cookie_choice")) return; } catch (error) { return; }
    var box = document.createElement("div");
    box.id = "cookie-notice";
    box.className = "cookie-notice";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", "Cookies and privacy");
    box.innerHTML = '<p>We keep your bag, sign-in and preferences in your browser so the site works. With your OK, we also count visits anonymously to improve the site. <a href="legal.html#privacy">Privacy policy</a></p><div><button type="button" class="button" data-cookie="all">Accept all</button><button type="button" class="button button-ghost" data-cookie="essential">Essential only</button></div>';
    document.body.appendChild(box);
    $$("[data-cookie]", box).forEach(function (button) {
      button.addEventListener("click", function () {
        try { localStorage.setItem("crystal_cookie_choice", button.dataset.cookie); } catch (error) {}
        box.remove();
        if (button.dataset.cookie === "all") loadAnalytics();
      });
    });
  }
  function loadAnalytics() {
    if (!CFG.analyticsToken || /admin/.test(location.pathname) || document.getElementById("cf-beacon")) return;
    try { if (localStorage.getItem("crystal_cookie_choice") !== "all") return; } catch (error) { return; }
    var script = document.createElement("script");
    script.id = "cf-beacon";
    script.defer = true;
    script.src = "https://static.cloudflareinsights.com/beacon.min.js";
    script.setAttribute("data-cf-beacon", JSON.stringify({ token: CFG.analyticsToken }));
    document.head.appendChild(script);
  }
  function designLeadTime() {
    var steps = $(".design-steps");
    if (!steps || document.getElementById("design-leadtime")) return;
    var times = getLeadTimes();
    var note = document.createElement("section");
    note.id = "design-leadtime";
    note.className = "section-wrap design-leadtime";
    note.innerHTML = '<h2>How long will it take?</h2><p>' + escapeHtml(times.custom || "Every custom piece is made to your measurements, so we confirm the timeline with you after your consultation.") + ' ' + escapeHtml(times.delivery || "Delivery takes 1–4 weeks from dispatch.") + ' <a href="legal.html#shipping">Delivery details</a></p>';
    steps.parentNode.insertBefore(note, steps.nextSibling);
  }
  function footer() {
    designLeadTime();
    var host = $("#site-footer");
    if (!host) return;
    var instagram = CFG.instagram || "https://www.instagram.com/";
    customerCareButton();
    setupConsentRows();
    cookieNotice();
    loadAnalytics();
    host.innerHTML = '<div class="footer-main"><div class="footer-about"><a class="brand" href="index.html" aria-label="' + escapeHtml(brand()) + ' home"><span class="brand-mark">✧</span><span class="brand-name">' + brandTextMarkup(brand().replace(/\s+Atelier$/i, "")) + '<small>Atelier · Lagos</small></span></a><p>One-of-one occasionwear and thoughtful finishing touches, made with feeling.</p></div><div class="footer-column"><b>Find your way</b><a href="women.html">Collection</a><a href="accessories.html">Accessories</a><a href="design.html">Custom design</a><a href="account.html">My inspiration</a><a href="account.html">Track my order</a><a href="faq.html">FAQ</a></div><div class="footer-column"><b>Customer care</b><a href="book.html">Book a fitting</a>' + (whatsappLink("") ? '<a href="' + escapeHtml(whatsappLink("")) + '" target="_blank" rel="noopener noreferrer">WhatsApp us ↗</a>' : "") + '<a href="mailto:' + escapeHtml(CFG.email || "hello@example.com") + '">Email: ' + escapeHtml(CFG.email || "hello@example.com") + '</a><a href="' + escapeHtml(instagram) + '" target="_blank" rel="noopener noreferrer">Instagram ↗</a></div><div class="footer-column"><b>Come say hello</b><span>' + escapeHtml(CFG.studio || "Lagos, Nigeria") + '</span><span>' + escapeHtml(CFG.hours || "Monday–Saturday, 10am–6pm") + '</span></div><div class="footer-column"><b>Legal</b>' + legalSections.map(function (name) { return '<a href="legal.html#' + name + '">' + escapeHtml(getLegalContent()[name].title) + '</a>'; }).join("") + '</div></div><div class="footer-bottom"><span>© ' + new Date().getFullYear() + " " + brandTextMarkup(brand()) + '</span><span>Made with care, and a little sparkle. <a href="admin.html">Studio</a></span></div>';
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
  function renderMiniBag() {
    var panel = $("#mini-bag");
    if (!panel) return;
    var rows = currentCartRows();
    var items = rows.map(function (row) {
      var item = productById(row.product_id);
      if (!item) return "";
      var id = escapeHtml(row.product_id);
      return '<li>' + (item.image ? '<img src="' + escapeHtml(item.image) + '" alt="">' : "") + '<span>' + escapeHtml(item.name) + sizeMarkup(row.product_id) + '<span class="mini-qty"><button type="button" data-cart-change="-1" data-cart-product="' + id + '" aria-label="Reduce quantity">−</button><em>' + Number(row.quantity) + '</em><button type="button" data-cart-change="1" data-cart-product="' + id + '" aria-label="Increase quantity">+</button><button type="button" class="mini-delete" data-cart-remove="' + id + '">Delete</button></span></span><b>' + formatPrice(effectiveProductPrice(item) * Number(row.quantity)) + '</b></li>';
    }).join("");
    panel.innerHTML = '<div class="mini-bag-head"><b>Your bag (' + cartItemCount(rows) + ')</b><button type="button" class="mini-bag-close" aria-label="Close">×</button></div>' + (rows.length ? '<ul>' + items + '</ul><div class="discount-row"><input type="text" class="mini-code" placeholder="Discount code" aria-label="Discount code" maxlength="40" value="' + escapeHtml(read("crystal_discount_code", "") || "") + '"><button type="button" class="mini-apply">Apply</button></div><small class="discount-note" aria-live="polite">' + (read("crystal_discount_code", "") ? "Code is checked and applied when you pay." : "") + '</small><p><span>Shipping &amp; duties</span><span>' + notice("shippingLabel") + '</span></p><p class="mini-bag-total"><span>Total</span><span>' + formatPrice(cartSubtotal(rows)) + '</span></p><a class="mini-bag-checkout" href="account.html#cart-section">Check out &amp; pay</a>' : '<p>Your bag is empty.</p>');
  }
  function setupMiniBag() {
    function close() { var panel = $("#mini-bag"); if (panel) panel.remove(); }
    document.addEventListener("click", function (event) {
      var apply = event.target.closest(".mini-apply");
      if (apply) {
        var box = $(".mini-code");
        var code = box.value.trim().toUpperCase();
        write("crystal_discount_code", code);
        renderMiniBag();
        var checkoutCode = $("#discount-code");
        if (checkoutCode) { checkoutCode.value = code; $("#discount-apply").click(); }
        return;
      }
      var icon = event.target.closest(".nav-bag");
      var panel = $("#mini-bag");
      if (icon) {
        event.preventDefault();
        if (panel) { close(); return; }
        panel = document.createElement("div");
        panel.id = "mini-bag";
        panel.setAttribute("role", "dialog");
        panel.setAttribute("aria-label", "Your bag");
        document.body.appendChild(panel);
        renderMiniBag();
        return;
      }
      if (panel && (event.target.closest(".mini-bag-close, .mini-bag-checkout") || event.composedPath().indexOf(panel) === -1)) close();
    }, true);
    document.addEventListener("keydown", function (event) { if (event.key === "Escape") close(); });
  }
  function updateCartBadge() {
    renderMiniBag();
    var count = cartItemCount(currentCartRows());
    $$(".nav-cart-count").forEach(function (badge) { badge.textContent = String(count); });
    $$(".account-cart-count").forEach(function (badge) { badge.textContent = String(count); });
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
      if (quantity < 1) setSize(id, "");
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
      return '<article class="account-cart-row"><div class="account-cart-product">' + image + '<div class="account-cart-product-details"><b>' + escapeHtml(label) + '</b>' + sizeMarkup(row.product_id) + '<span>' + escapeHtml(unitPrice) + ' each</span>' + (item ? '<small class="fulfillment-label fulfillment-' + productFulfillmentStatus(item, accessories.indexOf(item) !== -1) + '">' + productFulfillmentLabel(item, accessories.indexOf(item) !== -1) + '</small>' : "") + '</div></div><div class="cart-quantity-control"><button type="button" data-cart-change="-1" data-cart-product="' + escapeHtml(row.product_id) + '" aria-label="Decrease quantity">−</button><span>' + Number(row.quantity) + '</span><button type="button" data-cart-change="1" data-cart-product="' + escapeHtml(row.product_id) + '" aria-label="Increase quantity">+</button></div><button class="cart-remove" type="button" data-cart-remove="' + escapeHtml(row.product_id) + '">Remove</button></article>';
    }).join("") + '</div><div class="account-cart-total"><span>Subtotal</span><b>' + formatPrice(cartSubtotal(rows)) + '</b></div>';
  }
  function setupCommerceEvents() {
    setupMiniBag();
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
  var leadTimeFields = [
    { key: "readyToShip", label: "Ready-to-ship pieces", hint: "e.g. Ready-to-ship pieces leave within 2 working days." },
    { key: "madeToOrder", label: "Made-to-order pieces", hint: "e.g. Made to your measurements in 3–4 weeks." },
    { key: "custom", label: "Custom design page", hint: "e.g. Custom designs take 4–6 weeks after your fitting." },
    { key: "delivery", label: "Delivery (shown everywhere)", hint: "e.g. Delivery takes 1–4 weeks from dispatch." }
  ];
  function getLeadTimes() {
    var saved = read(keys.leadTimes, null);
    var merged = {};
    var base = CFG.leadTimes || {};
    leadTimeFields.forEach(function (field) {
      var value = saved && typeof saved[field.key] === "string" ? saved[field.key] : base[field.key];
      merged[field.key] = typeof value === "string" ? value.trim().slice(0, 300) : "";
    });
    return merged;
  }
  function leadTimeLines(readyToShip) {
    var times = getLeadTimes();
    var lines = [];
    var making = readyToShip ? times.readyToShip : times.madeToOrder;
    if (making) lines.push(making);
    lines.push(times.delivery || "Delivery takes 1–4 weeks from dispatch.");
    return lines;
  }
  function leadTimeMarkup(readyToShip) {
    return '<p class="work-for product-spec product-leadtime"><b>How long will it take?</b> ' + leadTimeLines(readyToShip).map(escapeHtml).join(" ") + ' <a href="legal.html#shipping">Delivery details</a></p>';
  }
  function productDetailsMarkup(item, isAccessory) {
    var status = productFulfillmentStatus(item, isAccessory);
    var details = '<p class="work-for product-price">' + productPriceMarkup(item) + (isAccessory ? ' <b>· Made with care</b>' : "") + '</p><p class="work-for product-spec"><span class="fulfillment-label fulfillment-' + status + '">' + productFulfillmentLabel(item, isAccessory) + '</span></p>';
    if (!isAccessory && item.recipient) details += '<p class="work-for"><b>Made for:</b> ' + escapeHtml(caption(item, "recipient")) + '</p>';
    var sizes = productSizes(item);
    if (sizes.length) details += '<p class="work-for product-spec"><b>Sizes:</b> ' + escapeHtml(sizes.join(", ")) + '</p>';
    var stock = productStockLabel(item);
    if (stock) details += '<p class="work-for product-spec"><b>Availability:</b> ' + escapeHtml(stock) + '</p>';
    details += leadTimeMarkup(status === "ready_to_ship");
    return details;
  }
  function card(item, isAccessory, badge) {
    var saved = currentInspiration();
    var isSaved = saved.indexOf(item.id) !== -1;
    var picture = isAccessory && !item.image ? accessoryArtwork(item) : '<img src="' + escapeHtml(item.image || "") + '" alt="' + escapeHtml(item.name + (isAccessory ? " accessory" : " custom occasionwear")) + '" loading="lazy">';
    var sale = salePrice(item) !== null;
    var promo = item.isNew ? (sale ? "NEW · ON SALE" : "NEW") : (sale ? "ON SALE" : "");
    var gallery = (item.images || []).filter(Boolean);
    if (gallery.length > 1 && /^(women|accessories)$/.test(document.body.dataset.page || "")) {
      picture = '<div class="card-gallery">' + gallery.map(function (source, index) {
        return '<img src="' + escapeHtml(source) + '" alt="' + escapeHtml(item.name + " view " + (index + 1)) + '" loading="lazy" draggable="false">';
      }).join("") + '</div><span class="card-gallery-dots" aria-hidden="true">' + gallery.map(function (_, index) {
        return '<i' + (index ? "" : ' class="on"') + '></i>';
      }).join("") + "</span>";
    }
    return '<article class="work-card" data-item="' + escapeHtml(item.id) + '" data-accessory="' + (isAccessory ? "true" : "false") + '" tabindex="0" aria-label="View ' + escapeHtml(item.name) + '"><div class="work-image">' + picture + (badge ? '<span class="work-badge">' + escapeHtml(badge) + '</span>' : "") + (promo ? '<span class="work-badge work-badge-promo">' + promo + '</span>' : "") + '<button class="save-inspiration' + (isSaved ? " saved" : "") + '" type="button" data-save="' + escapeHtml(item.id) + '" aria-label="' + (isSaved ? "Remove from" : "Add to") + ' inspiration" aria-pressed="' + isSaved + '">' + (isSaved ? "♥" : "♡") + '</button></div><div class="work-meta"><div class="work-title-row"><h3 class="work-title">' + escapeHtml(item.name) + '</h3><span class="work-category">' + escapeHtml(item.category) + '</span></div><p class="work-tagline">“' + escapeHtml(caption(item, "tagline")) + '”</p>' + productDetailsMarkup(item, isAccessory) + '<span class="view-design">' + (isAccessory ? "View & order" : "View this story") + ' ↗</span>' + cartButtonMarkup(item) + '</div></article>';
  }
  function setupCardGalleries() {
    var drag = null, moved = false;
    document.addEventListener("pointerdown", function (event) {
      moved = false;
      var track = event.target.closest(".card-gallery");
      if (track && event.pointerType === "mouse" && event.button === 0) drag = { track: track, x: event.clientX, left: track.scrollLeft };
    });
    document.addEventListener("pointermove", function (event) {
      if (!drag) return;
      var distance = event.clientX - drag.x;
      if (Math.abs(distance) > 6) { moved = true; drag.track.classList.add("dragging"); }
      if (moved) drag.track.scrollLeft = drag.left - distance;
    });
    document.addEventListener("pointerup", function (event) {
      if (!drag) return;
      var track = drag.track, distance = event.clientX - drag.x;
      if (moved) {
        var page = Math.round(drag.left / track.clientWidth) + (Math.abs(distance) > 40 ? (distance < 0 ? 1 : -1) : 0);
        track.classList.remove("dragging");
        track.scrollTo({ left: page * track.clientWidth, behavior: "smooth" });
      }
      drag = null;
    });
    document.addEventListener("click", function (event) {
      if (moved && event.target.closest(".card-gallery")) { event.preventDefault(); event.stopPropagation(); }
      moved = false;
    }, true);
    document.addEventListener("scroll", function (event) {
      var track = event.target;
      if (!track.classList || !track.classList.contains("card-gallery")) return;
      var page = Math.round(track.scrollLeft / Math.max(track.clientWidth, 1));
      $$(".card-gallery-dots i", track.parentNode).forEach(function (dot, index) { dot.classList.toggle("on", index === page); });
    }, true);
  }
  function enableDragScroll(row) {
      var dragFrom = null, dragged = false;
      row.addEventListener("pointerdown", function (event) {
        dragged = false;
        if (event.pointerType === "mouse" && event.button === 0) dragFrom = { x: event.clientX, left: row.scrollLeft };
      });
      window.addEventListener("pointermove", function (event) {
        if (!dragFrom) return;
        if (Math.abs(event.clientX - dragFrom.x) > 6) { dragged = true; row.classList.add("dragging"); }
        if (dragged) row.scrollLeft = dragFrom.left - (event.clientX - dragFrom.x);
      });
      window.addEventListener("pointerup", function () { dragFrom = null; row.classList.remove("dragging"); });
      row.addEventListener("click", function (event) {
        if (dragged) { event.preventDefault(); event.stopPropagation(); dragged = false; }
      }, true);
      row.addEventListener("dragstart", function (event) { event.preventDefault(); });
  }
  function bestSellerItems() {
    var all = works.map(function (item) { return { item: item, accessory: false }; }).concat(accessories.map(function (item) { return { item: item, accessory: true }; }));
    var usable = all.filter(function (row) { return row.item.image && productStockLimit(row.item) > 0; });
    var flagged = usable.filter(function (row) { return row.item.bestSeller === true; });
    return (flagged.length ? flagged : usable).slice(0, 12);
  }
  function renderBestSellers() {
    var row = $("[data-best-sellers]");
    if (!row) return;
    var rows = bestSellerItems();
    row.parentNode.hidden = !rows.length;
    row.innerHTML = rows.map(function (entry) {
      var item = entry.item;
      return '<article class="work-card best-card" tabindex="0" data-item="' + escapeHtml(item.id) + '" data-accessory="' + entry.accessory + '"><div class="best-image"><img src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.name) + '" loading="lazy" draggable="false"></div><div class="best-meta"><span class="best-gem" aria-hidden="true"></span><h3>' + escapeHtml(item.name) + '</h3><p class="product-price">' + productPriceMarkup(item) + '</p></div></article>';
    }).join("");
    videoize(row);
    if (!row.dataset.drag) { row.dataset.drag = "1"; enableDragScroll(row); }
  }
  function renderCollection() {
    setupHomeImageCarousels();
    var featuredAccessories = $('[data-collection="featured-accessories"]');
    if (featuredAccessories) featuredAccessories.innerHTML = accessories.map(function (item) { return card(item, true, "HAND FINISHED"); }).join("");
    setupAccessoryCarousel();
    var readyRow = $("[data-ready-ship]");
    if (readyRow) {
      var readyCards = accessories.filter(function (item) { return productFulfillmentStatus(item, true) === "ready_to_ship"; }).map(function (item) { return card(item, true, ""); })
        .concat(works.filter(function (item) { return productFulfillmentStatus(item, false) === "ready_to_ship"; }).map(function (item) { return card(item, false, ""); }));
      readyRow.innerHTML = readyCards.join("");
      readyRow.parentNode.hidden = !readyCards.length;
      if (!readyRow.dataset.drag) { readyRow.dataset.drag = "1"; enableDragScroll(readyRow); }
    }
    renderBestSellers();
    var designGrid = $('[data-collection="designs"]');
    var pageTheme = currentCollection();
    if (designGrid && pageTheme) {
      var themed = works.filter(function (item) { return item.category === pageTheme.category; });
      setupSort("designs");
      renderListing("designs");
    } else if (designGrid) {
      setupSort("designs");
      setupFilters("#design-filters", ["All"].concat(collectionThemes.map(function (theme) { return theme.category; })), "designs");
      renderListing("designs");
    }
    var accessoryGrid = $('[data-collection="accessories"]');
    if (accessoryGrid) {
      setupSort("accessories");
      setupFilters("#accessory-filters", ["All", "Bags", "Hair", "Jewellery"], "accessories");
      renderListing("accessories");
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
    var archiveHost = $("[data-home-archive-carousel]");
    var featuredItems = works.filter(function (item) { return item.image && validStoryImageSource(item.image); });
    var archiveItems = featuredItems.filter(function (item) { return item.showOnHome !== false; });
    function imageMarkup(item, index, className) {
      return '<figure class="' + className + (index === 0 ? " is-active" : "") + '" aria-hidden="' + (index === 0 ? "false" : "true") + '"><img src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.name + " occasionwear design") + '" draggable="false" ' + (index ? 'loading="lazy"' : 'fetchpriority="high"') + '></figure>';
    }
    var strips = getHomeContent().sections;
    function custom(section) {
      return (section ? section.media : []).filter(validStoryImageSource).map(function (source) {
        return { image: source, name: section.label.replace(/^Explore\s+/i, "") };
      });
    }
    if (custom(strips.glow).length) archiveItems = custom(strips.glow);
    $$("[data-home-featured-carousel]").forEach(function (featuredHost) {
      var section = strips[featuredHost.dataset.section];
      var first = featuredHost.dataset.first;
      var slideItems = first ? featuredItems.filter(function (item) { return item.category === first; }).concat(featuredItems.filter(function (item) { return item.category !== first; })) : featuredItems;
      if (custom(section).length) slideItems = custom(section);
      if (featuredHost._imageCarouselTimer) window.clearInterval(featuredHost._imageCarouselTimer);
      featuredHost.innerHTML = slideItems.map(function (item, index) {
        return '<a class="home-featured-slide' + (index === 0 ? " is-active" : "") + '" href="' + escapeHtml(section && validSiteLink(section.href) ? section.href : "women.html") + '" aria-label="Explore the collection: ' + escapeHtml(item.name) + '" aria-hidden="' + (index === 0 ? "false" : "true") + '" tabindex="' + (index === 0 ? "0" : "-1") + '"><img src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.name + " occasionwear design") + '" ' + (index ? 'loading="lazy"' : 'fetchpriority="high"') + '></a>';
      }).join("");
      videoize(featuredHost);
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
          if (!document.hidden) showFeatured(featuredIndex + 1);
        }, slideInterval);
      }
    });
    if (archiveHost) {
      archiveHost.innerHTML = archiveItems.map(function (item, index) {
        return imageMarkup(item, index, "home-archive-slide");
      }).join("");
      videoize(archiveHost);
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
      if (archiveHost._imageCarouselTimer) window.clearInterval(archiveHost._imageCarouselTimer);
      if (!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) {
        archiveHost._imageCarouselTimer = window.setInterval(function () {
          if (!document.hidden) showArchiveNext();
        }, slideInterval);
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
  var listingState = {};
  var sortOptions = [
    ["featured", "Featured"], ["new", "New in"], ["low", "Price: low to high"], ["high", "Price: high to low"],
    ["instock", "In stock first"], ["soldout", "Sold out first"], ["sale", "On sale first"], ["ready", "Ready to ship first"], ["name", "Name A to Z"]
  ];
  function listingSource(target) {
    if (target === "accessories") return accessories;
    var theme = currentCollection();
    return theme ? works.filter(function (item) { return item.category === theme.category; }) : works;
  }
  function sortListing(list, mode, isAccessory) {
    var rows = list.map(function (item, index) { return { item: item, index: index }; });
    function soldOut(item) { return productStockLimit(item) === 0 ? 1 : 0; }
    var keyFor = {
      "new": function (item) { return item.isNew ? 0 : 1; },
      instock: function (item) { return soldOut(item); },
      soldout: function (item) { return 1 - soldOut(item); },
      sale: function (item) { return salePrice(item) !== null ? 0 : 1; },
      ready: function (item) { return productFulfillmentStatus(item, isAccessory) === "ready_to_ship" ? 0 : 1; }
    }[mode];
    rows.sort(function (a, b) {
      var diff = 0;
      if (mode === "low" || mode === "high") {
        var pa = hasProductPrice(a.item) ? effectiveProductPrice(a.item) : null, pb = hasProductPrice(b.item) ? effectiveProductPrice(b.item) : null;
        if (pa === null || pb === null) diff = pa === pb ? 0 : (pa === null ? 1 : -1);
        else diff = mode === "low" ? pa - pb : pb - pa;
      } else if (mode === "name") diff = String(a.item.name).localeCompare(String(b.item.name));
      else if (keyFor) diff = keyFor(a.item) - keyFor(b.item);
      return diff || a.index - b.index;
    });
    return rows.map(function (row) { return row.item; });
  }
  function renderListing(target) {
    var state = listingState[target];
    var grid = $('[data-collection="' + target + '"]');
    if (!grid || !state) return;
    var isAccessory = target === "accessories";
    var query = String(state.query || "").trim().toLowerCase();
    var shown = listingSource(target).filter(function (item) {
      if (state.category !== "All" && item.category !== state.category) return false;
      if (!query) return true;
      return [item.name, item.category, item.tagline, item.recipient, item.description].join(" ").toLowerCase().indexOf(query) !== -1;
    });
    shown = sortListing(shown, state.sort, isAccessory);
    grid.innerHTML = shown.length ? shown.map(function (item) {
      return card(item, isAccessory, isAccessory ? "HAND FINISHED" : "MADE TO MEASURE");
    }).join("") : (query ? '<p class="search-empty">Nothing matches “' + escapeHtml(state.query) + '”. Try a different word, or <a href="design.html">tell us your idea</a>.</p>' : "<p>New pieces are on their way.</p>");
    var count = $(isAccessory ? "#accessory-count" : "#design-count");
    if (count) count.textContent = isAccessory
      ? shown.length + (shown.length === 1 ? " little treasure" : " little treasures")
      : shown.length + (shown.length === 1 ? " atelier story" : " atelier stories");
    renderCollectionEvents();
  }
  function setupSort(target) {
    var grid = $('[data-collection="' + target + '"]');
    if (!grid || $(".sort-bar[data-sort-for=\"" + target + "\"]")) return;
    listingState[target] = listingState[target] || { category: "All", sort: "featured" };
    var bar = document.createElement("div");
    bar.className = "sort-bar";
    bar.dataset.sortFor = target;
    bar.innerHTML = '<input class="piece-search" type="search" placeholder="Search pieces" aria-label="Search pieces" autocomplete="off"><label class="sort-label" for="sort-' + target + '">Sort</label><select class="sort-select" id="sort-' + target + '" aria-label="Sort pieces">' +
      sortOptions.map(function (option) { return '<option value="' + option[0] + '">' + option[1] + '</option>'; }).join("") + '</select>';
    grid.parentNode.insertBefore(bar, grid);
    $("select", bar).addEventListener("change", function (event) {
      listingState[target].sort = event.target.value;
      renderListing(target);
    });
    $(".piece-search", bar).addEventListener("input", function (event) {
      listingState[target].query = event.target.value;
      renderListing(target);
    });
  }
  function setupFilters(selector, categories, target) {
    var host = $(selector);
    if (!host) return;
    listingState[target] = listingState[target] || { category: "All", sort: "featured" };
    host.innerHTML = categories.map(function (category, index) {
      return '<button class="filter-chip' + (category === (listingState[target].category || "All") ? " active" : "") + '" type="button" data-filter="' + escapeHtml(category) + '">' + escapeHtml(collectionThemes.reduce(function (label, theme) { return theme.category === category ? theme.name : label; }, category)) + '</button>';
    }).join("");
    host.onclick = function (event) {
      var button = event.target.closest("[data-filter]");
      if (!button) return;
      $$(".filter-chip", host).forEach(function (chip) { chip.classList.toggle("active", chip === button); });
      listingState[target].category = button.dataset.filter;
      renderListing(target);
    };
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
    var list = currentInspiration();
    var added = list.indexOf(id) === -1;
    if (added) list.push(id);
    else list = list.filter(function (value) { return value !== id; });
    if (!write("crystal_guest_saved", list)) { window.alert("We couldn’t save this inspiration in your browser. Please check your storage and try again."); return; }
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
      var clip = $(".worn-gallery-view>video", dialog);
      if (clip) clip.remove();
      image.hidden = isVideoSource(images[index]);
      if (image.hidden) image.after(videoElement(images[index], image.alt));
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
  var measureFields = [
    ["bust", "Bust", "Around the fullest part, tape level.", 90, 50, 150],
    ["waist", "Waist", "Around the narrowest part, above the navel.", 72, 50, 150],
    ["hips", "Hips", "Around the fullest part, feet together.", 100, 50, 150],
    ["shoulder", "Shoulder", "Across the back, shoulder tip to shoulder tip.", 38, 20, 60],
    ["sleeve", "Sleeve length", "Shoulder tip to wrist, arm slightly bent.", 58, 20, 80],
    ["floor", "Shoulder to floor", "Top of shoulder to floor, wearing your heels.", 150, 100, 180]
  ];
  function savedSizes() { var value = read("crystal_sizes", {}); return value && typeof value === "object" ? value : {}; }
  function sizeFor(id) { return savedSizes()[id] || ""; }
  function setSize(id, value) {
    var sizes = savedSizes();
    if (value) sizes[id] = value; else delete sizes[id];
    write("crystal_sizes", sizes);
  }
  function savedProfile() { var value = read("crystal_saved_profile", {}); return value && typeof value === "object" ? value : {}; }
  function saveProfile(part, value) {
    var profile = savedProfile();
    if (value) profile[part] = value; else delete profile[part];
    write("crystal_saved_profile", profile);
  }
  function sizeMarkup(id) {
    var size = sizeFor(id);
    if (!size) return "";
    if (size.indexOf("Custom") !== 0) return '<small class="size-note">Size: ' + escapeHtml(size) + '</small>';
    return '<span class="custom-badge">✂ Customized size</span><small class="size-note">' + escapeHtml(size.replace(/^Custom /, "")) + '</small>';
  }
  function withSizes(address, ids) {
    var lines = ids.map(function (id) {
      var item = productById(id);
      return sizeFor(id) ? (item ? item.name : id) + " — " + sizeFor(id) : "";
    }).filter(Boolean);
    return lines.length ? address + "\nSizes: " + lines.join("; ") : address;
  }
  function setupSizePicker(root, item, isAccessory) {
    var copy = $(".modal-copy", root);
    if (!copy) return;
    var sizes = productSizes(item);
    if (!sizes.length) sizes = ["XS", "S", "M", "L", "XL"];
    var picker = document.createElement("div");
    picker.className = "size-picker";
    picker.innerHTML = '<p class="size-title">Standard size' + (isAccessory ? " (optional)" : "") + '</p><div class="size-chips">' + sizes.map(function (size) {
      return '<button type="button" data-size="' + escapeHtml(size) + '">' + escapeHtml(size) + '</button>';
    }).join("") + '<button type="button" data-size-custom aria-expanded="false">Customize size</button></div><div class="custom-size" hidden><figure class="measure-figure"><img src="assets/measure-guide.jpg" alt="Where to measure: shoulder, bust, waist, hips, sleeve length and shoulder to floor">' + measureFields.map(function (field) {
      return '<span class="measure-chip chip-' + field[0] + '" data-chip="' + field[0] + '">' + field[1] + '<b>– cm</b></span>';
    }).join("") + '</figure><div class="measure-form"><div class="unit-toggle" role="group" aria-label="Measurement unit"><button type="button" data-unit="cm" class="active">cm</button><button type="button" data-unit="in">in</button></div><div class="measure-grid">' + measureFields.map(function (field) {
      return '<label>' + field[1] + '<input type="number" inputmode="decimal" min="1" step="0.5" data-measure="' + field[0] + '"><small>ⓘ ' + field[2] + '</small><small data-range="' + field[0] + '"></small></label>';
    }).join("") + '</div><label class="save-choice"><input type="checkbox" data-save-measure' + (savedProfile().measurements ? " checked" : "") + '> Save my measurements for next time</label><p class="saved-note" data-saved-note hidden></p></div></div><p class="size-status" aria-live="polite"></p>';
    var anchor = $(".modal-add-to-cart", root) || $("#modal-save", root);
    var link = $('.modal-copy a.button[href^="design.html"]', root);
    copy.insertBefore(picker, link || anchor);
    var unit = "cm";
    var status = $(".size-status", picker);
    var baseHref = link ? link.getAttribute("href") : "";
    function choose(value) {
      setSize(item.id, value);
      status.textContent = value ? "Selected: " + value : "";
      if (link) link.setAttribute("href", baseHref + (value ? "&size=" + encodeURIComponent(value) : ""));
      renderMiniBag();
      if (document.body.dataset.page === "account" && $(".checkout", document)) renderAccount();
    }
    function inUnit(centimetres) { return unit === "cm" ? centimetres : Math.round(centimetres / 2.54); }
    function chips() {
      measureFields.forEach(function (field) {
        var value = $('[data-measure="' + field[0] + '"]', picker).value;
        $('[data-chip="' + field[0] + '"] b', picker).textContent = (value || "–") + " " + unit;
      });
    }
    function placeholders() {
      measureFields.forEach(function (field) {
        $('[data-range="' + field[0] + '"]', picker).textContent = "Guide: " + inUnit(field[4]) + "–" + inUnit(field[5]) + " " + unit;
        $('[data-measure="' + field[0] + '"]', picker).placeholder = "e.g. " + (unit === "cm" ? field[3] : Math.round(field[3] / 2.54)) + " " + unit;
      });
    }
    function customValue() {
      var parts = [], missing = 0, outside = [];
      chips();
      measureFields.forEach(function (field) {
        var input = $('[data-measure="' + field[0] + '"]', picker);
        var value = Number(input.value);
        var bad = value > 0 && (value < inUnit(field[4]) || value > inUnit(field[5]));
        input.classList.toggle("is-outside", bad);
        if (bad) outside.push(field[1]);
        if (value > 0) parts.push(field[1] + " " + value); else missing += 1;
      });
      if (outside.length) {
        choose("");
        status.textContent = "Check the guide range for: " + outside.join(", ") + ".";
        return;
      }
      if (missing) {
        choose("");
        status.textContent = "Fill in all six measurements.";
        return;
      }
      var value = "Custom (" + unit + "): " + parts.join(", ");
      choose(value);
      keepMeasurements(value);
    }
    function keepMeasurements(value) {
      var box = $("[data-save-measure]", picker);
      var note = $("[data-saved-note]", picker);
      if (!box.checked) { note.hidden = true; return; }
      saveProfile("measurements", value);
      note.textContent = "✓ Measurements saved on this device.";
      note.hidden = false;
    }
    function fillMeasurements(value) {
      var match = /^Custom \((cm|in)\): (.*)$/.exec(value || "");
      if (!match) return false;
      unit = match[1];
      $$("[data-unit]", picker).forEach(function (button) { button.classList.toggle("active", button.dataset.unit === unit); });
      match[2].split(", ").forEach(function (part) {
        measureFields.forEach(function (field) {
          if (part.indexOf(field[1] + " ") === 0) $('[data-measure="' + field[0] + '"]', picker).value = part.slice(field[1].length + 1);
        });
      });
      placeholders();
      return true;
    }
    picker.addEventListener("click", function (event) {
      var button = event.target.closest("button");
      if (!button) return;
      var custom = $(".custom-size", picker);
      if (button.hasAttribute("data-unit")) {
        if (button.dataset.unit === unit) return;
        unit = button.dataset.unit;
        $$("[data-unit]", picker).forEach(function (other) { other.classList.toggle("active", other === button); });
        var entered = false;
        $$("[data-measure]", picker).forEach(function (input) {
          if (input.value) { entered = true; input.value = Math.round(Number(input.value) * (unit === "in" ? 1 / 2.54 : 2.54) * 2) / 2; }
        });
        placeholders();
        chips();
        if (entered) customValue();
        return;
      }
      $$(".size-chips button", picker).forEach(function (other) { other.classList.toggle("active", other === button); });
      if (button.hasAttribute("data-size-custom")) {
        custom.hidden = false;
        picker.closest(".modal-panel").classList.add("measuring");
        button.setAttribute("aria-expanded", "true");
        var blank = $$("[data-measure]", picker).every(function (input) { return !input.value; });
        var reused = blank && fillMeasurements(savedProfile().measurements);
        customValue();
        if (reused) $("[data-saved-note]", picker).textContent = "✓ Your saved measurements are filled in.";
      } else {
        custom.hidden = true;
        picker.closest(".modal-panel").classList.remove("measuring");
        $("[data-size-custom]", picker).setAttribute("aria-expanded", "false");
        choose(button.dataset.size);
      }
    });
    picker.addEventListener("input", function (event) {
      if (!event.target.hasAttribute("data-save-measure")) { customValue(); return; }
      if (event.target.checked) { customValue(); return; }
      saveProfile("measurements", "");
      $("[data-saved-note]", picker).hidden = true;
    });
    function highlight(event) {
      var field = event.target.dataset && event.target.dataset.measure;
      $$("[data-chip]", picker).forEach(function (chip) { chip.classList.toggle("is-current", chip.dataset.chip === field); });
    }
    picker.addEventListener("focusin", highlight);
    placeholders();
    var current = sizeFor(item.id);
    if (fillMeasurements(current)) {
      $("[data-size-custom]", picker).click();
    } else if (current) {
      $$("[data-size]", picker).forEach(function (chip) { chip.classList.toggle("active", chip.dataset.size === current); });
      choose(current);
    }
    var add = $(".modal-add-to-cart", root) || $(".modal-copy [data-cart-add]", root);
    if (add) {
      picker.after(add);
      add.addEventListener("click", function (event) {
        var customising = !$(".custom-size", picker).hidden;
        if (sizeFor(item.id) || (isAccessory && !customising)) return;
        event.preventDefault();
        event.stopPropagation();
        status.textContent = customising ? "Fill in all six measurements within the guide ranges first." : "Choose a size first.";
      });
    }
  }
  var sizeChart = [["XS", 82, 64, 90], ["S", 86, 68, 94], ["M", 92, 74, 100], ["L", 98, 80, 106], ["XL", 104, 86, 112]];
  function dropdown(title, body) {
    return '<details class="info-drop"><summary>' + title + '</summary><div class="info-drop-body">' + body + '</div></details>';
  }
  var legalSections = ["shipping", "privacy", "terms"];
  var legalDefaults = {
    shipping: {
      title: "Shipping & returns",
      text: "Delivery: orders are delivered 1–4 weeks from dispatch.\n\nCosts: shipping cost, customs duties, VAT and import fees are the client’s responsibility.\n\nSignature is required upon delivery.",
      highlight: "Returns are accepted within 24 HOURS OF DELIVERY ONLY.",
      after: "Items must be unused and in original condition. No exchanges.\n\nConsultation fees are refundable if you cancel within 24 hours of payment. After 24 hours they are non-refundable.\n\nTo request a return, email {email}."
    },
    privacy: {
      title: "Privacy policy",
      text: "## What we collect\nThe details you give us when you order, book a fitting, send a design request or sign up: your name, email, phone number, delivery address, measurements, order details and anything you upload or write to us.\n\n## How we use it\nTo make and deliver your pieces, arrange fittings, answer you and, if you sign up, send you our newsletter.\n\n## Payments\nPayments are completed on the pages of our payment providers, Flutterwave and Paystack. Your card details are not stored by this website. The Google Pay button is loaded from Google.\n\n## Storage\nOnline orders and accounts are stored with our database provider, Supabase. Your bag, preferences and, if you choose to save them, your address and measurements are kept in your own browser.\n\n## Your choices\nTo see, correct or delete your information, email {email}.",
      highlight: "",
      after: ""
    },
    terms: {
      title: "Terms & conditions",
      text: "## Orders\nPlease check your size and measurements before you pay. Customized pieces are made from the measurements you give us.\n\n## Prices\nPrices do not include shipping, customs duties, VAT or import fees, which are paid by the client.\n\n## Delivery and returns\nOur shipping and returns policy applies to every order.\n\n## Fittings and consultations\nConsultation fees are refundable if you cancel within 24 hours of payment. After 24 hours they are non-refundable.\n\n## Contact\nQuestions about these terms can be sent to {email}.",
      highlight: "",
      after: ""
    }
  };
  legalDefaults.notices = {
    agreement: "By paying you agree to our {terms}, {privacy} and {shipping}.",
    shippingNotice: "Shipping, customs duties, VAT and import fees are paid by you",
    shippingLabel: "Not included",
    paymentNote: "Payment is completed securely with Flutterwave or Paystack.",
    consultationNote: "Payment is required to submit your request. "+"Consultation fees are refundable if you cancel within 24 hours of payment. After 24 hours they are non-refundable.",
    feeWarning: "Consultation fees are refundable if you cancel within 24 hours of payment. After 24 hours they are non-refundable.",
    orderCancel: "Request within 24 hours of payment for a full refund. After 24 hours, cancellation may be approved without a refund. Orders can’t be cancelled after shipment.",
    consultationCancel: "Cancel within 24 hours of payment for a full refund. After 24 hours, the fee is non-refundable. Requests are reviewed by the atelier.",
    signupConsent: "I’d like to receive occasional atelier updates by email.",
    signupNote: "Just the lovely things. You can ask us to remove your details at any time."
  };
  var noticeLabels = {
    agreement: "Agreement line at checkout ({terms}, {privacy} and {shipping} become links)",
    shippingNotice: "Checkout shipping notice",
    shippingLabel: "Shipping cost wording (checkout and bag)",
    paymentNote: "Note under the pay button",
    consultationNote: "Booking and design form note (shown after the fee)",
    feeWarning: "Warning on the consultation payment pop-up",
    orderCancel: "Order cancellation rule (customer account)",
    consultationCancel: "Consultation cancellation rule (customer account)",
    signupConsent: "Newsletter consent tick box",
    signupNote: "Newsletter small print"
  };
  function notice(name) { return escapeHtml(getLegalContent().notices[name]); }
  function applyLegalNotices() {
    var consent = $("#signup-form .consent-row span");
    var small = $("#signup-form small");
    if (consent) consent.textContent = getLegalContent().notices.signupConsent;
    if (small) small.textContent = getLegalContent().notices.signupNote;
  }
  function getLegalContent() {
    var stored = read(keys.legal, {}) || {};
    var result = {};
    legalSections.concat("notices").forEach(function (name) {
      var source = stored[name] && typeof stored[name] === "object" ? stored[name] : {};
      result[name] = {};
      Object.keys(legalDefaults[name]).forEach(function (field) {
        result[name][field] = typeof source[field] === "string" ? source[field] : legalDefaults[name][field];
      });
    });
    return result;
  }
  // Admin text is plain text: a blank line starts a paragraph, "## " starts a heading, {email} becomes the atelier's email link.
  function legalText(value) {
    var email = CFG.email || "hello@example.com";
    var link = '<a href="mailto:' + escapeHtml(email) + '">' + escapeHtml(email) + '</a>';
    function inline(text) { return escapeHtml(text).split("{email}").join(link); }
    return String(value || "").replace(/\r\n?/g, "\n").split(/\n\s*\n/).map(function (block) {
      var lines = block.trim().split("\n");
      var html = "";
      if (/^##\s+/.test(lines[0])) html += "<h3>" + inline(lines.shift().replace(/^##\s+/, "")) + "</h3>";
      var body = lines.join("\n").trim();
      if (body) html += "<p>" + inline(body).replace(/\n/g, "<br>") + "</p>";
      return html;
    }).join("");
  }
  function legalBody(section) {
    var highlight = section.highlight.trim();
    return legalText(section.text) + (highlight ? '<div class="return-warning">' + legalText(highlight) + '</div>' : "") + legalText(section.after);
  }
  function policyDropdown() {
    var section = getLegalContent().shipping;
    return dropdown(escapeHtml(section.title), legalBody(section) + '<p><a href="legal.html#shipping">Read our legal information</a></p>');
  }
  function renderLegalPage() {
    var host = $("#legal-content");
    if (!host) return;
    var content = getLegalContent();
    host.innerHTML = legalSections.map(function (name) {
      return '<details class="info-drop legal-section" id="' + name + '"><summary>' + escapeHtml(content[name].title) + '</summary><div class="info-drop-body">' + legalBody(content[name]) + '</div></details>';
    }).join("");
    function openFromHash() {
      var target = document.getElementById(location.hash.slice(1)) || $(".legal-section", host);
      if (!target || !host.contains(target)) return;
      target.open = true;
      if (location.hash) target.scrollIntoView();
    }
    window.addEventListener("hashchange", openFromHash);
    openFromHash();
  }
  function renderLeadTimesEditor() {
    var host = $("#admin-leadtimes");
    if (!host) return;
    var times = getLeadTimes();
    host.innerHTML = '<div class="admin-panel"><p class="eyebrow">WHAT CUSTOMERS SEE</p><h2>Delivery and making times</h2><p class="catalog-help">This is the “How long will it take?” text on product pages and the custom design page. Leave a box empty to hide that line. Changes go to your draft; press Publish all changes to make them live.</p><form id="leadtimes-form" class="paper-form">'
      + leadTimeFields.map(function (field) {
        return '<label>' + escapeHtml(field.label) + '<input type="text" maxlength="300" name="' + field.key + '" value="' + escapeHtml(times[field.key]) + '" placeholder="' + escapeHtml(field.hint) + '"></label>';
      }).join("")
      + '<div class="product-form-actions"><button class="button" type="submit">Save delivery times to draft <span>↗</span></button><span class="home-save-message" aria-live="polite"></span></div></form></div>';
    var form = $("#leadtimes-form", host);
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var updated = {};
      leadTimeFields.forEach(function (field) { updated[field.key] = String(form.elements[field.key].value || "").trim(); });
      publishSiteContent({ leadTimes: updated }).then(function () {
        $(".home-save-message", form).textContent = "Added to your draft. Nothing is live yet. Press Publish all changes at the top when you are done.";
        setGitHubStatus("Delivery times saved to draft.");
      });
    });
  }
  function renderLegalEditor() {
    var host = $("#admin-legal");
    if (!host) return;
    var content = getLegalContent();
    var labels = { title: "Title", text: "Text", highlight: "Highlighted notice (shown in a red box; leave empty for none)", after: "Text below the notice" };
    host.innerHTML = '<div class="admin-panel"><p class="eyebrow">THE SMALL PRINT</p><h2>Edit the legal area</h2><p class="catalog-help">These appear on the Legal page linked from the footer. The shipping &amp; returns wording also shows on products and at checkout. Leave a blank line between paragraphs, start a line with ## for a heading, and type {email} to show your email link.</p><form id="legal-editor-form" class="story-admin-form">' + legalSections.map(function (name, index) {
      return '<details class="story-admin-group"' + (index ? "" : " open") + '><summary>' + escapeHtml(content[name].title || legalDefaults[name].title) + '</summary><div class="story-admin-group-content"><div class="story-admin-fields">' + Object.keys(labels).map(function (field) {
        var id = name + "." + field;
        var input = field === "title"
          ? '<input type="text" data-legal-field="' + id + '" value="' + escapeHtml(content[name][field]) + '" required>'
          : '<textarea data-legal-field="' + id + '" rows="' + (field === "text" ? 12 : 3) + '">' + escapeHtml(content[name][field]) + '</textarea>';
        return '<label class="story-admin-field story-admin-field-wide">' + labels[field] + input + '</label>';
      }).join("") + '</div></div></details>';
    }).join("") + '<details class="story-admin-group"><summary>Short legal notices around the site</summary><div class="story-admin-group-content"><div class="story-admin-fields">' + Object.keys(noticeLabels).map(function (field) {
      return '<label class="story-admin-field story-admin-field-wide">' + escapeHtml(noticeLabels[field]) + '<textarea data-legal-field="notices.' + field + '" rows="2">' + escapeHtml(content.notices[field]) + '</textarea></label>';
    }).join("") + '</div></div></details><div class="product-form-actions"><button class="button" type="submit">Save legal changes to draft <span>↗</span></button><span class="home-save-message" aria-live="polite"></span></div></form></div>';
    var form = $("#legal-editor-form", host);
    var message = $(".home-save-message", form);
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var updated = getLegalContent();
      $$("[data-legal-field]", form).forEach(function (input) {
        var parts = input.dataset.legalField.split(".");
        updated[parts[0]][parts[1]] = input.value.trim();
      });
      message.textContent = "Saving to draft…";
      publishSiteContent({ legal: updated }).then(function () {
        renderLegalEditor();
        $(".home-save-message", host).textContent = "Added to your draft. Nothing is live yet. Press Publish all changes at the top when you are done.";
        setGitHubStatus("Legal changes saved to draft.");
      }).catch(function (error) {
        message.textContent = "We couldn’t publish the legal changes: " + error.message;
      });
    });
  }
  function sizeDropdowns() {
    var rows = sizeChart.map(function (row) {
      return "<tr><th>" + row[0] + "</th>" + row.slice(1).map(function (cm) { return "<td>" + cm + " / " + Math.round(cm / 2.54) + "</td>"; }).join("") + "</tr>";
    }).join("");
    return dropdown("Size guide", '<table class="size-table"><thead><tr><th>Size</th><th>Bust</th><th>Waist</th><th>Hips</th></tr></thead><tbody>' + rows + '</tbody></table><p>Measurements are in cm / inches. Between sizes? Choose the larger one, or use Customize size.</p>')
      + dropdown("How to get your size", '<ol><li>Wear fitted underwear and stand straight.</li><li>Use a soft tape measure. Keep it level and snug, not tight.</li>' + measureFields.map(function (field) { return "<li><b>" + field[1] + ":</b> " + field[2] + "</li>"; }).join("") + '<li>Ask someone to help with shoulder, sleeve and floor length.</li></ol>');
  }
  function setupProductExtras(root, item) {
    var copy = $(".modal-copy", root);
    var picker = $(".size-picker", root);
    if (!copy || !picker) return;
    var add = $(".modal-add-to-cart", root) || (picker.nextElementSibling && picker.nextElementSibling.matches("[data-cart-add], .add-to-cart-button") ? picker.nextElementSibling : null);
    var anchor = add || picker;
    if (hasProductPrice(item)) {
      var buy = document.createElement("button");
      buy.type = "button";
      buy.className = "buy-now";
      buy.textContent = "Buy now";
      anchor.after(buy);
      anchor = buy;
      if (add) {
        var row = document.createElement("div");
        row.className = "buy-row";
        add.before(row);
        row.append(add, buy);
        anchor = row;
      }
      buy.addEventListener("click", function () {
        var status = $(".size-status", picker);
        var customising = !$(".custom-size", picker).hidden;
        var needsSize = works.indexOf(item) !== -1 || customising;
        if (needsSize && !sizeFor(item.id)) {
          status.textContent = customising ? "Fill in all six measurements within the guide ranges first." : "Choose a size first.";
          return;
        }
        var inBag = currentCartRows().some(function (row) { return row.product_id === item.id; });
        Promise.resolve(inBag ? null : addToCart(item.id, buy)).then(function () {
          if (!currentCartRows().some(function (row) { return row.product_id === item.id; })) { buy.disabled = false; return; }
          root.innerHTML = "";
          document.body.classList.remove("modal-open");
          if (document.body.dataset.page === "account") {
            window.location.hash = "cart-section";
            renderAccount();
          } else window.location.href = "account.html#cart-section";
        });
      });
    }
    var info = document.createElement("div");
    info.className = "product-info-drops";
    info.innerHTML = sizeDropdowns() + policyDropdown();
    anchor.after(info);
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
    setupSizePicker(root, item, isAccessory);
    setupProductExtras(root, item);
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
    if (form.elements.email) {
      form.elements.email.required = true;
      var note = form.elements.email.closest("label") && form.elements.email.closest("label").querySelector("span");
      if (note) note.remove();
    }
    if (supabaseUser) {
      var account = {
        name: (supabaseProfile && supabaseProfile.full_name) || (supabaseUser.user_metadata && supabaseUser.user_metadata.full_name) || "",
        phone: (supabaseProfile && supabaseProfile.phone) || (supabaseUser.user_metadata && supabaseUser.user_metadata.phone) || "",
        email: supabaseUser.email || ""
      };
      ["name", "phone", "email"].forEach(function (field) {
        if (form.elements[field] && account[field] && !form.elements[field].value) form.elements[field].value = account[field];
      });
    }
    return true;
  }
  var guestClientPromise = null;
  function paymentClient(captcha) {
    if (!backendDone && backendReady) return backendReady.then(function () { return paymentClient(captcha); });
    if (supabaseUser && supabaseClient) return Promise.resolve(supabaseClient);
    if (!supabaseClient) return Promise.reject(new Error("Online payment is not connected right now."));
    if (guestClientPromise) return guestClientPromise;
    var client = window.supabase.createClient(CFG.supabase.url, CFG.supabase.publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "crystal-guest" }
    });
    guestClientPromise = getAuthCaptchaToken(captcha).then(function (token) {
      return client.auth.signInAnonymously(token ? { options: { captchaToken: token } } : undefined);
    }).then(function (result) {
      if (result.error) throw new Error("Guest payment isn’t switched on yet (" + result.error.message + ")");
      return client;
    }).catch(function (error) {
      guestClientPromise = null;
      throw error;
    });
    return guestClientPromise;
  }
  function rememberPayment(kind, data) {
    write("crystal_pending_payment", { kind: kind, ref: data.tx_ref || "" });
  }
  function paymentReturn() {
    var params = new URLSearchParams(location.search);
    return {
      cancelled: /cancel|fail/i.test(params.get("status") || ""),
      ref: params.get("tx_ref") || params.get("reference") || ""
    };
  }
  function openPaymentWindow(result, checkoutWindow, message, kind) {
    if (result.error) throw result.error;
    if (!result.data || !result.data.checkout_url) throw new Error("The payment provider did not return a checkout link.");
    rememberPayment(kind, result.data);
    if (checkoutWindow) {
      checkoutWindow.opener = null;
      checkoutWindow.location.href = result.data.checkout_url;
      message.textContent = "Complete your payment of " + formatPaymentAmount(result.data.amount, result.data.currency) + " in the new window.";
    } else {
      window.location.assign(result.data.checkout_url);
    }
  }
  function startConsultationPayment(form, request) {
    if (!backendDone && backendReady) {
      $(".form-message", form).textContent = "One moment…";
      backendReady.then(function () { $(".form-message", form).textContent = ""; startConsultationPayment(form, request); });
      return;
    }
    var message = $(".form-message", form);
    var email = String(new FormData(form).get("email") || "").trim();
    var previous = $("#fee-popup");
    if (previous) previous.remove();
    var popup = document.createElement("div");
    popup.id = "fee-popup";
    popup.className = "auth-prompt";
    popup.innerHTML = '<section class="auth-prompt-card" role="dialog" aria-modal="true" aria-labelledby="fee-title"><button class="auth-prompt-close" type="button" aria-label="Close">×</button><p class="eyebrow">CONSULTATION FEE</p><h2 id="fee-title">' + escapeHtml(formatPrice(consultationFeeNgn)) + '</h2><p>Pay to confirm your request.</p><p class="return-warning">' + notice("feeWarning") + '</p><form class="fee-form">' + paymentMethodsMarkup() + '<div data-auth-turnstile></div><button class="button" type="submit">Pay now <span>↗</span></button><p class="form-message" aria-live="polite"></p></form></section>';
    document.body.appendChild(popup);
    var payForm = $(".fee-form", popup);
    var captcha = supabaseUser ? null : setupAuthTurnstile(payForm);
    $(".auth-prompt-close", popup).addEventListener("click", function () { popup.remove(); });
    popup.addEventListener("click", function (event) { if (event.target === popup) popup.remove(); });
    payForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var status = $(".form-message", payForm);
      var button = $('button[type="submit"]', payForm);
      var choice = paymentChoice();
      var checkoutWindow = window.open("about:blank", "_blank");
      button.disabled = true;
      status.textContent = "Preparing secure payment…";
      paymentClient(captcha).then(function (client) {
        return client.functions.invoke("create-payment", {
          body: Object.assign({ kind: "consultation", currency: selectedCurrency, email: email, request: request }, choice)
        });
      }).then(function (result) {
        openPaymentWindow(result, checkoutWindow, status, "consultation");
      }).catch(function (error) {
        if (checkoutWindow) checkoutWindow.close();
        return paymentErrorMessage(error).then(function (detail) {
          status.textContent = "We couldn’t start payment: " + detail;
        });
      }).then(function () {
        button.disabled = false;
      });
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
      bookingSubmit.disabled = false;
      var bookingFeeCopy = false
        ? "The consultation fee is unavailable; requests cannot be submitted right now."
        : "Consultation fee: <span data-fee>" + escapeHtml(formatPrice(consultationFeeNgn)) + "</span>. " + notice("consultationNote");
      bookingSubmit.insertAdjacentHTML("beforebegin", '<label>Consultation method<select name="consultationMode"><option value="in_person">In person · Lagos atelier</option><option value="video_call">Video call · outside Nigeria or by preference</option></select></label>' + "" + '<p class="checkout-note">' + bookingFeeCopy + '</p>');
      var bookingPromise = $(".booking-promise p");
      if (bookingPromise) bookingPromise.innerHTML = "<b>A personal welcome</b><br>Your paid request goes straight to the atelier.";
      var bookingFootnote = $(".form-footnote", bookingForm);
      if (bookingFootnote) bookingFootnote.textContent = "Payment confirms your request.";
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
      customSubmit.disabled = false;
      var customFeeCopy = false
        ? "The consultation fee is unavailable; requests cannot be submitted right now."
        : "Consultation fee: <span data-fee>" + escapeHtml(formatPrice(consultationFeeNgn)) + "</span>. " + notice("consultationNote");
      customSubmit.insertAdjacentHTML("beforebegin", '<label>Consultation method<select name="consultationMode"><option value="in_person">In person · Lagos atelier</option><option value="video_call">Video call · outside Nigeria or by preference</option></select></label>' + "" + '<p class="checkout-note">' + customFeeCopy + '</p>');
      var referenceNote = $(".upload-label small", customForm);
      if (referenceNote) referenceNote.innerHTML = 'Reference photos are not uploaded with this request. Email them to <a href="mailto:' + escapeHtml(CFG.email || "") + '">' + escapeHtml(CFG.email || "the atelier") + '</a> after payment.';
      protectRequestForm(customForm);
      var wantedSize = new URLSearchParams(location.search).get("size");
      if (wantedSize && customForm.elements.idea && !customForm.elements.idea.value) customForm.elements.idea.value = "My size: " + wantedSize.slice(0, 300) + "\n";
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
      if (activeMessage) activeMessage.textContent = "You returned from checkout. Your payment is being verified and the atelier will be in touch.";
    }
  }
  function setupSignupPopup() {
    var page = document.body.dataset.page;
    if (page !== "home") return;
    var root = $("#modal-root");
    var seenKey = "crystal_signup_seen_v2";
    if (!root || sessionStorage.getItem(seenKey)) return;
    var markup = '<div class="signup-pop" id="signup-pop" hidden><section class="signup-pop-card" role="dialog" aria-modal="true" aria-labelledby="pop-title"><button class="pop-close" aria-label="Close" type="button">×</button><span class="pop-gem">✧</span><p class="eyebrow">OUR NEWSLETTER</p><h2 id="pop-title">Join our<br><em>newsletter.</em></h2><p>Get new designs, studio moments and first peeks at our next creations.</p><a class="button" href="signup.html">Sign up for newsletter <span>↗</span></a></section></div>';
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
    var suppliedSlides = stored.hero && Array.isArray(stored.hero.slides) && stored.hero.slides.length ? stored.hero.slides : homeDefaults.hero.slides;
    hero.slides = suppliedSlides.slice(0, 10).map(function (slide, index) {
      return merge(homeDefaults.hero.slides[index] || { image: "", alt: "", caption: "" }, slide);
    });
    var intro = merge(homeDefaults.intro, stored.intro);
    var wornSparkle = merge(homeDefaults.wornSparkle, stored.wornSparkle);
    var suppliedLooks = stored.wornSparkle && Array.isArray(stored.wornSparkle.looks) ? stored.wornSparkle.looks : homeDefaults.wornSparkle.looks;
    wornSparkle.looks = suppliedLooks.slice(0, 12).map(function (look, index) {
      var result = merge(homeDefaults.wornSparkle.looks[index] || { id: "look-" + (index + 1), name: "", detail: "", image: "", alt: "" }, look);
      var images = look && Array.isArray(look.images)
        ? look.images.filter(function (image) { return typeof image === "string" && image; })
        : (works.find(function (item) { return item.image === result.image; }) || {}).images;
      result.images = Array.isArray(images) ? images.slice() : [];
      if (result.image && result.images.indexOf(result.image) === -1) result.images.unshift(result.image);
      return result;
    });
    var sections = {};
    Object.keys(homeDefaults.sections).forEach(function (key) {
      var supplied = (stored.sections && stored.sections[key]) || {};
      sections[key] = merge(homeDefaults.sections[key], supplied);
      var builtIn = builtInCollections[["bloom", "glow", "harmattan"].indexOf(key)];
      var renamed = collectionThemes.filter(function (theme) { return theme.slug === builtIn.slug; })[0];
      if (sections[key].label === "Explore " + builtIn.name && renamed) sections[key].label = "Explore " + renamed.name;
      sections[key].media = Array.isArray(supplied.media) ? supplied.media.filter(function (source) { return typeof source === "string" && source; }) : [];
    });
    var panels = homeDefaults.panels.map(function (defaults, index) {
      var supplied = (Array.isArray(stored.panels) && stored.panels[index]) || {};
      var panel = merge(defaults, supplied);
      panel.images = Array.isArray(supplied.images) ? supplied.images.filter(function (source) { return typeof source === "string" && source; }) : [];
      return panel;
    });
    return { panels: panels, panelButton: merge(homeDefaults.panelButton, stored.panelButton), hero: hero, intro: intro, wornSparkle: wornSparkle, sections: sections, ready: merge(homeDefaults.ready, stored.ready), best: merge(homeDefaults.best, stored.best), pathway: merge(homeDefaults.pathway, stored.pathway), quote: merge(homeDefaults.quote, stored.quote) };
  }
  function validStoryImageSource(source) {
    return !/^(javascript|file|http):/i.test(source)
      && (!/^data:/i.test(source) || /^data:(image\/jpeg|video\/mp4|video\/webm);base64,/i.test(source));
  }
  function isVideoSource(source) {
    return /^data:video\//i.test(source || "") || /\.(mp4|webm)(?:[?#].*)?$/i.test(source || "");
  }
  // Videos only download once they are close to the screen.
  var videoWatcher = null;
  function startVideo(video, source) {
    video.autoplay = true;
    video.setAttribute("autoplay", "");
    if (video.getAttribute("src") !== source) video.src = source;
    var playing = video.play && video.play();
    if (playing && playing.catch) playing.catch(function () {});
  }
  function playWhenNear(video, source) {
    if (!window.IntersectionObserver) { startVideo(video, source); return; }
    if (!videoWatcher) videoWatcher = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        videoWatcher.unobserve(entry.target);
        startVideo(entry.target, entry.target.dataset.src);
      });
    }, { rootMargin: "200px" });
    video.preload = "none";
    video.dataset.src = source;
    videoWatcher.observe(video);
  }
  function videoElement(source, label, className) {
    var video = document.createElement("video");
    video.muted = video.loop = video.playsInline = true;
    ["muted", "loop", "playsinline"].forEach(function (name) { video.setAttribute(name, ""); });
    playWhenNear(video, source);
    if (label) video.setAttribute("aria-label", label);
    if (className) video.className = className;
    return video;
  }
  function videoize(root) {
    if (!root) return;
    $$("img", root).forEach(function (image) {
      var source = image.getAttribute("src");
      if (isVideoSource(source)) image.replaceWith(videoElement(source, image.alt, image.className));
    });
  }
  function applyHomeSections(content) {
    function at(path) { return path.split(".").reduce(function (value, part) { return value && value[part]; }, content); }
    $$("[data-home-text]").forEach(function (element) { element.innerHTML = brandTextMarkup(at(element.dataset.homeText) || ""); });
    $$("[data-home-href]").forEach(function (link) {
      var href = at(link.dataset.homeHref);
      if (href && validSiteLink(href)) link.href = href;
    });
    $$("[data-home-bg]").forEach(function (section) {
      var source = at(section.dataset.homeBg);
      var old = section.querySelector(":scope > .section-video");
      if (old) old.remove();
      var usable = !!source && validStoryImageSource(source) && isVideoSource(source);
      section.classList.toggle("has-section-video", usable);
      if (usable) section.insertBefore(videoElement(source, "", "section-video"), section.firstChild);
    });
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
    videoize(host);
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
        if (!document.hidden) moveTo(current + 1);
      }, slideInterval);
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
        return slide.image && validStoryImageSource(slide.image) && !isVideoSource(slide.image);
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
    videoize(worn);
    applyHomeSections(content);
    setupWornCarousel();
    setupHomeSlideshow(content.hero.slides);
    setupPanels(content.panels, content.panelButton);
    setupClickableSections(content);
  }
  // Three side-by-side panels. On small screens they take turns, one after another.
  var panelTimers = [];
  function panelPictures(panel, index, href) {
    if (panel.images.length) return panel.images.filter(validStoryImageSource);
    function pictures(list) {
      var found = [];
      list.forEach(function (item) {
        [item.image].concat(item.images || []).forEach(function (source) {
          if (source && validStoryImageSource(source) && !isVideoSource(source) && found.indexOf(source) === -1) found.push(source);
        });
      });
      return found;
    }
    var theme = collectionThemes.filter(function (entry) { return href === entry.page; })[0];
    var all = pictures(theme ? works.filter(function (item) { return item.category === theme.category; }) : works);
    if (!all.length) all = pictures(works);
    var start = all.length ? index % all.length : 0;
    return all.slice(start).concat(all.slice(0, start));
  }
  function setupPanels(panels, button) {
    var host = $("[data-panels]");
    if (!host) return;
    panelTimers.forEach(window.clearInterval);
    panelTimers.forEach(window.clearTimeout);
    panelTimers = [];
    var href = validSiteLink(button.href) ? button.href : "women.html";
    host.innerHTML = panels.map(function (panel, index) {
      var useVideo = panel.mode === "video" && panel.video && validStoryImageSource(panel.video) && isVideoSource(panel.video);
      var media = useVideo
        ? '<video muted loop playsinline preload="none" data-panel-src="' + escapeHtml(panel.video) + '" aria-hidden="true"></video>'
        : panelPictures(panel, index, href).map(function (source, i) {
          return '<img' + (i ? "" : ' class="on"') + ' src="' + escapeHtml(source) + '" alt="" loading="lazy">';
        }).join("");
      return '<a class="look-panel' + (index ? "" : " is-current") + '" href="' + escapeHtml(href) + '" tabindex="-1" aria-hidden="true">' + media + '</a>';
    }).join("") + '<a class="look-panels-button" href="' + escapeHtml(href) + '">' + escapeHtml(button.label) + '</a>';
    videoize(host);
    var cards = $$(".look-panel", host);
    var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var narrow = window.matchMedia("(max-width:760px)");
    var current = 0, visible = !window.IntersectionObserver, ticks = 0;
    function play(video) {
      if (!video) return;
      if (!video.getAttribute("src")) video.src = video.dataset.panelSrc || video.src;
      video.muted = true;
      var playing = video.play && video.play();
      if (playing && playing.catch) playing.catch(function () {});
    }
    function step(card) {
      var pictures = $$("img", card);
      if (pictures.length < 2) return false;
      var at = pictures.findIndex(function (image) { return image.classList.contains("on"); });
      pictures[at].classList.remove("on");
      pictures[(at + 1) % pictures.length].classList.add("on");
      return true;
    }
    function show(next) {
      current = next;
      ticks = 0;
      cards.forEach(function (card, i) {
        card.classList.toggle("is-current", i === current);
        var video = $("video", card);
        if (!video) return;
        video.loop = !narrow.matches;
        if (!visible || (narrow.matches && i !== current)) video.pause();
        else { if (narrow.matches) { try { video.currentTime = 0; } catch (error) {} } play(video); }
      });
    }
    cards.forEach(function (card) {
      var video = $("video", card);
      if (video) video.addEventListener("ended", function () { if (narrow.matches) show((current + 1) % cards.length); });
    });
    if (!still) panelTimers.push(window.setInterval(function () {
      if (document.hidden || !visible) return;
      if (!narrow.matches) { cards.forEach(step); return; }
      var card = cards[current];
      var video = $("video", card);
      ticks += 1;
      if (video) { if (ticks >= 10 || video.error) show((current + 1) % cards.length); return; }
      if (ticks >= Math.max(Math.min($$("img", card).length, 3), 1)) { show((current + 1) % cards.length); return; }
      step(card);
    }, slideInterval));
    if (window.IntersectionObserver) new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      show(current);
    }, { threshold: 0.15 }).observe(host);
    else show(0);
    if (narrow.addEventListener) narrow.addEventListener("change", function () { show(0); });
  }
  // A click anywhere on a home section, outside its own buttons and cards, opens that section's page.
  var sectionLinks = [];
  function setupClickableSections(content) {
    sectionLinks = [
      [".hero", content.hero.primaryHref],
      [".intro", "story.html"],
      ['.home-featured [data-section="bloom"]', content.sections.bloom.href],
      [".home-collection", content.sections.glow.href],
      ['.home-featured [data-section="harmattan"]', content.sections.harmattan.href],
      [".ready-ship", content.ready.moreHref],
      [".worn-sparkle", content.wornSparkle.linkHref],
      [".pathway", content.pathway.buttonHref],
      [".quote-band", "story.html"]
    ];
    sectionLinks.forEach(function (entry) {
      var node = $(entry[0]);
      if (!node) return;
      var target = node.closest("section") || node;
      target.classList.add("clickable-section");
      target.dataset.sectionHref = validSiteLink(entry[1]) ? entry[1] : "women.html";
    });
    if (setupClickableSections.ready) return;
    setupClickableSections.ready = true;
    var start = null;
    document.addEventListener("pointerdown", function (event) { start = { x: event.clientX, y: event.clientY + window.scrollY }; }, true);
    document.addEventListener("click", function (event) {
      var section = event.target.closest(".clickable-section");
      if (!section || event.defaultPrevented || event.button !== 0) return;
      if (event.target.closest("a, button, input, select, textarea, label, article, figure[data-worn-gallery], [role=button], .worn-carousel-controls, .carousel-dots, .hero-slider-controls")) return;
      if (start && Math.abs(event.clientX - start.x) + Math.abs(event.clientY + window.scrollY - start.y) > 10) return;
      if (String(window.getSelection())) return;
      window.location.href = section.dataset.sectionHref;
    });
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
  function showTurnstileHelp(host, state, text) {
    if (state.token || !document.documentElement.contains(host) || host.querySelector(".turnstile-help")) return;
    var help = document.createElement("p");
    help.className = "turnstile-help form-message";
    help.innerHTML = escapeHtml(text) + ' <button type="button" class="text-link">Try again</button> · or refresh the page, turn off any ad blocker or VPN, and check your internet connection.';
    $("button", help).addEventListener("click", function () {
      help.remove();
      state.token = "";
      if (state.widgetId !== null && window.turnstile) window.turnstile.reset(state.widgetId);
    });
    host.appendChild(help);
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
        retry: "auto",
        "retry-interval": 4000,
        "refresh-expired": "auto",
        "error-callback": function (code) {
          state.token = "";
          state.error = "";
          console.error("Turnstile error code:", code);
          showTurnstileHelp(host, state, "The security check hit a problem" + (code ? " (code " + code + ")" : "") + ".");
        }
      });
      setTimeout(function () {
        if (!state.token && document.documentElement.contains(host)) showTurnstileHelp(host, state, "The security check is taking too long.");
      }, 15000);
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
    var createCaptcha = null;
    var loginCaptcha = null;
    var panel = $(".supabase-auth-panel", root);
    var grid = $(".supabase-auth-grid", root);
    if (panel && grid && createForm && loginForm) {
      // Pop-up sign in / create account: only one form (and one security check) is shown at a time.
      panel.classList.add("is-popup");
      panel.insertAdjacentHTML("beforeend", '<div class="auth-choice"><p>Sign in to see your orders, or create an account to order and save your inspiration.</p><div class="auth-choice-buttons"><button class="button" type="button" data-auth-open="login">Sign in</button><button class="button button-ghost" type="button" data-auth-open="create">Create account</button></div></div>');
      addConsentRow(createForm, "I agree to the creation of my account and the use of my details to process my orders.");
      grid.setAttribute("role", "dialog");
      grid.setAttribute("aria-modal", "true");
      grid.setAttribute("aria-label", "Sign in or create an account");
      grid.hidden = true;
      var close = document.createElement("button");
      close.type = "button";
      close.className = "auth-popup-close";
      close.setAttribute("aria-label", "Close");
      close.textContent = "×";
      grid.insertBefore(close, grid.firstChild);
      var openAuth = function (which) {
        grid.hidden = false;
        document.body.classList.add("modal-open");
        createForm.hidden = which !== "create";
        loginForm.hidden = which !== "login";
        if (which === "create" && !createCaptcha) createCaptcha = setupAuthTurnstile(createForm);
        if (which === "login" && !loginCaptcha) loginCaptcha = setupAuthTurnstile(loginForm);
        var first = $("input", which === "create" ? createForm : loginForm);
        if (first) first.focus();
      };
      var closeAuth = function () {
        grid.hidden = true;
        document.body.classList.remove("modal-open");
      };
      $$("[data-auth-open]", panel).forEach(function (button) {
        button.addEventListener("click", function () { openAuth(button.dataset.authOpen); });
      });
      close.addEventListener("click", closeAuth);
      grid.addEventListener("click", function (event) { if (event.target === grid) closeAuth(); });
      document.addEventListener("keydown", function (event) { if (event.key === "Escape" && !grid.hidden) closeAuth(); });
      var switchLink = function (form, which, text) {
        var link = document.createElement("button");
        link.type = "button";
        link.className = "text-link auth-switch-link";
        link.textContent = text;
        link.addEventListener("click", function () { openAuth(which); });
        form.appendChild(link);
      };
      switchLink(loginForm, "create", "New here? Create an account");
      switchLink(createForm, "login", "Already have an account? Sign in");
      openAuth(window.location.hash === "#supabase-create-form" ? "create" : "login");
    } else {
      createCaptcha = setupAuthTurnstile(createForm);
      loginCaptcha = setupAuthTurnstile(loginForm);
    }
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
        return activateSupabaseUser(result.data.user).then(function () { var next = accountReturnTarget(); if (next) location.assign(next); else renderAccount(); });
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
        return activateSupabaseUser(result.data.user).then(function () { var next = accountReturnTarget(); if (next) location.assign(next); else renderAccount(); });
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
        quantity: item.quantity === null || item.quantity === undefined || String(item.quantity).trim() === "" ? null : Math.max(0, Math.floor(Number(item.quantity)) || 0),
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
    return destination.origin === location.origin && (filename === "book.html" || filename === "design.html" || filename === "admin.html" || filename === "admin")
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
  function customerStatusLabel(status) {
    return { received: "Being handmade", delivered: "Delivered" }[status] || orderStatusLabel(status);
  }
  function orderProgressMarkup(order) {
    if (order.status === "cancelled" || order.payment_status === "refunded" || order.payment_status !== "paid") return "";
    var steps = [["payment_confirmed", "Paid"], ["received", "Being handmade"], ["shipped", "Shipped"], ["delivered", "Delivered"]];
    var current = Math.max(0, steps.findIndex(function (step) { return step[0] === order.status; }));
    var messages = {
      payment_confirmed: "Thank you. We have your payment and will confirm your order shortly.",
      received: "Your order is being handmade. It will ship out once it is done. We will keep you updated by email or WhatsApp.",
      shipped: "Your order is on its way. Use the courier and tracking details below to follow it.",
      delivered: "Your order has been delivered. We hope you love it. Returns are accepted within 24 hours after delivery only."
    };
    return '<ol class="order-progress" aria-label="Order progress">' + steps.map(function (step, index) {
      return '<li class="' + (index < current ? "done" : index === current ? "current" : "") + '"><span></span>' + step[1] + '</li>';
    }).join("") + '</ol><p class="order-progress-note">' + escapeHtml(messages[order.status] || "") + '</p>';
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
    var policy = notice(kind === "order" ? "orderCancel" : "consultationCancel");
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
  function setupAccountTabs(root, counts) {
    var dashboard = $(".account-dashboard", root);
    var shortcuts = dashboard && $(".account-shortcuts", dashboard);
    if (!dashboard || !shortcuts || $(".account-tabs", dashboard)) return;
    var defs = [
      { key: "saved", label: "Saved inspiration", el: $(".account-saved", dashboard), count: counts.saved },
      { key: "bag", label: "My bag", el: $(".account-cart", dashboard), count: counts.bag },
      { key: "orders", label: "Orders", el: $(".account-orders", dashboard), count: counts.orders },
      { key: "fittings", label: "Fittings", el: $(".account-consultations", dashboard), count: counts.fittings },
      { key: "profile", label: "Profile & measurements", el: $(".account-profile", dashboard) }
    ].filter(function (def) { return def.el; });
    if (!defs.length) return;
    var nav = document.createElement("nav");
    nav.className = "account-tabs";
    nav.setAttribute("aria-label", "Your account");
    nav.setAttribute("role", "tablist");
    nav.innerHTML = defs.map(function (def) {
      return '<button type="button" role="tab" class="account-tab" data-account-tab="' + def.key + '">' + escapeHtml(def.label) + (typeof def.count === "number" ? ' <span class="account-tab-count">' + def.count + '</span>' : "") + '</button>';
    }).join("");
    shortcuts.parentNode.insertBefore(nav, shortcuts.nextSibling);
    function show(key) {
      if (!defs.some(function (def) { return def.key === key; })) key = defs[0].key;
      defs.forEach(function (def) { def.el.hidden = def.key !== key; });
      $$(".account-tab", nav).forEach(function (button) {
        var on = button.dataset.accountTab === key;
        button.classList.toggle("active", on);
        button.setAttribute("aria-selected", String(on));
      });
      try { history.replaceState(null, "", location.pathname + location.search + "#" + (key === "bag" ? "cart-section" : key)); } catch (error) {}
    }
    nav.addEventListener("click", function (event) {
      var button = event.target.closest("[data-account-tab]");
      if (button) show(button.dataset.accountTab);
    });
    $$('a[href="#cart-section"]', dashboard).forEach(function (link) {
      link.addEventListener("click", function (event) { event.preventDefault(); show("bag"); });
    });
    var hash = location.hash.replace("#", "");
    var start = hash === "cart-section" ? "bag" : /^(saved|orders|fittings|profile)$/.test(hash) ? hash : (new URLSearchParams(location.search).get("payment") === "returned" ? "orders" : "saved");
    show(start);
    setupOrderBrowser(dashboard);
  }
  function setupOrderBrowser(dashboard) {
    var list = $(".account-order-list", dashboard);
    var cards = list ? $$(":scope > .account-order-card", list) : [];
    if (!list || !cards.length) return;
    var section = list.parentNode;
    var state = { mode: "swipe", filter: "all" };
    var groups = [["all", "All orders"], ["awaiting", "Awaiting payment"], ["processing", "Being prepared"], ["shipped", "Shipped"], ["delivered", "Delivered"], ["cancelled", "Cancelled or refunded"]];
    var bar = document.createElement("div");
    bar.className = "orders-filter";
    bar.innerHTML = '<label>Show <select aria-label="Filter orders">' + groups.map(function (group) { return '<option value="' + group[0] + '">' + group[1] + '</option>'; }).join("") + '</select></label><button type="button" class="admin-btn orders-back" hidden>← Back to swipe view</button><span class="orders-hint" aria-hidden="true">Swipe to see more →</span>';
    list.parentNode.insertBefore(bar, list);
    var tile = document.createElement("button");
    tile.type = "button";
    tile.className = "orders-more-tile";
    list.appendChild(tile);
    var empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "No orders match this filter.";
    empty.hidden = true;
    list.parentNode.insertBefore(empty, list.nextSibling);
    function render() {
      var matching = cards.filter(function (card) { return state.filter === "all" || card.dataset.orderGroup === state.filter; });
      var limit = state.mode === "swipe" ? 5 : matching.length;
      cards.forEach(function (card) { card.hidden = matching.indexOf(card) === -1 || matching.indexOf(card) >= limit; });
      list.classList.toggle("orders-swipe", state.mode === "swipe");
      list.classList.toggle("orders-grid", state.mode === "grid");
      var rest = matching.length - 5;
      tile.hidden = !(state.mode === "swipe" && rest > 0);
      tile.innerHTML = 'See the rest of the orders<br><small>' + rest + ' more</small>';
      $(".orders-back", bar).hidden = state.mode !== "grid";
      $(".orders-hint", bar).hidden = state.mode !== "swipe" || matching.length < 2;
      empty.hidden = matching.length > 0;
      list.scrollLeft = 0;
    }
    $("select", bar).addEventListener("change", function (event) { state.filter = event.target.value; render(); });
    tile.addEventListener("click", function () { state.mode = "grid"; render(); });
    $(".orders-back", bar).addEventListener("click", function () { state.mode = "swipe"; render(); section.scrollIntoView({ block: "start" }); });
    render();
  }
  function orderHelpMarkup(order, requests, requestsOn) {
    var mine = requests.filter(function (request) { return request.order_id === order.id; });
    var buttons = '<div class="order-help-actions"><button class="admin-btn" type="button" data-receipt="' + escapeHtml(order.id) + '">View or print receipt</button>';
    var wa = whatsappLink("Hello Bukola Crystal, I need help with order " + String(order.id).slice(0, 8).toUpperCase() + ".");
    if (wa) buttons += '<a class="admin-btn" href="' + escapeHtml(wa) + '" target="_blank" rel="noopener noreferrer">Chat on WhatsApp</a>';
    buttons += '</div>';
    var list = mine.map(function (request) {
      return '<p class="order-request-status"><b>' + escapeHtml(requestKindLabels[request.kind] || "Request") + ' request · ' + escapeHtml(requestStatusLabels[request.status] || request.status) + '</b><br><small>' + escapeHtml(formatDate(request.created_at)) + ' — ' + escapeHtml(request.message) + '</small></p>';
    }).join("");
    var openOne = mine.some(function (request) { return request.status === "open" || request.status === "in_progress"; });
    var form = "";
    if (requestsOn && order.payment_status === "paid" && order.status !== "cancelled" && !openOne) {
      form = '<details class="cancellation-request order-change-request"><summary>Request a return or change</summary><p>Returns are accepted within 24 hours of delivery only, for unused items in original condition. Tell us what you need and we will reply.</p><form data-order-change="' + escapeHtml(order.id) + '"><label>What is this about?<select name="kind"><option value="return">Return an item</option><option value="change">Change my order</option><option value="other">Something else</option></select></label><label>Tell us more<textarea name="message" rows="3" maxlength="800" required></textarea></label><button class="button" type="submit">Send request <span>↗</span></button><p class="form-message" aria-live="polite"></p></form></details>';
    }
    return list + buttons + form;
  }
  function setupOrderHelp(root, orders, customerName) {
    $$("[data-receipt]", root).forEach(function (button) {
      button.addEventListener("click", function () {
        var order = orders.find(function (entry) { return entry.id === button.dataset.receipt; });
        if (order) printReceipt(order, customerName);
      });
    });
    $$("[data-order-change]", root).forEach(function (form) {
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        var data = new FormData(form);
        var message = $(".form-message", form);
        var button = $('button[type="submit"]', form);
        button.disabled = true;
        message.textContent = "Sending your request…";
        supabaseClient.rpc("request_order_change", {
          p_order_id: form.dataset.orderChange,
          p_kind: String(data.get("kind") || ""),
          p_message: String(data.get("message") || "").trim()
        }).then(function (result) {
          if (result.error) throw result.error;
          renderSupabaseAccount(root);
        }).catch(function (error) {
          message.textContent = "We couldn’t send your request: " + error.message;
          button.disabled = false;
        });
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
      supabaseClient.from("orders").select("id, status, payment_status, payment_provider, payment_currency, payment_amount, paid_at, refunded_at, cancellation_status, cancellation_requested_at, cancellation_reason, cancellation_refund_eligible, courier, tracking_number, tracking_url, customer_name, phone, shipping_address, subtotal, created_at, order_items(product_name, product_kind, fulfillment_status, image, quantity, unit_price, line_total, size), order_status_history(status, created_at)").order("created_at", { ascending: false }),
      supabaseClient.from("consultation_requests").select("id, request_type, consultation_mode, preferred_date, preferred_time, payment_status, payment_provider, payment_currency, payment_amount, paid_at, refunded_at, cancellation_status, cancellation_requested_at, cancellation_reason, cancellation_refund_eligible, status, created_at").order("created_at", { ascending: false }),
      supabaseClient.from("order_requests").select("id, order_id, kind, message, status, created_at").order("created_at", { ascending: false })
    ]).then(function (results) {
      if (results[1].error) throw results[1].error;
      if (results[2].error) throw results[2].error;
      var orders = results[1].data || [];
      var consultations = results[2].data || [];
      var requestsOn = !results[3].error;
      var myRequests = requestsOn ? (results[3].data || []) : [];
      var profile = supabaseProfile || {};
      var customerName = profile.full_name || (supabaseUser.user_metadata && supabaseUser.user_metadata.full_name) || supabaseUser.email || "there";
      var saved = savedInspirationItems(supabaseSavedIds);
      var savedCount = saved.products.length + saved.wornLooks.length;
      var orderMarkup = orders.length ? '<div class="account-order-list">' + orders.map(function (order) {
        var items = order.order_items || [];
        var timeline = (order.order_status_history || []).map(function (entry) {
          return '<li><span>' + escapeHtml(customerStatusLabel(entry.status)) + '</span><time>' + escapeHtml(formatDate(entry.created_at)) + '</time></li>';
        }).join("");
        var trackingMarkup = order.tracking_number
          ? '<p class="account-order-tracking">Courier: ' + escapeHtml(order.courier || "—") + ' · Tracking: ' + escapeHtml(order.tracking_number) + (order.tracking_url ? ' · <a href="' + escapeHtml(order.tracking_url) + '" target="_blank" rel="noopener noreferrer">Track delivery ↗</a>' : "") + "</p>"
          : "";
        var paymentMarkup = order.payment_status === "paid"
          ? '<p class="account-order-payment">Paid with ' + (order.payment_provider === "paystack" ? "Paystack" : order.payment_provider === "wise" ? "Wise" : "Flutterwave") + ' · ' + escapeHtml(formatPaymentAmount(order.payment_amount, order.payment_currency)) + '</p>'
          : order.payment_status === "refunded"
            ? '<p class="account-order-payment">Refund recorded · ' + escapeHtml(formatPaymentAmount(order.payment_amount, order.payment_currency)) + '</p>'
            : '<p class="account-order-payment">Payment pending</p>';
        return '<article class="account-order-card" data-order-group="' + (order.status === "cancelled" || order.payment_status === "refunded" ? "cancelled" : order.payment_status !== "paid" ? "awaiting" : order.status === "shipped" ? "shipped" : order.status === "delivered" ? "delivered" : "processing") + '"><div class="account-order-heading"><div><p class="eyebrow">ORDER ' + escapeHtml(order.id.slice(0, 8).toUpperCase()) + '</p><h3>' + escapeHtml(customerStatusLabel(order.status)) + '</h3></div><time>' + escapeHtml(formatDate(order.created_at)) + '</time></div>' + orderProgressMarkup(order) + '<ul class="account-order-items">' + items.map(function (item) {
          var image = item.image ? '<img class="order-item-image" src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.product_name) + '" loading="lazy">' : '<span class="order-item-image order-item-image-empty" aria-hidden="true"></span>';
          return '<li><span class="order-item-product">' + image + '<span>' + escapeHtml(item.product_name) + ' × ' + Number(item.quantity) + (item.size ? '<small class="order-item-fulfillment">Size: ' + escapeHtml(item.size) + '</small>' : '') + '<small class="order-item-fulfillment">' + (item.fulfillment_status === "ready_to_ship" ? "Ready to ship" : "Made to order") + '</small></span></span><b>' + formatPrice(item.line_total) + '</b></li>';
        }).join("") + '</ul><div class="account-order-total"><span>Total</span><b>' + formatPrice(order.subtotal) + '</b></div>' + paymentMarkup + trackingMarkup + cancellationDetailsMarkup("order", order) + orderHelpMarkup(order, myRequests, requestsOn) + '<details class="order-status-history"><summary>Status updates</summary><ol>' + timeline + '</ol></details></article>';
      }).join("") + '</div>' : '<p class="empty-state">Your order history will appear here after you place an order.</p>';
      var consultationMarkup = consultations.length ? consultations.map(function (consultation) {
        var method = consultation.consultation_mode === "video_call" ? "Video consultation" : "In-person consultation";
        var dateText = consultation.preferred_date ? " · " + escapeHtml(consultation.preferred_date) + (consultation.preferred_time ? " · " + escapeHtml(consultation.preferred_time) : "") : "";
        return '<article class="account-order-card"><div class="account-order-heading"><h3>' + escapeHtml(consultation.request_type === "fitting" ? "Fitting" : "Custom design") + ' · ' + escapeHtml(consultation.status.replace(/_/g, " ")) + '</h3><time>' + escapeHtml(formatDate(consultation.created_at)) + '</time></div><p>' + method + dateText + '</p><p>Consultation payment: ' + (consultation.payment_status === "paid" ? (consultation.payment_provider === "paystack" ? "Paystack · " : consultation.payment_provider === "wise" ? "Wise · " : "Flutterwave · ") + escapeHtml(formatPaymentAmount(consultation.payment_amount, consultation.payment_currency)) : consultation.payment_status === "refunded" ? "Refund recorded" : "Pending") + '</p>' + cancellationDetailsMarkup("consultation", consultation) + '</article>';
      }).join("") : '<p class="empty-state">Your consultation requests will appear here after payment.</p>';
      var paymentNotice = new URLSearchParams(location.search).get("payment") === "returned" && paymentReturn().cancelled
        ? '<p class="account-error" role="alert">Your payment was not completed.</p>'
        : new URLSearchParams(location.search).get("payment") === "returned"
        ? '<p class="checkout-note" role="status">Checkout returned to the site. Payment is being verified; your order or consultation will update after confirmation. <button class="text-link" id="refresh-payment-status" type="button">Refresh status</button></p>'
        : "";
      root.innerHTML = '<section class="account-dashboard"><div class="account-heading"><div><p class="eyebrow">YOUR ONLINE ATELIER ACCOUNT</p><h1>Welcome, <em>' + escapeHtml(customerName.split(" ")[0]) + '.</em></h1><p>Your bag, saved inspiration and order updates sync with your account.</p></div><button class="admin-btn" id="supabase-signout" type="button">Sign out</button></div><div class="account-shortcuts"><a class="button" href="book.html">Book a fitting <span>↗</span></a><a class="text-link" href="design.html">Start a custom design <span>↗</span></a><a class="text-link" href="#cart-section">View your bag · <span class="account-cart-count">' + cartItemCount(supabaseCartRows) + '</span></a></div>' + customerProfileMarkup(profile, supabaseUser.email) + paymentNotice + (supabaseAccountError ? '<p class="account-error" role="alert">' + escapeHtml(supabaseAccountError) + '</p>' : '') + '<section class="account-cart" id="cart-section"><div class="section-heading"><div><p class="eyebrow">YOUR BAG</p><h2>Items to order</h2></div><span class="collection-count"><span class="account-cart-count">' + cartItemCount(supabaseCartRows) + '</span> items</span></div>' + cartRowsMarkup(supabaseCartRows) + (supabaseCartRows.length ? '<form class="checkout-form" id="checkout-form"><h3>Delivery details</h3><div class="form-pair"><label>Name<input name="name" autocomplete="name" value="' + escapeHtml(profile.full_name || customerName) + '" required></label><label>Phone<input name="phone" type="tel" autocomplete="tel" value="' + escapeHtml(profile.phone || "") + '" required></label></div><label>Delivery address<textarea name="address" rows="3" autocomplete="street-address" required>' + escapeHtml([profile.street_address, profile.city, profile.region, profile.postal_code, profile.country].filter(Boolean).join(", ")) + '</textarea></label>' + paymentMethodsMarkup() + '<p class="checkout-note">Choose Flutterwave or Paystack for secure payment. Paystack is available in NGN only. Prices use current exchange rates and checkout charges in ' + escapeHtml(selectedCurrency) + '.</p><button class="button" type="submit">Pay and place order <span>↗</span></button><p class="form-message" aria-live="polite"></p></form>' : '') + '</section><section class="account-orders"><div class="section-heading"><div><p class="eyebrow">YOUR PURCHASES</p><h2>Order history</h2></div><span class="collection-count">' + orders.length + (orders.length === 1 ? " order" : " orders") + '</span></div>' + orderMarkup + '</section><section class="account-consultations"><div class="section-heading"><div><p class="eyebrow">YOUR APPOINTMENTS</p><h2>Consultations</h2></div><span class="collection-count">' + consultations.length + (consultations.length === 1 ? " request" : " requests") + '</span></div>' + consultationMarkup + '</section><section class="account-saved"><div class="section-heading"><div><p class="eyebrow">YOUR LITTLE COLLECTION</p><h2>Liked inspiration</h2></div><span class="collection-count">' + savedCount + (savedCount === 1 ? " saved piece" : " saved pieces") + '</span></div>' + (savedCount ? '<div class="work-grid">' + savedInspirationCards(saved, "SAVED FOR YOU") + '</div>' : '<p class="empty-state">Tap the heart on a look, design, or accessory to keep it here.</p>') + '</section></section>';
      var checkoutAddress = $('textarea[name="address"]', root);
      if (checkoutAddress) checkoutAddress.outerHTML = checkoutAddressMarkup(profile);
      var refreshPaymentStatus = $("#refresh-payment-status", root);
      if (refreshPaymentStatus) refreshPaymentStatus.addEventListener("click", function () { renderSupabaseAccount(root); });
      setupCustomerProfile(root);
      setupAccountTabs(root, { saved: savedCount, bag: cartItemCount(supabaseCartRows), orders: orders.length, fittings: consultations.length });
      setupCancellationRequests(root);
      setupOrderHelp(root, orders, customerName);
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
      if (supabaseCartRows.some(function (row) { return needsSize(row.product_id); })) {
        message.innerHTML = 'Choose a size for every outfit first: <a href="account.html#cart-section">set sizes in checkout</a>.';
        return;
      }
      var checkoutWindow = window.open("about:blank", "_blank");
      submit.disabled = true;
      message.textContent = "Preparing your secure checkout…";
      var data = new FormData(form);
      var provider = "paystack";
      var orderPromise = pendingOrderId
        ? Promise.resolve({ data: pendingOrderId })
        : supabaseClient.rpc("create_order", {
          p_items: supabaseCartRows.map(function (row) { return { product_id: row.product_id, quantity: Number(row.quantity) }; }),
          p_customer_name: String(data.get("name") || "").trim(),
          p_phone: String(data.get("phone") || "").trim(),
          p_shipping_address: withSizes(formatDeliveryAddress(data), supabaseCartRows.map(function (row) { return row.product_id; }))
        });
      orderPromise.then(function (result) {
        if (result.error) throw result.error;
        pendingOrderId = result.data;
        return supabaseClient.functions.invoke("create-payment", {
          body: Object.assign({ kind: "order", order_id: pendingOrderId, currency: selectedCurrency }, paymentChoice(provider))
        });
      }).then(function (result) {
        if (result.error) throw result.error;
        if (!result.data || !result.data.checkout_url) throw new Error("The payment provider did not return a checkout link.");
        rememberPayment("order", result.data);
        if (checkoutWindow) {
          checkoutWindow.opener = null;
          checkoutWindow.location.href = result.data.checkout_url;
          message.textContent = "Complete payment of " + formatPaymentAmount(result.data.amount, result.data.currency) + " with " + (provider === "paystack" ? "Paystack" : provider === "card" ? "your card" : "Flutterwave") + " in the new window.";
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
  function orderableRows() {
    return currentCartRows().filter(function (row) {
      var item = productById(row.product_id);
      return item && hasProductPrice(item);
    });
  }
  function needsSize(id) {
    return works.some(function (item) { return item.id === id; }) && !sizeFor(id);
  }
  function lineSizeMarkup(item) {
    if (!needsSize(item.id)) return sizeMarkup(item.id);
    var sizes = productSizes(item);
    if (!sizes.length) sizes = ["XS", "S", "M", "L", "XL"];
    return '<span class="line-size"><select data-line-size="' + escapeHtml(item.id) + '" aria-label="Size for ' + escapeHtml(item.name) + '"><option value="">Choose size</option>' + sizes.map(function (size) { return "<option>" + escapeHtml(size) + "</option>"; }).join("") + '</select><button type="button" data-line-custom="' + escapeHtml(item.id) + '">Customize size</button></span>';
  }
  function guestCheckoutMarkup() {
    var rows = orderableRows();
    var countries = window.CRYSTAL_COUNTRIES || {};
    var summary = rows.map(function (row) {
      var item = productById(row.product_id);
      if (!item) return "";
      var id = escapeHtml(row.product_id);
      return '<li><span class="summary-image">' + (item.image ? '<img src="' + escapeHtml(item.image) + '" alt="">' : "") + '<b>' + Number(row.quantity) + '</b></span><span class="summary-name">' + escapeHtml(item.name) + lineSizeMarkup(item) + '<span class="summary-controls"><button type="button" data-cart-change="-1" data-cart-product="' + id + '" aria-label="Fewer">−</button><button type="button" data-cart-change="1" data-cart-product="' + id + '" aria-label="More">+</button><button type="button" data-cart-remove="' + id + '">Remove</button></span></span><span class="summary-price">' + formatPrice(effectiveProductPrice(item) * Number(row.quantity)) + '</span></li>';
    }).join("");
    if (!rows.length) return '<section class="checkout-empty"><h1>Your bag is empty.</h1><a class="button" href="women.html">Explore the collection <span>↗</span></a></section>';
    function input(name, label, auto, required, type) {
      return '<input name="' + name + '" type="' + (type || "text") + '" placeholder="' + label + '" aria-label="' + label + '" autocomplete="' + auto + '"' + (required ? " required" : "") + '>';
    }
    var countryOptions = Object.keys(countries).map(function (name) { return '<option' + (name === "Nigeria" ? " selected" : "") + ">" + escapeHtml(name) + "</option>"; }).join("");
    var total = formatPrice(cartSubtotal(rows));
    var gpay = '<button class="gpay-button gpay-soon" type="button" disabled aria-disabled="true">Google Pay · Coming soon</button>';
    var express = supabaseUser ? gpay : gpay + '<a class="checkout-signin" href="account.html#sign-in">Check out with shop</a>';
    return '<section class="checkout" id="cart-section"><form class="checkout-form"><a class="text-link checkout-continue" href="women.html">← Continue shopping</a><p class="checkout-express">Express checkout</p><div class="express-row">' + express + '</div><p class="checkout-or"><span>OR</span></p><h2>Contact</h2>' + input("email", "Email", "email", true, "email") + input("phone", "Phone number", "tel", true, "tel").replace("<input ", '<input pattern="[0-9+\\(\\) .\\-]{7,20}" title="Enter a phone number with at least 7 digits" ') + '<h2>Delivery</h2><div class="checkout-pair">' + input("first_name", "First name", "given-name", true) + input("last_name", "Last name", "family-name", true) + '</div><select name="country" aria-label="Country" autocomplete="country-name" required>' + (countryOptions || "<option>Nigeria</option>") + '</select>' + input("street_address", "Address", "street-address", true) + input("landmark", "Apartment, suite or landmark (optional)", "address-line2") + '<div class="checkout-trio">' + input("city", "City", "address-level2", true) + '<span class="state-field"></span>' + input("postal_code", "Postal code (optional)", "postal-code") + '</div><h2>Shipping method</h2><p class="shipping-option"><span>' + notice("shippingNotice") + '</span><b>' + notice("shippingLabel") + '</b></p>' + paymentMethodsMarkup() + '<label class="save-choice billing-choice"><input type="checkbox" name="same_billing" checked> Use shipping address as billing address</label><textarea name="billing_address" rows="3" maxlength="400" placeholder="Billing address" aria-label="Billing address" autocomplete="billing street-address" hidden></textarea><label class="save-choice"><input type="checkbox" name="save_details"> Save my address and measurements for next time</label><p class="saved-note" data-checkout-saved hidden></p><div data-auth-turnstile></div><div class="pay-row"><button class="checkout-pay" type="submit">Pay now</button>' + gpay + '</div><p class="secure-note">' + notice("paymentNote") + '</p><p class="form-message" aria-live="polite"></p></form><aside class="checkout-summary"><ul>' + summary + '</ul><div class="discount-row"><input type="text" id="discount-code" placeholder="Discount code" aria-label="Discount code" maxlength="40"><button type="button" id="discount-apply">Apply</button></div><small class="discount-note" aria-live="polite"></small><p><span>Subtotal · ' + cartItemCount(rows) + (cartItemCount(rows) === 1 ? ' item' : ' items') + '</span><span>' + total + '</span></p><p><span>Shipping &amp; duties</span><span>' + notice("shippingLabel") + '</span></p><p class="checkout-total"><span>Total</span><span>' + total + '</span></p>' + policyDropdown() + '</aside></section>';
  }
  // Google's own script draws the official Google Pay button and logo. The plain button stays if it can't load.
  var googlePayScript = null;
  function loadGooglePay() {
    if (window.google && window.google.payments) return Promise.resolve();
    if (!googlePayScript) googlePayScript = new Promise(function (resolve, reject) {
      var script = document.createElement("script");
      script.src = "https://pay.google.com/gp/p/js/pay.js";
      script.async = true;
      script.onload = resolve;
      script.onerror = function () { googlePayScript = null; reject(new Error("Google Pay did not load.")); };
      document.head.appendChild(script);
    });
    return googlePayScript;
  }
  function brandGooglePayButtons(form) {
    var plain = $$(".gpay-button", form);
    loadGooglePay().then(function () {
      var client = new window.google.payments.api.PaymentsClient({ environment: "TEST" });
      plain.forEach(function (button) {
        var holder = document.createElement("div");
        holder.className = "gpay-official";
        holder.appendChild(client.createButton({
          buttonColor: "black",
          buttonType: "pay",
          buttonSizeMode: "fill",
          onClick: function () { if (!button.disabled) form.requestSubmit(button); }
        }));
        button.after(holder);
        button.hidden = true;
      });
    }).catch(function () {});
  }
  function setupGuestCheckout(root) {
    var form = $(".checkout-form", root);
    if (!form) return;
    // Google Pay is "coming soon", so its button is left as a locked placeholder (no Google script is loaded).
    var saved = savedProfile().address;
    var draft = {};
    try { draft = JSON.parse(window.sessionStorage.getItem("crystal_checkout_draft")) || {}; } catch (error) { draft = {}; }
    try { window.localStorage.removeItem("crystal_checkout_draft"); } catch (error) {}
    if (!Object.keys(draft).length && saved) draft = saved;
    function showStates(value) {
      var states = (window.CRYSTAL_COUNTRIES || {})[form.elements.country.value] || [];
      $(".state-field", form).innerHTML = states.length
        ? '<select name="region" aria-label="State or region" autocomplete="address-level1" required><option value="">State / region</option>' + states.map(function (state) { return "<option>" + escapeHtml(state) + "</option>"; }).join("") + "</select>"
        : '<input name="region" placeholder="State / region (optional)" aria-label="State or region" autocomplete="address-level1">';
      if (value) form.elements.region.value = value;
    }
    if (supabaseUser && supabaseProfile && !draft.street_address && supabaseProfile.street_address) {
      ["street_address", "landmark", "city", "region", "postal_code", "country"].forEach(function (field) { if (supabaseProfile[field]) draft[field] = supabaseProfile[field]; });
    }
    function fill(name) { if (form.elements[name] && draft[name]) form.elements[name].value = draft[name]; }
    fill("country");
    showStates(draft.region);
    Object.keys(draft).forEach(function (name) { if (name !== "country" && name !== "region") fill(name); });
    if (supabaseUser) {
      var profile = supabaseProfile || {};
      var names = String(profile.full_name || "").split(" ");
      var known = { email: supabaseUser.email, phone: profile.phone, first_name: names[0], last_name: names.slice(1).join(" ") };
      Object.keys(known).forEach(function (field) { if (known[field] && !form.elements[field].value) form.elements[field].value = known[field]; });
    }
    form.elements.country.addEventListener("change", function () { showStates(); });
    $$("[data-line-size]", root).forEach(function (select) {
      select.addEventListener("change", function () {
        if (!select.value) return;
        setSize(select.dataset.lineSize, select.value);
        updateCartBadge();
        renderAccount();
      });
    });
    $$("[data-line-custom]", root).forEach(function (button) {
      button.addEventListener("click", function () { openItem(button.dataset.lineCustom, false); });
    });
    if (supabaseUser) {
      form.elements.email.value = supabaseUser.email || "";
      form.elements.email.readOnly = true;
    }
    var codeInput = $("#discount-code", root);
    var codeNote = $(".discount-note", root);
    function applyCode() {
      var code = codeInput.value.trim().toUpperCase();
      codeInput.value = code;
      write("crystal_discount_code", code);
      codeNote.textContent = code ? code + " added. It is checked and applied when you pay." : "";
    }
    codeInput.value = read("crystal_discount_code", "") || "";
    if (codeInput.value) applyCode();
    $("#discount-apply", root).addEventListener("click", applyCode);
    codeInput.addEventListener("keydown", function (event) { if (event.key === "Enter") { event.preventDefault(); applyCode(); } });
    var sameBilling = form.elements.same_billing;
    function showBilling() {
      form.elements.billing_address.hidden = sameBilling.checked;
      form.elements.billing_address.required = !sameBilling.checked;
    }
    sameBilling.checked = !form.elements.billing_address.value;
    showBilling();
    sameBilling.addEventListener("change", showBilling);
    var saveBox = form.elements.save_details;
    var savedNote = $("[data-checkout-saved]", form);
    saveBox.checked = !!saved;
    if (saved) {
      savedNote.textContent = savedProfile().measurements ? "✓ Your saved address is filled in, and your measurements are saved." : "✓ Your saved address is filled in.";
      savedNote.hidden = false;
    }
    function keepDetails() {
      var values = {};
      new FormData(form).forEach(function (value, name) { if (["paymentProvider", "cf-turnstile-response", "save_details", "same_billing"].indexOf(name) === -1) values[name] = value; });
      try { window.sessionStorage.setItem("crystal_checkout_draft", JSON.stringify(values)); } catch (error) {}
      if (!saveBox.checked) return;
      saveProfile("address", values);
      var custom = currentCartRows().map(function (row) { return sizeFor(row.product_id); }).filter(function (size) { return size.indexOf("Custom") === 0; })[0];
      if (custom) saveProfile("measurements", custom);
      savedNote.textContent = (savedProfile().measurements ? "✓ Address and measurements" : "✓ Address") + " saved on this device for next time.";
      savedNote.hidden = false;
    }
    form.addEventListener("input", keepDetails);
    form.addEventListener("change", keepDetails);
    saveBox.addEventListener("change", function () {
      if (saveBox.checked) return;
      saveProfile("address", "");
      saveProfile("measurements", "");
      savedNote.textContent = "Saved details removed from this device.";
      savedNote.hidden = false;
    });
    var captcha = setupAuthTurnstile(form);
    var orderId = null, orderKey = "";
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var message = $(".form-message", form);
      var buttons = $$('button[type="submit"]', form);
      var data = new FormData(form);
      var choice = paymentChoice();
      var discount = codeInput.value.trim().toUpperCase();
      var email = String(data.get("email") || "").trim();
      var name = (String(data.get("first_name") || "") + " " + String(data.get("last_name") || "")).trim();
      var unsized = $("[data-line-size]", root);
      if (unsized) {
        message.textContent = "Choose a size for every outfit before paying.";
        unsized.focus();
        return;
      }
      var items = orderableRows().map(function (row) { return { product_id: row.product_id, quantity: Number(row.quantity), size: sizeFor(row.product_id) }; });
      var order = { p_items: items, p_customer_name: name, p_phone: String(data.get("phone") || "").trim(), p_shipping_address: withSizes(formatDeliveryAddress(data), items.map(function (row) { return row.product_id; })) };
      var billing = String(data.get("billing_address") || "").trim();
      if (!sameBilling.checked && billing) order.p_shipping_address += "\nBilling address: " + billing;
      var key = JSON.stringify(order);
      var checkoutWindow = window.open("about:blank", "_blank");
      var client;
      buttons.forEach(function (button) { button.disabled = true; });
      message.textContent = "Preparing your secure checkout…";
      paymentClient(captcha).then(function (ready) {
        client = ready;
        if (orderId && key === orderKey) return { data: orderId };
        return client.rpc("create_order", order);
      }).then(function (result) {
        if (result.error) throw result.error;
        orderId = result.data;
        orderKey = key;
        return client.functions.invoke("create-payment", { body: Object.assign({ kind: "order", order_id: orderId, currency: selectedCurrency, email: email, discount_code: discount }, choice) });
      }).then(function (result) {
        openPaymentWindow(result, checkoutWindow, message, "order");
      }).catch(function (error) {
        if (checkoutWindow) checkoutWindow.close();
        return paymentErrorMessage(error).then(function (detail) {
          message.textContent = "We couldn’t start payment: " + detail + " You can also email " + (CFG.email || "the atelier") + " to order.";
        });
      }).then(function () {
        buttons.forEach(function (button) { button.disabled = false; });
      });
    });
  }
  function renderGuestAccount(root) {
    var hash = window.location.hash;
    var returned = new URLSearchParams(location.search).get("payment") === "returned";
    if (/^#(sign-in|supabase-(login|create)-form)$/.test(hash)) {
      if (!backendDone && backendReady) {
        root.innerHTML = '<div class="account-loading" role="status">Loading sign in…</div>';
        backendReady.then(renderAccount);
        return;
      }
      root.innerHTML = '<p class="checkout-back">' + (currentCartRows().length ? '<a class="text-link" href="account.html#cart-section">← Back to checkout</a>' : '<a class="text-link" href="account.html">← Back to My inspiration</a>') + '</p>' + supabaseAccountAuthMarkup();
      setupSupabaseAuthForms(root);
      return;
    }
    if (returned) {
      var back = paymentReturn();
      var pending = read("crystal_pending_payment", null) || {};
      var matches = !!back.ref && pending.ref === back.ref;
      if (back.cancelled) {
        root.innerHTML = '<section class="checkout-empty"><h1>Payment not completed.</h1><p>Your payment was cancelled or did not go through. Your bag is still saved.</p><a class="button" href="account.html#cart-section">Back to checkout <span>↗</span></a></section>';
        return;
      }
      if (matches && pending.kind === "consultation") {
        root.innerHTML = '<section class="checkout-empty"><h1>Thank you.</h1><p>Your consultation payment is being verified and the atelier will be in touch.</p><a class="button" href="index.html">Back to home <span>↗</span></a></section>';
        return;
      }
      if (matches && pending.kind === "order") {
        write(keys.cart, []);
        write("crystal_discount_code", "");
        updateCartBadge();
      }
      var bagLeft = currentCartRows().length;
      root.innerHTML = '<section class="checkout-empty"><h1>Thank you.</h1><p>Your payment is being verified and the atelier will be in touch.</p>' + (bagLeft ? '<button class="button" type="button" id="clear-bag">Empty my bag</button>' : '<a class="button" href="women.html">Continue shopping <span>↗</span></a>') + '</section>';
      var clearBag = $("#clear-bag", root);
      if (clearBag) clearBag.addEventListener("click", function () {
        write(keys.cart, []);
        updateCartBadge();
        history.replaceState(null, "", location.pathname);
        renderAccount();
      });
      return;
    }
    if (hash === "#cart-section") {
      root.innerHTML = guestCheckoutMarkup();
      setupGuestCheckout(root);
      return;
    }
    var saved = savedInspirationItems(currentInspiration());
    var cards = savedInspirationCards(saved, "SAVED");
    // Signed-out visitors and people without an account see a sign in / sign up button here.
    var authPrompt = '<div class="account-signin-prompt"><p>Sign in or create an account to keep your inspiration, bag and orders on every device.</p><a class="button" href="account.html#sign-in">Sign in / Sign up <span>↗</span></a></div>';
    root.innerHTML = '<section class="account-dashboard"><div class="account-heading"><div><p class="eyebrow">SAVED ON THIS DEVICE</p><h1>My <em>inspiration.</em></h1></div></div>' + authPrompt + (cards ? '<div class="work-grid work-grid-wide">' + cards + '</div>' : '<p>Tap the heart on any piece to keep it here.</p>') + '</section>';
    videoize(root);
    renderCollectionEvents();
  }
  function renderAccount() {
    if (!renderAccount.watchingHash) {
      renderAccount.watchingHash = true;
      window.addEventListener("hashchange", function () { if ($("#account-root")) renderAccount(); });
    }
    var root = $("#account-root");
    if (!root) return;
    if (passwordRecoveryActive && supabaseClient) {
      renderPasswordRecovery(root);
      return;
    }
    if (supabaseUser && supabaseClient && window.location.hash === "#sign-in" && currentCartRows().length) {
      history.replaceState(null, "", location.pathname + location.search + "#cart-section");
    }
    if (supabaseUser && supabaseClient && !(window.location.hash === "#cart-section" && !new URLSearchParams(location.search).get("payment"))) {
      renderSupabaseAccount(root);
      return;
    }
    renderGuestAccount(root);
  }

  function formatDate(value) {
    var date = new Date(value);
    return isNaN(date.getTime()) ? "—" : date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  }
  function adminAccessDenied(root, showSignIn, detail) {
    root.innerHTML = '<section class="admin-denied" role="alert"><p class="eyebrow">ACCESS DENIED</p><h1>You don’t have access to this page.</h1><p>' + escapeHtml(detail) + '</p><div class="admin-denied-actions"><a class="button" href="index.html">Back to home <span>↗</span></a>' + (showSignIn ? '<a class="text-link" href="account.html?return=admin.html#sign-in">Studio admin? Sign in</a>' : "") + '</div></section>';
  }
  // The studio dashboard is only built for a signed-in account that the database confirms is an admin.
  function admin() {
    var root = $("#admin-root");
    if (!root) return;
    root.innerHTML = '<section class="admin-denied"><p class="eyebrow">STUDIO</p><p role="status">Checking access…</p></section>';
    if (!supabaseClient || !supabaseUser || supabaseUser.is_anonymous === true) {
      adminAccessDenied(root, true, "This area is only for the studio admin. Please sign in with the admin account.");
      return;
    }
    Promise.resolve(supabaseClient.rpc("is_admin")).then(function (access) {
      if (access.error || access.data !== true) {
        adminAccessDenied(root, false, "This account is not authorised to view the studio dashboard.");
        return;
      }
      adminDashboard();
    }).catch(function () {
      adminAccessDenied(root, false, "We couldn’t verify admin access just now. Please refresh and try again.");
    });
  }
  function adminDashboard() {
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
    $(".admin-tabs", root).insertAdjacentHTML("beforeend", '<button class="admin-tab" data-tab="collections">Collections</button>');
    root.insertAdjacentHTML("beforeend", '<section class="admin-section" id="admin-collections" hidden></section>');
    $(".admin-tabs", root).insertAdjacentHTML("beforeend", '<button class="admin-tab" data-tab="legal">Legal</button>');
    root.insertAdjacentHTML("beforeend", '<section class="admin-section" id="admin-legal" hidden></section>');
    $(".admin-tabs", root).insertAdjacentHTML("beforeend", '<button class="admin-tab" data-tab="leadtimes">Delivery times</button>');
    root.insertAdjacentHTML("beforeend", '<section class="admin-section" id="admin-leadtimes" hidden></section>');
    $(".admin-tabs", root).insertAdjacentHTML("beforeend", '<button class="admin-tab" data-tab="orders">Orders</button>');
    if (supabaseIsConfigured()) $(".admin-tabs", root).insertAdjacentHTML("beforeend", '<button class="admin-tab" data-tab="requests">Requests</button>');
    root.insertAdjacentHTML("beforeend", '<section class="admin-section" id="admin-orders" hidden></section>');
    $("#admin-orders", root).dataset.part = "orders";
    startAdminWatch();
    setAdminAccess(false);
    if (supabaseIsConfigured()) renderAdminOrders();
    refreshAdmin();
    renderCaptionEditor();
    renderStoryEditor();
    renderHomeEditor();
    renderCatalogEditor();
    renderLegalEditor();
    renderCollectionsEditor();
    renderLeadTimesEditor();
    $$(".admin-tab", root).forEach(function (tab) {
      tab.addEventListener("click", function () {
        var target = onlineTabTarget(tab.dataset.tab);
        if (!githubToken && target.section !== "orders") return;
        $$(".admin-tab", root).forEach(function (button) { button.classList.toggle("active", button === tab); });
        if (target.part && $("#admin-orders", root)) $("#admin-orders", root).dataset.part = target.part;
        $$(".admin-section", root).forEach(function (section) {
          var visible = section.id === "admin-" + target.section;
          section.hidden = !visible;
          section.style.display = visible ? "" : "none";
        });
        if (target.section === "orders") renderAdminOrders();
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
    host.innerHTML = '<div class="admin-panel"><p class="eyebrow">KEEP THE COLLECTION CURRENT</p><h2>Add or edit products</h2><p class="catalog-help">Changes publish to the shared storefront through GitHub Pages. Use image paths in the site assets folder or HTTPS image URLs; uploaded images are added to the repository.</p><form id="product-form" class="product-form"><input type="hidden" name="id"><div class="product-editor-grid"><label>Product type<select name="kind"><option value="design">Custom design</option><option value="accessory">Accessory</option></select></label><label>Name<input name="name" required></label><label>Category<input name="category" required placeholder="Evening, Bags, Hair…"></label><label>Main image path<input name="image" placeholder="assets/my-design.jpg"></label><label class="product-extra-images">More picture paths<input name="images" placeholder="assets/detail-1.jpg, assets/detail-2.jpg"></label><label data-product-field="design">Made for<textarea name="recipient" rows="2"></textarea></label><label data-product-field="accessory">Accessory artwork<select name="type"><option value="clutch">Clutch</option><option value="headwrap">Headwrap</option><option value="tote">Tote</option><option value="necklace">Necklace</option><option value="scrunchie">Scrunchie</option></select></label><label data-product-field="accessory">Price in ₦<input name="price" type="number" min="0" step="1"></label><label>Tagline<input name="tagline"></label><label class="product-description">Description<textarea name="description" rows="3"></textarea></label></div><div class="product-form-actions"><button class="button" type="submit">Save product to draft <span>↗</span></button><button class="admin-btn" id="product-cancel-edit" type="button" hidden>Cancel edit</button><span class="product-save-message" aria-live="polite"></span></div></form></div><div class="admin-panel"><h2>Current products · ' + products.length + '</h2>' + (products.length ? '<div class="admin-table-wrap"><table class="admin-table product-admin-table"><thead><tr><th>Name</th><th>Type</th><th>Category</th><th>Fulfilment</th><th>Actions</th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<p class="empty-state">No products in the catalog yet.</p>') + '</div>';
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
    if (activeKind === "design") {
      var categoryInput = form.elements.category;
      var picker = document.createElement("select");
      picker.name = "category";
      picker.required = true;
      var choices = collectionThemes.map(function (theme) { return [theme.category, theme.name]; });
      works.forEach(function (item) {
        if (item.category && !choices.some(function (choice) { return choice[0] === item.category; })) choices.push([item.category, item.category]);
      });
      picker.innerHTML = choices.map(function (choice) { return '<option value="' + escapeHtml(choice[0]) + '">' + escapeHtml(choice[1]) + "</option>"; }).join("");
      categoryInput.parentNode.firstChild.textContent = "Collection";
      categoryInput.replaceWith(picker);
    }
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
    var bestField = document.createElement("label");
    bestField.className = "product-new-field";
    var bestInput = document.createElement("input");
    bestInput.type = "checkbox";
    bestInput.name = "bestSeller";
    bestField.appendChild(bestInput);
    bestField.appendChild(document.createTextNode(" Show in Best sellers on the home page"));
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
    editorGrid.appendChild(editorSection("Pricing and availability", [priceCurrencyField, editorFields.price, salePriceField, sizesField, quantityField, fulfillmentField, isNewField, bestField], "product-editor-pricing"));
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
        isNew: data.get("isNew") === "on",
        bestSeller: data.get("bestSeller") === "on"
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
      message.textContent = "Saving to draft…";
      publishSiteContent({ products: { works: nextWorks, accessories: nextAccessories } }).then(function () {
        return "";
      }).then(function (syncError) {
        record(index === -1 ? "product_added" : "product_updated", item.name);
        renderCatalogEditor(activeKind);
        renderCaptionEditor();
        setGitHubStatus("Product saved to draft. Add, edit or delete more, then press Publish all changes.");
      }).catch(function (error) {
        message.textContent = "We couldn’t save this product: " + error.message;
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
        form.elements.bestSeller.checked = item.bestSeller === true;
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
        if (!window.confirm("Remove this product from your draft? It leaves the live site when you publish.")) return;
        var parts = button.dataset.productDelete.split(":");
        var nextWorks = works.filter(function (item) { return !(parts[0] === "design" && item.id === parts[1]); });
        var nextAccessories = accessories.filter(function (item) { return !(parts[0] === "accessory" && item.id === parts[1]); });
        publishSiteContent({ products: { works: nextWorks, accessories: nextAccessories } }).then(function () {
          return "";
        }).then(function (syncError) {
          record("product_removed", itemName(parts[1]));
          renderCatalogEditor(activeKind);
          renderCaptionEditor();
          setGitHubStatus("Product removal saved to draft. Press Publish all changes when you are ready.");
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
  // What the orders table is showing, kept so the view survives a refresh or a status change.
  var adminOrderView = { query: "", status: "all", openId: "", limit: 25 };
  var adminWatch = { timer: null, signature: "", busy: false };
  function adminActivityNotice(text, onClick) {
    var note = $("#admin-activity-note");
    if (!text) { if (note) note.remove(); return; }
    if (!note) {
      note = document.createElement("button");
      note.id = "admin-activity-note";
      note.type = "button";
      note.className = "admin-activity-note";
      document.body.appendChild(note);
    }
    note.textContent = text;
    note.onclick = onClick;
  }
  function startAdminWatch() {
    if (adminWatch.timer || !supabaseIsConfigured()) return;
    function check() {
      var host = $("#admin-orders");
      if (adminWatch.busy || !host || host.hidden || host.style.display === "none" || document.hidden || !supabaseClient) return;
      adminWatch.busy = true;
      Promise.all([
        supabaseClient.from("orders").select("id, status, payment_status, cancellation_status, paid_at").order("created_at", { ascending: false }).limit(500),
        supabaseClient.from("consultation_requests").select("id, status, payment_status, cancellation_status").order("created_at", { ascending: false }).limit(500),
        supabaseClient.rpc("admin_list_customers")
      ]).then(function (r) {
        if (r[0].error || r[1].error || r[2].error) return;
        var signature = JSON.stringify([r[0].data, r[1].data, (r[2].data || []).map(function (c) { return c.user_id; })]);
        var changed = adminWatch.signature && signature !== adminWatch.signature;
        adminWatch.signature = signature;
        if (!changed) return;
        var active = document.activeElement;
        var typing = active && host.contains(active) && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName);
        if (typing) {
          adminActivityNotice("New activity — tap to refresh", function () { adminActivityNotice(""); renderAdminOrders(); });
        } else {
          adminActivityNotice("");
          renderAdminOrders();
          adminActivityNotice("Updated just now", function () { adminActivityNotice(""); });
          setTimeout(function () { adminActivityNotice(""); }, 4000);
        }
      }).catch(function () {}).then(function () { adminWatch.busy = false; });
    }
    adminWatch.timer = setInterval(check, 45000);
    setTimeout(check, 3000);
  }
  function csvCell(value) {
    var text = value === null || value === undefined ? "" : String(value);
    if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
  }
  function downloadCsv(filename, rows) {
    var csv = "\ufeff" + rows.map(function (row) { return row.map(csvCell).join(","); }).join("\r\n");
    var url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    var link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }
  function exportOrdersCsv(orders) {
    var rows = [["Order ID", "Date", "Customer", "Email", "Phone", "Order status", "Payment status", "Paid with", "Currency", "Amount paid", "Item", "Size", "Quantity", "Line total (NGN)", "Order total (NGN)", "Courier", "Tracking number", "Delivery address"]];
    orders.forEach(function (order) {
      var items = order.order_items && order.order_items.length ? order.order_items : [{}];
      items.forEach(function (item) {
        rows.push([order.id, order.created_at ? String(order.created_at).slice(0, 19).replace("T", " ") : "", order.customer_name, order.customer_email, order.phone, order.status, order.payment_status, order.payment_provider, order.payment_currency, order.payment_amount, item.product_name, item.size, item.quantity, item.line_total, order.subtotal, order.courier, order.tracking_number, order.shipping_address]);
      });
    });
    downloadCsv("bukola-orders-" + new Date().toISOString().slice(0, 10) + ".csv", rows);
  }
  function exportCustomersCsv(customers) {
    var rows = [["Name", "Email", "Phone", "Registered"]];
    customers.forEach(function (customer) { rows.push([customer.full_name, customer.email, customer.phone, customer.registered_at ? String(customer.registered_at).slice(0, 19).replace("T", " ") : ""]); });
    downloadCsv("bukola-customers-" + new Date().toISOString().slice(0, 10) + ".csv", rows);
  }
  function adminSummaryMarkup(orders) {
    var now = Date.now();
    var day = 86400000;
    var counted = orders.filter(function (order) { return order.payment_status === "paid" && order.status !== "cancelled"; });
    function revenueFor(list) {
      var totals = {};
      list.forEach(function (order) {
        var code = order.payment_currency || "NGN";
        totals[code] = (totals[code] || 0) + Number(order.payment_amount || 0);
      });
      var parts = Object.keys(totals).map(function (code) { return formatPaymentAmount(totals[code], code); });
      return parts.length ? parts.join(" + ") : "—";
    }
    function within(days) {
      return counted.filter(function (order) { return order.paid_at && now - new Date(order.paid_at).getTime() <= days * day; });
    }
    var periods = [["Today", within(1)], ["Last 7 days", within(7)], ["Last 30 days", within(30)], ["All time", counted]];
    var cards = periods.map(function (period) {
      return '<div class="summary-card"><span>' + period[0] + '</span><b>' + period[1].length + (period[1].length === 1 ? " paid order" : " paid orders") + '</b><small>' + escapeHtml(revenueFor(period[1])) + '</small></div>';
    }).join("");
    var waiting = orders.filter(function (order) { return order.payment_status !== "paid" && order.status !== "cancelled"; }).length;
    var toShip = orders.filter(function (order) { return order.payment_status === "paid" && order.status !== "shipped" && order.status !== "delivered" && order.status !== "cancelled"; }).length;
    cards += '<div class="summary-card"><span>Needs doing</span><b>' + toShip + ' to ship</b><small>' + waiting + ' awaiting payment</small></div>';
    var sold = {};
    counted.forEach(function (order) {
      (order.order_items || []).forEach(function (item) {
        var name = item.product_name || "Item";
        sold[name] = (sold[name] || 0) + Number(item.quantity || 0);
      });
    });
    var top = Object.keys(sold).sort(function (a, b) { return sold[b] - sold[a]; }).slice(0, 5);
    var topMarkup = top.length ? '<ol>' + top.map(function (name) { return '<li>' + escapeHtml(name) + ' <b>× ' + sold[name] + '</b></li>'; }).join("") + '</ol>' : '<p class="empty-state">No paid orders yet.</p>';
    var low = works.concat(accessories).filter(function (item) {
      var label = productStockLabel(item);
      return label && Number(item.quantity) <= 3;
    }).sort(function (a, b) { return Number(a.quantity) - Number(b.quantity); });
    var lowMarkup = low.length ? '<ul>' + low.map(function (item) { return '<li>' + escapeHtml(item.name) + ' <b class="' + (Number(item.quantity) === 0 ? "stock-out" : "stock-low") + '">' + (Number(item.quantity) === 0 ? "Out of stock" : item.quantity + " left") + '</b></li>'; }).join("") + '</ul>' : '<p class="empty-state">Nothing is running low.</p>';
    return '<section class="admin-summary"><div class="section-heading"><div><p class="eyebrow">SALES AND STOCK</p><h2>At a glance</h2></div><div class="admin-export-buttons"><button class="admin-btn" type="button" data-export="orders">Download orders (Excel)</button><button class="admin-btn" type="button" data-export="customers">Download customers (Excel)</button></div></div><div class="summary-cards">' + cards + '</div><div class="summary-lists"><div><h3>Best sellers</h3>' + topMarkup + '</div><div><h3>Running low</h3>' + lowMarkup + '</div></div><p class="catalog-help">Counts only paid orders that have not been cancelled. Stock comes from the quantity you set on each product.</p></section>';
  }
  var requestKindLabels = { "return": "Return", change: "Change", other: "Other" };
  var requestStatusLabels = { open: "Open", in_progress: "In progress", resolved: "Resolved", declined: "Declined" };
  function adminRequestsMarkup(requests, available, errorText) {
    var heading = '<div class="section-heading"><div><p class="eyebrow">CUSTOMER REQUESTS</p><h2>Returns and changes · ' + (available ? requests.length : 0) + '</h2></div></div>';
    if (!available) return heading + '<p class="account-error" role="alert">Return and change requests are not set up yet' + (errorText ? " (" + escapeHtml(errorText) + ")" : "") + '. Run order-requests.sql in Supabase to turn them on.</p>';
    if (!requests.length) return heading + '<p class="empty-state">No return or change requests yet.</p>';
    return heading + '<div class="admin-order-list">' + requests.map(function (request) {
      return '<article class="admin-order-card request-card" data-request-id="' + escapeHtml(request.id) + '"><div class="account-order-heading"><div><p class="eyebrow">' + escapeHtml((requestKindLabels[request.kind] || request.kind).toUpperCase()) + ' REQUEST · ORDER ' + escapeHtml(String(request.order_id).slice(0, 8).toUpperCase()) + '</p><h3>' + escapeHtml(request.customer_name || "Customer") + '</h3><small>' + escapeHtml(request.phone || "") + '</small></div><time>' + escapeHtml(formatDate(request.created_at)) + '</time></div><p class="request-message">' + escapeHtml(request.message) + '</p><div class="request-controls"><label>Status<select data-request-status>' + Object.keys(requestStatusLabels).map(function (key) { return '<option value="' + key + '"' + (request.status === key ? " selected" : "") + '>' + requestStatusLabels[key] + '</option>'; }).join("") + '</select></label><label>Note to keep (customer cannot see)<input type="text" maxlength="400" data-request-note value="' + escapeHtml(request.admin_note || "") + '"></label><button class="admin-btn" type="button" data-request-save>Save</button><span class="form-message" aria-live="polite"></span></div></article>';
    }).join("") + '</div>';
  }
  function printReceipt(order, customerName) {
    var win = window.open("", "_blank");
    if (!win) { window.alert("Please allow pop-ups for this site to open your receipt."); return; }
    var paid = order.payment_status === "paid" || order.payment_status === "refunded";
    var rows = (order.order_items || []).map(function (item) {
      return '<tr><td>' + escapeHtml(item.product_name) + (item.size ? '<br><small>Size: ' + escapeHtml(item.size) + '</small>' : "") + '</td><td class="num">' + Number(item.quantity) + '</td><td class="num">' + escapeHtml(formatPrice(item.line_total)) + '</td></tr>';
    }).join("");
    var brand = (CFG.brand && (CFG.brand.name || CFG.brand)) || "Bukola Crystal Atelier";
    if (typeof brand !== "string") brand = "Bukola Crystal Atelier";
    var html = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Receipt ' + escapeHtml(String(order.id).slice(0, 8).toUpperCase()) + '</title><style>body{font:14px/1.5 Arial,sans-serif;color:#191416;max-width:720px;margin:32px auto;padding:0 20px}h1{font:600 26px Georgia,serif;margin:0}small{color:#6d6666}.top{display:flex;justify-content:space-between;gap:20px;border-bottom:2px solid #701f36;padding-bottom:14px;margin-bottom:18px}table{width:100%;border-collapse:collapse;margin:16px 0}th,td{text-align:left;padding:9px 6px;border-bottom:1px solid #ddd;vertical-align:top}th.num,td.num{text-align:right}.total td{font-weight:700;border-top:2px solid #191416}.badge{display:inline-block;padding:3px 10px;border:1px solid #701f36;color:#701f36;border-radius:99px;font-size:12px}button{margin:20px 0;padding:10px 22px;background:#701f36;color:#fff;border:0;border-radius:99px;font-size:14px;cursor:pointer}@media print{button{display:none}body{margin:0}}</style></head><body><div class="top"><div><h1>' + escapeHtml(brand) + '</h1><small>Receipt</small></div><div style="text-align:right"><b>Order ' + escapeHtml(String(order.id).slice(0, 8).toUpperCase()) + '</b><br><small>' + escapeHtml(formatDate(order.created_at)) + '</small><br><span class="badge">' + (paid ? (order.payment_status === "refunded" ? "REFUNDED" : "PAID") : "PAYMENT PENDING") + '</span></div></div><p><b>Billed to</b><br>' + escapeHtml(order.customer_name || customerName || "") + (order.phone ? '<br>' + escapeHtml(order.phone) : "") + (order.shipping_address ? '<br>' + escapeHtml(order.shipping_address) : "") + '</p><table><thead><tr><th>Item</th><th class="num">Qty</th><th class="num">Price</th></tr></thead><tbody>' + rows + '<tr class="total"><td colspan="2">Total</td><td class="num">' + escapeHtml(formatPrice(order.subtotal)) + '</td></tr></tbody></table>' + (paid ? '<p><b>Payment</b><br>' + escapeHtml(formatPaymentAmount(order.payment_amount, order.payment_currency)) + ' via ' + escapeHtml(order.payment_provider === "paystack" ? "Paystack" : order.payment_provider || "") + (order.paid_at ? ' on ' + escapeHtml(formatDate(order.paid_at)) : "") + '</p>' : '<p>Payment has not been received yet.</p>') + '<p><small>Shipping, customs duties, VAT and import fees are paid by the client. Thank you for choosing ' + escapeHtml(brand) + '.</small></p><button onclick="window.print()">Print or save as PDF</button></body></html>';
    win.document.open();
    win.document.write(html);
    win.document.close();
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
        supabaseClient.from("orders").select("id, status, payment_status, payment_provider, payment_currency, payment_amount, paid_at, refunded_at, cancellation_status, cancellation_requested_at, cancellation_reason, cancellation_refund_eligible, courier, tracking_number, tracking_url, customer_name, customer_email, phone, shipping_address, subtotal, created_at, order_items(product_name, product_kind, fulfillment_status, image, quantity, line_total, size), order_status_history(status, created_at)").order("created_at", { ascending: false }),
        supabaseClient.from("consultation_requests").select("id, request_type, consultation_mode, customer_name, customer_email, phone, preferred_date, preferred_time, details, fee_ngn, payment_provider, payment_currency, payment_amount, payment_status, paid_at, refunded_at, cancellation_status, cancellation_requested_at, cancellation_reason, cancellation_refund_eligible, status, created_at").order("created_at", { ascending: false }),
        supabaseClient.from("site_settings").select("value").eq("key", "consultation_fee_ngn").single(),
        supabaseClient.rpc("admin_list_customers"),
        supabaseClient.from("site_settings").select("key, value, updated_at").in("key", ["exchange_rate_usd", "exchange_rate_eur", "exchange_rate_gbp"]),
        supabaseClient.rpc("admin_list_order_requests")
      ]);
    }).then(function (results) {
      if (results[0].error) throw results[0].error;
      if (results[1].error) throw results[1].error;
      if (results[2].error) throw results[2].error;
      if (results[4].error) throw results[4].error;
      var orders = results[0].data || [];
      var consultations = results[1].data || [];
      var customers = results[3].data || [];
      var orderRequests = results[5] && !results[5].error ? (results[5].data || []) : [];
      var requestsAvailable = !!(results[5] && !results[5].error);
      var openRequests = orderRequests.filter(function (request) { return request.status === "open"; }).length;
      var requestsTab = $('.admin-tab[data-tab="requests"]');
      if (requestsTab) requestsTab.textContent = openRequests ? "Requests (" + openRequests + ")" : "Requests";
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
          return '<li><span class="order-item-product">' + image + '<span>' + escapeHtml(item.product_name) + ' × ' + Number(item.quantity) + (item.size ? '<small class="order-item-fulfillment">Size: ' + escapeHtml(item.size) + '</small>' : '') + '<small class="order-item-fulfillment">' + (item.fulfillment_status === "ready_to_ship" ? "Ready to ship" : "Made to order") + '</small></span></span><b>' + formatPrice(item.line_total) + '</b></li>';
        }).join("");
        var history = (order.order_status_history || []).map(function (entry) {
          return '<li>' + escapeHtml(orderStatusLabel(entry.status)) + ' · ' + escapeHtml(formatDate(entry.created_at)) + '</li>';
        }).join("");
        var actionMarkup = "";
        var next = order.payment_status === "paid" && !["requested", "approved"].includes(order.cancellation_status) ? {
          payment_confirmed: ["received", "Order received"],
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
        return '<article class="admin-order-card" data-order-card="' + escapeHtml(order.id) + '" hidden><div class="admin-order-heading"><div><p class="eyebrow">ORDER ' + escapeHtml(order.id.slice(0, 8).toUpperCase()) + '</p><small class="admin-order-fullid">ID: ' + escapeHtml(order.id) + '</small><h3>' + escapeHtml(orderStatusLabel(order.status)) + '</h3></div><time>' + escapeHtml(formatDate(order.created_at)) + '</time></div><div class="admin-order-customer"><b>' + escapeHtml(order.customer_name) + '</b><a href="mailto:' + escapeHtml(order.customer_email) + '">' + escapeHtml(order.customer_email) + '</a><a href="tel:' + escapeHtml(order.phone) + '">' + escapeHtml(order.phone) + '</a><p>' + escapeHtml(order.shipping_address) + '</p></div><ul class="account-order-items">' + items + '</ul><div class="account-order-total"><span>Total</span><b>' + formatPrice(order.subtotal) + '</b></div>' + paymentMarkup + trackingMarkup + adminCancellationMarkup("order", order) + '<details class="order-status-history"><summary>Status updates</summary><ol>' + history + '</ol></details><div class="admin-order-actions">' + actionMarkup + '</div></article>';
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
      // Orders table: search by order ID (or customer details), filter by status, open one order at a time.
      var orderFilters = [["all", "All orders"], ["action", "Needs my attention"], ["unpaid", "Awaiting payment"], ["payment_confirmed", "Paid, waiting to be accepted"], ["received", "Accepted"], ["shipped", "Shipped"], ["delivered", "Delivered"], ["cancelled", "Cancelled"]];
      function orderStateLabel(order) {
        if (order.cancellation_status === "requested") return "Cancellation requested";
        if (order.payment_status === "refunded") return "Refunded";
        if (order.payment_status === "pending" && order.status !== "cancelled") return "Awaiting payment";
        return orderStatusLabel(order.status);
      }
      function orderNeedsAction(order) {
        return order.cancellation_status === "requested" || (order.payment_status === "paid" && order.status === "payment_confirmed");
      }
      function orderMatchesFilter(order, filter) {
        if (filter === "all") return true;
        if (filter === "action") return orderNeedsAction(order);
        if (filter === "unpaid") return order.payment_status === "pending" && order.status !== "cancelled";
        return order.status === filter;
      }
      function orderMatchesQuery(order, query) {
        var q = String(query || "").trim().toLowerCase().replace(/^#/, "");
        if (!q) return true;
        var haystack = [order.id, order.customer_name, order.customer_email, order.phone, order.tracking_number].join(" ").toLowerCase();
        return q.split(/\s+/).every(function (part) { return haystack.indexOf(part) !== -1; });
      }
      function orderRowMarkup(order) {
        var count = (order.order_items || []).reduce(function (sum, item) { return sum + Number(item.quantity || 0); }, 0);
        var paid = order.payment_status === "paid" ? "Paid" : order.payment_status === "refunded" ? "Refunded" : "Pending";
        var id = escapeHtml(order.id);
        return '<tr class="' + (orderNeedsAction(order) ? "needs-action" : "") + '" data-open-order="' + id + '" tabindex="0"><td data-label="Order"><b>' + escapeHtml(order.id.slice(0, 8).toUpperCase()) + '</b></td><td data-label="Date">' + escapeHtml(formatDate(order.created_at)) + '</td><td data-label="Customer">' + escapeHtml(order.customer_name) + '<small>' + escapeHtml(order.customer_email) + '</small></td><td data-label="Items"><span class="admin-thumbs">' + (order.order_items || []).slice(0, 3).map(function (item) { return item.image && !/^\s*javascript:/i.test(item.image) ? '<img src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.product_name || "Item") + '" title="' + escapeHtml(item.product_name || "Item") + '" loading="lazy">' : '<i class="admin-thumb-empty"></i>'; }).join("") + '</span> <small>' + count + (count === 1 ? " item" : " items") + '</small></td><td data-label="Total">' + formatPrice(order.subtotal) + '</td><td data-label="Payment"><span class="admin-pill admin-pill-' + paid.toLowerCase() + '">' + paid + '</span></td><td data-label="Status"><span class="admin-pill">' + escapeHtml(orderStateLabel(order)) + '</span></td><td><button class="admin-btn" type="button" data-open-order="' + id + '">View</button></td></tr>';
      }
      var ordersTableMarkup = orders.length
        ? '<div id="admin-orders-list-view"><div class="admin-orders-tools"><label class="admin-order-search">Find an order<input type="search" id="admin-order-search" placeholder="Order ID, name, email, phone or tracking number" autocomplete="off" spellcheck="false" value="' + escapeHtml(adminOrderView.query) + '"></label><label>Show<select id="admin-order-filter">' + orderFilters.map(function (entry) { return '<option value="' + entry[0] + '"' + (adminOrderView.status === entry[0] ? " selected" : "") + '>' + entry[1] + '</option>'; }).join("") + '</select></label><p class="admin-order-count" id="admin-order-count" role="status" aria-live="polite"></p></div><div class="admin-orders-table-wrap"><table class="admin-orders-table"><thead><tr><th>Order ID</th><th>Date</th><th>Customer</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th><th><span class="visually-hidden">Open</span></th></tr></thead><tbody id="admin-orders-body"></tbody></table></div><p><button class="admin-btn" id="admin-orders-more" type="button" hidden>Show more orders</button></p></div><div id="admin-order-detail" hidden><p><button class="admin-btn" id="admin-order-back" type="button">← All orders</button></p><div class="admin-order-list">' + cards + '</div></div>'
        : '<p class="empty-state">No customer orders have been placed yet.</p>';
      function setupOrdersTable() {
        var view = adminOrderView;
        function applyView() {
          var matches = orders.filter(function (order) { return orderMatchesFilter(order, view.status) && orderMatchesQuery(order, view.query); });
          var shown = matches.slice(0, view.limit);
          $("#admin-orders-body", host).innerHTML = shown.length
            ? shown.map(orderRowMarkup).join("")
            : '<tr><td colspan="8" class="empty-state">No orders match. Try a shorter ID or clear the filter.</td></tr>';
          $("#admin-order-count", host).textContent = matches.length + " of " + orders.length + " orders";
          $("#admin-orders-more", host).hidden = matches.length <= shown.length;
          return matches;
        }
        function openOrder(id) {
          var exists = !!id && orders.some(function (order) { return order.id === id; });
          view.openId = exists ? id : "";
          $("#admin-orders-list-view", host).hidden = exists;
          $("#admin-order-detail", host).hidden = !exists;
          $$("[data-order-card]", host).forEach(function (card) { card.hidden = !exists || card.dataset.orderCard !== id; });
          if (exists) $("#admin-order-detail", host).scrollIntoView({ block: "start" });
        }
        $("#admin-order-search", host).addEventListener("input", function (event) {
          view.query = event.target.value;
          view.limit = 25;
          applyView();
        });
        $("#admin-order-search", host).addEventListener("keydown", function (event) {
          if (event.key !== "Enter") return;
          event.preventDefault();
          var matches = applyView();
          if (matches.length === 1) openOrder(matches[0].id);
        });
        $("#admin-order-filter", host).addEventListener("change", function (event) {
          view.status = event.target.value;
          view.limit = 25;
          applyView();
        });
        $("#admin-orders-more", host).addEventListener("click", function () {
          view.limit += 25;
          applyView();
        });
        $("#admin-orders-body", host).addEventListener("click", function (event) {
          var target = event.target.closest("[data-open-order]");
          if (target) openOrder(target.dataset.openOrder);
        });
        $("#admin-orders-body", host).addEventListener("keydown", function (event) {
          if (event.key !== "Enter") return;
          var target = event.target.closest("[data-open-order]");
          if (target) openOrder(target.dataset.openOrder);
        });
        $("#admin-order-back", host).addEventListener("click", function () { openOrder(""); });
        applyView();
        if (view.openId) openOrder(view.openId);
      }
      var summaryMarkup = adminSummaryMarkup(orders);
      var requestsMarkup = adminRequestsMarkup(orderRequests, requestsAvailable, results[5] && results[5].error ? results[5].error.message : "");
      host.innerHTML = '<div class="admin-panel"><div data-orders-part="orders"><div class="admin-order-toolbar"><div><p class="eyebrow">CUSTOMER PURCHASES</p><h2>Orders · ' + orders.length + '</h2></div><button class="admin-btn" id="admin-order-refresh" type="button">Refresh orders</button><button class="admin-btn" id="admin-order-signout" type="button">Sign out of online admin</button></div>' + summaryMarkup + exchangeRateForm + '<form class="admin-consultation-fee-form" id="admin-consultation-fee-form"><label>Consultation fee (NGN)<input name="fee_ngn" type="number" min="1" step="1" value="' + configuredConsultationFee + '" required></label><div class="admin-consultation-fee-actions"><button class="admin-btn" type="submit">Save consultation fee</button><span class="form-message" role="status" aria-live="polite"></span></div></form><p class="catalog-help">New consultation payments will use this fee. Email notifications are queued but will not be delivered until an email provider is configured.</p>' + ordersTableMarkup + '</div><div data-orders-part="fittings"><div class="section-heading"><div><p class="eyebrow">ONLINE REQUESTS</p><h2>Fitting and consultation requests · ' + consultations.length + '</h2></div></div>' + (consultations.length ? '<div class="admin-order-list">' + consultationCards + '</div>' : '<p class="empty-state">No consultation requests yet.</p>') + '</div><div data-orders-part="signups">' + customersMarkup + '</div><div data-orders-part="requests">' + requestsMarkup + '</div></div>';
      $$("[data-export]", host).forEach(function (button) {
        button.addEventListener("click", function () {
          if (button.dataset.export === "orders") exportOrdersCsv(orders); else exportCustomersCsv(customers);
        });
      });
      $$("[data-request-save]", host).forEach(function (button) {
        button.addEventListener("click", function () {
          var card = button.closest("[data-request-id]");
          var message = $(".form-message", card);
          button.disabled = true;
          message.textContent = "Saving…";
          supabaseClient.rpc("admin_update_order_request", {
            p_id: card.dataset.requestId,
            p_status: $("[data-request-status]", card).value,
            p_note: $("[data-request-note]", card).value
          }).then(function (result) {
            if (result.error) throw result.error;
            message.textContent = "Saved.";
          }).catch(function (error) {
            message.textContent = "Couldn’t save: " + error.message;
          }).then(function () { button.disabled = false; });
        });
      });
      $("#admin-order-refresh", host).addEventListener("click", renderAdminOrders);
      if (orders.length) setupOrdersTable();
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
      var video = isVideoSource(source);
      return '<div class="home-admin-image" data-home-image-editor><div class="story-admin-image-preview"><img data-home-image-preview' + (source && !video ? ' src="' + escapeHtml(source) + '"' : ' hidden') + ' alt=""><video data-home-video-preview muted loop autoplay playsinline' + (video ? ' src="' + escapeHtml(source) + '"' : ' hidden') + '></video><span data-home-image-empty' + (source ? ' hidden' : '') + '>Photo or video preview</span></div><div class="story-admin-image-fields"><label>' + escapeHtml(label) + '<input type="text" data-home-image="' + path + '" value="' + escapeHtml(source) + '" placeholder="assets/photo.jpg or assets/clip.mp4"></label><div class="story-admin-image-actions"><button class="admin-btn" type="button" data-home-image-pick>Choose photo or video</button><input type="file" accept="image/*,video/mp4,video/webm" data-home-image-file hidden></div></div></div>';
    }
    function videoField(path, source) { return imageEditor(path, source, "Section video (optional, MP4 or WebM)"); }
    function slideMarkup(slide, index) {
      return '<details class="story-admin-group" data-slide' + (index === 0 ? " open" : "") + '><summary>Slideshow item ' + (index + 1) + '</summary><div class="story-admin-group-content"><div class="story-admin-fields"><label class="story-admin-field">Description<input type="text" data-slide-field="alt" value="' + escapeHtml(slide.alt) + '"></label><label class="story-admin-field">Caption<input type="text" data-slide-field="caption" value="' + escapeHtml(slide.caption) + '"></label></div>' + imageEditor("", slide.image, "Slide photo or video") + '<button class="admin-btn" type="button" data-slide-remove>Remove slide</button></div></details>';
    }
    function stripItem(source) {
      return '<div data-strip-item>' + imageEditor("", source, "Photo or video") + '<button class="admin-btn" type="button" data-strip-remove>Remove</button></div>';
    }
    function group(title, inner) { return '<details class="story-admin-group"><summary>' + title + '</summary><div class="story-admin-group-content">' + inner + '</div></details>'; }
    function stripGroup(key, title) {
      var section = content.sections[key];
      return group(title + " banner", '<div class="story-admin-fields">' + field("sections." + key + ".label", "Button label", section.label) + field("sections." + key + ".href", "Button link", section.href) + '</div><p class="catalog-help">Add your own photos or videos for this banner. Leave it empty to show collection pictures automatically.</p><div data-strip="' + key + '">' + section.media.map(stripItem).join("") + '</div><button class="admin-btn" type="button" data-strip-add="' + key + '">Add photo or video</button>');
    }
    var panelGroup = group("Three displays (under “In a nutshell”)", '<p class="catalog-help">One collection shown three ways with one button. The button link picks the collection (for example midnight-glow.html or spring-bloom.html). With no pictures added, that collection’s pictures show automatically.</p><div class="story-admin-fields">' + field("panelButton.label", "Button label", content.panelButton.label) + field("panelButton.href", "Button link (collection page)", content.panelButton.href) + '</div>' + content.panels.map(function (panel, i) {
      var path = "panels." + i + ".";
      return '<div class="home-admin-panel-editor"><h3>Display ' + (i + 1) + '</h3><div class="story-admin-fields"><label class="story-admin-field">Show<select data-home-field="' + path + 'mode"><option value="pictures">Pictures</option><option value="video"' + (panel.mode === "video" ? " selected" : "") + '>Video</option></select></label></div><div data-strip="panel' + i + '">' + panel.images.map(stripItem).join("") + '</div><button class="admin-btn" type="button" data-strip-add="panel' + i + '">Add picture</button>' + imageEditor(path + "video", panel.video, "Video (used when Show is Video, MP4 or WebM)") + '</div>';
    }).join(""));
    var extraGroups = panelGroup + stripGroup("bloom", "Spring Bloom") + stripGroup("glow", "Midnight Glow") + stripGroup("harmattan", "Golden Harmattan")
      + group("Best sellers", '<p class="catalog-help">Tick “Best seller” on a product in the Products tab to feature it here. If none are ticked, the first available pieces show.</p><div class="story-admin-fields">' + field("best.eyebrow", "Section label", content.best.eyebrow) + field("best.title", "Headline", content.best.title) + field("best.titleAccent", "Highlighted headline", content.best.titleAccent) + field("best.intro", "Introduction", content.best.intro, true) + '</div>')
      + group("Ready to ship", '<p class="catalog-help">The pieces here are products marked “Ready to ship” in the Products tab.</p><div class="story-admin-fields">' + field("ready.eyebrow", "Section label", content.ready.eyebrow) + field("ready.title", "Headline", content.ready.title) + field("ready.titleAccent", "Highlighted headline", content.ready.titleAccent) + field("ready.intro", "Introduction", content.ready.intro, true) + field("ready.moreLabel", "Link label", content.ready.moreLabel) + field("ready.moreHref", "Link", content.ready.moreHref) + '</div>' + videoField("ready.video", content.ready.video))
      + group("Dream it · custom design", '<div class="story-admin-fields">' + field("pathway.eyebrow", "Section label", content.pathway.eyebrow) + field("pathway.title", "Headline", content.pathway.title) + field("pathway.titleAccent", "Highlighted headline", content.pathway.titleAccent) + field("pathway.intro", "Introduction", content.pathway.intro, true) + field("pathway.buttonLabel", "Button label", content.pathway.buttonLabel) + field("pathway.buttonHref", "Button link", content.pathway.buttonHref) + '</div>' + videoField("pathway.video", content.pathway.video))
      + group("Quote", '<div class="story-admin-fields">' + field("quote.line", "First line", content.quote.line) + field("quote.before", "Second line start", content.quote.before) + field("quote.accent", "Highlighted words", content.quote.accent) + field("quote.after", "Second line end", content.quote.after) + '</div>' + videoField("quote.video", content.quote.video));
    function lookAngleMarkup(lookIndex, imageIndex, source) {
      return '<div class="home-admin-look-angle" data-home-look-angle>' + imageEditor("wornSparkle.looks." + lookIndex + ".images." + imageIndex, source, "Photo angle " + (imageIndex + 1)) + '<button class="admin-btn home-admin-look-angle-remove" type="button" data-home-look-angle-remove>Remove angle</button></div>';
    }
    function lookMarkup(look, index) {
      var angles = Array.isArray(look.images) ? look.images.slice(1) : [];
      while (angles.length < 2) angles.push("");
      return '<article class="home-admin-look" data-home-look><div class="home-admin-look-heading"><h3>Worn look ' + (index + 1) + '</h3><button class="admin-btn" type="button" data-home-look-remove>Remove look</button></div><div class="story-admin-fields"><input type="hidden" data-home-field="wornSparkle.looks.' + index + '.id" value="' + escapeHtml(look.id) + '">' + field("wornSparkle.looks." + index + ".name", "Person or look name", look.name) + field("wornSparkle.looks." + index + ".detail", "Occasion / caption", look.detail) + field("wornSparkle.looks." + index + ".alt", "Photo description", look.alt) + '</div>' + imageEditor("wornSparkle.looks." + index + ".image", look.image, "Look photograph") + '<div class="home-admin-look-angles" data-home-look-angles>' + angles.map(function (source, angleIndex) { return lookAngleMarkup(index, angleIndex + 1, source); }).join("") + '</div><button class="admin-btn" type="button" data-home-look-add-angle>+ Add photo angle</button></article>';
    }
    var slideEditors = content.hero.slides.map(slideMarkup).join("");
    host.innerHTML = '<div class="admin-panel"><p class="eyebrow">MAKE THE FIRST IMPRESSION YOURS</p><h2>Edit the homepage</h2><p class="catalog-help">Every homepage section is here, and each can take a video (MP4 or WebM, up to 15 MB). Uploads are added to the repository when you publish.</p><form id="home-editor-form" class="story-admin-form"><details class="story-admin-group" open><summary>Hero words and calls to action</summary><div class="story-admin-group-content"><div class="story-admin-fields">' +
      field("hero.eyebrow", "Eyebrow", content.hero.eyebrow) +
      field("hero.title", "Headline", content.hero.title) +
      field("hero.titleAccent", "Highlighted headline", content.hero.titleAccent) +
      field("hero.primaryLabel", "Main button", content.hero.primaryLabel) +
      field("hero.primaryHref", "Main button link", content.hero.primaryHref) +
      field("hero.secondaryLabel", "Second button", content.hero.secondaryLabel) +
      field("hero.secondaryHref", "Second button link", content.hero.secondaryHref) +
      '</div></div></details><details class="story-admin-group"><summary>Top slideshow</summary><div class="story-admin-group-content home-admin-slides"><div data-slides>' + slideEditors + '</div><button class="admin-btn" type="button" data-slide-add>Add a slide</button></div></details><details class="story-admin-group"><summary>Intro video and wording</summary><div class="story-admin-group-content"><div class="story-admin-fields">' +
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
      '</div><div class="home-admin-looks" data-home-looks>' + content.wornSparkle.looks.map(lookMarkup).join("") + '</div><button class="admin-btn home-admin-add-look" type="button" data-home-look-add>Add a worn look</button>' + videoField("wornSparkle.video", content.wornSparkle.video) + '</div></details>' + extraGroups + '<div class="product-form-actions"><button class="button" type="submit">Save homepage to draft <span>↗</span></button><span class="home-save-message" aria-live="polite"></span></div></form></div>';
    var form = $("#home-editor-form", host);
    var message = $(".home-save-message", form);
    form.insertAdjacentHTML("afterbegin", '<details class="story-admin-group" data-button-texts open><summary>Homepage button text</summary><div class="story-admin-group-content"><div class="story-admin-fields"></div></div></details>');
    var buttonFields = $("[data-button-texts] .story-admin-fields", form);
    [["hero.primaryLabel", "Top: main button"], ["hero.secondaryLabel", "Top: second link"], ["panelButton.label", "Three displays button"], ["sections.bloom.label", "First banner button"], ["sections.glow.label", "Second banner button"], ["sections.harmattan.label", "Third banner button"], ["ready.moreLabel", "Ready to ship: view more"], ["wornSparkle.linkLabel", "Worn looks button"], ["pathway.buttonLabel", "Custom design button"]].forEach(function (entry) {
      var input = $('[data-home-field="' + entry[0] + '"]', form);
      if (!input) return;
      var label = input.closest("label");
      label.firstChild.textContent = entry[1];
      buttonFields.appendChild(label);
    });
    function updateImagePreview(editor) {
      var source = $("[data-home-image]", editor).value.trim();
      var preview = $("[data-home-image-preview]", editor);
      var clip = $("[data-home-video-preview]", editor);
      var emptyPreview = $("[data-home-image-empty]", editor);
      var usable = !!source && validStoryImageSource(source);
      var video = usable && isVideoSource(source);
      preview.hidden = !usable || video;
      clip.hidden = !video;
      if (usable && !video) preview.src = source; else preview.removeAttribute("src");
      if (video) clip.src = source; else clip.removeAttribute("src");
      emptyPreview.hidden = usable;
      emptyPreview.textContent = source ? "Preview unavailable" : "Photo or video preview";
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
          if (/^video\/(mp4|webm)$/.test(file.type) && file.size <= 15 * 1024 * 1024) {
            var reader = new FileReader();
            reader.onload = function () {
              input.value = String(reader.result || "");
              updateImagePreview(editor);
              message.textContent = "Video ready. Publish the homepage changes to keep it.";
            };
            reader.onerror = function () { message.textContent = "The selected video could not be read."; };
            reader.readAsDataURL(file);
            fileInput.value = "";
            return;
          }
          if (file.type.indexOf("image/") !== 0) {
            message.textContent = "Choose a photo, or an MP4/WebM video up to 15 MB.";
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
      if ($$("[data-home-look]", looks).length >= 12) {
        message.textContent = "You can feature up to twelve worn looks.";
        return;
      }
      var index = $$("[data-home-look]", looks).length;
      var id = "custom-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      looks.insertAdjacentHTML("beforeend", lookMarkup({ id: id, name: "", detail: "", image: "", images: [], alt: "" }, index));
      bindImageEditors(looks.lastElementChild);
    };
    form.onclick = function (event) {
      var slideAdd = event.target.closest("[data-slide-add]");
      var stripAdd = event.target.closest("[data-strip-add]");
      if (slideAdd) {
        var slides = $("[data-slides]", form);
        if (slides.children.length >= 10) { message.textContent = "You can show up to ten slides."; return; }
        slides.insertAdjacentHTML("beforeend", slideMarkup({ image: "", alt: "", caption: "" }, slides.children.length));
        slides.lastElementChild.open = true;
        bindImageEditors(slides.lastElementChild);
        return;
      }
      if (stripAdd) {
        var strip = $('[data-strip="' + stripAdd.dataset.stripAdd + '"]', form);
        strip.insertAdjacentHTML("beforeend", stripItem(""));
        bindImageEditors(strip.lastElementChild);
        return;
      }
      var dropSlide = event.target.closest("[data-slide-remove]");
      if (dropSlide) { dropSlide.closest("[data-slide]").remove(); return; }
      var dropStrip = event.target.closest("[data-strip-remove]");
      if (dropStrip) { dropStrip.closest("[data-strip-item]").remove(); return; }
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
      (updated.panels || []).forEach(function (panel) { panel.video = ""; });
      $$("[data-home-image]", form).forEach(function (input) {
        var source = input.value.trim();
        if (source && !validStoryImageSource(source)) {
          invalidImage = true;
          input.focus();
          return;
        }
        if (input.dataset.homeImage) setPath(updated, input.dataset.homeImage, source);
      });
      updated.hero.slides = $$("[data-slide]", form).map(function (row) {
        return { image: $("[data-home-image]", row).value.trim(), alt: $('[data-slide-field="alt"]', row).value.trim(), caption: $('[data-slide-field="caption"]', row).value.trim() };
      }).filter(function (slide) { return slide.image; });
      $$("[data-strip]", form).forEach(function (strip) {
        var sources = $$("[data-home-image]", strip).map(function (input) { return input.value.trim(); }).filter(Boolean);
        var panel = /^panel(\d)$/.exec(strip.dataset.strip);
        if (panel) updated.panels[Number(panel[1])].images = sources;
        else updated.sections[strip.dataset.strip].media = sources;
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
      if (!validSiteLink(updated.panelButton.href)) {
        message.textContent = "The collection button link must use a site path or a secure HTTPS URL.";
        return;
      }
      message.textContent = "Saving to draft…";
      publishSiteContent({ home: updated }).then(function () {
        renderHomeEditor();
        record("home_content_updated");
        $(".home-save-message", $("#home-editor-form")).textContent = "Added to your draft. Nothing is live yet. Press Publish all changes at the top when you are done.";
        setGitHubStatus("Homepage changes saved to draft.");
      }).catch(function (error) {
        message.textContent = "We couldn’t save the homepage changes: " + error.message;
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
      message.textContent = "Saving to draft…";
      publishSiteContent({ story: { copy: copy, images: images, alts: alts } }).then(function () {
        var storedStory = read(keys.story, {});
        $$("[data-story-image-input]", form).forEach(function (field) {
          field.value = storedStory.images[field.dataset.storyImageInput];
          field.dispatchEvent(new Event("input"));
        });
        record("story_content_updated");
        message.textContent = "Added to your draft. Nothing is live yet. Press Publish all changes at the top when you are done.";
        setGitHubStatus("Story changes saved to draft.");
      }).catch(function (error) {
        message.textContent = "We couldn’t save the story changes: " + error.message;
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
    }).join("") + '<button class="button" type="submit">Save captions to draft <span>↗</span></button><span class="caption-save-message" aria-live="polite"></span></form></div>';
    $("#caption-form").addEventListener("submit", function (event) {
      event.preventDefault();
      var updated = {};
      $$("[data-caption]", host).forEach(function (input) {
        var id = input.dataset.caption;
        if (!updated[id]) updated[id] = {};
        updated[id][input.dataset.field] = input.value.trim();
      });
      var message = $(".caption-save-message", host);
      message.textContent = "Saving to draft…";
      publishSiteContent({ captions: updated }).then(function () {
        record("captions_updated");
        message.textContent = "Added to your draft. Nothing is live yet. Press Publish all changes at the top when you are done.";
        setGitHubStatus("Captions saved to draft.");
      }).catch(function (error) {
        message.textContent = "Could not save captions: " + error.message;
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
    collectionThemes = getCollections();
    applyCollectionHeading();
    applyHomeContent();
    applyStoryContent();
    setupCommerceEvents();
    header();
    footer();
    renderLegalPage();
    applyLegalNotices();
    setupCardGalleries();
    renderCollection();
    setupForms();
    setupHeroHeaderGlass();
    record("page_view", document.body.dataset.page || "");
    if (document.body.dataset.page === "admin") admin();
    if (document.body.dataset.page === "account") renderAccount();
    setupSignupPopup();
    setupStoryMotion();
  }
  function hasStoredSession() {
    try {
      return [window.localStorage, window.sessionStorage].some(function (store) {
        return Object.keys(store).some(function (key) { return /^sb-.+-auth-token/.test(key); });
      });
    } catch (error) { return false; }
  }
  function restoreCachedRates() {
    try {
      var preferred = localStorage.getItem(currencyPreferenceKey);
      var cached = read("crystal_rates", null);
      if (cached && cached.rates && Date.now() - cached.at < 86400000) {
        exchangeRates = cached.rates;
        ratesFromCache = true;
      }
      if (supportedCurrencies.indexOf(preferred) === -1 || preferred === "NGN") return true;
      if (!exchangeRates[preferred]) return false;
      selectedCurrency = preferred;
    } catch (error) {}
    return true;
  }
  // Pages show straight away; only signed-in, account sign-in and admin views wait for the online service.
  function mustWaitForBackend() {
    var page = document.body.dataset.page;
    restoreCachedRates();
    return page === "admin" || hasStoredSession()
      || /^#(sign-in|supabase-)|access_token=|type=recovery/.test(window.location.hash)
      || /[?&]code=/.test(window.location.search);
  }
  function applyLiveStock() {
    if (!supabaseClient) return Promise.resolve();
    return Promise.resolve(supabaseClient.from("store_products").select("id, quantity").eq("is_active", true)).then(function (result) {
      var rows = result && Array.isArray(result.data) ? result.data : [];
      var changed = false;
      rows.forEach(function (row) {
        if (row.quantity === null || row.quantity === undefined) return;
        var item = productById(row.id);
        if (item && Number(item.quantity) !== Number(row.quantity)) { item.quantity = Number(row.quantity); changed = true; }
      });
      if (changed) renderCollection();
    }).catch(function () {});
  }
  function refreshAfterBackend() {
    applyLiveStock();
    $$(".currency-option").forEach(function (option) {
      var currency = option.getAttribute("data-currency");
      option.disabled = currency !== "NGN" && !exchangeRates[currency];
    });
    $$("[data-fee]").forEach(function (fee) { fee.textContent = formatPrice(consultationFeeNgn); });
    if (supabaseUser) {
      updateCartBadge();
      if (document.body.dataset.page === "account") renderAccount();
    }
  }
  function prefetchOnIntent() {
    var done = {};
    function prefetch(event) {
      var link = event.target.closest && event.target.closest("a[href]");
      if (!link || link.origin !== window.location.origin || !/\.html$/.test(link.pathname) || link.pathname === window.location.pathname || done[link.pathname]) return;
      done[link.pathname] = true;
      var hint = document.createElement("link");
      hint.rel = "prefetch";
      hint.href = link.pathname;
      document.head.appendChild(hint);
    }
    document.addEventListener("pointerover", prefetch, { passive: true });
    document.addEventListener("touchstart", prefetch, { passive: true });
  }
  function connectBackend() {
    return initializeSupabase().catch(function (error) {
      supabaseInitializationError = error.message || "Could not initialize Supabase.";
      console.error("Could not initialize Supabase:", error);
    }).then(function () {
      return Promise.all([loadExchangeRates(), loadConsultationFee()]);
    }).then(function () {
      return syncLocalCartToSupabase().catch(function (error) {
        supabaseAccountError = error.message || "The local bag could not be synced to your online account.";
      });
    }).then(function () {
      backendDone = true;
    });
  }
  loadPublishedContent().catch(function (error) {
    publishedContentError = error.message;
    publishedContent = {};
    publishedContentLoaded = false;
    console.error("Could not load shared site content:", error);
  }).then(function () {
    var wait = mustWaitForBackend();
    backendReady = connectBackend();
    prefetchOnIntent();
    if (wait) return backendReady.then(initializeApp);
    initializeApp();
    return backendReady.then(refreshAfterBackend);
  });
}());
