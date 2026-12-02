---
layout: post
title: "5 Months of Homelabbing: Lessons Learnt"
date: 2026-05-07
description: "Reflections on repurposing a decade-old gaming PC as a server, experience earned and the practical challenges of maintaining a private cloud."
tags: homelab truenas self-hosting open-source
pretty_table: true
toc:
  beginning: true
---

I've been tinkering with computers since I was practically a baby, but this specific machine holds a special place: at 13 years old, I begged my parents for a computer, and when they finally agreed, I chose every part and built it myself. It served as my primary machine through high school until I eventually moved to a laptop for high school, university and work.

Even when I moved to Barcelona in 2022, this desktop came with me. However, as life got busier, it sat unused, slowly collecting dust. Eventually, I decided to take it back to my parents' house, where I had a proper environment to set it up as a dedicated server (especially since TrueNAS requires a stable ethernet connection to function correctly).

The server has now been running for 5 months, after I officially kicked it off as a Christmas project. It has been a remarkably successful journey in self-hosting and digital sovereignty. After evaluating various Operating Systems like [Proxmox](https://www.proxmox.com/) (too virtualization-heavy for my needs) and [Unraid](https://unraid.net/), I settled on [TrueNAS](https://www.truenas.com/). It is free, robust, and perfectly tailored for my primary use case: secure data management and containerized services.

> **Update (November 2026):** I wrote this post at the five-month mark, and I've left the original framing intact. Two things have changed since then. First, I was wrong about adevenv — corrected in [adevenv: a correction](#adevenv-a-correction) below. Second, the [Deployed Applications](#deployed-applications) list now reflects a live scan of the box from **30 November 2026** (TrueNAS SCALE 25.10.8, "Bluefin") instead of what I thought was installed.

### Featured Services

While the lab hosts many tools, there are a few I find myself using daily:

- [**Navidrome**](https://www.navidrome.org/): My primary music streaming server, allowing me to carry my entire personal library wherever I go. On this box it is an on-demand app — it sleeps until something opens it, which keeps the power bill honest without giving up instant access.
- [**Jellyfin**](https://jellyfin.org/): The media backbone of the whole setup — the music and video library that everything else on the media side (Navidrome, TinyMediaManager, the Stremio stack) ultimately orbits.
- [**Piik**](https://github.com/TNTcraftHIM/Piik): Private screen sharing with friends — game streams, movie nights, watch-together in the browser. One of the quiet perks of having the box at home: the "hang out" server is always on.
- **Castellano**: My Spanish-learning web app — the project that reminded me the lab is for more than my own projects.

## adevenv: A Correction

I need to correct something in the original version of this post. It presented adevenv as a working part of the setup, and I let that claim stand. It was wrong, and I own that.

The backstory is still true: I was in the middle of migrating my main laptop from Windows to Linux, which stalled many of my Docker-based projects, and I wanted a development environment that wouldn't stop just because a machine was off. That is how adevenv was born — a custom remote development environment based on [Docker-in-Docker](https://docs.docker.com/resources/design/engine/docker-in-docker/). But the part where "I can just log in from the browser and focus entirely on writing" was written in the hopeful tense, and it never actually happened.

The real story is that adevenv is incompatible with TrueNAS SCALE. The container never played nicely with how middlewared manages the runtime underneath it, and eventually the image and container crashed and got corrupted. What I was left with was an unusable environment and a pile of orphaned volumes.

So this is what I did about it. I stopped fighting it: development work (including this site) now lives in a plain Debian container on the same box, and adevenv itself was removed completely — the app, the containers, the image, the orphaned volumes. A live scan of the box confirms nothing remains: no app entry, no container, no image, no dataset.

The lesson I should have written in the first version: don't put a service in the list the moment you decide you want it to be there. Verify it actually works, then claim it.

## Hardware Specifications

- **CPU:** Intel Core i7-4790 @ 3.60GHz
- **Motherboard:** Asus Z97-C
- **RAM:** 16GB DDR3
- **Power Supply:** EVGA Supernova 750GA (750W 80 Plus Gold Modular)
- **Storage Strategy:**
  - **Main:** 1TB SATA SSD (High performance for active services)
  - **Local Mirror:** 1TB HDD (Data is replicated from the SSD for local redundancy)
  - **Cloud Offsite:** Encrypted backups to Google Drive for disaster recovery.

## Efficiency & Power Consumption

One concern with older hardware is power efficiency. While the i7-4790 has a **TDP of 84W**, the actual consumption is much lower because most services remain idle until accessed.

Furthermore, the **EVGA Gold-rated power supply** operates at peak efficiency when the load is around 15-40%, which aligns perfectly with the server's typical draw.

Telemetry from a one-month period shows the system is remarkably efficient: with a mean CPU usage of only **2.47%** and a mean system load average of **0.3**, the server is utilizing less than **4% of its 8-thread capacity** on average.

### Cost Analysis & Cloud Comparison

At these low load levels, the system draws significantly less than its peak. Estimating an average idle/low-load draw of ~40W for the whole system (including disks and fans) at a cost of **0.2€/kWh**:

- **Daily Consumption:** ~0.96 kWh
- **Daily Cost:** ~0.19 €
- **Monthly Cost:** ~5.76 €

To put this in perspective, a commercial Virtual Private Server (VPS) with similar specifications (16GB RAM, 4 vCPUs, and 1TB SSD) would cost significantly more:

| Provider              | vCPU / RAM    | Storage           | Est. Monthly Cost         |
| :-------------------- | :------------ | :---------------- | :------------------------ |
| **Homelab (This PC)** | 4C/8T / 16GB  | 1TB SSD + 1TB HDD | **~5.76 €** (Electricity) |
| **Contabo**           | 6 vCPU / 18GB | 1TB SSD           | ~14.00 €                  |
| **Hetzner**           | 8 vCPU / 16GB | 1TB SSD (Block)   | ~73.00 €                  |
| **DigitalOcean**      | 8 vCPU / 16GB | 1TB SSD (Block)   | ~160.00 €+                |

Beyond the raw savings, the homelab provides **"Bare Metal" performance** without shared resources, a secondary 1TB HDD for local backups that would cost even more in the cloud, and the absolute privacy of keeping data within my own four walls.

## Deployed Applications

The inventory below comes from a live scan of the box on **30 November 2026** — 25 installed apps. Keeping the list this way is the point: the box and the blog stop drifting apart, because every entry is what the box reported at that moment — including what is sleeping and what is stopped, not just what I like to think about.

### Always Running

| Application                                                     | Description                                                                                         |
| :-------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------- |
| [**Jellyfin**](https://jellyfin.org/)                           | Media server for the music and video library.                                                       |
| [**RustDesk**](https://rustdesk.com/) (plus relay)              | Remote desktop into the house.                                                                      |
| [**BentoPDF**](https://github.com/bento-pdf/bento-pdf)          | Web-based PDF manipulation tools.                                                                   |
| [**authentik**](https://goauthentik.io/)                        | Identity provider and SSO solution (auth.claramunt.es).                                             |
| [**Piik**](https://github.com/TNTcraftHIM/Piik)                 | Private screen sharing / watch-together for friends.                                                |
| **Castellano**                                                  | My Spanish-learning web app.                                                                        |
| **Stremio stack** (AIOStreams, moisa-addon, TorrServer, Shlink) | Streaming add-ons and a link shortener for the media side.                                          |
| **Jellyfin precache**                                           | Warms up stream lists on demand when a title is opened.                                             |
| **CoreDNS** (localdns)                                          | Split-horizon DNS for the LAN and Tailscale.                                                        |
| **VPN stack** (OpenFortiVPN + relays)                           | BSC access.                                                                                         |
| [**Hermes Agent**](https://hermes-agent.nousresearch.com/)      | Home for my AI agent — a Debian container, and the new home of this site's development environment. |

### On Demand — Asleep Until Accessed

The box runs a small gatekeeper that wakes a sleeping app the moment something hits it, which is a big part of why the power numbers above stay so low:

| Application                                               | Description                                     |
| :-------------------------------------------------------- | :---------------------------------------------- |
| [**Navidrome**](https://www.navidrome.org/)               | Music streaming server for my personal library. |
| [**qBittorrent**](https://www.qbittorrent.org/)           | Torrent client.                                 |
| [**Minecraft**](https://www.minecraft.net/)               | Game server.                                    |
| [**TinyMediaManager**](https://www.tinymediamanager.org/) | Media library management.                       |
| [**slskd**](https://slskd.org/)                           | SoulSeek sharing.                               |

### Installed, Currently Stopped

These are still installed on the box but are currently torn down (no running containers); they need to be brought back before they are usable again:

| Application                                                    | Description                                          |
| :------------------------------------------------------------- | :--------------------------------------------------- |
| [**Immich**](https://immich.app/)                              | High-performance self-hosted photo and video backup. |
| [**Nextcloud**](https://nextcloud.com/)                        | File sync and storage.                               |
| [**Paperless-ngx**](https://docs.paperless-ngx.com/)           | Document management system for a paperless office.   |
| [**Jitsi**](https://jitsi.org/)                                | Video calls.                                         |
| [**Heimdall**](https://heimdall.rocks/)                        | Dashboard.                                           |
| [**Kanidm**](https://kanidm.com/)                              | Identity management.                                 |
| [**Collabora**](https://www.collaboraoffice.com/)              | Online office suite (Nextcloud's companion).         |
| [**Paperless-ai**](https://github.com/ciuraniuss/paperless-ai) | AI-powered document extraction for Paperless.        |

Beyond the apps, the box itself runs [Tailscale](https://tailscale.com/) (the mesh VPN everything is reachable through) and a token-managed [Cloudflare Tunnel](https://github.com/cloudflare/cloudflared) for the public entry points, which are fronted by Cloudflare Access into authentik. Two entries from the original table are no longer installed: the **cloudflared** app (the tunnel now runs as a host-level process on the box) and [**AFFiNE**](https://affine.pro/).

## Next Steps

While the server is stable, I am constantly looking to improve its security and usability. My immediate focus is on:

- **Full SSL/TLS Integration:** I plan to use [**Cloudflare**](https://www.cloudflare.com/) to manage certificates and provide secure HTTPS connections for the **TrueNAS WebUI** and every public service.
- **Advanced Identity Management:** I aim to refine my [**authentik**](https://goauthentik.io/) setup to achieve true **Single Sign-On (SSO)** across all deployed services. A key goal is to eliminate redundant logins; currently, accessing services from outside the network via **Cloudflare Access** sometimes results in "double authentication" (once for the tunnel and again for the service). I am working on integrating these layers so that a single identity check is sufficient.
- **Improved Service Routing:** the scan still shows plenty of services listening on raw ports, which is a practice that poses a security risk. I want to move to unified, label-based routing with [**Traefik**](https://traefik.io/) so that exposing individual ports stops being the default.
- **Automated Service Updates:** Many of the services I host receive almost daily updates. I plan to implement an automation pipeline to handle these updates periodically, ensuring that I am always running the latest features and security patches without the need for constant manual intervention.
- **Proactive Monitoring & Alerting:** I intend to set up a comprehensive monitoring system to track the health and uptime of all deployed services. By implementing an alerting system (via email or a similar service), I will be notified immediately of any service failures, allowing me to restore them quickly and maintain high availability for my lab.
- **Reconcile the Stopped Apps:** the November scan found several former daily drivers (Immich, Nextcloud, Paperless-ngx, Jitsi) currently torn down. The honest move is to make a decision for each one — bring it back, or retire it for good — and let the inventory reflect that decision.

## Conclusions

Building this server has opened an entirely new world for me. Instead of looking for paid or proprietary hosted services, my first instinct is now to search for self-hosted, open-source alternatives. This shift has not only given me more control over my digital life but has also made me a more active participant in the open-source community.

If you are considering starting your own adventure into homelabbing, I really encourage you to do it. You don't need expensive server racks or the latest hardware to begin; a simple, old laptop is more than enough. Many systems, including TrueNAS, can run on very modest equipment. The real value isn't in the specs, but in the experience of tinkering, learning, and finally owning your own data. And, as the adevenv episode taught me: half of that value is keeping the record straight — about what is actually running, what is broken, and where I was wrong.
