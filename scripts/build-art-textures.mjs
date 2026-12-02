#!/usr/bin/env node
/**
 * Offline procedural art texture baker using Playwright Chromium + WebGL2 + Canvas2D.
 * Zero extra npm dependencies.
 *
 * Generates:
 *   1. public/textures/earth/{day_2k,normal_2k,mask_1k,night_2k,clouds_2k}.webp (<= 0.95 MB total)
 *   2. public/textures/pbr/limestone/diffuse.webp (ashlar travertine blocks)
 *   3. public/textures/pbr/{marble,basalt,sand}/{diffuse,nor_gl,rough}.webp (1K seamless PBR)
 *
 * Usage: node scripts/build-art-textures.mjs
 */

import { mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'

const ROOT = process.cwd()
const EARTH_DIR = path.join(ROOT, 'public', 'textures', 'earth')
const PBR_DIR = path.join(ROOT, 'public', 'textures', 'pbr')

// Detailed continent & island polygons [lon, lat] in degrees for accurate equirectangular projection.
const CONTINENT_POLYGONS = [
  // Eurasia main landmass (Iberia -> Europe -> Scandinavia -> Siberia -> Chukotka -> Kamchatka -> East Asia -> Indochina -> India -> Arabia -> Levant -> Anatolia -> Balkans -> Italy)
  [
    [-9.3, 38.7], [-9.0, 43.0], [-2.0, 43.4], [-4.5, 48.4], [1.5, 50.9], [4.5, 52.5], [8.5, 54.0],
    [8.2, 57.0], [10.6, 57.7], [12.0, 55.5], [5.2, 60.4], [6.5, 63.2], [14.5, 67.5], [20.0, 70.2],
    [28.5, 71.1], [32.0, 69.5], [40.0, 67.5], [44.0, 66.0], [50.0, 68.5], [60.0, 69.8], [68.0, 71.5],
    [73.0, 73.0], [82.0, 73.5], [95.0, 76.2], [104.3, 77.7], [114.0, 74.0], [126.0, 73.5], [140.0, 72.8],
    [158.0, 70.8], [178.0, 66.5], [171.0, 62.5], [163.0, 59.5], [156.8, 51.0], [161.5, 56.5], [155.0, 60.0],
    [144.0, 59.3], [137.0, 54.5], [141.0, 53.0], [136.0, 45.0], [131.5, 42.8], [129.2, 35.1], [126.5, 34.8],
    [126.6, 37.6], [124.2, 39.9], [121.8, 38.9], [122.0, 40.8], [119.5, 39.8], [117.8, 39.0], [120.0, 37.3],
    [122.7, 37.4], [120.4, 35.9], [119.5, 34.5], [121.9, 31.3], [121.5, 29.8], [120.5, 27.5], [118.2, 24.5],
    [114.2, 22.3], [110.4, 20.2], [108.0, 21.5], [106.8, 20.8], [109.2, 13.0], [107.0, 10.4], [104.8, 8.6],
    [102.5, 12.5], [100.3, 13.5], [100.0, 9.0], [103.8, 1.3], [100.2, 5.4], [98.3, 8.0], [96.5, 16.5],
    [94.3, 16.0], [92.2, 21.2], [89.5, 22.0], [85.0, 19.5], [80.3, 13.1], [77.5, 8.1], [76.2, 9.9],
    [72.8, 19.1], [69.0, 22.5], [67.0, 24.8], [62.0, 25.2], [57.1, 25.8], [54.5, 24.4], [51.5, 25.3],
    [48.5, 29.9], [50.8, 28.8], [56.3, 26.2], [59.8, 22.5], [54.0, 17.0], [45.0, 12.8], [43.4, 12.6],
    [39.2, 21.5], [34.8, 29.5], [32.6, 29.9], [35.5, 33.0], [36.0, 36.8], [27.2, 37.0], [26.2, 40.0],
    [29.0, 41.2], [23.8, 38.0], [22.5, 36.5], [19.5, 40.5], [13.8, 45.6], [12.3, 44.5], [16.0, 41.2],
    [18.4, 40.1], [15.6, 38.0], [12.5, 41.8], [9.0, 44.4], [5.4, 43.3], [3.1, 42.4], [-0.4, 38.3],
    [-5.6, 36.0], [-8.9, 37.0],
  ],
  // Great Britain
  [[-5.5, 50.1], [-4.5, 51.4], [-5.2, 52.0], [-3.2, 53.4], [-4.9, 55.0], [-6.2, 56.8], [-5.0, 58.6], [-2.0, 57.7], [-2.5, 56.0], [0.2, 53.6], [1.7, 52.6], [1.3, 51.1], [-1.5, 50.7]],
  // Ireland
  [[-10.2, 51.8], [-9.8, 54.2], [-7.5, 55.2], [-5.6, 54.6], [-6.2, 53.3], [-6.4, 52.2], [-8.5, 51.6]],
  // Sicily & Sardinia & Corsica
  [[12.4, 37.8], [15.6, 38.2], [15.1, 36.7], [13.2, 37.3]],
  [[8.3, 39.0], [8.5, 41.2], [9.6, 41.1], [9.6, 39.2]],
  // Japan: Hokkaido, Honshu, Shikoku, Kyushu
  [[140.1, 41.5], [141.6, 45.4], [145.5, 43.3], [143.2, 42.0]],
  [[130.9, 33.9], [132.5, 34.4], [135.5, 34.6], [137.0, 34.7], [139.8, 35.6], [140.9, 36.2], [141.5, 41.2], [139.8, 40.8], [138.8, 37.9], [136.6, 36.8], [133.2, 35.5], [131.0, 34.4]],
  [[130.2, 31.2], [131.8, 32.0], [131.6, 33.6], [129.8, 33.3], [129.6, 32.2]],
  // Sakhalin, Taiwan, Hainan, Sri Lanka
  [[141.8, 46.0], [143.5, 46.5], [142.8, 54.2], [141.7, 53.5]],
  [[120.2, 22.0], [120.5, 24.4], [121.6, 25.2], [121.8, 24.3], [120.9, 22.0]],
  [[108.7, 18.4], [109.4, 19.9], [110.9, 19.7], [110.1, 18.2]],
  [[79.8, 9.6], [81.7, 7.6], [80.6, 6.0], [79.8, 7.2]],
  // Sumatra, Java, Borneo, Sulawesi, Luzon, Mindanao, New Guinea
  [[95.3, 5.5], [99.5, 3.6], [104.5, -1.5], [105.8, -5.9], [102.2, -4.0], [97.5, 1.5]],
  [[105.3, -6.2], [114.5, -7.8], [114.2, -8.6], [106.2, -7.2]],
  [[109.0, 1.5], [115.2, 6.8], [118.8, 5.2], [117.5, -3.5], [111.5, -3.3]],
  [[119.0, -5.5], [121.5, -4.0], [125.0, 1.5], [121.5, 1.2], [119.2, -1.0]],
  [[119.8, 18.5], [122.3, 18.2], [123.9, 13.2], [121.0, 13.7], [120.0, 15.8]],
  [[122.0, 7.0], [126.5, 8.8], [126.2, 5.6], [123.5, 6.0]],
  [[131.0, -1.5], [138.0, -1.8], [145.5, -6.5], [150.5, -10.5], [143.0, -8.8], [137.0, -5.0]],
  // Africa
  [
    [-17.5, 14.7], [-16.5, 21.0], [-13.2, 27.6], [-6.0, 35.8], [3.0, 36.8], [10.5, 37.2],
    [11.5, 33.2], [20.0, 32.5], [25.0, 31.6], [32.5, 31.3], [34.5, 27.8], [38.0, 21.0],
    [43.3, 12.6], [51.3, 11.9], [49.0, 6.0], [41.5, -1.5], [39.5, -6.5], [40.5, -15.0],
    [35.0, -20.0], [32.8, -26.0], [28.0, -33.0], [20.0, -34.8], [18.3, -34.0], [15.0, -26.0],
    [12.0, -15.5], [12.3, -6.0], [9.4, 0.5], [9.2, 4.1], [3.4, 6.4], [-4.0, 5.2], [-8.0, 4.5],
    [-13.5, 9.0], [-16.5, 12.5],
  ],
  // Madagascar
  [[43.3, -25.1], [44.2, -20.0], [47.5, -14.5], [49.4, -12.0], [50.4, -15.5], [47.5, -24.8]],
  // Australia & Tasmania & New Zealand
  [
    [113.5, -22.5], [116.5, -20.5], [122.2, -17.9], [129.0, -14.5], [131.0, -12.4], [136.8, -12.3],
    [136.0, -15.0], [140.5, -17.5], [142.5, -10.8], [145.5, -15.5], [150.5, -22.5], [153.6, -28.2],
    [151.3, -33.9], [149.9, -37.5], [145.0, -38.5], [138.5, -35.5], [135.5, -34.8], [129.0, -31.8],
    [122.0, -33.9], [115.1, -34.3], [115.8, -31.9], [114.1, -27.5],
  ],
  [[144.7, -40.8], [148.2, -40.8], [147.5, -43.5], [145.2, -42.8]],
  [[172.7, -34.5], [178.5, -37.7], [175.2, -41.5], [174.0, -39.0]],
  [[166.5, -46.2], [173.8, -41.2], [174.2, -42.5], [169.5, -46.6]],
  // North & Central America
  [
    [-168.0, 65.6], [-166.0, 60.0], [-162.5, 55.2], [-152.0, 59.5], [-145.0, 60.5], [-135.0, 57.5],
    [-128.0, 51.5], [-124.5, 48.3], [-124.2, 41.8], [-122.5, 37.8], [-117.1, 32.5], [-114.5, 31.5],
    [-110.0, 23.0], [-112.5, 29.0], [-105.5, 20.5], [-96.5, 15.8], [-87.5, 12.5], [-83.0, 9.0],
    [-77.5, 8.5], [-80.0, 9.5], [-83.5, 14.5], [-88.2, 15.9], [-87.0, 21.5], [-90.5, 21.0],
    [-96.2, 19.2], [-97.2, 26.0], [-90.0, 29.2], [-83.0, 29.0], [-81.8, 25.0], [-80.1, 25.8],
    [-81.4, 30.7], [-75.5, 35.2], [-74.0, 40.6], [-70.0, 41.8], [-66.9, 44.9], [-60.0, 46.5],
    [-64.5, 48.8], [-56.0, 52.0], [-61.5, 58.0], [-66.5, 62.5], [-77.5, 62.5], [-79.5, 51.5],
    [-94.0, 58.8], [-92.0, 64.0], [-82.0, 69.5], [-95.0, 71.0], [-110.0, 68.5], [-125.0, 70.5],
    [-141.0, 70.0], [-156.5, 71.3], [-166.0, 68.3],
  ],
  // Cuba & Hispaniola & Baffin & Victoria & Ellesmere
  [[-84.9, 21.9], [-79.0, 23.1], [-74.2, 20.2], [-77.5, 19.9], [-82.5, 22.0]],
  [[-74.4, 18.5], [-71.8, 19.9], [-68.3, 18.6], [-71.4, 17.6]],
  [[-78.0, 64.0], [-64.0, 63.0], [-68.0, 71.0], [-85.0, 73.5], [-82.0, 69.0]],
  [[-118.0, 70.5], [-105.0, 69.0], [-104.0, 72.5], [-115.0, 73.0]],
  // Greenland & Iceland & Svalbard
  [[-51.0, 60.0], [-43.0, 60.1], [-32.0, 68.5], [-20.0, 72.5], [-18.0, 77.5], [-26.0, 82.8], [-54.0, 82.2], [-70.0, 77.5], [-56.0, 72.0], [-53.5, 65.0]],
  [[-24.4, 65.5], [-18.0, 66.2], [-13.6, 65.0], [-15.2, 64.2], [-22.7, 63.8]],
  [[11.0, 77.0], [22.0, 77.5], [20.0, 80.5], [11.5, 79.8]],
  // South America
  [
    [-77.5, 8.5], [-75.5, 10.5], [-71.5, 12.2], [-66.5, 10.6], [-61.5, 10.2], [-52.0, 4.5],
    [-49.5, 0.5], [-42.0, -2.5], [-34.8, -6.5], [-35.2, -9.5], [-38.5, -13.0], [-40.0, -20.5],
    [-43.2, -23.0], [-48.5, -27.5], [-53.4, -33.7], [-57.5, -35.5], [-62.0, -40.5], [-65.2, -43.0],
    [-67.5, -46.5], [-68.5, -52.5], [-66.0, -54.8], [-71.0, -55.2], [-75.0, -52.0], [-74.5, -45.5],
    [-73.2, -39.5], [-71.6, -33.0], [-70.5, -18.5], [-77.2, -12.0], [-81.3, -4.7], [-79.8, -2.2],
    [-78.0, 4.0],
  ],
  // Antarctica continent rim
  [
    [-180, -78], [-155, -77], [-135, -74], [-105, -73], [-75, -73], [-62, -63.5], [-57, -64.5],
    [-60, -72], [-40, -77], [-15, -72], [10, -70], [40, -68], [70, -68], [100, -66],
    [135, -66.5], [165, -71], [170, -77], [180, -78], [180, -90], [-180, -90],
  ],
]

// Major mountain spines [lon, lat, radiusLon, radiusLat, angleDeg, elevation]
const MOUNTAIN_SPINES = [
  [85, 32, 22, 7, -12, 1.0],   // Himalayas / Tibetan Plateau
  [73, 37, 10, 5, 25, 0.88],   // Pamir / Karakoram / Hindu Kush
  [84, 42, 14, 4, 8, 0.72],    // Tian Shan
  [90, 48, 12, 4, -20, 0.6],   // Altai
  [44, 42, 7, 2.5, -28, 0.68], // Caucasus
  [49, 33, 8, 3.5, -38, 0.56], // Zagros
  [10, 46.5, 7, 2.2, 15, 0.65],// Alps
  [14, 64, 4, 8, 22, 0.48],    // Scandinavian Mountains
  [59, 59, 2.5, 11, 5, 0.36],  // Urals
  [135, 64, 14, 5, 18, 0.52],  // Verkhoyansk / Chersky
  [39, 9, 5, 6, 12, 0.58],     // Ethiopian Highlands
  [-4, 32, 8, 2.5, 15, 0.48],  // Atlas Mountains
  [-114, 48, 6, 16, -24, 0.76],// Canadian/US Rockies & Sierra Nevada
  [-102, 22, 4, 9, -25, 0.58], // Sierra Madre
  [-72, -16, 4.5, 18, -14, 0.92], // Central Andes
  [-71, -38, 3.0, 14, 4, 0.78],   // Southern Andes
  [-42, 71, 10, 10, 0, 0.72],  // Greenland Ice Dome
  [20, -82, 95, 7, 0, 0.75],   // East Antarctic Ice Dome
]

// Major desert cores [lon, lat, rxDeg, ryDeg, strength]
const DESERT_ZONES = [
  [12, 23, 28, 10, 1.0],    // Sahara
  [46, 23, 12, 8, 0.95],    // Arabian Desert
  [56, 33, 9, 5, 0.78],     // Iranian Plateau / Lut
  [64, 41, 10, 5, 0.74],    // Karakum / Kyzylkum
  [82, 39, 9, 4, 0.85],     // Taklamakan
  [104, 42, 13, 5, 0.78],   // Gobi
  [71, 27, 5, 4, 0.76],     // Thar
  [-113, 33, 6, 6, 0.78],   // Sonoran / Mojave
  [-70, -23, 2.5, 7, 0.82], // Atacama
  [17, -23, 4, 7, 0.72],    // Namib / Kalahari
  [129, -24, 14, 8, 0.86],  // Australian Outback
]

// Global metro night-light hubs [lon, lat, spreadPx, dotCount, strength]
const NIGHT_HUBS = [
  [121.5, 31.2, 26, 60, 0.98], [118.8, 32.0, 18, 36, 0.84], [120.2, 30.2, 16, 32, 0.82],
  [116.4, 39.9, 28, 62, 0.98], [120.4, 36.1, 17, 30, 0.78], [113.4, 22.8, 24, 54, 0.96],
  [121.5, 25.0, 12, 24, 0.82], [114.3, 30.6, 18, 36, 0.82], [108.9, 34.3, 16, 28, 0.76],
  [104.1, 30.6, 20, 40, 0.86], [126.6, 45.8, 16, 26, 0.74], [123.4, 41.8, 18, 30, 0.78],
  [100.2, 25.6, 10, 18, 0.58], [109.5, 18.3, 9, 14, 0.58], [91.1, 29.6, 8, 12, 0.48],
  [139.7, 35.7, 24, 56, 1.0], [135.7, 35.0, 20, 44, 0.92], [130.4, 33.6, 13, 22, 0.76],
  [141.3, 43.1, 10, 16, 0.62], [127.0, 37.6, 18, 38, 0.92], [129.0, 35.2, 12, 22, 0.78],
  [103.8, 1.35, 14, 26, 0.88], [100.5, 13.8, 16, 30, 0.78], [121.0, 14.6, 14, 24, 0.78],
  [106.8, -6.2, 18, 34, 0.82], [105.8, 21.0, 12, 22, 0.74], [106.7, 10.8, 12, 22, 0.76],
  [77.2, 28.6, 28, 56, 0.9], [72.9, 19.1, 18, 36, 0.84], [77.6, 13.0, 16, 28, 0.76],
  [88.4, 22.6, 16, 28, 0.78], [67.0, 24.9, 14, 24, 0.74], [74.3, 31.5, 16, 28, 0.76],
  [2.35, 48.86, 24, 54, 0.98], [-0.1, 51.5, 22, 48, 0.96], [5.8, 51.3, 24, 52, 0.94],
  [9.2, 45.5, 22, 46, 0.9], [12.5, 41.9, 15, 28, 0.78], [-3.7, 40.4, 16, 30, 0.8],
  [2.2, 41.4, 13, 24, 0.76], [13.4, 52.5, 18, 34, 0.82], [18.1, 59.3, 12, 22, 0.7],
  [37.6, 55.8, 24, 48, 0.88], [30.3, 59.9, 14, 24, 0.74], [29.0, 41.0, 18, 36, 0.86],
  [21.0, 52.2, 16, 28, 0.76], [-21.9, 64.1, 8, 12, 0.64], [44.8, 41.7, 9, 14, 0.62],
  [31.2, 30.0, 20, 42, 0.92], [46.7, 24.7, 15, 26, 0.84], [55.3, 25.3, 16, 30, 0.88],
  [51.4, 35.7, 16, 30, 0.82], [3.4, 6.5, 14, 24, 0.72], [28.0, -26.2, 16, 30, 0.76],
  [18.4, -33.9, 13, 24, 0.78], [36.8, -1.3, 12, 20, 0.66], [-7.6, 33.6, 14, 24, 0.74],
  [151.2, -33.9, 16, 32, 0.88], [145.0, -37.8, 14, 26, 0.78], [153.0, -27.5, 11, 18, 0.7],
  [115.9, -31.9, 10, 14, 0.62], [174.8, -36.8, 10, 16, 0.66], [-157.8, 21.3, 10, 18, 0.78],
  [-74.0, 40.7, 28, 60, 1.0], [-77.0, 38.9, 18, 34, 0.86], [-80.2, 25.8, 16, 30, 0.82],
  [-87.6, 41.9, 24, 48, 0.9], [-79.4, 43.7, 18, 34, 0.84], [-96.8, 32.8, 24, 44, 0.86],
  [-118.2, 34.0, 22, 46, 0.94], [-122.4, 37.8, 16, 32, 0.86], [-122.3, 47.6, 14, 24, 0.76],
  [-84.4, 33.7, 18, 32, 0.82], [-99.1, 19.4, 20, 38, 0.86], [-46.6, -23.5, 22, 44, 0.9],
  [-43.2, -22.9, 14, 26, 0.8], [-58.4, -34.6, 18, 32, 0.84], [-70.7, -33.4, 12, 22, 0.72],
  [-74.1, 4.7, 12, 20, 0.68], [-77.0, -12.0, 12, 20, 0.68],
]

const NIGHT_CORRIDORS = [
  [[116.4, 39.9], [121.5, 31.2]],
  [[121.5, 31.2], [113.4, 22.8]],
  [[114.3, 30.6], [104.1, 30.6]],
  [[116.4, 39.9], [123.4, 41.8]],
  [[135.7, 35.0], [139.7, 35.7]],
  [[-0.1, 51.5], [2.35, 48.86]],
  [[2.35, 48.86], [9.2, 45.5]],
  [[5.8, 51.3], [13.4, 52.5]],
  [[9.2, 45.5], [12.5, 41.9]],
  [[31.2, 30.0], [32.6, 25.7]],
  [[-71.1, 42.3], [-77.0, 38.9]],
  [[-74.0, 40.7], [-87.6, 41.9]],
  [[-87.6, 41.9], [-96.8, 32.8]],
  [[-122.4, 37.8], [-118.2, 34.0]],
  [[-46.6, -23.5], [-43.2, -22.9]],
  [[77.2, 28.6], [88.4, 22.6]],
]

async function launchBrowser() {
  const launchArgs = [
    '--use-gl=angle',
    '--use-angle=swiftshader-webgl',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
  ]
  const preferredChannel = process.platform === 'win32' ? 'msedge' : ''
  if (preferredChannel) {
    try {
      return await chromium.launch({ channel: preferredChannel, headless: true, args: launchArgs })
    } catch {
      /* fallback */
    }
  }
  return chromium.launch({ headless: true, args: launchArgs })
}

function saveDataUrl(dataUrl, outPath) {
  const base64 = dataUrl.split(',')[1]
  const buf = Buffer.from(base64, 'base64')
  writeFileSync(outPath, buf)
  return buf.length
}

function dirBytes(dir) {
  let total = 0
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) total += dirBytes(full)
    else if (entry.isFile()) total += statSync(full).size
  }
  return total
}

