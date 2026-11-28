/**
 * SOVRA系统 · 六套女性向高定主题皮肤（支持 PC 16:9 宽屏 + 移动端 App 底部抽屉）
 * Author: 棠栀 Talia
 */

export const EMERALD_BG_URL = new URL('../assets/emerald-bg.webp', import.meta.url).href;

export const THEMES = {
  emerald: {
    id: 'emerald',
    name: '青绿雾笺',
    en: 'EMERALD',
    desc: '雾感鼠尾草翡翠 · 象牙金星轨',
    subtitle: '看见对方，也看见更真实的故事',
    isLight: false,
    swatches: ['#103229', '#255c4a', '#EAE4CE'],
    preview: {
      bg: 'linear-gradient(135deg, #103229 0%, #1c4c3d 55%, #0e2a22 100%)',
      card: 'rgba(18, 56, 46, 0.92)',
      accent: '#ebe4c4',
      dot: '#8be0a2',
    },
    seal: '',
    svgWide: `
      <svg class="p-svg p-svg-wide" viewBox="0 0 960 540" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="emOrbitW" x1="0" y1="0" x2="1" y2="0.7">
            <stop stop-color="#f2ead4" stop-opacity="0.48"/>
            <stop offset="0.55" stop-color="#dfe3c7" stop-opacity="0.22"/>
            <stop offset="1" stop-color="#678f75" stop-opacity="0.06"/>
          </linearGradient>
        </defs>
        <path d="M-40 420 C140 240 420 60 990 120" stroke="url(#emOrbitW)" stroke-width="0.9"/>
        <path d="M180 560 C380 390 660 280 990 360" stroke="url(#emOrbitW)" stroke-width="0.75" opacity="0.55"/>
        <ellipse cx="790" cy="128" rx="210" ry="90" transform="rotate(-14 790 128)" stroke="url(#emOrbitW)" stroke-width="0.7" opacity="0.42"/>
        <path d="M842 86 Q842 94 835 94 Q842 94 842 102 Q842 94 849 94 Q842 94 842 86 Z" fill="#f1ecd3" opacity="0.6"/>
        <circle cx="908" cy="442" r="2" fill="#e8ebd0" opacity="0.55"/>
      </svg>
    `,
    svgPortrait: `
      <svg class="p-svg p-svg-portrait" viewBox="0 0 380 680" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="emOrbitP" x1="0" y1="0" x2="1" y2="0.7">
            <stop stop-color="#f2ead4" stop-opacity="0.48"/>
            <stop offset="0.6" stop-color="#dfe3c7" stop-opacity="0.22"/>
            <stop offset="1" stop-color="#678f75" stop-opacity="0.06"/>
          </linearGradient>
        </defs>
        <path d="M56 72 C38 48 128 12 176 8 C226 4 190 52 124 76" stroke="url(#emOrbitP)" stroke-width="0.8"/>
        <path d="M294 560 C232 612 140 648 48 644" stroke="url(#emOrbitP)" stroke-width="0.8" opacity="0.55"/>
        <path d="M328 56 Q328 63 322 63 Q328 63 328 70 Q328 63 334 63 Q328 63 328 56 Z" fill="#f1ecd3" opacity="0.62"/>
      </svg>
    `,
  },

  luna: {
    id: 'luna',
    name: '月华琉璃',
    en: 'LUNA GLASS',
    desc: '珍珠白银 · 冰蓝薰衣草虹彩',
    subtitle: '洞见表象，看见更真实的故事',
    isLight: true,
    swatches: ['#F8FAFF', '#8CB6F5', '#C7B1F2'],
    preview: {
      bg: 'linear-gradient(135deg, #fbfdff 0%, #e7f0ff 52%, #efe8fb 100%)',
      card: '#ffffff',
      accent: '#6c7bc8',
      dot: '#93b6f6',
    },
    seal: '',
    svgWide: `
      <svg class="p-svg p-svg-wide" viewBox="0 0 960 540" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="luBeamW" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#92C5FA" stop-opacity="0.32"/>
            <stop offset="48%" stop-color="#D4B8FA" stop-opacity="0.24"/>
            <stop offset="82%" stop-color="#F7C7E4" stop-opacity="0.14"/>
            <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
          </linearGradient>
          <linearGradient id="luLineW" x1="0" y1="0" x2="1" y2="0.6">
            <stop offset="0%" stop-color="#99BCE8" stop-opacity="0.06"/>
            <stop offset="50%" stop-color="#9BACEE" stop-opacity="0.4"/>
            <stop offset="100%" stop-color="#D3B4F2" stop-opacity="0.08"/>
          </linearGradient>
        </defs>
        <polygon points="520,0 960,0 960,210 260,360" fill="url(#luBeamW)" opacity="0.5"/>
        <path d="M-20 116 L580 38 L980 170" stroke="url(#luLineW)" stroke-width="0.9"/>
        <path d="M870 432 Q870 440 862 440 Q870 440 870 448 Q870 440 878 440 Q870 440 870 432 Z" fill="#BCA6E8" opacity="0.52"/>
      </svg>
    `,
    svgPortrait: `
      <svg class="p-svg p-svg-portrait" viewBox="0 0 380 680" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="luBeamP" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#92C5FA" stop-opacity="0.34"/>
            <stop offset="52%" stop-color="#D4B8FA" stop-opacity="0.24"/>
            <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <polygon points="182,0 380,0 380,164 68,260" fill="url(#luBeamP)" opacity="0.45"/>
      </svg>
    `,
  },

  nocturne: {
    id: 'nocturne',
    name: '暗夜星帷',
    en: 'NOCTURNE',
    desc: '午夜墨黑画报 · 香槟鎏金',
    subtitle: '夜幕之下，所有隐秘皆有回响',
    isLight: false,
    swatches: ['#0D0E18', '#E2BF7E', '#F5ECD9'],
    preview: {
      bg: 'linear-gradient(135deg, #0d0e18 0%, #19182c 55%, #0c0d15 100%)',
      card: 'rgba(24, 24, 38, 0.92)',
      accent: '#e8c78a',
      dot: '#e8c78a',
    },
    seal: '',
    svgWide: `
      <svg class="p-svg p-svg-wide" viewBox="0 0 960 540" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="ncGoldW" x1="0" y1="0" x2="1" y2="0.8">
            <stop offset="0%" stop-color="#F6E5C0" stop-opacity="0.5"/>
            <stop offset="55%" stop-color="#D4AE6A" stop-opacity="0.22"/>
            <stop offset="100%" stop-color="#8A6E40" stop-opacity="0.04"/>
          </linearGradient>
        </defs>
        <path d="M-20 410 C180 210 510 56 980 120" stroke="url(#ncGoldW)" stroke-width="0.85"/>
        <ellipse cx="790" cy="116" rx="200" ry="80" transform="rotate(-11 790 116)" stroke="url(#ncGoldW)" stroke-width="0.7" opacity="0.38"/>
        <path d="M886 78 Q886 86 879 86 Q886 86 886 94 Q886 86 893 86 Q886 86 886 78 Z" fill="#EAD3A0" opacity="0.65"/>
      </svg>
    `,
    svgPortrait: `
      <svg class="p-svg p-svg-portrait" viewBox="0 0 380 680" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="ncGoldP" x1="0" y1="0" x2="1" y2="0.8">
            <stop offset="0%" stop-color="#F6E5C0" stop-opacity="0.5"/>
            <stop offset="55%" stop-color="#D4AE6A" stop-opacity="0.22"/>
            <stop offset="100%" stop-color="#8A6E40" stop-opacity="0.04"/>
          </linearGradient>
        </defs>
        <path d="M310 540 C248 602 152 642 42 640" stroke="url(#ncGoldP)" stroke-width="0.8"/>
        <path d="M326 62 Q326 69 320 69 Q326 69 326 76 Q326 69 332 69 Q326 69 326 62 Z" fill="#F2E2BF" opacity="0.68"/>
      </svg>
    `,
  },

  rose: {
    id: 'rose',
    name: '蔷薇律笺',
    en: 'ATELIER ROSE',
    desc: '奶油杏白 · 干枯玫瑰水彩',
    subtitle: '于细微心动处，捕捉未言明的真心',
    isLight: true,
    swatches: ['#FDF8F5', '#CA8B92', '#D4AC96'],
    preview: {
      bg: 'linear-gradient(135deg, #fdf9f6 0%, #f7e8e5 55%, #f3e4df 100%)',
      card: '#fffefb',
      accent: '#8c4955',
      dot: '#c88088',
    },
    seal: '',
    svgWide: `
      <svg class="p-svg p-svg-wide" viewBox="0 0 960 540" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect x="14" y="14" width="932" height="512" rx="14" stroke="#C79690" stroke-opacity="0.24" stroke-width="1"/>
        <rect x="20" y="20" width="920" height="500" rx="11" stroke="#CCA790" stroke-opacity="0.14" stroke-width="0.75" stroke-dasharray="3 4"/>
        <path d="M480 10 L486 17 L480 24 L474 17 Z" fill="#C98E92" opacity="0.52"/>
      </svg>
    `,
    svgPortrait: `
      <svg class="p-svg p-svg-portrait" viewBox="0 0 380 680" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <path d="M12 668 L12 84 C12 36 62 14 190 14 C318 14 368 36 368 84 L368 668" stroke="#C79690" stroke-opacity="0.22" stroke-width="0.85"/>
      </svg>
    `,
  },

  celadon: {
    id: 'celadon',
    name: '霁月浮金',
    en: 'CELADON INK',
    desc: '烟雨黛青 · 浅金朱砂印',
    subtitle: '观其言行，辨其心意于毫末',
    isLight: false,
    swatches: ['#15272F', '#9ABAB8', '#E2C488'],
    preview: {
      bg: 'linear-gradient(135deg, #14252d 0%, #1d353e 55%, #112027 100%)',
      card: 'rgba(20, 38, 46, 0.92)',
      accent: '#e3c88e',
      dot: '#cc5245',
    },
    seal: '观',
    svgWide: `
      <svg class="p-svg p-svg-wide" viewBox="0 0 960 540" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <path d="M16 40 L16 16 L40 16 M22 34 L22 22 L34 22" stroke="#DFC086" stroke-opacity="0.46" stroke-width="1"/>
        <path d="M944 40 L944 16 L920 16 M938 34 L938 22 L926 22" stroke="#DFC086" stroke-opacity="0.46" stroke-width="1"/>
        <path d="M16 500 L16 524 L40 524 M22 506 L22 518 L34 518" stroke="#DFC086" stroke-opacity="0.46" stroke-width="1"/>
        <path d="M944 500 L944 524 L920 524 M938 506 L938 518 L926 518" stroke="#DFC086" stroke-opacity="0.46" stroke-width="1"/>
        <rect x="16" y="16" width="928" height="508" rx="8" stroke="#DFC086" stroke-opacity="0.14" stroke-width="0.8"/>
      </svg>
    `,
    svgPortrait: `
      <svg class="p-svg p-svg-portrait" viewBox="0 0 380 680" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <path d="M14 34 L14 14 L34 14 M20 28 L20 20 L28 20" stroke="#DFC086" stroke-opacity="0.44" stroke-width="1"/>
        <path d="M366 34 L366 14 L346 14 M360 28 L360 20 L352 20" stroke="#DFC086" stroke-opacity="0.44" stroke-width="1"/>
        <rect x="14" y="14" width="352" height="652" rx="6" stroke="#DFC086" stroke-opacity="0.12" stroke-width="0.75"/>
      </svg>
    `,
  },

  peach: {
    id: 'peach',
    name: '奶油蜜桃',
    en: 'CREAM PEACH',
    desc: '奶白暖杏 · 蜜桃甜茶圆润感',
    subtitle: '轻松甜润，陪你把心动握在手心',
    isLight: true,
    swatches: ['#FFFAF5', '#F4B8A8', '#B67B68'],
    preview: {
      bg: 'linear-gradient(135deg, #fffbf7 0%, #fdeee4 52%, #f9e1d5 100%)',
      card: '#ffffff',
      accent: '#b65f4d',
      dot: '#f09c88',
    },
    seal: '',
    svgWide: `
      <svg class="p-svg p-svg-wide" viewBox="0 0 960 540" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <circle cx="882" cy="72" r="110" fill="#F8C8B8" fill-opacity="0.18"/>
        <circle cx="88" cy="480" r="130" fill="#F6D5C0" fill-opacity="0.16"/>
        <path d="M846 68 C858 58 872 64 868 78 C858 84 844 78 846 68 Z" fill="#EFA290" fill-opacity="0.32"/>
        <path d="M876 92 C884 86 894 90 890 100 C882 104 874 99 876 92 Z" fill="#F2B99E" fill-opacity="0.34"/>
      </svg>
    `,
    svgPortrait: `
      <svg class="p-svg p-svg-portrait" viewBox="0 0 380 680" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <circle cx="332" cy="58" r="88" fill="#F8C8B8" fill-opacity="0.18"/>
        <circle cx="44" cy="628" r="96" fill="#F6D5C0" fill-opacity="0.16"/>
      </svg>
    `,
  },
};

