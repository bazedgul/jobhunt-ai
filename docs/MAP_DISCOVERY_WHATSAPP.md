# Map Discovery WhatsApp & Direct Social Outreach Engine

> **Status**: Completed (Step 1-3 & Step 4 Server Code)
> **Type**: Lead Generation & High-Conversion B2B Outreach Extension
> **Scope**: Google Maps Lead Scraping + Automated Local Contact Verification & Multi-Channel Direct Outreach

---

## Table of Contents

1. [Overview](#overview)
2. [Outreach Philosophy (WhatsApp First)](#outreach-philosophy-whatsapp-first)
3. [Architecture Flow](#architecture-flow)
4. [Scraping & Contact Enrichment](#scraping--contact-enrichment)
5. [Intelligent Country Prepending Algorithm](#intelligent-country-prepending-algorithm)
6. [WhatsApp Status Verification Server](#whatsapp-status-verification-server)
   - [Setup Guide](#setup-guide)
   - [API Reference](#api-reference)
7. [Visual Guidelines & UI Aesthetics](#visual-guidelines--ui-aesthetics)

---

## Overview

Traditional B2B email outreach is increasingly saturated, suffering from low open rates (15-20%) and high spam filters. In 2026, **direct chat channels**—specifically **WhatsApp** and **Social Media DMs** (Facebook, Instagram, LinkedIn, X)—represent the highest-converting B2B channels for local service businesses (restaurants, dental clinics, salons, gyms).

This extension equips the **Map Discovery Engine** with:
1. **Raw Scraper Fallbacks**: Extracting raw phone numbers and `tel:` anchors directly from the Google Maps DOM.
2. **Website Contact Scraping**: Automated contact scraping during the analysis phase for social media hooks.
3. **Local WhatsApp Status Verification**: A 100% free Express service (`whatsapp-web.js`) checking if lead phone numbers are active on WhatsApp, without expensive third-party APIs.
4. **Emerald outreach UI**: Premium, high-converting outreach panel featuring pre-filled customizable scripts and click-to-chat triggers.

---

## Outreach Philosophy (WhatsApp First)

To maximize conversion and respect lead boundaries, we implement a strict **Priority Outreach Sequence**:

```
[ Lead Scraped ]
       │
       ├──► Has WhatsApp? (Emerald Pulse) ──► Direct WhatsApp DM (Casual, high response)
       │
       ├──► No WhatsApp but has Socials? ──► Instagram / Facebook / LinkedIn / X DM
       │
       └──► No Socials? ──► Direct Email Pitch (Professional / Formal)
```

---

## Architecture Flow

The system coordinates between three isolated execution contexts:

```
┌──────────────────────────┐      ┌──────────────────────────┐      ┌──────────────────────────┐
│  Google Maps Scraper     │      │   JobHunt-AI Core App    │      │ Local Verifier Server    │
│  (Chrome Extension Content)│    │   (React / Vite Panel)   │      │ (Node.js Express @3456)  │
└─────────────┬────────────┘      └────────────┬─────────────┘      └────────────┬─────────────┘
              │                                │                                 │
              │ Scrapes DOM for:               │                                 │
              │ - raw phone numbers            │                                 │
              │ - direct social URLs           │                                 │
              │                                │                                 │
              │ ───► Sends data to App ──────► │                                 │
                                               │                                 │
                                               │ Checks if phone is active       │
                                               │ ───► POST /check ─────────────► │
                                               │                                 │ Uses whatsapp-web.js
                                               │                                 │ with headless puppeteer
                                               │ ◄─── Responds { exists, jid } ◄─┤ to verify registry
                                               │
                                               ▼
                                  [ Renders Outreach Action ]
                                  - Emerald Pulse: WhatsApp Chat
                                  - Social DM Badges
```

---

## Scraping & Contact Enrichment

### 1. Extension Scraping (`extension/content/google-maps.js`)
* Extracts standard `phone` using class selector heuristics.
* **Robust Fallback**: Scrapes text nodes matching international phone regex patterns and scans `a[href^="tel:"]` attributes for embedded digits.
* Extracts primary social platforms (Facebook, Instagram, X/Twitter, LinkedIn) directly from listed metadata or links.

### 2. Website Contact Enrichment (`autoDiscoveryEngine.js`)
* Integrates `enrichClientContacts(business)` automatically during business analysis.
* Safely parses and injects discovered socials into `analysis.social_links`.

---

## Intelligent Country Prepending Algorithm

To resolve raw scraped phone numbers into valid `wa.me/` direct chat triggers without broken links, the system implements `cleanPhoneNumberForWhatsApp(phone, country)`:

* **PK Heuristic**: Detects Pakistan (+92 / 03...). Pre-fills PK country code `92`, strips leading zeros or `0092`.
* **UK Heuristic**: Detects UK (+44 / 07...). Pre-fills UK country code `44`, strips leading zero.
* **US/CA Heuristic**: Detects US/Canada (+1 / standard 10 digits). Pre-fills `1`.
* **Fallback**: Sanitizes the phone to absolute raw digits, retaining international country prefixes if already scraped.

---

## WhatsApp Status Verification Server

A local, lightweight server that connects to a real WhatsApp instance via headless Chromium. This ensures **100% free check costs** without relying on Twilio or official Meta Business APIs.

### Setup Guide

#### 1. Requirements
* Node.js v16+
* NPM

#### 2. Installation
Navigate to the server directory and install dependencies:
```bash
cd whatsapp-checker
npm install
```

#### 3. Start the Server
```bash
npm start
```

#### 4. Authenticate
Upon launching for the first time, a **QR Code** will be printed directly in your terminal.
1. Open WhatsApp on your mobile phone.
2. Go to **Settings > Linked Devices > Link a Device**.
3. Scan the terminal QR code.
4. Your session will be saved locally inside `.wwebjs_auth/`. You only need to scan this **once**.

---

### API Reference

#### 1. Health Status (`GET /health`)
Determines if the WhatsApp engine is authenticated and ready to handle queries.

* **URL**: `http://localhost:3456/health`
* **Response**:
```json
{
  "whatsappConnected": true,
  "status": "READY",
  "checksToday": 14,
  "remainingChecks": 486,
  "qr": null,
  "error": null
}
```

#### 2. Verify WhatsApp Registry (`POST /check`)
Checks if a phone number is registered with an active WhatsApp account.

* **URL**: `http://localhost:3456/check`
* **Payload**:
```json
{
  "phone": "+923001234567"
}
```
* **Success Response (Registered)**:
```json
{
  "success": true,
  "exists": true,
  "jid": "923001234567@c.us",
  "remainingChecks": 485
}
```
* **Success Response (Not Registered)**:
```json
{
  "success": true,
  "exists": false,
  "remainingChecks": 485
}
```
* **Error Response (Disconnected)**:
```json
// Status: 503 Service Unavailable
{
  "error": "WhatsApp client is not connected. Please scan the QR code first.",
  "status": "QR_READY"
}
```

---

## Visual Guidelines & UI Aesthetics

All outreach components are designed with elite Tailwind gradients, modern glassmorphism, responsive hover scales, and clean interactive feedback badges:

* **WhatsApp Trigger**: Highlights in an emerald/green layout (`bg-emerald-50 text-emerald-700 border-emerald-200`) with an active green pulse animation to indicate WhatsApp registry.
* **Social Badges**: Uses native platform brands (Instagram magenta/purple, LinkedIn blue, X/Twitter dark, Facebook blue) with a clean transition hover state.
* **One-Click Script Copy**: Premium copy triggers with tooltip states that notify the user when the casual hook script is copied.