async function bakeEarthTextures(page) {
  mkdirSync(EARTH_DIR, { recursive: true })

  const results = await page.evaluate(
    ({ continents, mountains, deserts, nightHubs, nightCorridors }) => {
      const W = 2048
      const H = 1024

      // 1. Rasterize base land mask + blurred bathymetry + mountain/desert field onto offscreen canvas
      const baseCanvas = document.createElement('canvas')
      baseCanvas.width = W
      baseCanvas.height = H
      const bctx = baseCanvas.getContext('2d')

      // Clear: R=0 (ocean), G=0 (elevation), B=0 (desert)
      bctx.fillStyle = 'rgb(0, 0, 0)'
      bctx.fillRect(0, 0, W, H)

      const project = (lon, lat) => [((lon + 180) / 360) * W, ((90 - lat) / 180) * H]

      const drawPoly = (ctx, coords) => {
        ctx.beginPath()
        for (let i = 0; i < coords.length; i += 1) {
          const [x, y] = project(coords[i][0], coords[i][1])
          if (i === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.closePath()
      }

      // First pass: wide blurred continental shelf in R channel using a temp canvas
      const shelfCanvas = document.createElement('canvas')
      shelfCanvas.width = W
      shelfCanvas.height = H
      const sctx = shelfCanvas.getContext('2d')
      sctx.fillStyle = '#000'
      sctx.fillRect(0, 0, W, H)
      sctx.filter = 'blur(34px)'
      sctx.fillStyle = '#ffffff'
      for (const poly of continents) {
        drawPoly(sctx, poly)
        sctx.fill()
      }
      sctx.filter = 'none'

      // Crisp land mask canvas
      const landCanvas = document.createElement('canvas')
      landCanvas.width = W
      landCanvas.height = H
      const lctx = landCanvas.getContext('2d')
      lctx.fillStyle = '#000'
      lctx.fillRect(0, 0, W, H)
      lctx.filter = 'blur(1.5px)'
      lctx.fillStyle = '#ffffff'
      for (const poly of continents) {
        drawPoly(lctx, poly)
        lctx.fill()
      }
      lctx.filter = 'none'

      // Mountain spine canvas
      const mtnCanvas = document.createElement('canvas')
      mtnCanvas.width = W
      mtnCanvas.height = H
      const mctx = mtnCanvas.getContext('2d')
      mctx.fillStyle = '#000'
      mctx.fillRect(0, 0, W, H)
      for (const [lon, lat, rxDeg, ryDeg, angleDeg, elev] of mountains) {
        const [cx, cy] = project(lon, lat)
        const rx = (rxDeg / 360) * W
        const ry = (ryDeg / 180) * H
        mctx.save()
        mctx.translate(cx, cy)
        mctx.rotate((angleDeg * Math.PI) / 180)
        const g = mctx.createRadialGradient(0, 0, 0, 0, 0, 1)
        g.addColorStop(0, `rgba(255,255,255,${elev})`)
        g.addColorStop(0.5, `rgba(255,255,255,${elev * 0.55})`)
        g.addColorStop(1, 'rgba(255,255,255,0)')
        mctx.scale(rx, ry)
        mctx.fillStyle = g
        mctx.beginPath()
        mctx.arc(0, 0, 1, 0, Math.PI * 2)
        mctx.fill()
        mctx.restore()
      }

      // Desert zones canvas
      const desCanvas = document.createElement('canvas')
      desCanvas.width = W
      desCanvas.height = H
      const dctx = desCanvas.getContext('2d')
      dctx.fillStyle = '#000'
      dctx.fillRect(0, 0, W, H)
      for (const [lon, lat, rxDeg, ryDeg, strength] of deserts) {
        const [cx, cy] = project(lon, lat)
        const rx = (rxDeg / 360) * W
        const ry = (ryDeg / 180) * H
        dctx.save()
        dctx.translate(cx, cy)
        dctx.scale(rx, ry)
        const g = dctx.createRadialGradient(0, 0, 0, 0, 0, 1)
        g.addColorStop(0, `rgba(255,255,255,${strength})`)
        g.addColorStop(0.65, `rgba(255,255,255,${strength * 0.45})`)
        g.addColorStop(1, 'rgba(255,255,255,0)')
        dctx.fillStyle = g
        dctx.beginPath()
        dctx.arc(0, 0, 1, 0, Math.PI * 2)
        dctx.fill()
        dctx.restore()
      }

      // Pack into baseCanvas: R=landMask, G=shelfDist, B=mountain, A=desert
      const landData = lctx.getImageData(0, 0, W, H).data
      const shelfData = sctx.getImageData(0, 0, W, H).data
      const mtnData = mctx.getImageData(0, 0, W, H).data
      const desData = dctx.getImageData(0, 0, W, H).data
      const packed = bctx.createImageData(W, H)
      for (let i = 0; i < W * H; i += 1) {
        const idx = i * 4
        packed.data[idx] = landData[idx]
        packed.data[idx + 1] = shelfData[idx]
        packed.data[idx + 2] = mtnData[idx]
        packed.data[idx + 3] = desData[idx]
      }
      bctx.putImageData(packed, 0, 0)

      // 2. WebGL2 helper for baking full-screen shaders
      const glCanvas = document.createElement('canvas')
      glCanvas.width = W
      glCanvas.height = H
      const gl = glCanvas.getContext('webgl2', { preserveDrawingBuffer: true, premultipliedAlpha: false })

      const VS = `#version 300 es
      in vec2 aPos;
      out vec2 vUv;
      void main() {
        vUv = aPos * 0.5 + 0.5;
        gl_Position = vec4(aPos, 0.0, 1.0);
      }`

      const NOISE_GLSL = `
      vec3 hash33(vec3 p) {
        p = vec3(
          dot(p, vec3(127.1, 311.7, 74.7)),
          dot(p, vec3(269.5, 183.3, 246.1)),
          dot(p, vec3(113.5, 271.9, 124.6))
        );
        return fract(sin(p) * 43758.5453123) * 2.0 - 1.0;
      }

      float vnoise3(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        vec3 u = f * f * (3.0 - 2.0 * f);
        float n000 = dot(hash33(i + vec3(0,0,0)), f - vec3(0,0,0));
        float n100 = dot(hash33(i + vec3(1,0,0)), f - vec3(1,0,0));
        float n010 = dot(hash33(i + vec3(0,1,0)), f - vec3(0,1,0));
        float n110 = dot(hash33(i + vec3(1,1,0)), f - vec3(1,1,0));
        float n001 = dot(hash33(i + vec3(0,0,1)), f - vec3(0,0,1));
        float n101 = dot(hash33(i + vec3(1,0,1)), f - vec3(1,0,1));
        float n011 = dot(hash33(i + vec3(0,1,1)), f - vec3(0,1,1));
        float n111 = dot(hash33(i + vec3(1,1,1)), f - vec3(1,1,1));
        return mix(
          mix(mix(n000, n100, u.x), mix(n010, n110, u.x), u.y),
          mix(mix(n001, n101, u.x), mix(n011, n111, u.x), u.y),
          u.z
        ) * 0.5 + 0.5;
      }

      float fbm3(vec3 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 6; i++) {
          v += a * vnoise3(p);
          p = p * 2.07 + vec3(13.1, 7.7, 5.3);
          a *= 0.5;
        }
        return v;
      }

      float ridged3(vec3 p) {
        float v = 0.0;
        float a = 0.55;
        for (int i = 0; i < 5; i++) {
          float n = 1.0 - abs(vnoise3(p) * 2.0 - 1.0);
          v += a * n * n;
          p = p * 2.13 + vec3(4.2, 9.1, 11.7);
          a *= 0.5;
        }
        return v;
      }

      vec3 uvToSphere(vec2 uv) {
        float lon = (uv.x - 0.5) * 6.28318530718;
        float lat = (uv.y - 0.5) * 3.14159265359;
        return vec3(cos(lat) * cos(lon), sin(lat), cos(lat) * sin(lon));
      }
      `

      const compile = (fsSource) => {
        const vs = gl.createShader(gl.VERTEX_SHADER)
        gl.shaderSource(vs, VS)
        gl.compileShader(vs)
        const fs = gl.createShader(gl.FRAGMENT_SHADER)
        gl.shaderSource(fs, fsSource)
        gl.compileShader(fs)
        if (!gl.getShaderParameter(fs, gl.COMPILE_STATUS)) {
          throw new Error('Shader error: ' + gl.getShaderInfoLog(fs))
        }
        const prog = gl.createProgram()
        gl.attachShader(prog, vs)
        gl.attachShader(prog, fs)
        gl.linkProgram(prog)
        return prog
      }

      const quadBuf = gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf)
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)

      const baseTex = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, baseTex)
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        W,
        H,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array(packed.data.buffer),
      )
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)

      const renderShader = (fsSource, w, h, quality, alpha = false) => {
        glCanvas.width = w
        glCanvas.height = h
        gl.viewport(0, 0, w, h)
        const prog = compile(fsSource)
        gl.useProgram(prog)
        const loc = gl.getAttribLocation(prog, 'aPos')
        gl.enableVertexAttribArray(loc)
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
        gl.activeTexture(gl.TEXTURE0)
        gl.bindTexture(gl.TEXTURE_2D, baseTex)
        const uBase = gl.getUniformLocation(prog, 'uBase')
        if (uBase) gl.uniform1i(uBase, 0)
        const uRes = gl.getUniformLocation(prog, 'uRes')
        if (uRes) gl.uniform2f(uRes, w, h)
        if (!alpha) {
          gl.disable(gl.BLEND)
        }
        gl.clearColor(0, 0, 0, alpha ? 0 : 1)
        gl.clear(gl.COLOR_BUFFER_BIT)
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
        return glCanvas.toDataURL('image/webp', quality)
      }

      // Shared height + land evaluation function
      const EARTH_EVAL_GLSL = `
      uniform sampler2D uBase;
      uniform vec2 uRes;

      struct EarthSample {
        float land;
        float shelf;
        float elev;
        float desert;
        float absLat;
        float latSigned;
        vec3 sp;
      };

      EarthSample sampleEarth(vec2 uv) {
        vec3 sp = uvToSphere(uv);
        float warpX = (fbm3(sp * 7.5 + vec3(1.2, 3.4, 5.6)) - 0.5) * 0.022;
        float warpY = (fbm3(sp * 7.5 + vec3(9.1, 2.3, 4.7)) - 0.5) * 0.016;
        vec2 wuv = vec2(fract(uv.x + warpX), clamp(uv.y + warpY, 0.002, 0.998));

        vec4 b = texture(uBase, wuv);
        float coastNoise = (fbm3(sp * 18.0) - 0.5) * 0.34 + (fbm3(sp * 42.0) - 0.5) * 0.14;
        float landRaw = b.r + coastNoise * 0.55;
        float land = smoothstep(0.46, 0.56, landRaw);
        float coastRamp = smoothstep(0.43, 0.64, landRaw);

        float ridge = ridged3(sp * 15.0 + vec3(2.1, 5.4, 1.8));
        float ridge2 = ridged3(sp * 29.0 + vec3(7.3, 1.9, 4.2));
        float detail = fbm3(sp * 32.0);
        float mtnField = b.b * (0.35 + 0.85 * ridge + 0.30 * ridge2);
        float elev = coastRamp * clamp(mtnField + ridge * 0.16 + detail * 0.14, 0.0, 1.0);

        float latSigned = (uv.y - 0.5) * 2.0; // -1 south pole, +1 north pole
        float absLat = abs(latSigned);
        EarthSample s;
        s.land = land;
        s.shelf = b.g;
        s.elev = elev;
        s.desert = clamp(b.a + (fbm3(sp * 9.0) - 0.5) * 0.25, 0.0, 1.0);
        s.absLat = absLat;
        s.latSigned = latSigned;
        s.sp = sp;
        return s;
      }
      `

      // A. day_2k.webp
      const DAY_FS = `#version 300 es
      precision highp float;
      in vec2 vUv;
      out vec4 fragColor;
      ${NOISE_GLSL}
      ${EARTH_EVAL_GLSL}

      void main() {
        EarthSample s = sampleEarth(vUv);
        float n1 = fbm3(s.sp * 11.0);
        float n2 = fbm3(s.sp * 28.0 + vec3(4.1, 2.7, 8.3));

        // Ocean bathymetry: abyssal plain -> mid-ocean ridge -> continental slope -> turquoise shelf
        float abyssNoise = fbm3(s.sp * 8.0 + vec3(3.0, 1.0, 7.0));
        float ridgeOcean = ridged3(s.sp * 6.5 + vec3(7.0, 2.0, 4.0));
        vec3 deepAbyss = vec3(0.025, 0.095, 0.235);
        vec3 midOcean = vec3(0.055, 0.205, 0.425);
        vec3 slopeOcean = vec3(0.085, 0.335, 0.585);
        vec3 shelfOcean = vec3(0.145, 0.545, 0.725);
        vec3 shallowLagoon = vec3(0.215, 0.695, 0.785);

        vec3 oceanCol = mix(deepAbyss, midOcean, smoothstep(0.32, 0.72, abyssNoise * 0.65 + ridgeOcean * 0.35));
        oceanCol = mix(oceanCol, slopeOcean, smoothstep(0.05, 0.45, s.shelf));
        oceanCol = mix(oceanCol, shelfOcean, smoothstep(0.42, 0.78, s.shelf));
        oceanCol = mix(oceanCol, shallowLagoon, smoothstep(0.78, 0.98, s.shelf));

        // Land biomes
        vec3 rainforest = vec3(0.085, 0.265, 0.125);
        vec3 temperate = vec3(0.195, 0.365, 0.185);
        vec3 grassland = vec3(0.345, 0.435, 0.225);
        vec3 boreal = vec3(0.135, 0.245, 0.175);
        vec3 tundra = vec3(0.345, 0.375, 0.315);
        vec3 desertWarm = vec3(0.755, 0.615, 0.395);
        vec3 desertRed = vec3(0.675, 0.465, 0.295);
        vec3 rockMtn = vec3(0.425, 0.395, 0.365);
        vec3 snowCap = vec3(0.905, 0.945, 0.980);

        vec3 veg = mix(rainforest, temperate, smoothstep(0.14, 0.36, s.absLat));
        veg = mix(veg, grassland, smoothstep(0.32, 0.68, n1) * 0.55);
        veg = mix(veg, boreal, smoothstep(0.48, 0.66, s.absLat));
        veg = mix(veg, tundra, smoothstep(0.66, 0.80, s.absLat));

        vec3 desertCol = mix(desertWarm, desertRed, smoothstep(0.35, 0.75, n2));
        vec3 landCol = mix(veg, desertCol, smoothstep(0.25, 0.78, s.desert));

        // Mountain rock & snowline
        float rockFactor = smoothstep(0.34, 0.66, s.elev);
        landCol = mix(landCol, rockMtn * (0.85 + 0.3 * n2), rockFactor * 0.85);
        float snowLine = mix(0.72, 0.30, smoothstep(0.25, 0.78, s.absLat));
        float snowFactor = smoothstep(snowLine, snowLine + 0.16, s.elev);
        landCol = mix(landCol, snowCap, snowFactor);

        // Polar ice sheets (Antarctica + high Arctic + Greenland)
        float antarcticIce = smoothstep(-0.68, -0.76, s.latSigned + (n1 - 0.5) * 0.06) * s.land;
        float polarIce = max(antarcticIce, smoothstep(0.81, 0.90, s.absLat + (n1 - 0.5) * 0.08));
        float seaIce = smoothstep(0.88, 0.95, s.absLat + (n1 - 0.5) * 0.07) * (1.0 - s.land);
        landCol = mix(landCol, snowCap * vec3(0.95, 0.98, 1.0), polarIce);

        // Subtle terrain micro-shading
        vec2 eps = vec2(1.0 / uRes.x, 1.0 / uRes.y);
        float eR = sampleEarth(vUv + vec2(eps.x, 0.0)).elev;
        float eU = sampleEarth(vUv + vec2(0.0, eps.y)).elev;
        float hill = clamp(1.0 + ((s.elev - eR) + (s.elev - eU)) * 3.2, 0.78, 1.18);
        landCol *= mix(1.0, hill, s.land);

        vec3 col = mix(oceanCol, landCol, s.land);
        col = mix(col, vec3(0.84, 0.91, 0.96), seaIce * 0.88);
        fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
      }`

      // B. normal_2k.webp
      const NORMAL_FS = `#version 300 es
      precision highp float;
      in vec2 vUv;
      out vec4 fragColor;
      ${NOISE_GLSL}
      ${EARTH_EVAL_GLSL}

      void main() {
        vec2 eps = vec2(1.2 / uRes.x, 1.2 / uRes.y);
        EarthSample sC = sampleEarth(vUv);
        float hL = sampleEarth(vec2(fract(vUv.x - eps.x), vUv.y)).elev;
        float hR = sampleEarth(vec2(fract(vUv.x + eps.x), vUv.y)).elev;
        float hD = sampleEarth(vec2(vUv.x, clamp(vUv.y - eps.y, 0.001, 0.999))).elev;
        float hU = sampleEarth(vec2(vUv.x, clamp(vUv.y + eps.y, 0.001, 0.999))).elev;

        float strength = 10.5 * sC.land;
        vec3 n = normalize(vec3((hL - hR) * strength, (hD - hU) * strength, 1.0));
        fragColor = vec4(n * 0.5 + 0.5, 1.0);
      }`

      // C. mask_1k.webp (R=land/ocean, G=roughness, B=elevation/aurora)
      const MASK_FS = `#version 300 es
      precision highp float;
      in vec2 vUv;
      out vec4 fragColor;
      ${NOISE_GLSL}
      ${EARTH_EVAL_GLSL}

      void main() {
        EarthSample s = sampleEarth(vUv);
        float latDeg = s.absLat * 90.0;
        float polarIce = smoothstep(0.83, 0.91, s.absLat);

        float oceanRough = 0.14 + 0.04 * fbm3(s.sp * 20.0);
        float landRough = mix(0.66, 0.88, s.desert);
        landRough = mix(landRough, 0.92, smoothstep(0.4, 0.8, s.elev));
        landRough = mix(landRough, 0.42, polarIce);
        float rough = mix(oceanRough, landRough, s.land);

        // Aurora oval guide (64-74 deg) on ocean/polar, elevation on land
        float auroraBand = exp(-pow((latDeg - 69.0) / 4.2, 2.0));
        float bChan = mix(auroraBand * 0.45, s.elev, s.land);

        fragColor = vec4(s.land, clamp(rough, 0.0, 1.0), clamp(bChan, 0.0, 1.0), 1.0);
      }`

      // D. clouds_2k.webp (domain-warped cyclone/trade-wind clouds with alpha)
      const CLOUDS_FS = `#version 300 es
      precision highp float;
      in vec2 vUv;
      out vec4 fragColor;
      ${NOISE_GLSL}

      void main() {
        vec3 sp = uvToSphere(vUv);
        float lat = (vUv.y - 0.5) * 3.14159265;
        float absLat = abs(vUv.y - 0.5) * 2.0;

        // Coriolis shear + domain warp + mid-latitude cyclone eddies
        float swirl = sin(lat * 3.0) * 0.95 + sin(vUv.x * 12.566 + lat * 2.0) * 0.35;
        vec3 p = vec3(sp.x * cos(swirl) - sp.z * sin(swirl), sp.y * 1.25, sp.x * sin(swirl) + sp.z * cos(swirl));
        vec3 warp = vec3(
          fbm3(p * 3.2 + vec3(2.1, 4.3, 1.7)),
          fbm3(p * 3.2 + vec3(6.7, 1.2, 8.4)),
          fbm3(p * 3.2 + vec3(3.9, 7.8, 2.5))
        );
        float c1 = fbm3(p * 4.5 + warp * 1.85);
        float c2 = fbm3(p * 11.5 + warp * 1.05);
        float density = c1 * 0.66 + c2 * 0.34;

        // ITCZ equatorial band & mid-latitude storm tracks, drier subtropics (~25 deg)
        float itcz = exp(-pow(absLat / 0.14, 2.0)) * 0.10;
        float stormTrack = exp(-pow((absLat - 0.56) / 0.16, 2.0)) * 0.14;
        float subtropDry = exp(-pow((absLat - 0.28) / 0.10, 2.0)) * 0.10;
        density = density + itcz + stormTrack - subtropDry;

        float alpha = smoothstep(0.49, 0.78, density) * 0.88;
        vec3 cloudCol = mix(vec3(0.86, 0.91, 0.97), vec3(1.0, 1.0, 1.0), smoothstep(0.50, 0.80, density));
        fragColor = vec4(cloudCol, alpha);
      }`

      const dayUrl = renderShader(DAY_FS, 2048, 1024, 0.76, false)
      const normalUrl = renderShader(NORMAL_FS, 2048, 1024, 0.72, false)
      const maskUrl = renderShader(MASK_FS, 1024, 512, 0.78, false)
      const cloudsUrl = renderShader(CLOUDS_FS, 2048, 1024, 0.58, true)

      // E. night_2k.webp via high-craft Canvas2D metro network
      const nCanvas = document.createElement('canvas')
      nCanvas.width = W
      nCanvas.height = H
      const nctx = nCanvas.getContext('2d')
      nctx.fillStyle = '#000000'
      nctx.fillRect(0, 0, W, H)
      nctx.globalCompositeOperation = 'lighter'

      let seed = 637105
      const rand = () => {
        seed = (seed * 16807) % 2147483647
        return (seed - 1) / 2147483646
      }

      const drawGlow = (x, y, r, intensity) => {
        const g = nctx.createRadialGradient(x, y, 0, x, y, r)
        g.addColorStop(0, `rgba(255, 245, 214, ${Math.min(1, intensity)})`)
        g.addColorStop(0.26, `rgba(255, 198, 106, ${Math.min(1, intensity * 0.78)})`)
        g.addColorStop(0.64, `rgba(228, 128, 36, ${Math.min(1, intensity * 0.28)})`)
        g.addColorStop(1, 'rgba(228, 128, 36, 0)')
        nctx.fillStyle = g
        nctx.beginPath()
        nctx.arc(x, y, r, 0, Math.PI * 2)
        nctx.fill()
      }

      for (const [[lonA, latA], [lonB, latB]] of nightCorridors) {
        const [x1, y1] = project(lonA, latA)
        const [x2, y2] = project(lonB, latB)
        const steps = 18
        for (let i = 1; i < steps; i += 1) {
          const t = i / steps
          const px = x1 + (x2 - x1) * t + (rand() - 0.5) * 6
          const py = y1 + (y2 - y1) * t + (rand() - 0.5) * 5
          drawGlow(px, py, 2.0 + rand() * 3.2, 0.26 + rand() * 0.24)
        }
      }

      for (const [lon, lat, spread, count, strength] of nightHubs) {
        const [cx, cy] = project(lon, lat)
        drawGlow(cx, cy, Math.max(5.5, spread * 0.45), strength * 0.95)
        drawGlow(cx, cy, Math.max(2.4, spread * 0.18), Math.min(1, strength * 1.15))
        for (let i = 0; i < count; i += 1) {
          const angle = rand() * Math.PI * 2
          const dist = Math.pow(rand(), 1.55) * spread
          const ox = cx + Math.cos(angle) * dist * 1.2
          const oy = cy + Math.sin(angle) * dist * 0.85
          const dotR = 1.1 + rand() * 3.4
          const dotStrength = (0.28 + rand() * 0.64) * strength * (1 - (dist / (spread + 1)) * 0.48)
          drawGlow(ox, oy, dotR, dotStrength)
        }
      }
      const nightUrl = nCanvas.toDataURL('image/webp', 0.80)

      return { dayUrl, normalUrl, maskUrl, nightUrl, cloudsUrl }
    },
    {
      continents: CONTINENT_POLYGONS,
      mountains: MOUNTAIN_SPINES,
      deserts: DESERT_ZONES,
      nightHubs: NIGHT_HUBS,
      nightCorridors: NIGHT_CORRIDORS,
    },
  )

  const sizes = {
    'day_2k.webp': saveDataUrl(results.dayUrl, path.join(EARTH_DIR, 'day_2k.webp')),
    'normal_2k.webp': saveDataUrl(results.normalUrl, path.join(EARTH_DIR, 'normal_2k.webp')),
    'mask_1k.webp': saveDataUrl(results.maskUrl, path.join(EARTH_DIR, 'mask_1k.webp')),
    'night_2k.webp': saveDataUrl(results.nightUrl, path.join(EARTH_DIR, 'night_2k.webp')),
    'clouds_2k.webp': saveDataUrl(results.cloudsUrl, path.join(EARTH_DIR, 'clouds_2k.webp')),
  }
  return sizes
}

