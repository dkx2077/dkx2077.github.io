// Interface strings. One-off CV translations sit next to their English text in index.html.
export const STR = {
  en: {
    title: 'Kaixin Deng',
    description: 'Kaixin Deng’s research on language model evaluation, multimodal understanding, and computer vision.',
    skip: 'Skip to About',
    sceneLabel: 'Pelicans on a seaside road. Drag or use the arrow keys to explore.',
    lede: 'LLM evaluation & computer vision',
    navLabel: 'Sections',
    navAbout: 'About', navPubs: 'Publications', navAwards: 'Awards', navContact: 'Contact',
    hint: 'Drag to explore · Tap a rider',
    run: 'Add a pelican', runShort: 'Pelican',
    runHelp: 'Generate an SVG of a pelican riding a bicycle',
    toolsLabel: 'Scene controls',
    tBell: 'Ring every bell', tEval: 'Evaluate', tEvalTitle: 'Is it a pelican riding a bicycle?',
    tCond: 'Time, wind and season', tSound: 'Sound', tPause: 'Pause the scene', tPlay: 'Play the scene',
    season: 'Season', auto: 'Automatic', spring: 'Spring', summer: 'Summer', autumn: 'Autumn', winter: 'Winter',
    cTime: 'Time of day', cNow: 'Local time', cWind: 'Wind',
    windCalm: 'Calm', windBreeze: 'Breeze', windStrong: 'Strong', windGale: 'Gale',
    windTo: (w, right) => w + (right ? ' to the right' : ' to the left'),
    close: 'Close', copySvg: 'Copy SVG', copied: 'SVG copied', copyFail: 'Couldn’t copy',
    no: (n) => '#' + String(n).padStart(2, '0'),
    rowPelican: 'Pelican', rowBicycle: 'Bicycle', rowRiding: 'Pelican riding the bicycle',
    pelican: 'pelican', bicycle: 'bicycle', rides: 'rides', pass: 'PASS', fail: 'FAIL', na: 'N/A',
    generated: (n) => 'Rider ' + n + ' added',
    evalOn: (p, f, u) => p + ' pass · ' + f + ' fail · ' + u + ' unrated', evalOff: 'Evaluation off',
    fed: { 1: 'One fish caught', 5: 'Five fish caught', 10: 'Ten fish caught', 25: '25 fish caught' },
    bells: (n) => n === 1 ? 'One bell' : n + ' bells',
    soundOn: 'Sound on', soundOff: 'Sound off', soundUnavailable: 'Sound unavailable',
    crossWait: 'Riders stopping', crossGo: 'Pelicans crossing', crossBusy: 'Crossing in use',
    moonLabel: 'Open Starry Night', moonBack: 'Exit Starry Night',
    artFail: 'Couldn’t load scene',
    starryOn: 'Tap the sky to add a star', starryExit: 'Back to the road', starryFail: 'Couldn’t load Starry Night',
    hAbout: 'About', hEdu: 'Education', hIntern: 'Internships', hPubs: 'Publications', hAwards: 'Awards', hContact: 'Contact',
    aboutLead: 'I’m Kaixin Deng. I work on language model evaluation, multimodal understanding, and computer vision.',
    paper: 'Paper', project: 'Project', code: 'Code', reports: 'Challenge reports', patent: 'Patent', patentLink: 'Google Patents',
    copyEmail: 'Copy email', emailCopied: 'Email copied',
    hAppendix: 'Pelicans', tableCaption: 'Rider checks',
    thNo: 'No.', thSub: 'Rider', thPel: 'Pelican', thBike: 'Bicycle', thRide: 'Riding', thRuling: 'Result', thShow: 'Show', show: 'Show',
    source: 'Source', backTop: 'Back to top ↑',
    langButton: '中文', langAria: '切换到中文',
  },
  zh: {
    title: '邓楷馨 · Kaixin Deng',
    description: '邓楷馨的研究方向包括大语言模型评测、多模态理解和计算机视觉。',
    skip: '跳到个人简介',
    sceneLabel: '海滨骑行的鹈鹕。拖动或按左右方向键浏览。',
    lede: '邓楷馨 · 大模型评测与计算机视觉',
    navLabel: '栏目',
    navAbout: '关于', navPubs: '论文', navAwards: '奖项', navContact: '联系',
    hint: '拖动画面 · 轻点骑手',
    run: '添加鹈鹕', runShort: '鹈鹕',
    runHelp: '生成一只骑自行车的 SVG 鹈鹕',
    toolsLabel: '场景控制',
    tBell: '一起响铃', tEval: '评测', tEvalTitle: '查看骑手评测',
    tCond: '时间、风和季节', tSound: '声音', tPause: '暂停场景', tPlay: '继续播放',
    season: '季节', auto: '自动', spring: '春天', summer: '夏天', autumn: '秋天', winter: '冬天',
    cTime: '时间', cNow: '本地时间', cWind: '风',
    windCalm: '无风', windBreeze: '微风', windStrong: '大风', windGale: '狂风',
    windTo: (w, right) => w + (right ? '向右' : '向左'),
    close: '关闭', copySvg: '复制 SVG', copied: '已复制 SVG', copyFail: '复制失败',
    no: (n) => '#' + String(n).padStart(2, '0'),
    rowPelican: '鹈鹕', rowBicycle: '自行车', rowRiding: '鹈鹕在骑自行车',
    pelican: '鹈鹕', bicycle: '自行车', rides: '骑', pass: '通过', fail: '未通过', na: '不参评',
    generated: (n) => '骑手 ' + n + ' 已上路',
    evalOn: (p, f, u) => p + ' 个通过 · ' + f + ' 个未通过 · ' + u + ' 个未评分', evalOff: '已关闭评测',
    fed: { 1: '接到一条鱼', 5: '接到五条鱼', 10: '接到十条鱼', 25: '接到 25 条鱼' },
    bells: (n) => n ? n + ' 个车铃响了' : '附近没有车铃',
    soundOn: '已开启声音', soundOff: '已关闭声音', soundUnavailable: '无法播放声音',
    crossWait: '骑手正在停车', crossGo: '鹈鹕正在过街', crossBusy: '请稍候',
    moonLabel: '打开星月夜', moonBack: '退出星月夜',
    artFail: '场景加载失败',
    starryOn: '点天空添星', starryExit: '回到公路', starryFail: '星月夜加载失败',
    hAbout: '关于', hEdu: '教育经历', hIntern: '实习经历', hPubs: '论文', hAwards: '奖项', hContact: '联系',
    aboutLead: '我是邓楷馨，研究方向是大语言模型评测、多模态理解和计算机视觉。',
    paper: '论文', project: '项目', code: '代码', reports: '挑战赛报告', patent: '专利', patentLink: '谷歌专利',
    copyEmail: '复制邮箱', emailCopied: '邮箱已复制',
    hAppendix: '鹈鹕', tableCaption: '骑手评测',
    thNo: '编号', thSub: '骑手', thPel: '鹈鹕', thBike: '自行车', thRide: '骑行', thRuling: '结果', thShow: '查看', show: '查看',
    source: '源码', backTop: '回到顶部 ↑',
    langButton: 'EN', langAria: 'EN — Switch to English',
  },
};

export function detectLang() {
  try {
    const saved = localStorage.getItem('lang');
    if (saved === 'en' || saved === 'zh') return saved;
  } catch {}
  return (navigator.language || 'en').toLowerCase().startsWith('zh') ? 'zh' : 'en';
}

const original = new WeakMap();
export function applyLang(lang) {
  const s = STR[lang];
  document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : 'en';
  for (const n of document.querySelectorAll('[data-zh]')) {
    if (!original.has(n)) original.set(n, n.textContent);
    n.textContent = lang === 'zh' ? n.dataset.zh : original.get(n);
  }
  for (const n of document.querySelectorAll('[data-i18n]')) n.textContent = s[n.dataset.i18n];
  for (const n of document.querySelectorAll('[data-i18n-aria]')) n.setAttribute('aria-label', s[n.dataset.i18nAria]);
  for (const n of document.querySelectorAll('[data-i18n-title]')) n.title = s[n.dataset.i18nTitle];
  document.title = s.title;
  document.querySelector('meta[name="description"]').content = s.description;
  return s;
}