export const THEME_LIST = Object.values(THEMES);

export function getTheme(id) {
  return THEMES[id] || THEMES.emerald;
}

/**
 * 面板 Shadow DOM 完整样式表
 * - 桌面端 16:9 宽屏剧场 + 移动端 App 底部抽屉
 * - 6 套主题全维度精致配色 + 背景装饰不压字 + 全控件 --prism-scale 缩放
 */
export function buildPanelCSS() {
  return `
    :host {
      all: initial;
      position: fixed;
      inset: 0;
      z-index: 2147482800;
      pointer-events: none;
      --p-font-display: "Didot", "Bodoni MT", "Cormorant Garamond", "Times New Roman", Georgia, serif;
      --p-font-serif: "Noto Serif SC", "Songti SC", "STSong", "PingFang SC", "Microsoft YaHei", serif;
      --p-font-ui: "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei UI", "Microsoft YaHei", -apple-system, BlinkMacSystemFont, sans-serif;
      --prism-body-font: 14px;
      font-family: var(--p-font-ui);
      font-size: var(--prism-body-font, 14px);
      font-style: normal;
      font-weight: 400;
      line-height: 1.55;
      -webkit-font-smoothing: antialiased;
      font-synthesis: none;
      overflow-wrap: anywhere;
      --prism-safe-top: env(safe-area-inset-top, 0px);
      --prism-safe-bottom: env(safe-area-inset-bottom, 0px);
      --prism-safe-left: env(safe-area-inset-left, 0px);
      --prism-safe-right: env(safe-area-inset-right, 0px);
    }
    :host::backdrop { background: transparent; pointer-events: none; }
    :host([data-mobile="true"][data-open="true"]) {
      background: rgba(8, 10, 16, 0.44);
      pointer-events: auto;
      transition: background 0.22s ease;
    }
    *, *::before, *::after {
      box-sizing: border-box;
      font-style: normal;
    }
    button, input, textarea, select {
      font-family: var(--p-font-ui);
      font-size: inherit;
      color: inherit;
      min-width: 0;
    }
    button { cursor: pointer; }
    button:disabled { opacity: 0.42; cursor: not-allowed; }
    [hidden] { display: none !important; }

    @keyframes prism-sheet-up {
      from { transform: translateY(18px); }
      to { transform: translateY(0); }
    }

    /* ================== 面板主容器：PC 16:9 宽屏 vs 移动端底部抽屉 ================== */
    #panel {
      pointer-events: auto;
      position: absolute;
      left: 50%;
      top: 50%;
      transform: translate(-50%, -50%);
      border-radius: 20px;
      overflow: hidden;
      display: flex;
      background: var(--p-bg);
      border: 1px solid var(--p-border);
      box-shadow: var(--p-shadow);
      color: var(--p-text);
      transition: background 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease;
    }

    #panel[data-layout="wide"] {
      width: min(1040px, calc(100vw - 40px), calc((100dvh - 40px) * 16 / 9));
      height: min(620px, calc(100dvh - 40px));
      min-width: 720px;
      min-height: 460px;
      max-width: calc(100vw - 20px);
      max-height: calc(100dvh - 20px);
      flex-direction: row;
    }
    #panel[data-layout="wide"] .p-svg-portrait { display: none; }
    #panel[data-layout="wide"] .p-svg-wide { display: block; }

    /* 桌面端手动竖屏预览：优雅居中卡片 */
    #panel[data-layout="portrait"] {
      width: min(416px, calc(100vw - 20px));
      height: min(720px, calc(100dvh - 24px));
      min-height: 320px;
      max-width: calc(100vw - 16px);
      max-height: calc(100dvh - 16px);
      flex-direction: column;
    }
    #panel[data-layout="portrait"] .p-svg-wide { display: none; }
    #panel[data-layout="portrait"] .p-svg-portrait { display: block; }

    /* 真实手机端：原生 App 底部弹出抽屉 */
    :host([data-mobile="true"]) #panel[data-layout="portrait"] {
      left: 0;
      right: 0;
      top: auto;
      bottom: 0;
      transform: none;
      width: 100vw;
      max-width: 100vw;
      height: min(88dvh, 760px);
      max-height: calc(100dvh - 12px);
      border-radius: 22px 22px 0 0;
      border-bottom: 0;
      border-left: 0;
      border-right: 0;
      padding-bottom: var(--prism-safe-bottom);
      box-shadow: 0 -14px 48px rgba(0, 0, 0, 0.34);
      animation: prism-sheet-up 0.22s cubic-bezier(0.22, 1, 0.36, 1);
    }

    /* 手机横屏紧凑适配（844x390 等） */
    :host([data-mobile="true"]) #panel[data-layout="portrait"][data-landscape-phone="true"],
    #panel[data-layout="portrait"][data-landscape-phone="true"] {
      left: 50%;
      right: auto;
      top: auto;
      bottom: 0;
      transform: translateX(-50%);
      width: min(680px, 100vw);
      max-width: 100vw;
      height: calc(100dvh - 8px);
      min-height: 280px;
      border-radius: 18px 18px 0 0;
    }
    #panel[data-layout="portrait"][data-landscape-phone="true"] .sheet-grabber { display: none; }
    #panel[data-layout="portrait"][data-landscape-phone="true"] .mobile-topbar { padding: 5px 14px 2px; }
    #panel[data-layout="portrait"][data-landscape-phone="true"] .mobile-hero { padding: 2px 14px 6px; }
    #panel[data-layout="portrait"][data-landscape-phone="true"] .mobile-balance-num { font-size: calc(24px * var(--prism-scale, 1)); }
    #panel[data-layout="portrait"][data-landscape-phone="true"] .mobile-mode-bar { padding: 0 14px 8px; }
    #panel[data-layout="portrait"][data-landscape-phone="true"] .mobile-mode-trigger { padding: 7px 12px; }
    #panel[data-layout="portrait"][data-landscape-phone="true"] .skill-card { padding: 10px 6px; }
    #panel[data-layout="portrait"][data-landscape-phone="true"] .portrait-nav button { padding: 5px 2px 6px; font-size: calc(12px * var(--prism-scale, 1)); }
    #panel[data-layout="portrait"][data-landscape-phone="true"] main { padding: 8px 14px 10px; }

    .p-bg-layer, .p-svg {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 0;
    }
    .p-bg-layer {
      background: var(--p-bg-layer, none);
      background-size: cover;
      background-position: center;
    }
    .p-svg {
      z-index: 1;
      opacity: 0.42;
      -webkit-mask-image: radial-gradient(ellipse 92% 86% at 54% 52%, rgba(0, 0, 0, 0.18) 28%, rgba(0, 0, 0, 0.92) 100%);
      mask-image: radial-gradient(ellipse 92% 86% at 54% 52%, rgba(0, 0, 0, 0.18) 28%, rgba(0, 0, 0, 0.92) 100%);
    }

    /* 浅色主题移动端清晰防晕染保护（月华 / 蔷薇 / 奶油蜜桃） */
    :is(#panel, #host-toast):is([data-theme="luna"], [data-theme="rose"], [data-theme="peach"]),
    :is(#panel, #host-toast):is([data-theme="luna"], [data-theme="rose"], [data-theme="peach"]) * {
      -webkit-font-smoothing: auto;
      text-rendering: optimizeLegibility;
      text-shadow: none !important;
    }
    #panel:is([data-theme="luna"], [data-theme="rose"], [data-theme="peach"]) .p-svg { opacity: 0.36; }
    #panel:is([data-theme="luna"], [data-theme="rose"], [data-theme="peach"])[data-layout="portrait"]
      :is(.skill-desc, .task-text-main, .feature-preset) { font-weight: 500; }

    /* ================== 6 套女性向高定主题色板（色阶与留白代替硬框） ================== */
    #panel[data-theme="emerald"], #host-toast[data-theme="emerald"] {
      --p-bg: #0f2e26;
      --p-bg-layer: linear-gradient(155deg, rgba(16,48,39,0.52), rgba(13,42,34,0.68) 58%, rgba(10,34,27,0.84)), url("${EMERALD_BG_URL}");
      --p-border: rgba(214, 228, 206, 0.22);
      --p-shadow: 0 28px 76px rgba(0, 0, 0, 0.52), inset 0 0 0 1px rgba(235, 240, 218, 0.06);
      --p-sidebar-bg: rgba(11, 35, 29, 0.88);
      --p-text: #f4f0e0;
      --p-muted: #c2d4be;
      --p-accent: #ebe4c4;
      --p-accent-strong: #92dba6;
      --p-line: rgba(212, 226, 204, 0.11);
      --p-hairline: rgba(212, 226, 204, 0.09);
      --p-soft-fill: rgba(212, 232, 218, 0.08);
      --p-elev: none;
      --p-card-bg: rgba(18, 56, 46, 0.86);
      --p-card-hover: rgba(26, 72, 59, 0.94);
      --p-card-border: rgba(212, 226, 204, 0.09);
      --p-pill-bg: rgba(84, 138, 108, 0.28);
      --p-pill-border: rgba(212, 226, 204, 0.24);
      --p-input-bg: rgba(11, 38, 31, 0.9);
      --p-select-bg: #103229;
      --p-select-fg: #f4f0e0;
      --p-menu-bg: rgba(13, 41, 34, 0.98);
      --p-menu-hover: rgba(122, 182, 148, 0.2);
      --p-toast-bg: rgba(15, 52, 42, 0.97);
      --p-dot: #8be0a0;
      --p-pos: #9beab2;
      --p-danger: #f2a99f;
      --p-primary-bg: linear-gradient(135deg, #4b8a67, #35684d);
      --p-switch-on: linear-gradient(135deg, #52936f, #396e52);
      --p-switch-off: rgba(255, 255, 255, 0.14);
      --p-switch-knob: #f6f2e2;
      --p-card-radius: 14px;
      color-scheme: dark;
    }

    #panel[data-theme="luna"], #host-toast[data-theme="luna"] {
      --p-bg:
        radial-gradient(ellipse 82% 56% at 88% 8%, rgba(178, 214, 255, 0.52), transparent 62%),
        radial-gradient(ellipse 68% 52% at 10% 34%, rgba(226, 204, 252, 0.44), transparent 60%),
        radial-gradient(ellipse 72% 52% at 76% 94%, rgba(246, 216, 238, 0.28), transparent 64%),
        linear-gradient(160deg, #f8faff 0%, #eff3fb 48%, #eaeff9 100%);
      --p-bg-layer: none;
      --p-border: rgba(255, 255, 255, 0.92);
      --p-shadow: 0 28px 72px rgba(42, 60, 108, 0.18), inset 0 0 0 1px rgba(164, 182, 226, 0.24);
      --p-sidebar-bg: #f5f8ff;
      --p-text: #1a2842;
      --p-muted: #506282;
      --p-accent: #4c62aa;
      --p-accent-strong: #6758a6;
      --p-line: rgba(136, 158, 206, 0.16);
      --p-hairline: rgba(136, 158, 206, 0.13);
      --p-soft-fill: rgba(110, 136, 204, 0.08);
      --p-elev: 0 2px 10px rgba(42, 64, 118, 0.048);
      --p-card-bg: #ffffff;
      --p-card-hover: #fbfcff;
      --p-card-border: transparent;
      --p-pill-bg: linear-gradient(135deg, rgba(136, 180, 246, 0.16), rgba(196, 170, 244, 0.16));
      --p-pill-border: rgba(140, 166, 226, 0.34);
      --p-input-bg: #ffffff;
      --p-select-bg: #ffffff;
      --p-select-fg: var(--p-text);
      --p-menu-bg: #fbfcff;
      --p-menu-hover: rgba(142, 178, 240, 0.14);
      --p-toast-bg: #fbfcff;
      --p-dot: #7c9cf0;
      --p-pos: #1f745c;
      --p-danger: #a83c58;
      --p-primary-bg: linear-gradient(135deg, #5d80cc, #826fc4);
      --p-switch-on: linear-gradient(135deg, #7aa6e8, #a992e2);
      --p-switch-off: rgba(128, 150, 196, 0.24);
      --p-switch-knob: #ffffff;
      --p-card-radius: 15px;
      color-scheme: light;
    }

    #panel[data-theme="nocturne"], #host-toast[data-theme="nocturne"] {
      --p-bg:
        radial-gradient(ellipse 75% 50% at 80% 10%, rgba(196, 152, 92, 0.16), transparent 58%),
        radial-gradient(ellipse 65% 55% at 15% 74%, rgba(66, 52, 98, 0.26), transparent 65%),
        linear-gradient(164deg, #0d0e17 0%, #131422 50%, #0b0c14 100%);
      --p-bg-layer: none;
      --p-border: rgba(226, 198, 146, 0.22);
      --p-shadow: 0 30px 80px rgba(0, 0, 0, 0.68), inset 0 0 0 1px rgba(242, 222, 182, 0.06);
      --p-sidebar-bg: rgba(11, 12, 20, 0.9);
      --p-text: #f5ecdc;
      --p-muted: #c7bba5;
      --p-accent: #e8c78a;
      --p-accent-strong: #f2daa6;
      --p-line: rgba(226, 198, 146, 0.11);
      --p-hairline: rgba(226, 198, 146, 0.085);
      --p-soft-fill: rgba(232, 206, 160, 0.075);
      --p-elev: none;
      --p-card-bg: rgba(25, 25, 40, 0.92);
      --p-card-hover: rgba(34, 32, 52, 0.96);
      --p-card-border: rgba(226, 198, 146, 0.09);
      --p-pill-bg: rgba(226, 194, 138, 0.14);
      --p-pill-border: rgba(230, 198, 139, 0.26);
      --p-input-bg: rgba(20, 20, 33, 0.96);
      --p-select-bg: #141422;
      --p-select-fg: #f5ecdc;
      --p-menu-bg: rgba(17, 17, 29, 0.98);
      --p-menu-hover: rgba(226, 194, 138, 0.14);
      --p-toast-bg: rgba(20, 19, 32, 0.98);
      --p-dot: #e8c78a;
      --p-pos: #a8e6be;
      --p-danger: #ee9c94;
      --p-primary-bg: linear-gradient(135deg, #c6a164, #96743f);
      --p-switch-on: linear-gradient(135deg, #c8a468, #96743f);
      --p-switch-off: rgba(255, 255, 255, 0.14);
      --p-switch-knob: #fbf1dc;
      --p-card-radius: 14px;
      color-scheme: dark;
    }

    #panel[data-theme="rose"], #host-toast[data-theme="rose"] {
      --p-bg:
        radial-gradient(ellipse 80% 50% at 86% 10%, rgba(234, 192, 198, 0.42), transparent 62%),
        radial-gradient(ellipse 70% 50% at 14% 86%, rgba(236, 206, 194, 0.34), transparent 65%),
        linear-gradient(164deg, #faf4f1 0%, #f5ece8 52%, #f0e3de 100%);
      --p-bg-layer: none;
      --p-border: rgba(206, 170, 152, 0.38);
      --p-shadow: 0 28px 68px rgba(96, 56, 58, 0.16), inset 0 0 0 1px rgba(255, 252, 248, 0.9);
      --p-sidebar-bg: #f9f0ec;
      --p-text: #3c252b;
      --p-muted: #6e5157;
      --p-accent: #8c4854;
      --p-accent-strong: #753944;
      --p-line: rgba(182, 138, 136, 0.16);
      --p-hairline: rgba(182, 138, 136, 0.13);
      --p-soft-fill: rgba(188, 126, 134, 0.085);
      --p-elev: 0 2px 10px rgba(108, 62, 66, 0.048);
      --p-card-bg: #fffdfc;
      --p-card-hover: #fff9f7;
      --p-card-border: transparent;
      --p-pill-bg: rgba(202, 134, 142, 0.14);
      --p-pill-border: rgba(196, 138, 144, 0.32);
      --p-input-bg: #fffdfc;
      --p-select-bg: #fffaf8;
      --p-select-fg: var(--p-text);
      --p-menu-bg: #fefaf8;
      --p-menu-hover: rgba(198, 142, 148, 0.13);
      --p-toast-bg: #fef9f7;
      --p-dot: #c47e86;
      --p-pos: #2e704b;
      --p-danger: #a23a4c;
      --p-primary-bg: linear-gradient(135deg, #98505d, #a4616b);
      --p-switch-on: linear-gradient(135deg, #c4868c, #d4a49c);
      --p-switch-off: rgba(176, 134, 138, 0.24);
      --p-switch-knob: #fffbf8;
      --p-card-radius: 15px;
      color-scheme: light;
    }

    #panel[data-theme="celadon"], #host-toast[data-theme="celadon"] {
      --p-bg:
        radial-gradient(ellipse 75% 48% at 18% 10%, rgba(126, 174, 178, 0.2), transparent 62%),
        radial-gradient(ellipse 70% 50% at 86% 84%, rgba(212, 180, 118, 0.13), transparent 60%),
        linear-gradient(164deg, #13232b 0%, #1a3039 48%, #101e25 100%);
      --p-bg-layer: none;
      --p-border: rgba(216, 194, 148, 0.24);
      --p-shadow: 0 28px 72px rgba(6, 16, 20, 0.62), inset 0 0 0 1px rgba(176, 208, 206, 0.08);
      --p-sidebar-bg: rgba(14, 27, 34, 0.92);
      --p-text: #f0f3ec;
      --p-muted: #adc4c2;
      --p-accent: #e6cb92;
      --p-accent-strong: #f0dba6;
      --p-line: rgba(214, 192, 146, 0.12);
      --p-hairline: rgba(214, 192, 146, 0.09);
      --p-soft-fill: rgba(190, 214, 212, 0.08);
      --p-elev: none;
      --p-card-bg: rgba(23, 44, 53, 0.92);
      --p-card-hover: rgba(31, 56, 66, 0.96);
      --p-card-border: rgba(214, 192, 146, 0.1);
      --p-pill-bg: rgba(222, 192, 132, 0.16);
      --p-pill-border: rgba(222, 196, 142, 0.28);
      --p-input-bg: rgba(17, 33, 41, 0.96);
      --p-select-bg: #152730;
      --p-select-fg: #f0f3ec;
      --p-menu-bg: rgba(17, 34, 42, 0.98);
      --p-menu-hover: rgba(222, 192, 132, 0.14);
      --p-toast-bg: rgba(19, 38, 46, 0.98);
      --p-dot: #d66858;
      --p-pos: #9be2dc;
      --p-danger: #ee978a;
      --p-primary-bg: linear-gradient(135deg, #5d9796, #3d6d71);
      --p-switch-on: linear-gradient(135deg, #5f9b9a, #3e7074);
      --p-switch-off: rgba(255, 255, 255, 0.14);
      --p-switch-knob: #f5ebd2;
      --p-card-radius: 11px;
      color-scheme: dark;
    }

    #panel[data-theme="peach"], #host-toast[data-theme="peach"] {
      --p-bg:
        radial-gradient(ellipse 80% 52% at 88% 8%, rgba(252, 206, 188, 0.48), transparent 62%),
        radial-gradient(ellipse 70% 50% at 12% 88%, rgba(248, 218, 202, 0.36), transparent 65%),
        linear-gradient(164deg, #fdf6f0 0%, #faeee5 52%, #f6e4d8 100%);
      --p-bg-layer: none;
      --p-border: rgba(232, 186, 166, 0.4);
      --p-shadow: 0 28px 68px rgba(124, 74, 56, 0.15), inset 0 0 0 1px rgba(255, 253, 250, 0.92);
      --p-sidebar-bg: #fcf3eb;
      --p-text: #3d2721;
      --p-muted: #6e5248;
      --p-accent: #a65242;
      --p-accent-strong: #8f4335;
      --p-line: rgba(212, 164, 144, 0.18);
      --p-hairline: rgba(212, 164, 144, 0.14);
      --p-soft-fill: rgba(224, 152, 134, 0.11);
      --p-elev: 0 2px 10px rgba(132, 76, 56, 0.048);
      --p-card-bg: #ffffff;
      --p-card-hover: #fffbf8;
      --p-card-border: transparent;
      --p-pill-bg: rgba(244, 184, 168, 0.22);
      --p-pill-border: rgba(226, 156, 138, 0.34);
      --p-input-bg: #ffffff;
      --p-select-bg: #fffbf8;
      --p-select-fg: var(--p-text);
      --p-menu-bg: #fffaf6;
      --p-menu-hover: rgba(244, 184, 168, 0.18);
      --p-toast-bg: #fffaf6;
      --p-dot: #e88e7c;
      --p-pos: #2c704c;
      --p-danger: #b03f44;
      --p-primary-bg: linear-gradient(135deg, #c96d5a, #bc5f56);
      --p-switch-on: linear-gradient(135deg, #e89684, #d67e72);
      --p-switch-off: rgba(196, 148, 132, 0.24);
      --p-switch-knob: #ffffff;
      --p-card-radius: 16px;
      color-scheme: light;
    }

    /* ================== PC 16:9 双栏骨架 ================== */
    .p-aside {
      position: relative;
      z-index: 2;
      width: 244px;
      flex-shrink: 0;
      display: flex;
      flex-direction: column;
      border-right: 1px solid var(--p-line);
      background: var(--p-sidebar-bg);
    }
    .p-stage {
      position: relative;
      z-index: 2;
      flex: 1;
      min-width: 0;
      min-height: 0;
      display: flex;
      flex-direction: column;
    }

    #panel[data-layout="portrait"] .p-aside {
      width: 100%;
      z-index: 25;
      border-right: 0;
      border-bottom: 0;
      background: transparent;
      flex-shrink: 0;
    }
    #panel[data-layout="portrait"] .brand-header,
    #panel[data-layout="portrait"] .aside-mode-wrap,
    #panel[data-layout="portrait"] .aside-nav,
    #panel[data-layout="portrait"] .aside-footer,
    #panel[data-layout="portrait"] .stage-topbar {
      display: none;
    }
    #panel[data-layout="wide"] .sheet-grabber,
    #panel[data-layout="wide"] .mobile-topbar,
    #panel[data-layout="wide"] .mobile-hero,
    #panel[data-layout="wide"] .mobile-mode-bar,
    #panel[data-layout="wide"] .portrait-nav {
      display: none;
    }

    /* ================== 手机端极简顶栏 + 大号余额主角区 + 无框七系统滑条 ================== */
    .sheet-grabber {
      display: flex;
      justify-content: center;
      padding: 8px 0 2px;
      border: 0;
      background: transparent;
      width: 100%;
    }
    .sheet-grabber::after {
      content: "";
      width: 36px;
      height: 3.5px;
      border-radius: 99px;
      background: var(--p-pill-border);
      opacity: 0.65;
    }
    .mobile-topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 4px 16px 2px;
    }
    .mobile-brand-group {
      display: flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
    }
    .mobile-brand {
      font-family: var(--p-font-display);
      font-size: calc(11.5px * var(--prism-scale, 1));
      letter-spacing: 0.24em;
      line-height: 1;
      color: var(--p-muted);
      opacity: 0.88;
      flex-shrink: 0;
    }
    #panel[data-layout="portrait"] .mobile-brand-group .seal {
      min-width: 16px;
      height: 16px;
      font-size: calc(9.5px * var(--prism-scale, 1));
    }
    #panel[data-theme="nocturne"] .brand-title {
      background: linear-gradient(180deg, #fff9ec, #e4ca98);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .mobile-right-group {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }
    .mobile-text-btn {
      border: 0;
      background: transparent;
      padding: 4px 6px;
      border-radius: 8px;
      font-size: calc(12px * var(--prism-scale, 1));
      font-weight: 500;
      color: var(--p-muted);
      transition: color 0.16s ease, background 0.16s ease;
    }
    .mobile-text-btn:hover { color: var(--p-text); background: var(--p-soft-fill); }
    .mobile-text-btn.danger { color: var(--p-danger); }

    /* 手机端主角区：左大号剩余积分 × 右极简无框任务赚分入口 */
    .mobile-hero {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 12px;
      padding: 4px 18px 12px;
      border-bottom: 1px solid var(--p-hairline);
    }
    .mobile-hero.has-strip {
      padding-bottom: 10px;
      border-bottom: 0;
    }
    .mobile-balance-hero {
      display: flex;
      flex-direction: column;
      gap: 3px;
      min-width: 0;
    }
    .mobile-balance-label {
      font-size: calc(11px * var(--prism-scale, 1));
      font-weight: 500;
      letter-spacing: 0.04em;
      color: var(--p-muted);
      line-height: 1.2;
    }
    .mobile-balance-num {
      display: inline-flex;
      align-items: baseline;
      gap: 4px;
      font-family: var(--p-font-display);
      font-size: calc(33px * var(--prism-scale, 1));
      font-weight: 600;
      line-height: 1;
      letter-spacing: -0.01em;
      font-variant-numeric: tabular-nums;
      color: var(--p-text);
    }
    .mobile-balance-num span {
      font-family: var(--p-font-ui);
      font-size: calc(13px * var(--prism-scale, 1));
      font-weight: 600;
      letter-spacing: 0.04em;
      color: var(--p-accent);
    }
    #panel[data-theme="nocturne"] .mobile-balance-num {
      background: linear-gradient(180deg, #fffaf0 15%, #e5c68b 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    #panel[data-theme="nocturne"] .mobile-balance-num span {
      -webkit-text-fill-color: var(--p-accent);
    }
    .mobile-task-link {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 4px;
      padding: 4px 2px 2px;
      border: 0;
      background: transparent;
      text-align: right;
      flex-shrink: 0;
      transition: opacity 0.16s ease;
    }
    .mobile-task-link:hover,
    .mobile-task-link:active { opacity: 0.72; }
    .mobile-task-link-top {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: calc(11.5px * var(--prism-scale, 1));
      color: var(--p-muted);
    }
    .mobile-task-link-top .task-dots { gap: 3px; }
    .mobile-task-link-top .task-dots i { width: 5px; height: 5px; }
    .mobile-task-link-cta {
      font-size: calc(12px * var(--prism-scale, 1));
      font-weight: 600;
      color: var(--p-accent);
      line-height: 1.2;
    }
    .mobile-hero-note {
      font-size: calc(12px * var(--prism-scale, 1));
      color: var(--p-muted);
      padding-bottom: 3px;
    }

    /* 手机端系统下拉切换框（明确区分“切换系统”与“选择技能”，点击就地展开七大系统介绍） */
    .mobile-mode-bar {
      padding: 0 18px 10px;
      border-bottom: 1px solid var(--p-hairline);
    }
    .mobile-mode-select {
      width: 100%;
    }
    .mobile-mode-trigger {
      padding: 10px 13px;
      border-radius: 12px;
      border: 1px solid var(--p-card-border);
      background: var(--p-card-bg);
      box-shadow: var(--p-elev);
    }
    .mobile-mode-trigger-left {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }
    .mobile-mode-icon {
      color: var(--p-accent);
      font-size: calc(15px * var(--prism-scale, 1));
      line-height: 1;
      flex-shrink: 0;
    }
    .mobile-mode-name {
      font-family: var(--p-font-serif);
      font-size: calc(14.5px * var(--prism-scale, 1));
      font-weight: 600;
      color: var(--p-text);
      line-height: 1.25;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .mobile-mode-trigger-right {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      flex-shrink: 0;
    }
    .mobile-mode-switch-hint {
      font-size: calc(12px * var(--prism-scale, 1));
      font-weight: 600;
      color: var(--p-accent);
    }
    .p-select-menu.mobile-mode-menu {
      max-height: min(460px, 60dvh);
      padding: 6px;
      border-radius: 14px;
    }
    .p-select-menu.mobile-mode-menu .p-select-opt {
      align-items: flex-start;
      justify-content: flex-start;
      gap: 10px;
      padding: 8px 10px;
      border-radius: 10px;
    }
    .p-select-menu.mobile-mode-menu .p-select-opt-main {
      flex: 1;
    }
    .mobile-mode-opt-icon {
      color: var(--p-accent);
      font-size: calc(14px * var(--prism-scale, 1));
      line-height: 1.4;
      width: 18px;
      text-align: center;
      flex-shrink: 0;
    }

    /* 六套主题手机端专属细节色阶（轻柔细线 + 高辨识度系统下拉栏） */
    #panel[data-theme="emerald"][data-layout="portrait"] {
      --p-hairline: rgba(214, 232, 212, 0.13);
    }
    #panel[data-theme="luna"][data-layout="portrait"] {
      --p-hairline: rgba(116, 140, 196, 0.16);
    }
    #panel[data-theme="nocturne"][data-layout="portrait"] {
      --p-hairline: rgba(226, 198, 146, 0.13);
    }
    #panel[data-theme="rose"][data-layout="portrait"] {
      --p-hairline: rgba(176, 128, 130, 0.17);
    }
    #panel[data-theme="celadon"][data-layout="portrait"] {
      --p-hairline: rgba(214, 192, 146, 0.14);
    }
    #panel[data-theme="peach"][data-layout="portrait"] {
      --p-hairline: rgba(206, 152, 132, 0.18);
    }

    /* ================== 余额旁任务进度条（无框轻盈融合） ================== */
    .task-strip {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 6px 10px;
      border-radius: 10px;
      border: 0;
      background: var(--p-soft-fill);
      color: var(--p-text);
      font-size: calc(11.5px * var(--prism-scale, 1));
      text-align: left;
      transition: background 0.16s ease, filter 0.16s ease;
    }
    .task-strip:hover { background: var(--p-pill-bg); }
    .balance-card .task-strip {
      padding: 8px 0 0;
      margin-top: 2px;
      border-radius: 0;
      background: transparent;
      border-top: 1px solid var(--p-hairline);
    }
    .balance-card .task-strip:hover { background: transparent; opacity: 0.85; }
    .task-strip-left {
      display: flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
      flex-wrap: wrap;
    }
    .task-dots {
      display: inline-flex;
      align-items: center;
      gap: 3px;
    }
    .task-dots i {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--p-line);
      border: 0;
      display: inline-block;
    }
    .task-dots i.done {
      background: var(--p-accent);
    }
    .task-strip-cta {
      color: var(--p-accent);
      font-weight: 600;
      flex-shrink: 0;
    }

    /* ================== PC 品牌区与余额 ================== */
    .brand-header {
      position: relative;
      padding: 16px 18px 10px;
      cursor: grab;
      touch-action: none;
    }
    :host([data-mobile="true"]) .brand-header { cursor: default; touch-action: auto; }
    .brand-row { display: flex; align-items: center; gap: 8px; }
    .brand-title {
      margin: 0;
      font-family: var(--p-font-display);
      font-size: calc(28px * var(--prism-scale, 1));
      font-weight: 400;
      line-height: 1;
      letter-spacing: 0.15em;
      color: var(--p-text);
    }
    .seal {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: max(20px, calc(20px * var(--prism-scale, 1)));
      height: max(20px, calc(20px * var(--prism-scale, 1)));
      padding: 0 3px;
      border-radius: 4px;
      background: rgba(188, 66, 56, 0.92);
      border: 0;
      color: #fdf4ee;
      font-family: var(--p-font-serif);
      font-size: calc(11px * var(--prism-scale, 1));
      flex-shrink: 0;
    }
    .brand-sub {
      margin: 5px 0 0;
      font-family: var(--p-font-serif);
      font-size: calc(11.5px * var(--prism-scale, 1));
      letter-spacing: 0.06em;
      color: var(--p-muted);
    }

    .balance-card {
      margin-top: 10px;
      padding: 11px 13px;
      border-radius: var(--p-card-radius);
      border: 1px solid var(--p-card-border);
      background: var(--p-card-bg);
      box-shadow: var(--p-elev);
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .balance-top {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 8px;
    }
    .balance-label { font-size: calc(11.5px * var(--prism-scale, 1)); color: var(--p-muted); }
    .balance-val {
      font-family: var(--p-font-display);
      font-size: calc(25px * var(--prism-scale, 1));
      line-height: 1;
      color: var(--p-text);
    }
    .balance-val span { font-size: calc(12px * var(--prism-scale, 1)); margin-left: 2px; color: var(--p-accent); font-family: var(--p-font-ui); }
    .balance-res { font-size: calc(11px * var(--prism-scale, 1)); color: var(--p-accent); text-align: right; }

    /* ================== 精简模式徽章（无边框轻柔底色） ================== */
    .aside-mode-wrap {
      margin: 0 18px 8px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .mode-pill {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 8px 12px;
      border-radius: 11px;
      border: 0;
      background: var(--p-soft-fill);
      color: var(--p-text);
      font-size: calc(12.5px * var(--prism-scale, 1));
      font-weight: 500;
      transition: background 0.16s ease;
    }
    .mode-pill:hover { background: var(--p-pill-bg); }
    .mode-pill-left { display: inline-flex; align-items: center; gap: 6px; min-width: 0; }
    .mode-pill-switch { font-size: calc(11.5px * var(--prism-scale, 1)); color: var(--p-accent); flex-shrink: 0; }
    .active-status-pill {
      font-size: calc(11.5px * var(--prism-scale, 1));
      color: var(--p-accent);
      padding: 5px 10px;
      border-radius: 9px;
      border: 0;
      background: var(--p-pill-bg);
    }

    /* ================== 左侧 PC 导航 & 底部竖屏导航 ================== */
    .aside-nav {
      flex: 1;
      min-height: 0;
      padding: 4px 12px;
      display: flex;
      flex-direction: column;
      gap: 4px;
      overflow-y: auto;
      scrollbar-width: thin;
      scrollbar-color: var(--p-line) transparent;
    }
    .aside-nav button {
      width: 100%;
      flex-shrink: 0;
      padding: 8px 14px;
      border-radius: 11px;
      border: 1px solid transparent;
      background: transparent;
      color: var(--p-muted);
      font-size: calc(13.5px * var(--prism-scale, 1));
      font-weight: 500;
      display: flex;
      align-items: center;
      justify-content: space-between;
      text-align: left;
      transition: all 0.18s ease;
    }
    .aside-nav button:hover { color: var(--p-text); background: rgba(128, 128, 128, 0.08); }
    .aside-nav button.active {
      color: var(--p-text);
      background: var(--p-pill-bg);
      border-color: transparent;
      font-weight: 600;
    }
    .nav-badge {
      font-size: calc(11px * var(--prism-scale, 1));
      padding: 1px 7px;
      border-radius: 999px;
      background: rgba(128, 128, 128, 0.14);
      color: var(--p-accent);
    }

    .aside-footer {
      flex-shrink: 0;
      padding: 10px 16px 12px;
      border-top: 1px solid var(--p-line);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: calc(12px * var(--prism-scale, 1));
      color: var(--p-muted);
    }

    .portrait-nav {
      flex-shrink: 0;
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      padding: 6px 10px 6px;
      border-top: 1px solid var(--p-line);
      background: var(--p-sidebar-bg);
    }
    .portrait-nav button {
      position: relative;
      border: 0;
      background: transparent;
      padding: 6px 2px 8px;
      font-size: calc(13px * var(--prism-scale, 1));
      color: var(--p-muted);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
    }
    .portrait-nav button.active { color: var(--p-text); font-weight: 600; }
    .portrait-nav button.active::after {
      content: "";
      position: absolute;
      left: 26%;
      right: 26%;
      bottom: 1px;
      height: 2.5px;
      border-radius: 99px;
      background: var(--p-accent);
    }

    /* ================== PC 顶栏与右上角 ⋯ 菜单 ================== */
    .stage-topbar {
      flex-shrink: 0;
      padding: 15px 24px 12px;
      border-bottom: 1px solid var(--p-line);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      cursor: grab;
      touch-action: none;
    }
    .stage-title-group { min-width: 0; }
    .stage-title {
      margin: 0;
      font-family: var(--p-font-serif);
      font-size: calc(18px * var(--prism-scale, 1));
      font-weight: 600;
      color: var(--p-text);
      line-height: 1.3;
    }
    .stage-desc {
      margin: 3px 0 0;
      font-size: calc(12px * var(--prism-scale, 1));
      color: var(--p-muted);
    }
    .stage-actions {
      position: relative;
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }

    .icon-circle-btn,
    .close-btn {
      width: max(30px, calc(28px * var(--prism-scale, 1)));
      height: max(30px, calc(28px * var(--prism-scale, 1)));
      border: 0;
      background: transparent;
      color: var(--p-muted);
      font-size: calc(18px * var(--prism-scale, 1));
      line-height: 1;
      padding: 0;
      display: grid;
      place-items: center;
      border-radius: 50%;
      flex-shrink: 0;
      transition: background 0.16s ease, color 0.16s ease;
    }
    .icon-circle-btn:hover,
    .close-btn:hover { color: var(--p-text); background: var(--p-soft-fill); }

    .text-action-btn {
      border: 0;
      background: transparent;
      color: var(--p-accent);
      padding: 4px 6px;
      border-radius: 8px;
      font-size: calc(12px * var(--prism-scale, 1));
      font-weight: 600;
      line-height: 1.3;
      transition: background 0.15s ease, opacity 0.15s ease;
    }
    .text-action-btn:hover:not(:disabled) { background: var(--p-soft-fill); }

    .more-popover {
      position: absolute;
      right: 0;
      top: calc(100% + 6px);
      min-width: 144px;
      z-index: 45;
      padding: 5px;
      border-radius: 12px;
      border: 1px solid var(--p-pill-border);
      background: var(--p-menu-bg);
      box-shadow: 0 14px 32px rgba(0, 0, 0, 0.3);
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .more-popover button {
      width: 100%;
      border: 0;
      border-radius: 8px;
      padding: 8px 11px;
      background: transparent;
      color: var(--p-text);
      font-size: calc(12.5px * var(--prism-scale, 1));
      text-align: left;
      transition: background 0.14s ease;
    }
    .more-popover button:hover:not(:disabled) { background: var(--p-menu-hover); }

    .pill-btn {
      border: 0;
      background: var(--p-pill-bg);
      color: var(--p-text);
      border-radius: 999px;
      padding: 6px 14px;
      font-size: calc(12px * var(--prism-scale, 1));
      font-weight: 500;
      line-height: 1.4;
      max-width: 100%;
      transition: filter 0.18s ease, background 0.18s ease, transform 0.14s ease;
    }
    .pill-btn:hover:not(:disabled) { filter: brightness(1.06); }
    .pill-btn.primary {
      background: var(--p-primary-bg, var(--p-switch-on));
      color: #fff;
      font-weight: 600;
    }
    .pill-btn.danger {
      color: var(--p-danger);
      background: rgba(208, 92, 96, 0.12);
    }
    .pill-btn.ghost {
      background: var(--p-soft-fill);
      color: var(--p-muted);
    }
    .pill-btn.ghost:hover:not(:disabled) { color: var(--p-text); background: var(--p-pill-bg); }

    /* ================== 通知横幅 ================== */
    .banner {
      margin: 10px 24px 0;
      padding: 9px 13px;
      border-radius: 12px;
      border: 1px solid var(--p-pill-border);
      background: var(--p-card-bg);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      font-size: calc(12.5px * var(--prism-scale, 1));
      flex-shrink: 0;
    }
    #panel[data-layout="portrait"] .banner { margin: 8px 14px 0; padding: 8px 11px; }
    .banner.warn { border-color: var(--p-danger); }
    .banner strong { display: block; font-weight: 600; color: var(--p-text); }
    .banner small { display: block; color: var(--p-muted); font-size: calc(11.5px * var(--prism-scale, 1)); margin-top: 2px; }

    /* ================== 主滚动内容区 ================== */
    main {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      overscroll-behavior: contain;
      padding: 16px 24px 20px;
      font-size: var(--prism-body-font, 14px);
      scrollbar-width: thin;
      scrollbar-color: var(--p-line) transparent;
    }
    #panel[data-layout="portrait"] main { padding: 8px 18px 16px; }
    main::-webkit-scrollbar { width: 5px; }
    main::-webkit-scrollbar-thumb { background: var(--p-line); border-radius: 99px; }

    /* ================== 技能网格（PC 保持精致卡片网格；手机端彻底去框为单列通透细线清单） ================== */
    .skill-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 13px;
      align-items: stretch;
    }

    .split-workspace {
      display: grid;
      grid-template-columns: minmax(0, 1.38fr) minmax(0, 1fr);
      gap: 16px;
      align-items: start;
    }
    .split-workspace .skill-grid {
      grid-template-columns: minmax(0, 1fr);
      gap: 11px;
    }
    #panel[data-layout="portrait"] .split-workspace {
      grid-template-columns: minmax(0, 1fr);
      gap: 16px;
    }

    .skill-card {
      position: relative;
      text-align: left;
      padding: 15px 15px 14px;
      border-radius: var(--p-card-radius);
      border: 1px solid var(--p-card-border);
      background: var(--p-card-bg);
      box-shadow: var(--p-elev);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 9px;
      transition: transform 0.18s ease, background 0.18s ease, box-shadow 0.18s ease;
    }
    .skill-card:hover:not(:disabled) {
      transform: translateY(-2px);
      background: var(--p-card-hover);
      box-shadow: 0 8px 22px rgba(0, 0, 0, 0.09);
    }
    #panel[data-theme="luna"] .skill-card::before {
      content: "";
      position: absolute;
      left: 14px; right: 14px; top: 0; height: 1px;
      background: linear-gradient(90deg, transparent, rgba(142,190,248,0.85), rgba(206,174,244,0.8), transparent);
    }
    #panel[data-theme="celadon"] .skill-card::after {
      content: "";
      position: absolute;
      top: 5px; left: 5px; width: 6px; height: 6px;
      border-top: 1px solid rgba(222,198,146,0.58);
      border-left: 1px solid rgba(222,198,146,0.58);
    }

    .skill-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .skill-title-wrap {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }
    .skill-icon-badge {
      width: max(28px, calc(26px * var(--prism-scale, 1)));
      height: max(28px, calc(26px * var(--prism-scale, 1)));
      border-radius: 9px;
      border: 0;
      background: var(--p-pill-bg);
      color: var(--p-accent);
      display: grid;
      place-items: center;
      font-size: calc(14px * var(--prism-scale, 1));
      flex-shrink: 0;
    }
    .skill-name {
      font-family: var(--p-font-serif);
      font-size: calc(15px * var(--prism-scale, 1));
      font-weight: 600;
      color: var(--p-text);
      line-height: 1.3;
    }
    .skill-cost-pill {
      display: inline-flex;
      align-items: baseline;
      gap: 2px;
      padding: 0;
      border: 0;
      background: transparent;
      color: var(--p-accent);
      font-family: var(--p-font-display);
      font-size: calc(14px * var(--prism-scale, 1));
      font-weight: 600;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .skill-cost-pill small { font-family: var(--p-font-ui); font-size: calc(10.5px * var(--prism-scale, 1)); font-weight: 500; }
    .skill-desc {
      margin: 0;
      font-size: calc(12.5px * var(--prism-scale, 1));
      color: var(--p-text);
      opacity: 0.86;
      line-height: 1.55;
    }
    #panel:is([data-theme="luna"], [data-theme="rose"], [data-theme="peach"]) .skill-desc { opacity: 0.92; }

    .skill-card.locked {
      opacity: 0.62;
      cursor: pointer;
    }
    .skill-card.locked:hover {
      opacity: 0.86;
    }
    #panel:is([data-theme="luna"], [data-theme="rose"], [data-theme="peach"]) .skill-card.locked {
      opacity: 0.78;
      filter: saturate(0.5);
    }
    .skill-lock-badge {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      align-self: flex-start;
      padding: 2px 8px;
      border-radius: 999px;
      border: 0;
      background: var(--p-soft-fill);
      color: var(--p-muted);
      font-size: calc(11px * var(--prism-scale, 1));
      line-height: 1.35;
    }

    /* 手机端专属：彻底去框单列通透细线清单（不影响 PC 宽屏） */
    #panel[data-layout="portrait"] .skill-grid,
    #panel[data-layout="portrait"] .split-workspace .skill-grid {
      display: flex;
      flex-direction: column;
      gap: 0;
    }
    #panel[data-layout="portrait"] .split-workspace .skill-grid {
      border-top: 1px solid var(--p-hairline);
      padding-top: 4px;
    }
    #panel[data-layout="portrait"] .skill-card {
      display: grid;
      grid-template-columns: 24px minmax(0, 1fr) auto;
      column-gap: 12px;
      row-gap: 3px;
      align-items: center;
      width: calc(100% + 12px);
      margin: 0 -6px;
      padding: 15px 6px;
      border: 0;
      border-radius: 0;
      background: transparent;
      box-shadow: none;
      backdrop-filter: none;
      -webkit-backdrop-filter: none;
      transition: background 0.14s ease;
    }
    #panel[data-layout="portrait"] .skill-card + .skill-card {
      border-top: 1px solid var(--p-hairline);
    }
    #panel[data-layout="portrait"] .skill-card::before,
    #panel[data-layout="portrait"] .skill-card::after {
      display: none;
    }
    #panel[data-layout="portrait"] .skill-card:hover:not(:disabled),
    #panel[data-layout="portrait"] .skill-card:active:not(:disabled) {
      transform: none;
      box-shadow: none;
      background: var(--p-soft-fill);
      border-radius: 12px;
    }
    #panel[data-layout="portrait"] .skill-head,
    #panel[data-layout="portrait"] .skill-title-wrap {
      display: contents;
    }
    #panel[data-layout="portrait"] .skill-icon-badge {
      grid-column: 1;
      grid-row: 1 / span 2;
      align-self: center;
      width: 24px;
      height: 24px;
      border-radius: 0;
      background: transparent;
      color: var(--p-accent);
      font-size: calc(17px * var(--prism-scale, 1));
    }
    #panel[data-layout="portrait"] .skill-name {
      grid-column: 2;
      grid-row: 1;
      font-size: calc(15px * var(--prism-scale, 1));
      font-weight: 600;
      line-height: 1.32;
    }
    #panel[data-layout="portrait"] .skill-desc {
      grid-column: 2;
      grid-row: 2;
      font-size: calc(12.5px * var(--prism-scale, 1));
      line-height: 1.45;
      color: var(--p-muted);
      opacity: 1;
    }
    #panel[data-layout="portrait"] .skill-cost-pill {
      grid-column: 3;
      grid-row: 1 / span 2;
      align-self: center;
      justify-self: end;
      font-size: calc(16px * var(--prism-scale, 1));
      font-weight: 600;
      color: var(--p-accent);
    }
    #panel[data-layout="portrait"] .skill-cost-pill::after {
      content: "›";
      margin-left: 5px;
      font-family: var(--p-font-ui);
      font-size: calc(15px * var(--prism-scale, 1));
      font-weight: 400;
      color: var(--p-muted);
      opacity: 0.52;
    }
    #panel[data-layout="portrait"] .skill-card.locked .skill-cost-pill::after {
      content: "";
      margin-left: 0;
    }
    #panel[data-layout="portrait"] .skill-lock-badge {
      grid-column: 2 / span 2;
      grid-row: 3;
      margin-top: 2px;
      padding: 0;
      background: transparent;
      color: var(--p-muted);
      font-size: calc(11.5px * var(--prism-scale, 1));
    }

    /* ================== 专属操作台（去外框 + iOS 分组列表预设） ================== */
    .feature-box {
      padding: 15px 16px;
      border-radius: var(--p-card-radius);
      border: 1px solid var(--p-card-border);
      background: var(--p-card-bg);
      box-shadow: var(--p-elev);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      display: flex;
      flex-direction: column;
      gap: 11px;
      min-width: 0;
    }
    #panel[data-layout="portrait"] .feature-box { padding: 13px; gap: 10px; }
    /* 表单直接铺在柔和画布上，彻底告别“外框套内框” */
    .feature-box.is-form,
    #panel[data-layout="portrait"] .feature-box.is-form {
      padding: 0;
      border: 0;
      border-radius: 0;
      background: transparent;
      box-shadow: none;
      backdrop-filter: none;
      -webkit-backdrop-filter: none;
      gap: 14px;
    }
    .feature-title {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px;
      font-family: var(--p-font-serif);
      font-size: calc(15px * var(--prism-scale, 1));
      font-weight: 600;
      color: var(--p-text);
    }
    .feature-title small { font-family: var(--p-font-ui); font-weight: 500; font-size: calc(12px * var(--prism-scale, 1)); color: var(--p-muted); }

    .step-heading {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: calc(12.5px * var(--prism-scale, 1));
      font-weight: 600;
      color: var(--p-text);
    }
    .step-label {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .step-num {
      width: max(19px, calc(18px * var(--prism-scale, 1)));
      height: max(19px, calc(18px * var(--prism-scale, 1)));
      border-radius: 50%;
      background: var(--p-pill-bg);
      border: 0;
      color: var(--p-accent);
      font-size: calc(11px * var(--prism-scale, 1));
      font-weight: 700;
      display: inline-grid;
      place-items: center;
      flex-shrink: 0;
    }

    .feature-presets, .feature-custom {
      display: grid;
      gap: 8px;
      min-width: 0;
    }
    .preset-refresh { flex-shrink: 0; }
    /* 5 条预设合并为一块无框分组卡片，仅以极淡横线分隔 */
    .feature-presets-list {
      display: flex;
      flex-direction: column;
      gap: 0;
      border-radius: var(--p-card-radius);
      border: 1px solid var(--p-card-border);
      background: var(--p-card-bg);
      box-shadow: var(--p-elev);
      overflow: hidden;
    }
    .feature-preset {
      position: relative;
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 10px;
      width: 100%;
      padding: 11px 14px;
      border: 0;
      border-radius: 0;
      background: transparent;
      color: var(--p-text);
      text-align: left;
      font-size: calc(12.5px * var(--prism-scale, 1));
      line-height: 1.52;
      white-space: normal;
      transition: background 0.15s ease;
    }
    .feature-preset + .feature-preset {
      border-top: 1px solid var(--p-hairline);
    }
    .feature-preset-body {
      display: grid;
      gap: 2px;
      flex: 1;
      min-width: 0;
    }
    .feature-preset strong { color: var(--p-accent); }
    .feature-preset-check {
      color: var(--p-accent);
      font-size: calc(12px * var(--prism-scale, 1));
      font-weight: 700;
      flex-shrink: 0;
      opacity: 0;
      transition: opacity 0.15s ease;
    }
    .feature-preset:hover {
      background: var(--p-soft-fill);
    }
    .feature-preset.active {
      background: var(--p-pill-bg);
      box-shadow: inset 3px 0 0 var(--p-accent);
    }
    .feature-preset.active .feature-preset-check { opacity: 1; }
    .feature-preset:focus-visible, .preset-refresh:focus-visible {
      outline: 2px solid var(--p-accent);
      outline-offset: -2px;
    }
    .feature-custom {
      margin-top: 0;
      padding-top: 2px;
      border-top: 0;
    }
    .feature-custom-title {
      color: var(--p-muted);
      font-size: calc(12px * var(--prism-scale, 1));
      font-weight: 500;
      margin: 0;
    }
    .field-input, .field-textarea, .field-select {
      width: 100%;
      padding: 10px 13px;
      border-radius: 12px;
      border: 1px solid var(--p-card-border);
      background: var(--p-input-bg);
      box-shadow: var(--p-elev);
      color: var(--p-text);
      font-size: calc(13px * var(--prism-scale, 1));
      line-height: 1.48;
      outline: none;
      transition: border-color 0.18s ease, box-shadow 0.18s ease;
    }
    .field-input.compact-num {
      width: 78px;
      padding: 6px 8px;
      text-align: center;
      box-shadow: none;
      background: var(--p-soft-fill);
      border-color: transparent;
    }
    .field-input:focus, .field-textarea:focus, .field-select:focus {
      border-color: var(--p-accent);
      box-shadow: 0 0 0 2px var(--p-pill-bg);
    }
    .field-input::placeholder, .field-textarea::placeholder { color: var(--p-muted); opacity: 0.78; }
    .field-textarea { resize: vertical; min-height: 62px; }

    /* 吸底主操作栏（手机端始终可见，PC 宽屏同样固定在底部） */
    .sticky-action-bar {
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 24px;
      border-top: 1px solid var(--p-line);
      background: var(--p-sidebar-bg);
    }
    #panel[data-layout="portrait"] .sticky-action-bar {
      padding: 9px 14px;
    }
    .sticky-action-meta {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 1px;
    }
    .sticky-action-summary {
      font-size: calc(12.5px * var(--prism-scale, 1));
      font-weight: 600;
      color: var(--p-text);
    }
    .sticky-action-hint {
      font-size: calc(11.5px * var(--prism-scale, 1));
      color: var(--p-muted);
    }
    .sticky-action-bar .pill-btn.primary {
      padding: 8px 16px;
      font-size: calc(13px * var(--prism-scale, 1));
      flex-shrink: 0;
    }

    .chip-row { display: flex; flex-wrap: wrap; gap: 7px; }
    .mini-chip {
      padding: 6px 12px;
      border-radius: 999px;
      border: 0;
      background: var(--p-card-bg);
      box-shadow: var(--p-elev);
      color: var(--p-muted);
      font-size: calc(12px * var(--prism-scale, 1));
      max-width: 100%;
      white-space: normal;
      transition: all 0.16s ease;
    }
    .mini-chip:hover { color: var(--p-text); background: var(--p-card-hover); }
    .mini-chip.active {
      background: var(--p-pill-bg);
      color: var(--p-accent);
      font-weight: 600;
      box-shadow: none;
    }

    .tier-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 9px; }
    .tier-grid.two { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .tier-opt {
      padding: 10px 8px;
      border-radius: 12px;
      border: 1.5px solid var(--p-card-border);
      background: var(--p-card-bg);
      box-shadow: var(--p-elev);
      text-align: center;
      font-size: calc(12px * var(--prism-scale, 1));
      transition: all 0.16s ease;
    }
    .tier-opt:hover:not(:disabled) { background: var(--p-card-hover); }
    .tier-opt.active { border-color: var(--p-accent); background: var(--p-pill-bg); box-shadow: none; }
    .tier-opt strong { display: block; font-size: calc(13px * var(--prism-scale, 1)); font-weight: 600; color: var(--p-text); }
    .tier-opt span { display: block; color: var(--p-accent); font-family: var(--p-font-display); font-size: calc(13px * var(--prism-scale, 1)); margin-top: 2px; }

    .countdown-bar { width: 100%; height: 6px; border-radius: 999px; background: var(--p-line); overflow: hidden; }
    .countdown-fill { height: 100%; border-radius: 999px; background: var(--p-dot); transition: width 0.3s ease; }
    .countdown-fill.urgent { background: var(--p-danger); }

    /* ================== 任务中心（无框分组整卡） ================== */
    .sec-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin: 0 0 8px;
    }
    .sec-head-left { display: flex; align-items: center; gap: 6px; }
    .sec-head h3 { margin: 0; font-family: var(--p-font-serif); font-size: calc(15.5px * var(--prism-scale, 1)); font-weight: 600; color: var(--p-text); }
    .info-dot-btn {
      width: max(20px, calc(19px * var(--prism-scale, 1)));
      height: max(20px, calc(19px * var(--prism-scale, 1)));
      border-radius: 50%;
      border: 0;
      background: var(--p-soft-fill);
      color: var(--p-muted);
      font-size: calc(11px * var(--prism-scale, 1));
      display: inline-grid;
      place-items: center;
      padding: 0;
    }
    .info-dot-btn:hover { color: var(--p-text); background: var(--p-pill-bg); }
    .sec-note { margin: 0 0 12px; font-size: calc(12px * var(--prism-scale, 1)); color: var(--p-muted); line-height: 1.55; }
    .sec-detail-box {
      margin: 0 0 12px;
      padding: 10px 13px;
      border-radius: 12px;
      border: 0;
      background: var(--p-soft-fill);
      font-size: calc(12px * var(--prism-scale, 1));
      color: var(--p-muted);
      line-height: 1.55;
    }

    .task-list {
      display: flex;
      flex-direction: column;
      gap: 0;
      border-radius: var(--p-card-radius);
      border: 1px solid var(--p-card-border);
      background: var(--p-card-bg);
      box-shadow: var(--p-elev);
      overflow: hidden;
    }
    .task-row {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 13px 15px;
      border: 0;
      border-radius: 0;
      background: transparent;
      cursor: default;
    }
    .task-row + .task-row {
      border-top: 1px solid var(--p-hairline);
    }
    .task-status-dot {
      width: 21px;
      height: 21px;
      border-radius: 50%;
      border: 0;
      background: var(--p-soft-fill);
      color: var(--p-muted);
      font-size: calc(11px * var(--prism-scale, 1));
      font-weight: 700;
      display: inline-grid;
      place-items: center;
      flex-shrink: 0;
    }
    .task-status-dot.done {
      background: var(--p-primary-bg, var(--p-switch-on));
      color: #fff;
    }
    .task-row.done { opacity: 0.66; }
    .task-row.done .task-text-main { text-decoration: line-through; }
    #panel:is([data-theme="luna"], [data-theme="rose"], [data-theme="peach"]) .task-row.done { opacity: 0.82; }
    .task-text { flex: 1; min-width: 0; }
    .task-text-main { font-size: calc(13.5px * var(--prism-scale, 1)); color: var(--p-text); line-height: 1.45; }
    .task-meta-row {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-top: 3px;
      font-size: calc(11px * var(--prism-scale, 1));
      color: var(--p-muted);
    }
    .task-cat-tag {
      padding: 1px 7px;
      border-radius: 6px;
      background: var(--p-soft-fill);
      color: var(--p-accent);
      font-weight: 500;
    }
    .task-done-tag { color: var(--p-pos, var(--p-accent)); font-weight: 600; }
    .task-pts {
      font-family: var(--p-font-display);
      font-size: calc(15px * var(--prism-scale, 1));
      color: var(--p-accent);
      white-space: nowrap;
      padding: 2px 9px;
      border-radius: 999px;
      border: 0;
      background: var(--p-soft-fill);
    }

    /* ================== 本聊记录 · 时间线 ================== */
    .timeline {
      position: relative;
      display: flex;
      flex-direction: column;
      gap: 11px;
      padding-left: 24px;
    }
    .timeline::before {
      content: "";
      position: absolute;
      left: 9px;
      top: 14px;
      bottom: 14px;
      width: 1px;
      background: var(--p-hairline);
    }
    .timeline-item {
      position: relative;
      padding: 13px 15px;
      border-radius: var(--p-card-radius);
      border: 1px solid var(--p-card-border);
      background: var(--p-card-bg);
      box-shadow: var(--p-elev);
      font-size: calc(12.5px * var(--prism-scale, 1));
    }
    .timeline-node {
      position: absolute;
      left: -24px;
      top: 14px;
      width: 19px;
      height: 19px;
      border-radius: 50%;
      border: 0;
      background: var(--p-pill-bg);
      color: var(--p-accent);
      font-size: calc(10px * var(--prism-scale, 1));
      display: grid;
      place-items: center;
    }
    .timeline-item h4 {
      margin: 0 0 6px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: calc(13.5px * var(--prism-scale, 1));
      font-weight: 600;
      color: var(--p-text);
    }
    .delta-pill {
      padding: 1px 8px;
      border-radius: 999px;
      font-family: var(--p-font-display);
      font-size: calc(12.5px * var(--prism-scale, 1));
      font-weight: 600;
    }
    .delta-pill.pos { color: var(--p-pos); background: rgba(74, 174, 114, 0.14); }
    .delta-pill.neg { color: var(--p-danger); background: rgba(212, 92, 98, 0.13); }
    .timeline-item p { margin: 4px 0; color: var(--p-text); opacity: 0.92; line-height: 1.55; }
    .timeline-item label { color: var(--p-accent); margin-right: 4px; font-weight: 500; }
    .timeline-item small { display: block; margin-top: 6px; color: var(--p-muted); font-size: calc(11.5px * var(--prism-scale, 1)); }

    /* ================== 设置页（去外层套娃大框，用留白与色阶轻盈分组） ================== */
    .settings-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 20px 22px;
      align-items: start;
    }
    #panel[data-layout="portrait"] .settings-grid { grid-template-columns: minmax(0, 1fr); gap: 18px; }

    .preset-block {
      padding: 0;
      border: 0;
      background: transparent;
      display: flex;
      flex-direction: column;
      gap: 9px;
    }
    .preset-block h4 {
      margin: 0;
      font-family: var(--p-font-serif);
      font-size: calc(14px * var(--prism-scale, 1));
      font-weight: 600;
      color: var(--p-text);
    }
    .settings-surface {
      padding: 13px 14px;
      border-radius: var(--p-card-radius);
      border: 1px solid var(--p-card-border);
      background: var(--p-card-bg);
      box-shadow: var(--p-elev);
      display: flex;
      flex-direction: column;
      gap: 11px;
    }
    .settings-surface-inline {
      padding: 10px 14px;
      border-radius: var(--p-card-radius);
      border: 1px solid var(--p-card-border);
      background: var(--p-card-bg);
      box-shadow: var(--p-elev);
    }
    .theme-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; }
    .theme-card {
      padding: 8px;
      border-radius: 13px;
      border: 1.5px solid var(--p-card-border);
      background: var(--p-card-bg);
      box-shadow: var(--p-elev);
      text-align: left;
      display: flex;
      flex-direction: column;
      gap: 6px;
      transition: all 0.16s ease;
    }
    .theme-card:hover { background: var(--p-card-hover); }
    .theme-card.active {
      border-color: var(--p-accent);
      background: var(--p-pill-bg);
      box-shadow: none;
    }
    .theme-preview {
      height: 36px;
      border-radius: 8px;
      padding: 6px 8px;
      border: 0;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      overflow: hidden;
    }
    .theme-preview-card {
      flex: 1;
      height: 18px;
      border-radius: 5px;
      padding: 0 6px;
      display: flex;
      align-items: center;
      gap: 5px;
      border: 0;
    }
    .theme-preview-bar {
      height: 4px;
      border-radius: 99px;
      flex: 1;
      opacity: 0.78;
    }
    .theme-preview-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      flex-shrink: 0;
    }
    .theme-card-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 4px;
      font-size: calc(13px * var(--prism-scale, 1));
      font-weight: 600;
      color: var(--p-text);
    }
    .theme-card small { font-size: calc(11px * var(--prism-scale, 1)); color: var(--p-muted); line-height: 1.35; }

    .toggle-line {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      font-size: calc(13px * var(--prism-scale, 1));
      color: var(--p-text);
      cursor: pointer;
    }
    .ui-switch {
      appearance: none;
      -webkit-appearance: none;
      position: relative;
      width: 38px;
      height: 22px;
      border-radius: 999px;
      background: var(--p-switch-off);
      border: 1px solid var(--p-line);
      cursor: pointer;
      flex-shrink: 0;
      transition: background 0.2s ease, border-color 0.2s ease;
    }
    .ui-switch::after {
      content: "";
      position: absolute;
      top: 2px;
      left: 2px;
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background: var(--p-switch-knob);
      box-shadow: 0 1px 3px rgba(0,0,0,0.26);
      transition: transform 0.2s ease;
    }
    .ui-switch:checked {
      background: var(--p-switch-on);
      border-color: transparent;
    }
    .ui-switch:checked::after { transform: translateX(16px); }

    .inline-form-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }

    .font-bar { display: inline-flex; align-items: center; gap: 6px; }
    .font-bar span { font-size: calc(12px * var(--prism-scale, 1)); }
    .round-btn {
      width: max(25px, calc(23px * var(--prism-scale, 1)));
      height: max(25px, calc(23px * var(--prism-scale, 1)));
      padding: 0;
      border-radius: 50%;
      border: 0;
      background: var(--p-soft-fill);
      display: grid;
      place-items: center;
      font-size: calc(14px * var(--prism-scale, 1));
      line-height: 1;
    }
    .round-btn:hover:not(:disabled) { background: var(--p-pill-bg); color: var(--p-text); }

    /* ================== 技能确认半屏卡 ================== */
    .confirm-overlay {
      position: absolute;
      inset: 0;
      z-index: 36;
      background: rgba(8, 10, 16, 0.42);
      display: flex;
      align-items: flex-end;
      justify-content: center;
      padding: 16px;
    }
    .confirm-sheet {
      width: min(440px, 100%);
      border-radius: 18px;
      border: 1px solid var(--p-pill-border);
      background: var(--p-menu-bg);
      color: var(--p-text);
      padding: 18px 18px 16px;
      box-shadow: 0 18px 46px rgba(0, 0, 0, 0.35);
      display: flex;
      flex-direction: column;
      gap: 11px;
      animation: prism-sheet-up 0.18s ease-out;
    }
    .confirm-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .confirm-title {
      display: flex;
      align-items: center;
      gap: 9px;
      font-family: var(--p-font-serif);
      font-size: calc(16px * var(--prism-scale, 1));
      font-weight: 600;
    }
    .confirm-effect {
      margin: 0;
      font-size: calc(13px * var(--prism-scale, 1));
      line-height: 1.6;
      color: var(--p-text);
    }
    .confirm-safe-tip {
      padding: 7px 10px;
      border-radius: 10px;
      background: var(--p-pill-bg);
      border: 1px solid var(--p-line);
      font-size: calc(12px * var(--prism-scale, 1));
      color: var(--p-muted);
    }
    .confirm-actions {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      margin-top: 2px;
    }

    /* 拖拽边缘与 Toast */
    .drag-edge { position: absolute; z-index: 6; cursor: move; touch-action: none; }
    .drag-edge[data-edge="top"] { inset: 0 0 auto 0; height: 6px; }
    .drag-edge[data-edge="bottom"] { inset: auto 0 0 0; height: 6px; }
    .drag-edge[data-edge="left"] { inset: 0 auto 0 0; width: 6px; }
    .drag-edge[data-edge="right"] { inset: 0 0 0 auto; width: 6px; }
    :host([data-mobile="true"]) .drag-edge { pointer-events: none; }

    #toast {
      position: absolute;
      right: 20px;
      bottom: 18px;
      max-width: min(360px, calc(100% - 32px));
      z-index: 40;
      padding: 10px 14px;
      border-radius: 11px;
      border: 1px solid var(--p-pill-border);
      background: var(--p-toast-bg);
      color: var(--p-text);
      font-size: calc(12.5px * var(--prism-scale, 1));
      line-height: 1.5;
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.28);
      pointer-events: none;
    }
    #panel[data-layout="portrait"] #toast {
      left: 50%;
      right: auto;
      top: auto;
      bottom: 58px;
      transform: translateX(-50%);
      max-width: calc(100% - 32px);
      padding: 7px 15px;
      border-radius: 999px;
      font-size: calc(12px * var(--prism-scale, 1));
      line-height: 1.35;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    #panel[data-layout="portrait"]:has(.sticky-action-bar) #toast {
      bottom: 118px;
    }
    #host-toast {
      position: fixed;
      right: 18px;
      bottom: calc(22px + var(--prism-safe-bottom));
      max-width: min(360px, calc(100vw - 32px));
      z-index: 20;
      padding: 10px 14px;
      border-radius: 12px;
      border: 1px solid var(--p-pill-border);
      background: var(--p-toast-bg);
      color: var(--p-text);
      font-size: calc(12.5px * var(--prism-scale, 1));
      line-height: 1.5;
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.3);
      pointer-events: none;
    }

    .empty-tip {
      text-align: center;
      padding: 42px 16px;
      color: var(--p-muted);
      font-size: calc(13.5px * var(--prism-scale, 1));
      line-height: 1.7;
    }

    /* ================== 高定自定义下拉组件 ================== */
    .p-select { position: relative; width: 100%; }
    .p-select.compact { width: auto; min-width: min(132px, 100%); max-width: 100%; }
    .p-select-trigger {
      width: 100%;
      padding: 9px 12px;
      border-radius: 12px;
      border: 1px solid var(--p-card-border);
      background: var(--p-input-bg);
      box-shadow: var(--p-elev);
      color: var(--p-text);
      font-size: calc(13px * var(--prism-scale, 1));
      line-height: 1.35;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      text-align: left;
      transition: border-color 0.18s ease, box-shadow 0.18s ease;
    }
    .p-select.compact .p-select-trigger { padding: 6px 10px; font-size: calc(12.5px * var(--prism-scale, 1)); background: var(--p-soft-fill); box-shadow: none; border-color: transparent; }
    .p-select-trigger:hover:not(:disabled),
    .p-select.open .p-select-trigger {
      border-color: var(--p-pill-border);
      box-shadow: 0 0 0 2px var(--p-pill-bg);
    }
    .p-select-val { flex: 1; min-width: 0; white-space: normal; font-weight: 500; }
    .p-select-caret { width: 14px; height: 14px; flex-shrink: 0; color: var(--p-accent); transition: transform 0.2s ease; }
    .p-select.open .p-select-caret { transform: rotate(180deg); }
    .p-select-menu {
      position: absolute;
      left: 0;
      right: 0;
      top: calc(100% + 6px);
      z-index: 40;
      max-height: 248px;
      overflow-y: auto;
      padding: 5px;
      border-radius: 12px;
      border: 1px solid var(--p-pill-border);
      background: var(--p-menu-bg);
      box-shadow: 0 14px 32px rgba(0, 0, 0, 0.3);
      display: flex;
      flex-direction: column;
      gap: 2px;
      scrollbar-width: thin;
      scrollbar-color: var(--p-line) transparent;
    }
    .p-select.compact .p-select-menu { min-width: max(100%, 158px); right: 0; left: auto; }
    .p-select[data-up="true"] .p-select-menu { top: auto; bottom: calc(100% + 6px); }
    .p-select-opt {
      width: 100%;
      border: 1px solid transparent;
      border-radius: 8px;
      padding: 8px 10px;
      background: transparent;
      color: var(--p-text);
      text-align: left;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      transition: background 0.14s ease, border-color 0.14s ease;
    }
    .p-select-opt:hover { background: var(--p-menu-hover); }
    .p-select-opt.selected { background: var(--p-pill-bg); border-color: var(--p-pill-border); }
    .p-select-opt-main { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
    .p-select-opt-label { font-size: calc(13px * var(--prism-scale, 1)); font-weight: 500; color: var(--p-text); }
    .p-select-opt-sub { font-size: calc(11px * var(--prism-scale, 1)); color: var(--p-muted); line-height: 1.35; }
    .p-select-check { color: var(--p-accent); font-size: calc(12px * var(--prism-scale, 1)); flex-shrink: 0; }

    /* ================== PC 右下角缩放手柄 ================== */
    .resize-handle {
      position: absolute;
      right: 2px;
      bottom: 2px;
      width: 28px;
      height: 28px;
      z-index: 20;
      border: 0;
      background: transparent;
      cursor: nwse-resize;
      touch-action: none;
      display: flex;
      align-items: flex-end;
      justify-content: flex-end;
      padding: 6px;
      color: var(--p-muted);
      opacity: 0.78;
      transition: opacity 0.18s ease, color 0.18s ease;
    }
    .resize-handle:hover { opacity: 1; color: var(--p-accent); }
    #panel[data-layout="portrait"] .resize-handle,
    :host([data-mobile="true"]) .resize-handle { display: none !important; }

    /* ================== 初次使用 · 首发系统欢迎引导（图标 + 新手推荐 + 三步说明） ================== */
    .onboarding-overlay {
      position: absolute;
      inset: 0;
      z-index: 30;
      display: flex;
      flex-direction: column;
      background: var(--p-bg);
      color: var(--p-text);
      overflow: hidden;
    }
    .onboarding-inner {
      position: relative;
      z-index: 2;
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
      gap: 14px;
      padding: 20px 24px 18px;
      overflow-y: auto;
      scrollbar-width: thin;
      scrollbar-color: var(--p-line) transparent;
    }
    #panel[data-layout="portrait"] .onboarding-inner { padding: 14px 14px 16px; gap: 11px; }
    .onboarding-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
    }
    .onboarding-title {
      margin: 0;
      font-family: var(--p-font-serif);
      font-size: calc(19px * var(--prism-scale, 1));
      font-weight: 600;
      color: var(--p-text);
    }
    .onboarding-sub {
      margin: 4px 0 0;
      font-size: calc(12.5px * var(--prism-scale, 1));
      color: var(--p-muted);
      line-height: 1.5;
    }
    .onboarding-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 10px;
      align-content: start;
    }
    #panel[data-layout="portrait"] .onboarding-grid {
      grid-template-columns: minmax(0, 1fr);
      gap: 8px;
    }
    .onboarding-card {
      padding: 13px 14px;
      border-radius: var(--p-card-radius);
      border: 1px solid var(--p-card-border);
      background: var(--p-card-bg);
      box-shadow: var(--p-elev);
      text-align: left;
      display: flex;
      flex-direction: column;
      gap: 6px;
      transition: transform 0.16s ease, background 0.16s ease;
    }
    .onboarding-card:hover {
      transform: translateY(-2px);
      background: var(--p-card-hover);
    }
    .onboarding-card-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
    }
    .onboarding-name-wrap {
      display: flex;
      align-items: center;
      gap: 7px;
      font-family: var(--p-font-serif);
      font-size: calc(14.5px * var(--prism-scale, 1));
      font-weight: 600;
      color: var(--p-text);
    }
    .onboarding-rec-badge {
      padding: 1px 7px;
      border-radius: 999px;
      background: var(--p-primary-bg, var(--p-switch-on));
      color: #fff;
      font-family: var(--p-font-ui);
      font-size: calc(10.5px * var(--prism-scale, 1));
      font-weight: 600;
      flex-shrink: 0;
    }
    .onboarding-card p {
      margin: 0;
      font-size: calc(12px * var(--prism-scale, 1));
      color: var(--p-muted);
      line-height: 1.48;
    }
    .onboarding-steps {
      margin-top: auto;
      padding: 12px 15px;
      border-radius: var(--p-card-radius);
      border: 1px solid var(--p-card-border);
      background: var(--p-card-bg);
      box-shadow: var(--p-elev);
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 10px;
      font-size: calc(12px * var(--prism-scale, 1));
    }
    #panel[data-layout="portrait"] .onboarding-steps {
      grid-template-columns: minmax(0, 1fr);
      gap: 6px;
    }
    .onboarding-step {
      display: flex;
      align-items: center;
      gap: 8px;
      color: var(--p-text);
    }
    .onboarding-step small { color: var(--p-muted); display: block; font-size: calc(11px * var(--prism-scale, 1)); }

    .link-btn {
      border: 0;
      background: transparent;
      color: var(--p-accent);
      font-size: calc(12.5px * var(--prism-scale, 1));
      padding: 2px 0;
      text-decoration: underline;
      text-underline-offset: 3px;
    }
  `;
}