async function bakePbrTextures(page) {
  for (const dirName of ['limestone', 'marble', 'basalt', 'sand']) {
    mkdirSync(path.join(PBR_DIR, dirName), { recursive: true })
  }

  const results = await page.evaluate(() => {
    const S = 1024
    const glCanvas = document.createElement('canvas')
    glCanvas.width = S
    glCanvas.height = S
    const gl = glCanvas.getContext('webgl2', { preserveDrawingBuffer: true })

    const VS = `#version 300 es
    in vec2 aPos;
    out vec2 vUv;
    void main() {
      vUv = aPos * 0.5 + 0.5;
      gl_Position = vec4(aPos, 0.0, 1.0);
    }`

    // Seamless 4D torus noise projected to 3D+phase for zero-seam tiling
    const TILE_NOISE_GLSL = `
    vec4 hash44(vec4 p) {
      p = vec4(
        dot(p, vec4(127.1, 311.7, 74.7, 19.3)),
        dot(p, vec4(269.5, 183.3, 246.1, 83.7)),
        dot(p, vec4(113.5, 271.9, 124.6, 51.2)),
        dot(p, vec4(41.9, 157.3, 211.1, 97.4))
      );
      return fract(sin(p) * 43758.5453123);
    }

    float tileNoise(vec2 uv, float freq) {
      vec2 p = uv * freq;
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      vec2 i0 = mod(i, freq);
      vec2 i1 = mod(i + 1.0, freq);
      float a = hash44(vec4(i0, 0.0, 0.0)).x;
      float b = hash44(vec4(i1.x, i0.y, 0.0, 0.0)).x;
      float c = hash44(vec4(i0.x, i1.y, 0.0, 0.0)).x;
      float d = hash44(vec4(i1, 0.0, 0.0)).x;
      return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
    }

    float tileFbm(vec2 uv, float baseFreq) {
      float v = 0.0;
      float a = 0.5;
      float f = baseFreq;
      for (int i = 0; i < 5; i++) {
        v += a * tileNoise(uv, f);
        f *= 2.0;
        a *= 0.5;
      }
      return v;
    }

    float tileRidged(vec2 uv, float baseFreq) {
      float v = 0.0;
      float a = 0.55;
      float f = baseFreq;
      for (int i = 0; i < 4; i++) {
        float n = 1.0 - abs(tileNoise(uv, f) * 2.0 - 1.0);
        v += a * n * n;
        f *= 2.0;
        a *= 0.5;
      }
      return v;
    }
    `

    const quadBuf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)

    const compile = (fsSource) => {
      const vs = gl.createShader(gl.VERTEX_SHADER)
      gl.shaderSource(vs, VS)
      gl.compileShader(vs)
      const fs = gl.createShader(gl.FRAGMENT_SHADER)
      gl.shaderSource(fs, fsSource)
      gl.compileShader(fs)
      if (!gl.getShaderParameter(fs, gl.COMPILE_STATUS)) {
        throw new Error('PBR Shader error: ' + gl.getShaderInfoLog(fs))
      }
      const prog = gl.createProgram()
      gl.attachShader(prog, vs)
      gl.attachShader(prog, fs)
      gl.linkProgram(prog)
      return prog
    }

    const bake = (fsSource, quality = 0.72) => {
      gl.viewport(0, 0, S, S)
      const prog = compile(fsSource)
      gl.useProgram(prog)
      const loc = gl.getAttribLocation(prog, 'aPos')
      gl.enableVertexAttribArray(loc)
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      return glCanvas.toDataURL('image/webp', quality)
    }

    // 1. Limestone / Ashlar Travertine Blocks (diffuse.webp)
    const LIMESTONE_DIFFUSE_FS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    out vec4 fragColor;
    ${TILE_NOISE_GLSL}

    void main() {
      float rows = 6.0;
      float cols = 3.0;
      float rowIdx = floor(vUv.y * rows);
      float stagger = mod(rowIdx, 2.0) * 0.5;
      vec2 grid = vec2(fract(vUv.x * cols + stagger), fract(vUv.y * rows));
      vec2 blockId = vec2(floor(mod(vUv.x * cols + stagger, cols)), rowIdx);
      float blockSeed = hash44(vec4(blockId, 7.0, 13.0)).x;

      // Mortar joints
      float edgeX = min(grid.x, 1.0 - grid.x);
      float edgeY = min(grid.y, 1.0 - grid.y);
      float mortarX = smoothstep(0.012, 0.024, edgeX);
      float mortarY = smoothstep(0.022, 0.044, edgeY);
      float blockMask = mortarX * mortarY;

      // Travertine horizontal sedimentary bedding & pitting
      vec2 bedUv = vec2(vUv.x, fract(vUv.y * 3.0 + blockSeed * 0.37));
      float strata = tileFbm(vec2(bedUv.x, bedUv.y * 4.0), 8.0);
      float pits = smoothstep(0.68, 0.86, tileFbm(vUv + vec2(blockSeed * 0.2), 32.0));
      float micro = tileFbm(vUv, 24.0);

      vec3 warmCream = vec3(0.84, 0.78, 0.67);
      vec3 buffStone = vec3(0.74, 0.66, 0.54);
      vec3 travertine = mix(buffStone, warmCream, 0.45 + 0.45 * strata + (blockSeed - 0.5) * 0.25);
      travertine *= (0.94 + 0.12 * micro);
      travertine = mix(travertine, travertine * 0.76, pits * 0.55);

      // Subtle bevel AO near joints
      float bevelAo = smoothstep(0.015, 0.08, min(edgeX * 1.8, edgeY));
      travertine *= mix(0.82, 1.0, bevelAo);

      vec3 mortarCol = vec3(0.56, 0.51, 0.44) * (0.92 + 0.16 * micro);
      vec3 col = mix(mortarCol, travertine, blockMask);
      fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }`

    // 2. Marble (Calacatta/Carrara veined white/cream marble)
    const MARBLE_COMMON = `
    ${TILE_NOISE_GLSL}
    float marbleHeight(vec2 uv) {
      float w1 = tileFbm(uv, 4.0);
      float w2 = tileFbm(uv + vec2(w1 * 0.35), 8.0);
      float vein = 1.0 - abs(sin((uv.x * 2.0 + uv.y * 1.0 + w2 * 2.4) * 3.14159265));
      vein = pow(clamp(vein, 0.0, 1.0), 8.0);
      float fine = tileFbm(uv, 24.0);
      return 0.75 - vein * 0.18 + fine * 0.05;
    }
    `
    const MARBLE_DIFFUSE_FS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    out vec4 fragColor;
    ${MARBLE_COMMON}
    void main() {
      float w1 = tileFbm(vUv, 4.0);
      float w2 = tileFbm(vUv + vec2(w1 * 0.35), 8.0);
      float primaryVein = pow(1.0 - abs(sin((vUv.x * 2.0 + vUv.y * 1.0 + w2 * 2.4) * 3.14159265)), 10.0);
      float goldVein = pow(1.0 - abs(sin((vUv.x * 3.0 - vUv.y * 2.0 + w1 * 1.8) * 3.14159265)), 14.0);
      float cloud = tileFbm(vUv, 6.0);

      vec3 base = mix(vec3(0.95, 0.93, 0.89), vec3(0.87, 0.84, 0.79), cloud * 0.65);
      vec3 col = mix(base, vec3(0.56, 0.53, 0.49), primaryVein * 0.78);
      col = mix(col, vec3(0.76, 0.64, 0.44), goldVein * 0.48);
      fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }`
    const MARBLE_NORMAL_FS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    out vec4 fragColor;
    ${MARBLE_COMMON}
    void main() {
      float e = 1.0 / 1024.0;
      float hL = marbleHeight(fract(vUv - vec2(e, 0.0)));
      float hR = marbleHeight(fract(vUv + vec2(e, 0.0)));
      float hD = marbleHeight(fract(vUv - vec2(0.0, e)));
      float hU = marbleHeight(fract(vUv + vec2(0.0, e)));
      vec3 n = normalize(vec3((hL - hR) * 2.2, (hD - hU) * 2.2, 1.0));
      fragColor = vec4(n * 0.5 + 0.5, 1.0);
    }`
    const MARBLE_ROUGH_FS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    out vec4 fragColor;
    ${MARBLE_COMMON}
    void main() {
      float w1 = tileFbm(vUv, 4.0);
      float w2 = tileFbm(vUv + vec2(w1 * 0.35), 8.0);
      float vein = pow(1.0 - abs(sin((vUv.x * 2.0 + vUv.y * 1.0 + w2 * 2.4) * 3.14159265)), 10.0);
      float r = mix(0.18, 0.44, vein) + (tileFbm(vUv, 16.0) - 0.5) * 0.06;
      fragColor = vec4(vec3(clamp(r, 0.08, 0.65)), 1.0);
    }`

    // 3. Basalt / Volcanic Tuff
    const BASALT_COMMON = `
    ${TILE_NOISE_GLSL}
    float basaltHeight(vec2 uv) {
      float macro = tileFbm(uv, 6.0);
      float fracture = tileRidged(uv, 10.0);
      float pores = smoothstep(0.66, 0.85, tileFbm(uv, 48.0));
      float grit = tileFbm(uv, 32.0);
      return macro * 0.45 + fracture * 0.35 + grit * 0.20 - pores * 0.42;
    }
    `
    const BASALT_DIFFUSE_FS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    out vec4 fragColor;
    ${BASALT_COMMON}
    void main() {
      float macro = tileFbm(vUv, 6.0);
      float fracture = tileRidged(vUv, 10.0);
      float pores = smoothstep(0.66, 0.85, tileFbm(vUv, 48.0));
      float flecks = smoothstep(0.76, 0.90, tileFbm(vUv + vec2(0.31, 0.17), 32.0));

      vec3 darkBasalt = vec3(0.16, 0.17, 0.19);
      vec3 midBasalt = vec3(0.25, 0.26, 0.28);
      vec3 tuffWarm = vec3(0.33, 0.29, 0.26);

      vec3 col = mix(darkBasalt, midBasalt, macro * 0.7 + fracture * 0.3);
      col = mix(col, tuffWarm, flecks * 0.55);
      col = mix(col, vec3(0.09, 0.095, 0.105), pores * 0.75);
      fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }`
    const BASALT_NORMAL_FS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    out vec4 fragColor;
    ${BASALT_COMMON}
    void main() {
      float e = 1.0 / 1024.0;
      float hL = basaltHeight(fract(vUv - vec2(e, 0.0)));
      float hR = basaltHeight(fract(vUv + vec2(e, 0.0)));
      float hD = basaltHeight(fract(vUv - vec2(0.0, e)));
      float hU = basaltHeight(fract(vUv + vec2(0.0, e)));
      vec3 n = normalize(vec3((hL - hR) * 5.2, (hD - hU) * 5.2, 1.0));
      fragColor = vec4(n * 0.5 + 0.5, 1.0);
    }`
    const BASALT_ROUGH_FS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    out vec4 fragColor;
    ${BASALT_COMMON}
    void main() {
      float pores = smoothstep(0.66, 0.85, tileFbm(vUv, 48.0));
      float r = 0.72 + (tileFbm(vUv, 16.0) - 0.5) * 0.16 + pores * 0.18;
      fragColor = vec4(vec3(clamp(r, 0.52, 0.96)), 1.0);
    }`

    // 4. Wind-Rippled Sahara Sand
    const SAND_COMMON = `
    ${TILE_NOISE_GLSL}
    float sandHeight(vec2 uv) {
      float warp = tileFbm(uv, 4.0) * 0.45 + tileFbm(uv, 8.0) * 0.2;
      float phase = (uv.y * 18.0 + uv.x * 3.0 + warp * 4.5) * 6.2831853;
      // Asymmetric eolian ripple profile
      float ripple = sin(phase) + 0.28 * sin(phase * 2.0 + 0.6);
      float dune = tileFbm(uv, 3.0) * 0.35;
      float grain = tileFbm(uv, 64.0) * 0.08;
      return ripple * 0.28 + dune + grain;
    }
    `
    const SAND_DIFFUSE_FS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    out vec4 fragColor;
    ${SAND_COMMON}
    void main() {
      float h = sandHeight(vUv);
      float grain = tileFbm(vUv, 64.0);
      vec3 trough = vec3(0.69, 0.51, 0.31);
      vec3 mid = vec3(0.83, 0.66, 0.43);
      vec3 crest = vec3(0.91, 0.77, 0.54);
      vec3 col = mix(trough, mid, smoothstep(-0.2, 0.35, h));
      col = mix(col, crest, smoothstep(0.32, 0.68, h));
      col *= (0.95 + 0.10 * grain);
      fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }`
    const SAND_NORMAL_FS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    out vec4 fragColor;
    ${SAND_COMMON}
    void main() {
      float e = 1.0 / 1024.0;
      float hL = sandHeight(fract(vUv - vec2(e, 0.0)));
      float hR = sandHeight(fract(vUv + vec2(e, 0.0)));
      float hD = sandHeight(fract(vUv - vec2(0.0, e)));
      float hU = sandHeight(fract(vUv + vec2(0.0, e)));
      vec3 n = normalize(vec3((hL - hR) * 4.2, (hD - hU) * 4.2, 1.0));
      fragColor = vec4(n * 0.5 + 0.5, 1.0);
    }`
    const SAND_ROUGH_FS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    out vec4 fragColor;
    ${SAND_COMMON}
    void main() {
      float grain = tileFbm(vUv, 48.0);
      float r = 0.80 + (grain - 0.5) * 0.18;
      fragColor = vec4(vec3(clamp(r, 0.65, 0.96)), 1.0);
    }`

    return {
      'limestone/diffuse.webp': bake(LIMESTONE_DIFFUSE_FS, 0.70),
      'marble/diffuse.webp': bake(MARBLE_DIFFUSE_FS, 0.72),
      'marble/nor_gl.webp': bake(MARBLE_NORMAL_FS, 0.64),
      'marble/rough.webp': bake(MARBLE_ROUGH_FS, 0.60),
      'basalt/diffuse.webp': bake(BASALT_DIFFUSE_FS, 0.70),
      'basalt/nor_gl.webp': bake(BASALT_NORMAL_FS, 0.68),
      'basalt/rough.webp': bake(BASALT_ROUGH_FS, 0.60),
      'sand/diffuse.webp': bake(SAND_DIFFUSE_FS, 0.70),
      'sand/nor_gl.webp': bake(SAND_NORMAL_FS, 0.68),
      'sand/rough.webp': bake(SAND_ROUGH_FS, 0.60),
    }
  })

  const sizes = {}
  for (const [relPath, dataUrl] of Object.entries(results)) {
    sizes[relPath] = saveDataUrl(dataUrl, path.join(PBR_DIR, relPath))
  }
  return sizes
}

