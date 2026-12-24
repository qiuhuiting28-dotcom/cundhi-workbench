/* 念念 · 农历与佛教节日（纯本地计算，不联网）
   农历数据范围：2000–2060（以 2000 年春节为基准），由天文历表核对生成。
   对外暴露 window.LUNAR_BUDDHIST（浏览器）与 module.exports（Node 测试）。 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LUNAR_BUDDHIST = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var START_YEAR = 2000;
  var END_YEAR = 2060;
  // 每年一个整数：低 4 位为闰月（0 = 无闰月），0x10000 位为闰月是否 30 天，
  // 其余 0x8000..0x0010 依次为正月..十二月的天数（1 = 30 天，0 = 29 天）。
  var LUNAR_INFO = [
  0xc960,0xd954,0xd4a0,0xda50,0x7552,0x56a0,0xabb7,0x25d0,0x92d0,0xcab5,0xa950,0xb4a0,0xbaa4,
  0xad50,0x55d9,0x4ba0,0xa5b0,0x15176,0x52b0,0xa930,0x7954,0x6aa0,0xad50,0x5b52,0x4b60,0xa6e6,
  0xa4e0,0xd260,0xea65,0xd530,0x5aa0,0x76a3,0x96d0,0x4afb,0x4ad0,0xa4d0,0x1d0b6,0xd250,0xd520,
  0xdd45,0xb5a0,0x56d0,0x55b2,0x49b0,0xa577,0xa4b0,0xaa50,0x1b255,0x6d20,0xada0,0x14b63,0x9370,
  0x49f8,0x4970,0x64b0,0x168a6,0xea50,0x6aa0,0x1a6c4,0xaae0,0x92e0
];
  var BASE_UTC = Date.UTC(2000, 1, 5); // 2000 年春节（正月初一）
  var DAY_MS = 86400000;

  function info(y) {
    if (y < START_YEAR || y > END_YEAR) return 0;
    return LUNAR_INFO[y - START_YEAR];
  }
  function leapMonth(y) { return info(y) & 0xf; }
  function leapDays(y) {
    if (!leapMonth(y)) return 0;
    return (info(y) & 0x10000) ? 30 : 29;
  }
  function monthDays(y, m) {
    if (!info(y)) return 0;
    return (info(y) & (0x10000 >> m)) ? 30 : 29;
  }
  function yearDays(y) {
    var sum = 0, m;
    for (m = 1; m <= 12; m++) sum += monthDays(y, m);
    return sum + leapDays(y);
  }
  function dayDiff(y, m, d) {
    return Math.round((Date.UTC(y, m - 1, d) - BASE_UTC) / DAY_MS);
  }

  var STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  var BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var ZODIAC = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];
  var STEMS_EN = ['Jia', 'Yi', 'Bing', 'Ding', 'Wu', 'Ji', 'Geng', 'Xin', 'Ren', 'Gui'];
  var BRANCHES_EN = ['zi', 'chou', 'yin', 'mao', 'chen', 'si', 'wu', 'wei', 'shen', 'you', 'xu', 'hai'];
  var ZODIAC_EN = ['Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'];

  function yearNames(y) {
    var si = ((y - 4) % 10 + 10) % 10;
    var bi = ((y - 4) % 12 + 12) % 12;
    return {
      ganzhi: STEMS[si] + BRANCHES[bi],
      ganzhiEn: STEMS_EN[si] + '-' + BRANCHES_EN[bi],
      zodiac: ZODIAC[bi],
      zodiacEn: ZODIAC_EN[bi]
    };
  }

  function solarToLunar(y, m, d) {
    if (!(y >= START_YEAR && y <= END_YEAR + 1) || m < 1 || m > 12 || d < 1 || d > 31) return null;
    var offset = dayDiff(y, m, d);
    if (offset < 0) return null;
    var ly = START_YEAR, yd, mm, days, isLeap = false;
    while (ly <= END_YEAR) {
      yd = yearDays(ly);
      if (offset < yd) break;
      offset -= yd;
      ly++;
    }
    if (ly > END_YEAR) return null;
    for (mm = 1; mm <= 12; mm++) {
      days = monthDays(ly, mm);
      if (offset < days) break;
      offset -= days;
      if (leapMonth(ly) === mm) {
        days = leapDays(ly);
        if (offset < days) { isLeap = true; break; }
        offset -= days;
      }
    }
    var ld = offset + 1;
    var names = yearNames(ly);
    return {
      lunarYear: ly,
      month: mm,
      day: ld,
      isLeap: isLeap,
      monthDays: isLeap ? leapDays(ly) : monthDays(ly, mm),
      monthIsLeap: leapMonth(ly) === mm && isLeap,
      leapMonth: leapMonth(ly),
      ganzhi: names.ganzhi,
      ganzhiEn: names.ganzhiEn,
      zodiac: names.zodiac,
      zodiacEn: names.zodiacEn
    };
  }

  function lunarToSolar(ly, lm, ld, isLeap) {
    if (ly < START_YEAR || ly > END_YEAR || lm < 1 || lm > 12) return null;
    var max = isLeap ? leapDays(ly) : monthDays(ly, lm);
    if (!max || ld < 1 || ld > max) return null;
    if (isLeap && leapMonth(ly) !== lm) return null;
    var offset = 0, y, m;
    for (y = START_YEAR; y < ly; y++) offset += yearDays(y);
    for (m = 1; m < lm; m++) {
      offset += monthDays(ly, m);
      if (leapMonth(ly) === m) offset += leapDays(ly);
    }
    if (isLeap) offset += monthDays(ly, lm);
    offset += ld - 1;
    var dt = new Date(BASE_UTC + offset * DAY_MS);
    return { year: dt.getUTCFullYear(), month: dt.getUTCMonth() + 1, day: dt.getUTCDate() };
  }

  var FASTS = {
    liuzhai: {
      key: 'liuzhai',
      label: { zh: '六斋日', tw: '六齋日', en: 'Six Fast Days' },
      short: { zh: '六斋', tw: '六齋', en: 'Six' },
      desc: {
        zh: '每月初八、十四、十五、二十三、二十九、三十（小月廿八、廿九）。传统上受持八关斋戒的日子。',
        tw: '每月初八、十四、十五、二十三、二十九、三十（小月廿八、廿九）。傳統上受持八關齋戒的日子。',
        en: 'Days 8, 14, 15, 23, 29 and 30 of each lunar month (in a 29-day month: 28 and 29). Traditionally observed as days for the eight precepts.'
      }
    },
    shizhai: {
      key: 'shizhai',
      label: { zh: '十斋日', tw: '十齋日', en: 'Ten Fast Days' },
      short: { zh: '十斋', tw: '十齋', en: 'Ten' },
      desc: {
        zh: '《地藏菩萨本愿经》所列：初一、初八、十四、十五、十八、二十三、二十四、二十八、二十九、三十（小月廿七至廿九）。',
        tw: '《地藏菩薩本願經》所列：初一、初八、十四、十五、十八、二十三、二十四、二十八、二十九、三十（小月廿七至廿九）。',
        en: 'From the Ksitigarbha Sutra: days 1, 8, 14, 15, 18, 23, 24, 28, 29 and 30 (in a 29-day month: 27–29).'
      }
    },
    shuowang: {
      key: 'shuowang',
      label: { zh: '朔望斋', tw: '朔望齋', en: 'New & Full Moon Fast' },
      short: { zh: '朔望', tw: '朔望', en: 'Moon' },
      desc: {
        zh: '农历初一（朔）与十五（望），寺院上供、信众吃素诵经的常用斋日。',
        tw: '農曆初一（朔）與十五（望），寺院上供、信眾吃素誦經的常用齋日。',
        en: 'The first and fifteenth days of each lunar month (new and full moon), commonly kept as vegetarian and sutra-recitation days.'
      }
    },
    changzhai: {
      key: 'changzhai',
      label: { zh: '三长斋月', tw: '三長齋月', en: 'Three Long Fast Months' },
      short: { zh: '长斋', tw: '長齋', en: 'Long' },
      desc: {
        zh: '农历正月、五月、九月为三长斋月，全月宜持斋行善。',
        tw: '農曆正月、五月、九月為三長齋月，全月宜持齋行善。',
        en: 'The first, fifth and ninth lunar months are the three long fast months; a whole month suited to keeping precepts and doing good.'
      }
    }
  };

  var OBSERVANCES = [
    { month: 1, day: 1, key: 'maitreya',
      full: { zh: '弥勒菩萨圣诞', tw: '彌勒菩薩聖誕', en: 'Maitreya Bodhisattva’s Birthday' },
      short: { zh: '弥勒圣诞', tw: '彌勒聖誕', en: 'Maitreya’s Birthday' },
      note: { zh: '农历正月初一，弥勒菩萨诞辰，也是春节。', tw: '農曆正月初一，彌勒菩薩誕辰，也是春節。', en: 'Lunar New Year and the birthday of Maitreya Bodhisattva.' } },
    { month: 2, day: 8, key: 'buddha-renunciation',
      full: { zh: '释迦牟尼佛出家日', tw: '釋迦牟尼佛出家日', en: 'Shakyamuni Buddha’s Renunciation Day' },
      short: { zh: '释迦出家日', tw: '釋迦出家日', en: 'Buddha’s Renunciation' },
      note: { zh: '农历二月初八，太子舍俗出家纪念日。', tw: '農曆二月初八，太子捨俗出家紀念日。', en: 'Day 8 of the second lunar month: Prince Siddhartha left home.' } },
    { month: 2, day: 15, key: 'buddha-parinirvana',
      full: { zh: '释迦牟尼佛涅槃日', tw: '釋迦牟尼佛涅槃日', en: 'Shakyamuni Buddha’s Parinirvana Day' },
      short: { zh: '释迦涅槃日', tw: '釋迦涅槃日', en: 'Buddha’s Parinirvana' },
      note: { zh: '农历二月十五，释迦牟尼佛入般涅槃纪念日。', tw: '農曆二月十五，釋迦牟尼佛入般涅槃紀念日。', en: 'Day 15 of the second lunar month: the Buddha entered parinirvana.' } },
    { month: 2, day: 19, key: 'guanyin-birth',
      full: { zh: '观世音菩萨圣诞', tw: '觀世音菩薩聖誕', en: 'Guanyin Bodhisattva’s Birthday' },
      short: { zh: '观音圣诞', tw: '觀音聖誕', en: 'Guanyin’s Birthday' },
      note: { zh: '农历二月十九，观世音菩萨诞辰。', tw: '農曆二月十九，觀世音菩薩誕辰。', en: 'Day 19 of the second lunar month: the birthday of Guanyin Bodhisattva.' } },
    { month: 2, day: 21, key: 'samantabhadra',
      full: { zh: '普贤菩萨圣诞', tw: '普賢菩薩聖誕', en: 'Samantabhadra Bodhisattva’s Birthday' },
      short: { zh: '普贤圣诞', tw: '普賢聖誕', en: 'Samantabhadra’s Birthday' },
      note: { zh: '农历二月廿一，普贤菩萨诞辰。', tw: '農曆二月廿一，普賢菩薩誕辰。', en: 'Day 21 of the second lunar month: the birthday of Samantabhadra Bodhisattva.' } },
    { month: 3, day: 16, key: 'cundi',
      full: { zh: '准提菩萨圣诞', tw: '準提菩薩聖誕', en: 'Cundi Bodhisattva’s Birthday' },
      short: { zh: '准提圣诞', tw: '準提聖誕', en: 'Cundi’s Birthday' },
      note: { zh: '农历三月十六，准提菩萨诞辰。', tw: '農曆三月十六，準提菩薩誕辰。', en: 'Day 16 of the third lunar month: the birthday of Cundi Bodhisattva.' } },
    { month: 4, day: 4, key: 'manjushri',
      full: { zh: '文殊菩萨圣诞', tw: '文殊菩薩聖誕', en: 'Manjushri Bodhisattva’s Birthday' },
      short: { zh: '文殊圣诞', tw: '文殊聖誕', en: 'Manjushri’s Birthday' },
      note: { zh: '农历四月初四，文殊菩萨诞辰。', tw: '農曆四月初四，文殊菩薩誕辰。', en: 'Day 4 of the fourth lunar month: the birthday of Manjushri Bodhisattva.' } },
    { month: 4, day: 8, key: 'buddha-birth',
      full: { zh: '释迦牟尼佛圣诞（浴佛节）', tw: '釋迦牟尼佛聖誕（浴佛節）', en: 'Shakyamuni Buddha’s Birthday (Bathing the Buddha Festival)' },
      short: { zh: '佛诞日', tw: '佛誕日', en: 'Buddha’s Birthday' },
      note: { zh: '农历四月初八，释迦牟尼佛诞辰，又称浴佛节。', tw: '農曆四月初八，釋迦牟尼佛誕辰，又稱浴佛節。', en: 'Day 8 of the fourth lunar month: the Buddha’s birthday, also called the Bathing the Buddha Festival.' } },
    { month: 5, day: 13, key: 'qie-lan',
      full: { zh: '伽蓝菩萨圣诞', tw: '伽藍菩薩聖誕', en: 'Qielan / Sangharama Bodhisattva’s Birthday' },
      short: { zh: '伽蓝圣诞', tw: '伽藍聖誕', en: 'Sangharama’s Birthday' },
      note: { zh: '农历五月十三，伽蓝菩萨（关公）诞辰。', tw: '農曆五月十三，伽藍菩薩（關公）誕辰。', en: 'Day 13 of the fifth lunar month: the birthday of the Sangharama protector (Guan Yu).' } },
    { month: 6, day: 3, key: 'skanda',
      full: { zh: '韦驮菩萨圣诞', tw: '韋馱菩薩聖誕', en: 'Skanda Bodhisattva’s Birthday' },
      short: { zh: '韦驮圣诞', tw: '韋馱聖誕', en: 'Skanda’s Birthday' },
      note: { zh: '农历六月初三，韦驮菩萨诞辰。', tw: '農曆六月初三，韋馱菩薩誕辰。', en: 'Day 3 of the sixth lunar month: the birthday of Skanda Bodhisattva.' } },
    { month: 6, day: 19, key: 'guanyin-enlightenment',
      full: { zh: '观世音菩萨成道日', tw: '觀世音菩薩成道日', en: 'Guanyin Bodhisattva’s Enlightenment Day' },
      short: { zh: '观音成道日', tw: '觀音成道日', en: 'Guanyin’s Enlightenment' },
      note: { zh: '农历六月十九，观世音菩萨成道纪念日。', tw: '農曆六月十九，觀世音菩薩成道紀念日。', en: 'Day 19 of the sixth lunar month: Guanyin’s day of attaining enlightenment.' } },
    { month: 7, day: 13, key: 'mahasthamaprapta',
      full: { zh: '大势至菩萨圣诞', tw: '大勢至菩薩聖誕', en: 'Mahasthamaprapta Bodhisattva’s Birthday' },
      short: { zh: '大势至圣诞', tw: '大勢至聖誕', en: 'Mahasthamaprapta’s Birthday' },
      note: { zh: '农历七月十三，大势至菩萨诞辰。', tw: '農曆七月十三，大勢至菩薩誕辰。', en: 'Day 13 of the seventh lunar month: the birthday of Mahasthamaprapta Bodhisattva.' } },
    { month: 7, day: 15, key: 'ullambana',
      full: { zh: '佛欢喜日（盂兰盆节）', tw: '佛歡喜日（盂蘭盆節）', en: 'Buddha’s Joy Day / Ullambana Festival' },
      short: { zh: '盂兰盆节', tw: '盂蘭盆節', en: 'Ullambana' },
      note: { zh: '农历七月十五，佛欢喜日、盂兰盆节，也是僧众结夏安居圆满的自恣日。', tw: '農曆七月十五，佛歡喜日、盂蘭盆節，也是僧眾結夏安居圓滿的自恣日。', en: 'Day 15 of the seventh lunar month: Buddha’s Joy Day and the Ullambana Festival, the end of the rains retreat.' } },
    { month: 7, day: 24, key: 'nagarjuna',
      full: { zh: '龙树菩萨圣诞', tw: '龍樹菩薩聖誕', en: 'Nagarjuna Bodhisattva’s Birthday' },
      short: { zh: '龙树圣诞', tw: '龍樹聖誕', en: 'Nagarjuna’s Birthday' },
      note: { zh: '农历七月廿四，龙树菩萨诞辰。', tw: '農曆七月廿四，龍樹菩薩誕辰。', en: 'Day 24 of the seventh lunar month: the birthday of Nagarjuna Bodhisattva.' } },
    { month: 7, day: 30, fallback29: true, key: 'ksitigarbha',
      full: { zh: '地藏菩萨圣诞', tw: '地藏菩薩聖誕', en: 'Ksitigarbha Bodhisattva’s Birthday' },
      short: { zh: '地藏圣诞', tw: '地藏聖誕', en: 'Ksitigarbha’s Birthday' },
      note: { zh: '农历七月三十（小月廿九），地藏菩萨诞辰。', tw: '農曆七月三十（小月廿九），地藏菩薩誕辰。', en: 'Day 30 of the seventh lunar month (day 29 in a short month): the birthday of Ksitigarbha Bodhisattva.' } },
    { month: 8, day: 15, key: 'candra',
      full: { zh: '月光菩萨圣诞（中秋节）', tw: '月光菩薩聖誕（中秋節）', en: 'Candra Bodhisattva’s Birthday (Mid-Autumn Festival)' },
      short: { zh: '月光圣诞', tw: '月光聖誕', en: 'Candra’s Birthday' },
      note: { zh: '农历八月十五，月光菩萨诞辰，也是中秋节。', tw: '農曆八月十五，月光菩薩誕辰，也是中秋節。', en: 'Day 15 of the eighth lunar month: the birthday of Candra Bodhisattva and the Mid-Autumn Festival.' } },
    { month: 9, day: 19, key: 'guanyin-renunciation',
      full: { zh: '观世音菩萨出家日', tw: '觀世音菩薩出家日', en: 'Guanyin Bodhisattva’s Renunciation Day' },
      short: { zh: '观音出家日', tw: '觀音出家日', en: 'Guanyin’s Renunciation' },
      note: { zh: '农历九月十九，观世音菩萨出家纪念日。', tw: '農曆九月十九，觀世音菩薩出家紀念日。', en: 'Day 19 of the ninth lunar month: Guanyin’s day of renunciation.' } },
    { month: 9, day: 30, fallback29: true, key: 'bhaisajyaguru',
      full: { zh: '药师琉璃光如来圣诞', tw: '藥師琉璃光如來聖誕', en: 'Medicine Buddha Bhaisajyaguru’s Birthday' },
      short: { zh: '药师佛圣诞', tw: '藥師佛聖誕', en: 'Medicine Buddha’s Birthday' },
      note: { zh: '农历九月三十（小月廿九），药师佛诞辰。', tw: '農曆九月三十（小月廿九），藥師佛誕辰。', en: 'Day 30 of the ninth lunar month (day 29 in a short month): the birthday of Medicine Buddha.' } },
    { month: 10, day: 5, key: 'bodhidharma',
      full: { zh: '达摩祖师圣诞', tw: '達摩祖師聖誕', en: 'Bodhidharma’s Birthday' },
      short: { zh: '达摩圣诞', tw: '達摩聖誕', en: 'Bodhidharma’s Birthday' },
      note: { zh: '农历十月初五，菩提达摩祖师诞辰。', tw: '農曆十月初五，菩提達摩祖師誕辰。', en: 'Day 5 of the tenth lunar month: the birthday of Bodhidharma.' } },
    { month: 11, day: 17, key: 'amitabha',
      full: { zh: '阿弥陀佛圣诞', tw: '阿彌陀佛聖誕', en: 'Amitabha Buddha’s Birthday' },
      short: { zh: '弥陀圣诞', tw: '彌陀聖誕', en: 'Amitabha’s Birthday' },
      note: { zh: '农历十一月十七，阿弥陀佛诞辰。', tw: '農曆十一月十七，阿彌陀佛誕辰。', en: 'Day 17 of the eleventh lunar month: the birthday of Amitabha Buddha.' } },
    { month: 11, day: 19, key: 'surya',
      full: { zh: '日光菩萨圣诞', tw: '日光菩薩聖誕', en: 'Surya Bodhisattva’s Birthday' },
      short: { zh: '日光圣诞', tw: '日光聖誕', en: 'Surya’s Birthday' },
      note: { zh: '农历十一月十九，日光菩萨诞辰。', tw: '農曆十一月十九，日光菩薩誕辰。', en: 'Day 19 of the eleventh lunar month: the birthday of Surya Bodhisattva.' } },
    { month: 12, day: 8, key: 'buddha-enlightenment',
      full: { zh: '释迦牟尼佛成道日（腊八节）', tw: '釋迦牟尼佛成道日（臘八節）', en: 'Shakyamuni Buddha’s Enlightenment Day (Laba Festival)' },
      short: { zh: '释迦成道日', tw: '釋迦成道日', en: 'Buddha’s Enlightenment' },
      note: { zh: '农历十二月初八，释迦牟尼佛成道日，也是腊八节。', tw: '農曆十二月初八，釋迦牟尼佛成道日，也是臘八節。', en: 'Day 8 of the twelfth lunar month: the Buddha’s enlightenment and the Laba Festival.' } }
  ];

  var LIUZHAI_BIG = [8, 14, 15, 23, 29, 30];
  var LIUZHAI_SMALL = [8, 14, 15, 23, 28, 29];
  var SHIZHAI_BIG = [1, 8, 14, 15, 18, 23, 24, 28, 29, 30];
  var SHIZHAI_SMALL = [1, 8, 14, 15, 18, 23, 24, 27, 28, 29];
  var CHANGZHAI_MONTHS = [1, 5, 9];

  function fastsOn(l) {
    if (!l) return [];
    var out = [];
    var big = l.monthDays === 30;
    if ((big ? LIUZHAI_BIG : LIUZHAI_SMALL).indexOf(l.day) >= 0) out.push(FASTS.liuzhai);
    if ((big ? SHIZHAI_BIG : SHIZHAI_SMALL).indexOf(l.day) >= 0) out.push(FASTS.shizhai);
    if (l.day === 1 || l.day === 15) out.push(FASTS.shuowang);
    if (!l.isLeap && CHANGZHAI_MONTHS.indexOf(l.month) >= 0) out.push(FASTS.changzhai);
    return out;
  }

  function festivalsOn(l) {
    if (!l || l.isLeap) return [];
    var out = [];
    OBSERVANCES.forEach(function (o) {
      if (o.month !== l.month) return;
      var d = o.day;
      if (d === 30 && l.monthDays === 29 && o.fallback29) d = 29;
      if (d === l.day && l.day <= l.monthDays) out.push(o);
    });
    return out;
  }

  function observancesFor(l) {
    var out = [];
    festivalsOn(l).forEach(function (o) { out.push({ type: 'festival', key: o.key, obs: o }); });
    fastsOn(l).forEach(function (f) { out.push({ type: 'fast', key: f.key, fast: f }); });
    return out;
  }

  function primaryFor(l) {
    var list = observancesFor(l);
    for (var i = 0; i < list.length; i++) {
      // 三长斋月是整月背景，不在日期旁当主标签；详情页仍会列出
      if (list[i].key !== 'changzhai') return list[i];
    }
    return null;
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function iso(y, m, d) { return y + '-' + pad2(m) + '-' + pad2(d); }

  function upcoming(fromDate, days) {
    days = days || 60;
    var base = fromDate instanceof Date ? fromDate : new Date(fromDate);
    var out = [];
    for (var i = 1; i <= days; i++) {
      var dt = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
      var l = solarToLunar(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
      if (!l) continue;
      festivalsOn(l).forEach(function (o) {
        out.push({ date: iso(dt.getFullYear(), dt.getMonth() + 1, dt.getDate()), lunar: l, obs: o, daysAhead: i });
      });
    }
    return out;
  }

  function fastDaysInMonth(l) {
    if (!l) return [];
    var out = [];
    for (var d = 1; d <= l.monthDays; d++) {
      var fl = { month: l.month, day: d, monthDays: l.monthDays, isLeap: l.isLeap };
      var tags = fastsOn(fl).filter(function (t) { return t.key !== 'changzhai'; });
      if (!tags.length) continue;
      var sol = lunarToSolar(l.lunarYear, l.month, d, l.isLeap);
      out.push({ day: d, solar: sol, tags: tags });
    }
    return out;
  }

  return {
    START_YEAR: START_YEAR,
    END_YEAR: END_YEAR,
    FASTS: FASTS,
    OBSERVANCES: OBSERVANCES,
    solarToLunar: solarToLunar,
    lunarToSolar: lunarToSolar,
    observancesFor: observancesFor,
    primaryFor: primaryFor,
    fastsOn: fastsOn,
    festivalsOn: festivalsOn,
    upcoming: upcoming,
    fastDaysInMonth: fastDaysInMonth,
    yearNames: yearNames
  };
});
