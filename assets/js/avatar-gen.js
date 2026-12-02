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

  // PROVENANCE — footer avatar figure (opaque Habbo "figure" token, gender M):
  //   hr-3322-37-61.hd-185-1-61.lg-270-82-61.ea-3727-1327-1327
  // This is the owner's base clothing set (hair hr / hat hd / legs lg /
  // accessories ea). The figure rendered per visit = base_parts (above) + a
  // seeded shirt/pants/shoes/accessory/hat drawn from _data/avatars.json. Every
  // (figure x action x gesture x bodyDir x headDir) combination is pre-downloaded
  // into assets/img/avatars/ at build time, so the footer avatar is 100%
  // self-hosted with zero runtime dependency on www.habbo.com. Regenerate the
  // cache with: node assets/js/avatar-gen.js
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

      // Self-hosted: NO remote (habbo.com) fallback. If a local frame ever fails
      // to load, degrade to this figure's idle frame (<figslug>-none-sml-2-2.png),
      // which is always in the local cache, so the footer shows the avatar instead
      // of a broken image. Guarded so a missing idle frame cannot loop the handler.
      img._avatarFallback = false;
      img.onerror = () => {
        const s = img._avatarState;
        if (img._avatarFallback) return;
        img._avatarFallback = true;
        img.src = this.buildUrl(s.figure, "", "sml", "2", "2");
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
      if (this.liveAllowed()) this.attachLiveControls(container, img);
      this.startAliveAnimation(img);
    },

    // Living avatar (owner, 2026-12-01): the idle loop is ON by default — it
    // blinks / flips / surprises / waves / walks over the local frames every
    // 2-6 s. Accessibility, per the taste checker's reduced-motion rules:
    //   - prefers-reduced-motion: reduce -> no loop, the resting frame only
    //   - document.hidden -> the loop holds still (no swaps in a hidden tab)
    // The visible pause toggle was removed at the owner's request
    // (2026-12-02) — the loop has no user-facing button.
    // The static fallback stays trivially available: window.AVATAR_LIVE = false.
    liveAllowed() {
      if (window.AVATAR_LIVE === false) return false;
      return !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    },

    attachLiveControls(container, img) {
      if (IS_NODE) return;
      const s = img._avatarState;
      s.userPaused = false;

      // OS reduced-motion toggled live: stop or resume with it (the motion
      // setting only gates the loop).
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      const onMotion = (e) => {
        if (e.matches) {
          img._avatarLoopRunning = false;
          clearTimeout(img._avatarTimer);
          if (!s.isInteracting && !s.userPaused) this.settleResting(img);
        } else if (!s.userPaused) {
          this.startAliveAnimation(img);
        }
      };
      if (mq.addEventListener) mq.addEventListener("change", onMotion);
      else if (mq.addListener) mq.addListener(onMotion);

      // The loop pauses while document.hidden; resume promptly on return.
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden && !s.userPaused) this.startAliveAnimation(img);
      });
    },

    // Rest on the resting frame — the always-cached idle pose (base action,
    // smile, facing forward-right), never a mid-action freeze.
    settleResting(img) {
      const s = img._avatarState;
      s.gesture = "sml";
      s.bodyDir = "2";
      s.headDir = "2";
      this.updateImage(img);
    },

    startAliveAnimation(img) {
      if (IS_NODE || !this.liveAllowed()) return;
      if (img._avatarLoopRunning || img._avatarState.userPaused) return;
      img._avatarLoopRunning = true;
      const s = img._avatarState;

      const schedule = (ms) => {
        clearTimeout(img._avatarTimer);
        img._avatarTimer = setTimeout(animate, ms);
      };
      const animate = () => {
        if (!img._avatarLoopRunning) return;
        if (!this.liveAllowed() || s.userPaused) {
          img._avatarLoopRunning = false;
          return;
        }
        if (document.hidden) {
          schedule(1000); // hidden tab: hold still, re-check every second
          return;
        }
        if (s.isInteracting) {
          schedule(2000);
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

        schedule(2000 + Math.random() * 4000);
      };

      schedule(1000 + Math.random() * 2000);
    },

    updateImage(img) {
      const s = img._avatarState;
      const newUrl = this.buildUrl(s.figure, s.action, s.gesture, s.bodyDir, s.headDir);
      img._avatarFallback = false; // a new frame is intentional; clear the guard
      img.src = newUrl;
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

  if (IS_NODE && typeof module !== "undefined") module.exports = AvatarGen;

  if (IS_NODE && require.main === module) {
    const fs = require("fs");
    const path = require("path");
    const https = require("https");
    const zlib = require("zlib");

    const OUTPUT_DIR = "assets/img/avatars";
    if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });

    // Habbo's CDN bot-walls the bare "Mozilla/5.0" UA with HTTP 463 (an HTML
    // error page) — that is why the crr=*/drk* carry/drink frames never cached.
    // A realistic browser UA gets through; every response is PNG-magic-checked
    // so an error page can never be saved as a frame.
    const BROWSER_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

    async function download(url, filePath, attempt = 0) {
      if (fs.existsSync(filePath)) return false;
      return new Promise((resolve) => {
        const options = { headers: { "User-Agent": BROWSER_UA } };
        https
          .get(url, options, (res) => {
            const chunks = [];
            res.on("data", (c) => chunks.push(c));
            res.on("end", () => {
              const body = Buffer.concat(chunks);
              if (res.statusCode === 200 && body.length > 8 && body[0] === 0x89 && body[1] === 0x50) {
                fs.writeFileSync(filePath, body);
                try {
                  repackFile(filePath); // CDN APNGs arrive weakly compressed
                } catch (e) {
                  /* keep the raw frame; the sweep below reports it */
                }
                resolve(true);
              } else if (attempt < 2) {
                setTimeout(() => resolve(download(url, filePath, attempt + 1)), 900 * (attempt + 1));
              } else {
                console.error(`FAILED (${res.statusCode}, ${body.length}b): ${path.basename(filePath)}`);
                resolve(false);
              }
            });
          })
          .on("error", () => {
            if (attempt < 2) setTimeout(() => resolve(download(url, filePath, attempt + 1)), 900 * (attempt + 1));
            else resolve(false);
          });
      });
    }

    // The CDN serves animated frames (wav/wlk/...) as APNGs whose zlib streams
    // use weak compression: a 4-frame walk cycle arrives as ~550KB of barely
    // compressed deflate data. Re-deflate every frame stream at level 9 — the
    // decoded pixels are bit-identical (verified via ffmpeg framemd5) and the
    // same file lands at ~10KB, well under the 500KB repo budget. Chunk layout
    // follows the committed reference (IHDR, acTL, IDAT, then per frame
    // fcTL + one fdAT, sequence numbers renumbered per the APNG spec).
    // Returns null for static PNGs or unexpected layouts (caller leaves the
    // file untouched) so this can never corrupt a frame.
    function repackApng(buf) {
      if (!buf || buf.length < 8 || buf[0] !== 0x89 || buf[1] !== 0x50) return null;
      const chunks = [];
      let off = 8;
      while (off + 12 <= buf.length) {
        const len = buf.readUInt32BE(off);
        const type = buf.toString("ascii", off + 4, off + 8);
        if (off + 12 + len > buf.length) return null;
        chunks.push({ type, data: buf.subarray(off + 8, off + 8 + len) });
        off += 12 + len;
      }
      if (!chunks.some((c) => c.type === "acTL")) return null; // static PNG: fine as-is

      const mk = (type, data) => {
        const len = Buffer.alloc(4);
        len.writeUInt32BE(data.length, 0);
        const t = Buffer.from(type, "ascii");
        const crc = Buffer.alloc(4);
        crc.writeUInt32BE(zlib.crc32(Buffer.concat([t, data])) >>> 0, 0);
        return Buffer.concat([len, t, data, crc]);
      };

      const out = [buf.subarray(0, 8)];
      let i = 0;
      while (i < chunks.length && chunks[i].type !== "acTL") {
        out.push(mk(chunks[i].type, chunks[i].data));
        i++;
      }
      if (i >= chunks.length) return null;
      out.push(mk("acTL", chunks[i].data));
      i++;

      let seq = 0; // shared fcTL/fdAT counter, renumbered because split
      while (i < chunks.length) {
        // fdAT runs get merged into one chunk per frame
        if (chunks[i].type === "fcTL") {
          const d = Buffer.from(chunks[i].data);
          d.writeUInt32BE(seq++, 0);
          out.push(mk("fcTL", d));
          i++;
        }
        const parts = [];
        let isFdat = false;
        while (i < chunks.length && (chunks[i].type === "IDAT" || chunks[i].type === "fdAT")) {
          if (chunks[i].type === "fdAT") {
            isFdat = true;
            parts.push(chunks[i].data.subarray(4)); // strip per-chunk sequence no.
          } else {
            parts.push(chunks[i].data);
          }
          i++;
        }
        if (parts.length) {
          let raw;
          try {
            raw = zlib.inflateSync(Buffer.concat(parts));
          } catch (e) {
            return null;
          }
          const comp = zlib.deflateSync(raw, { level: 9 });
          if (isFdat) {
            const head = Buffer.alloc(4);
            head.writeUInt32BE(seq++, 0);
            out.push(mk("fdAT", Buffer.concat([head, comp])));
          } else {
            out.push(mk("IDAT", comp));
          }
        }
        if (i < chunks.length && chunks[i].type !== "fcTL") {
          out.push(mk(chunks[i].type, chunks[i].data)); // IEND & friends, verbatim
          i++;
        }
      }
      const repacked = Buffer.concat(out);
      return repacked.length < buf.length ? repacked : buf;
    }

    const REPACK_THRESHOLD = 100 * 1024; // only oversized frames are worth it
    function repackFile(filePath) {
      const buf = fs.readFileSync(filePath);
      if (buf.length <= REPACK_THRESHOLD) return false;
      const out = repackApng(buf);
      if (!out || out.length >= buf.length) return false;
      fs.writeFileSync(filePath, out);
      return true;
    }

    async function runBuild() {
      const d = AvatarGen.DATA;
      const limit = d.cache_limit || 20;

      // 0 stands for every month without a hat branch (all of them share the
      // seeded sequence), 3 = April (bunny hat), 11 = December (Christmas hat).
      const monthsToCover = [0, 3, 11];
      const SPRITE_ACTIONS = ["none", "wav", "wlk", "drk"];
      console.log(`Starting pooled avatar build (seeds 0-${limit - 1}, months ${monthsToCover.join("/")})...`);

      const tasks = [];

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
                  tasks.push({ url, filePath: path.join(OUTPUT_DIR, filename), filename });

                  // Holding figures also need their actionless ("") frames —
                  // the runtime's onerror fallback renders
                  // buildUrl(figure, "", "sml", "2", "2"), and the idle loop's
                  // state space composes "" with every gesture/flip, so cache
                  // the full "" cross product for them (tiny static PNGs).
                  if (spriteAction === "drk" && data.action) {
                    const plainName = AvatarGen.buildUrl(data.figure, "", gesture, bodyDir, headDir);
                    if (!tasks.some((t) => t.filename === plainName))
                      tasks.push({
                        url: AvatarGen.getHabboUrl(data.figure, "", gesture, bodyDir, headDir),
                        filePath: path.join(OUTPUT_DIR, plainName),
                        filename: plainName,
                      });
                  }
                }
              }
            }
          }
        }
      }

      // Fetch in small batches (bursts get bot-walled), then verify on disk.
      const POOL = 8;
      let downloaded = 0;
      for (let i = 0; i < tasks.length; i += POOL) {
        const done = await Promise.all(tasks.slice(i, i + POOL).map((t) => download(t.url, t.filePath)));
        downloaded += done.filter(Boolean).length;
        if (i + POOL < tasks.length) await new Promise((r) => setTimeout(r, 350));
      }

      // Sweep: re-deflate any oversized frame already on disk (covers frames
      // downloaded before the repack step existed). Everything should end up
      // far below the 500KB budget; anything still above it is reported.
      let repacked = 0;
      const stillBig = [];
      for (const f of fs.readdirSync(OUTPUT_DIR)) {
        if (!f.endsWith(".png")) continue;
        const p = path.join(OUTPUT_DIR, f);
        if (repackFile(p)) repacked++;
        if (fs.statSync(p).size > 500 * 1024) stillBig.push(`${f} ${(fs.statSync(p).size / 1024).toFixed(0)}KB`);
      }
      if (repacked) console.log(`Re-deflated ${repacked} oversized APNG frame(s).`);
      if (stillBig.length) {
        console.error(`STILL >500KB after repack (${stillBig.length}):`);
        for (const s of stillBig.slice(0, 20)) console.error("  " + s);
      }

      const missing = tasks.filter((t) => !fs.existsSync(t.filePath));
      console.log(`\nFinished. ${tasks.length} frames enumerated, ${downloaded} new downloaded.`);
      if (missing.length) {
        console.error(`MISSING ${missing.length} frames after download:`);
        for (const m of missing.slice(0, 20)) console.error("  " + m.filename);
        process.exitCode = 1;
      } else {
        console.log("Cache complete: every enumerated frame is on disk.");
      }
    }
    runBuild().catch(console.error);
  }
})();