async function main() {
  const beforePublicBytes = dirBytes(path.join(ROOT, 'public'))
  const beforePbrBytes = dirBytes(PBR_DIR)

  const browser = await launchBrowser()
  try {
    const page = await browser.newPage({ viewport: { width: 1024, height: 1024 } })
    const earthSizes = await bakeEarthTextures(page)
    const pbrSizes = await bakePbrTextures(page)

    const earthTotal = Object.values(earthSizes).reduce((a, b) => a + b, 0)
    const afterPbrBytes = dirBytes(PBR_DIR)
    const pbrNetIncrease = afterPbrBytes - beforePbrBytes
    const afterPublicBytes = dirBytes(path.join(ROOT, 'public'))

    console.log('\n[build-art-textures] Earth textures (public/textures/earth/):')
    for (const [name, bytes] of Object.entries(earthSizes)) {
      console.log(`  - ${name}: ${(bytes / 1024).toFixed(1)} KB`)
    }
    console.log(`  TOTAL Earth: ${(earthTotal / (1024 * 1024)).toFixed(3)} MB (limit: 0.950 MB)`)

    console.log('\n[build-art-textures] Architectural PBR textures (public/textures/pbr/):')
    for (const [name, bytes] of Object.entries(pbrSizes)) {
      console.log(`  - ${name}: ${(bytes / 1024).toFixed(1)} KB`)
    }
    console.log(
      `  PBR net increase: ${(pbrNetIncrease / (1024 * 1024)).toFixed(3)} MB (limit: 0.750 MB)`,
    )
    console.log(
      `\n[build-art-textures] public/ total: ${(beforePublicBytes / (1024 * 1024)).toFixed(2)} MB -> ${(afterPublicBytes / (1024 * 1024)).toFixed(2)} MB (target < 8.80 MB, hard limit 10.00 MB)`,
    )

    if (earthTotal > 0.95 * 1024 * 1024) {
      throw new Error(`Earth textures exceed 0.95 MB: ${(earthTotal / (1024 * 1024)).toFixed(3)} MB`)
    }
    if (pbrNetIncrease > 0.75 * 1024 * 1024) {
      throw new Error(`PBR net increase exceeds 0.75 MB: ${(pbrNetIncrease / (1024 * 1024)).toFixed(3)} MB`)
    }
    if (afterPublicBytes >= 8.8 * 1024 * 1024) {
      throw new Error(`public/ exceeds 8.8 MB target: ${(afterPublicBytes / (1024 * 1024)).toFixed(2)} MB`)
    }
  } finally {
    await browser.close()
  }
}

main().catch((err) => {
  console.error('[build-art-textures] ERROR:', err)
  process.exit(1)
})
