/* Avatar generator module: encapsulates data and behaviour so we can reuse
   the same logic for the single footer avatar and the build-time image downloader.
   This file is intended to live at /assets/js/avatar-gen.js */
(function () {
  "use strict";

  const IS_NODE = typeof window === "undefined";

  // Tiny MD5 implementation for filename generation
  const md5 = function (string) {
    function k(n) {
      return Math.sin(n) * 2 ** 32;
    }
    let h0 = 0x67452301,
      h1 = 0xefcdab89,
      h2 = 0x98badcfe,
      h3 = 0x10325476;
    let a, b, c, d, i, f, g, l, n, temp;
    const words = [],
      str = unescape(encodeURIComponent(string)),
      len = str.length;
    for (i = 0; i <= len; i += 4)
      words[i >> 2] =
        (str.charCodeAt(i) || 0) | ((str.charCodeAt(i + 1) || 0) << 8) | ((str.charCodeAt(i + 2) || 0) << 16) | ((str.charCodeAt(i + 3) || 0) << 24);
    words[len >> 2] |= 0x80 << ((len % 4) << 3);
    words[(((len + 8) >> 6) << 4) + 14] = len * 8;
    for (i = 0; i < words.length; i += 16) {
      a = h0;
      b = h1;
      c = h2;
      d = h3;
      for (n = 0; n < 64; n++) {
        if (n < 16) {
          f = (b & c) | (~b & d);
          g = n;
        } else if (n < 32) {
          f = (d & b) | (~d & c);
          g = (5 * n + 1) % 16;
        } else if (n < 48) {
          f = b ^ c ^ d;
          g = (3 * n + 5) % 16;
        } else {
          f = c ^ (b | ~d);
          g = (7 * n) % 16;
        }
        temp = d;
        d = c;
        c = b;
        b =
          (b +
            (((a + f + [0, 7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21][(n >> 4) * 4 + (n % 4)] + (words[i + g] || 0)) <<
              [0, 7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21][(n >> 4) * 4 + (n % 4)]) |
              ((a + f + [0, 7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21][(n >> 4) * 4 + (n % 4)] + (words[i + g] || 0)) >>>
                (32 - [0, 7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21][(n >> 4) * 4 + (n % 4)])))) |
          0;
        a = temp;
      }
      h0 = (h0 + a) | 0;
      h1 = (h1 + b) | 0;
      h2 = (h2 + c) | 0;
      h3 = (h3 + d) | 0;
    }
    const result = [h0, h1, h2, h3];
    for (i = 0; i < 4; i++) {
      n = result[i];
      result[i] =
        (n & 0xff).toString(16).padStart(2, "0") +
        ((n >> 8) & 0xff).toString(16).padStart(2, "0") +
        ((n >> 16) & 0xff).toString(16).padStart(2, "0") +
        ((n >> 24) & 0xff).toString(16).padStart(2, "0");
    }
    return result.join("");
  };

  const AvatarGen = {
    // Variants to make the avatar feel "alive"
    ALIVE_GESTURES: ["sml", "eyb", "srp"],
    ALIVE_BODY_DIRS: ["2", "4"],
    ALIVE_HEAD_DIRS: ["2", "3"],

    _seed: 0,
    seededRandom() {
      const x = Math.sin(this._seed++) * 10000;
      return x - Math.floor(x);
    },
    rand(arr) {
      return arr[Math.floor(this.seededRandom() * arr.length)];
    },

    get DATA() {
      if (this._data) return this._data;
      if (IS_NODE) {
        const fs = require("fs");
        this._data = JSON.parse(fs.readFileSync("_data/avatars.json", "utf8"));
      } else {
        this._data = window.AVATAR_DATA;
      }
      return this._data;
    },

    buildFigure({ shirt, shirtPrint, pants, shoes, accessory, coat, hat }) {
      const parts = [this.DATA.base_parts];
      if (shirt) parts.push(shirt);
      if (coat) parts.push(coat);
      if (pants) parts.push(pants);
      if (shoes) parts.push(shoes);
      if (accessory) parts.push(accessory);
      if (shirtPrint) parts.push(shirtPrint);
      if (hat) parts.push(hat);
      return parts.filter(Boolean).join(".");
    },

    getHabboUrl(figure, action, gesture, body_direction, head_direction, size = "l") {
      const base = "https://www.habbo.com/habbo-imaging/avatarimage";
      const params = {
        figure,
        gender: this.DATA.gender,
        direction: body_direction || "2",
        head_direction: head_direction || body_direction || "2",
        gesture: gesture,
        size: size,
      };
      const q = new URLSearchParams(params);
      if (action) q.append("action", action);
      let qs = q.toString();
      if (action && action.includes("=")) qs = qs.replace(encodeURIComponent(action), action);
      return `${base}?${qs}`;
    },

    buildUrl(figure, action, gesture, body_direction = "2", head_direction = "2") {
      const figSlug = figure.replace(/\./g, "_");
      const actionSlug = (action || "none").replace(/=/g, "-");
      const filename = `${figSlug}-${actionSlug}-${gesture}-${body_direction}-${head_direction}.png`;

      if (IS_NODE) return filename;
      return `/assets/img/avatars/${filename}`;
    },

    renderAvatarCard(container, figure, action, gesture, holding) {
      if (IS_NODE) return;
      const img = document.createElement("img");
      img.className = "avatar-img";
      img.alt = "Avatar";
      img.loading = "eager";
      img.decoding = "async";

      // Internal state
      img._avatarState = {
        figure: figure,
        action: action || "",
        gesture: gesture || "sml",
        holding: !!holding,
        bodyDir: "2",
        headDir: "2",
        isInteracting: false,
      };

      const initialUrl = this.buildUrl(figure, img._avatarState.action, img._avatarState.gesture, img._avatarState.bodyDir, img._avatarState.headDir);

      img.onerror = () => {
        const s = img._avatarState;
        const habboFallback = this.getHabboUrl(s.figure, s.action, s.gesture, s.bodyDir, s.headDir);
        img.src = habboFallback;
      };

      img.src = initialUrl;

      img.addEventListener("click", () => {
        const s = img._avatarState;
        if (s.isInteracting) return;
        s.isInteracting = true;

        const prevGesture = s.gesture;
        const prevAction = s.action;
        const prevBodyDir = s.bodyDir;
        const prevHeadDir = s.headDir;

        s.headDir = "3";
        s.gesture = "srp";
        if (s.holding) {
          s.action = prevAction.includes("crr=") ? prevAction.replace("crr=", "drk=") : prevAction;
        }

        this.updateImage(img);

        setTimeout(() => {
          s.gesture = prevGesture;
          s.action = prevAction;
          s.bodyDir = prevBodyDir;
          s.headDir = prevHeadDir;
          s.isInteracting = false;
          this.updateImage(img);
        }, 1200);
      });

      container.appendChild(img);
      this.startAliveAnimation(img);
    },

    updateImage(img) {
      const s = img._avatarState;
      const newUrl = this.buildUrl(s.figure, s.action, s.gesture, s.bodyDir, s.headDir);
      img.src = newUrl;
    },

    startAliveAnimation(img) {
      const animate = () => {
        const s = img._avatarState;
        if (s.isInteracting) {
          setTimeout(animate, 2000);
          return;
        }

        const r = Math.random();

        if (r < 0.15) {
          // Blink
          const oldGesture = s.gesture;
          s.gesture = "eyb";
          this.updateImage(img);
          setTimeout(() => {
            s.gesture = oldGesture;
            this.updateImage(img);
          }, 150);
        } else if (r < 0.25) {
          // Change body direction (2=forward right, 4=forward left)
          s.bodyDir = s.bodyDir === "2" ? "4" : "2";
          this.updateImage(img);
        } else if (r < 0.4) {
          // Change head direction (2=forward, 3=user)
          s.headDir = s.headDir === "2" ? "3" : "2";
          this.updateImage(img);
        } else if (r < 0.45) {
          // Surprise (only when looking at user: 3)
          const oldGesture = s.gesture;
          const oldHead = s.headDir;
          s.gesture = "srp";
          s.headDir = "3";
          this.updateImage(img);
          setTimeout(() => {
            s.gesture = oldGesture;
            s.headDir = oldHead;
            this.updateImage(img);
          }, 1000);
        } else if (r < 0.55) {
          // Random Wave
          const oldAction = s.action;
          s.action = "wav";
          this.updateImage(img);
          setTimeout(() => {
            s.action = oldAction;
            this.updateImage(img);
          }, 2000);
        } else if (r < 0.65) {
          // Random Walk
          const oldAction = s.action;
          s.action = "wlk";
          this.updateImage(img);
          setTimeout(() => {
            s.action = oldAction;
            this.updateImage(img);
          }, 2000);
        }

        const nextDelay = 2000 + Math.random() * 4000;
        setTimeout(animate, nextDelay);
      };

      setTimeout(animate, 1000 + Math.random() * 2000);
    },

    buildAvatarBySeed(seed, monthOverride) {
      this._seed = seed;
      const d = this.DATA;
      const shirtObj = this.rand(d.shirts);
      const actualPantsObj = this.rand(d.pants);
      const shoesObj = this.rand(d.shoes);
      const accObj = this.rand(d.accessories);
      const maybeObject = this.seededRandom() < 0.18 ? this.rand(d.objects.filter((o) => o.name !== "none")) : null;

      const month = monthOverride !== undefined ? monthOverride : new Date().getMonth();
      let hatObj = d.hats.find((h) => h.name === "none");
      if (month === 11 && this.seededRandom() < 0.25) hatObj = d.hats.find((h) => h.name === "christmas_hat");
      else if (month === 3 && this.seededRandom() < 0.18) hatObj = d.hats.find((h) => h.name === "bunny_hat");

      const action = maybeObject ? maybeObject.action : "";
      const gesture = "sml"; // Default to smile

      let chosenPrint;
      if (shirtObj.printable && this.seededRandom() < d.print_probability) {
        chosenPrint = this.rand(d.prints).code;
      }

      const figure = this.buildFigure({
        shirt: shirtObj.fig,
        shirtPrint: chosenPrint,
        pants: actualPantsObj.fig,
        shoes: shoesObj.fig,
        accessory: accObj ? accObj.fig : undefined,
        hat: hatObj ? hatObj.fig : undefined,
      });

      return { figure, action, gesture, holding: !!maybeObject };
    },

    generateOneInto(containerOrSelector) {
      if (IS_NODE) return;
      const container = typeof containerOrSelector === "string" ? document.querySelector(containerOrSelector) : containerOrSelector;
      if (!container) return;
      container.innerHTML = "";
      const seed = Math.floor(Math.random() * (this.DATA.cache_limit || 20));
      const data = this.buildAvatarBySeed(seed);
      this.renderAvatarCard(container, data.figure, data.action, data.gesture, data.holding);
    },
  };

  if (!IS_NODE) {
    window.AvatarGen = AvatarGen;
    const init = () => {
      const footerContainer = document.getElementById("avatar-footer");
      if (footerContainer) AvatarGen.generateOneInto(footerContainer);
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }

  if (IS_NODE) {
    const fs = require("fs");
    const path = require("path");
    const https = require("https");

    const OUTPUT_DIR = "assets/img/avatars";
    if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });

    async function download(url, filePath) {
      if (fs.existsSync(filePath)) return false;
      return new Promise((resolve) => {
        const options = { headers: { "User-Agent": "Mozilla/5.0" } };
        https
          .get(url, options, (res) => {
            if (res.statusCode === 200) {
              const fileStream = fs.createWriteStream(filePath);
              res.pipe(fileStream);
              fileStream.on("finish", () => {
                fileStream.close();
                setTimeout(() => resolve(true), 50);
              });
            } else {
              resolve(false);
            }
          })
          .on("error", () => resolve(false));
      });
    }

    async function runBuild() {
      const d = AvatarGen.DATA;
      const limit = d.cache_limit || 20;
      console.log(`Starting parallelized avatar build (Pool size: ${limit})...`);

      const monthsToCover = [0, 3, 11];
      const SPRITE_ACTIONS = ["none", "wav", "wlk", "drk"];

      const downloadTasks = [];

      for (const month of monthsToCover) {
        for (let seed = 0; seed < limit; seed++) {
          const data = AvatarGen.buildAvatarBySeed(seed, month);

          for (const bodyDir of AvatarGen.ALIVE_BODY_DIRS) {
            for (const headDir of AvatarGen.ALIVE_HEAD_DIRS) {
              for (const spriteAction of SPRITE_ACTIONS) {
                for (const gesture of AvatarGen.ALIVE_GESTURES) {
                  let concreteAction = spriteAction === "none" ? "" : spriteAction;
                  if (spriteAction === "drk") {
                    concreteAction = data.action.startsWith("crr=") ? data.action.replace("crr=", "drk=") : data.action;
                  } else if (spriteAction === "none" && data.action.startsWith("crr=")) {
                    concreteAction = data.action;
                  }

                  const filename = AvatarGen.buildUrl(data.figure, concreteAction, gesture, bodyDir, headDir);
                  const url = AvatarGen.getHabboUrl(data.figure, concreteAction, gesture, bodyDir, headDir);
                  const filePath = path.join(OUTPUT_DIR, filename);

                  downloadTasks.push(download(url, filePath));
                }
              }
            }
          }
        }
      }

      const results = await Promise.all(downloadTasks);
      const downloaded = results.filter(Boolean).length;
      console.log(`\nFinished. Processed ${results.length} variants. ${downloaded} new images downloaded.`);
    }
    runBuild().catch(console.error);
  }
})();
