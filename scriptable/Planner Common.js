// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: pink; icon-glyph: book;

// Planner Common: shared code for the Planner widgets.
// Keep this script named exactly "Planner Common". The widget scripts load it with importModule().

// Your GitHub Pages address, e.g. "https://yourname.github.io/planner/".
// Tapping a widget opens this page. Leave it empty to open Scriptable instead.
const APP_URL = '';

// The file the planner saves with "save for widgets" (Settings page).
// Put the same name here as the "file name" in the planner's Settings, then save the file in iCloud Drive > Scriptable.
// Copies that iOS renames (for example "planner-widget 2.json") count too; the newest one wins.
const DATA_FILE = 'planner-widget.json';

// If DATA_FILE is not found: planner-widget / planner-backup files are tried next,
// then any other .json file with planner data.
const FILE_PATTERN = /^planner-(widget|backup).*\.json$/i;
const looksLikePlanner = (d) => Boolean(d && typeof d === 'object' && (d.kind === 'planner-widget' || d.settings || d.tasks || d.events));

// ---------- look ----------

const C = {
  bg: new Color('#fbf8ee'),
  ink: new Color('#4f4036'),
  soft: new Color('#6b5a4d'),
  muted: new Color('#a09588'),
  line: new Color('#ece5d3'),
  pink: new Color('#e1a0a8'),
  pinkSoft: new Color('#f3dcdc'),
  olive: new Color('#a3a276'),
  oliveSoft: new Color('#dcdcc4'),
  brown: new Color('#7a685a'),
  warn: new Color('#b7791f'),
  over: new Color('#b42318'),
  white: new Color('#ffffff')
};

// Spending colors, the same as the planner's "where it went" chart.
const SPEND_COLORS = [['Bills', '#d0607a'], ['Groceries', '#6f7f2a'], ['Shopping', '#c8902a'], ['Credit card', '#8e4f8a'], ['Food', '#00978a'], ['Rent', '#a0522d']];
const SPEND_OTHER = '#aaa29c';

const F = {
  label: (size = 9) => Font.regularMonospacedSystemFont(size),
  thin: (size) => Font.lightSystemFont(size),
  ultra: (size) => Font.ultraLightSystemFont(size),
  body: (size = 12) => Font.systemFont(size),
  bold: (size = 12) => Font.semiboldSystemFont(size),
  italic: (size = 12) => Font.italicSystemFont(size)
};

// ---------- dates & numbers ----------

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const PRI_LABEL = { '': '', low: '!', med: '!!', high: '!!!' };
const PRI_RANK = { high: 0, med: 1, low: 2, '': 3 };
const MEALS = [['breakfast', 'breakfast'], ['lunch', 'lunch'], ['dinner', 'dinner'], ['snack', 'snacks']];

const pad = (n) => String(n).padStart(2, '0');
const ds = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => ds(new Date());
const parseDs = (s) => {
  const [y, m, d] = String(s).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};
const addDays = (s, n) => {
  const d = parseDs(s);
  d.setDate(d.getDate() + n);
  return ds(d);
};
const monthKey = (s) => String(s).slice(0, 7);
const weekStart = (s) => addDays(s, -((parseDs(s).getDay() + 6) % 7));
const shortDate = (s) => {
  const d = parseDs(s);
  return `${MON[d.getMonth()]} ${d.getDate()}`;
};
const nowHm = () => {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const sum = (arr, f) => arr.reduce((acc, x) => acc + num(f(x)), 0);
const fmt = (n, dec = 2) => num(n).toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec });
const signed = (v, dec = 1) => `${v > 0 ? '+' : v < 0 ? '−' : '±'}${fmt(Math.abs(v), dec)}`;

// ---------- data ----------

function normalize(raw, fileDate) {
  const d = raw && typeof raw === 'object' ? raw : {};
  const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
  const arr = (x) => (Array.isArray(x) ? x : []);
  const s = obj(d.settings);
  const water = num(s.waterGoal);
  const mine = String(s.myAffirmations || '').split('\n').map((x) => x.trim()).filter(Boolean);
  const affirmations = arr(d.affirmations).length ? d.affirmations : mine.concat(s.quote ? [s.quote] : [], ['Small steps every day add up to big changes.']);
  return {
    savedAt: d.savedAt ? new Date(d.savedAt) : (fileDate || null),
    settings: {
      name: s.name || '',
      currency: s.currency || 'R$',
      monthlyBudget: num(s.monthlyBudget),
      waterGoal: water > 0 && water <= 6 ? water : 2,
      weightGoal: num(s.weightGoal),
      glassMl: num(s.glassMl) || 200
    },
    affirmations,
    tasks: arr(d.tasks),
    top3: obj(d.top3),
    events: arr(d.events),
    transactions: arr(d.transactions),
    health: obj(d.health),
    habits: arr(d.habits).map((h) => ({
      name: h.name || '',
      color: h.color || 'green',
      freq: h.freq === 'week' || h.freq === 'month' ? h.freq : 'day',
      target: Math.max(1, Math.round(num(h.target)) || 1),
      log: obj(h.log)
    })),
    meals: obj(d.meals),
    groceries: arr(d.groceries),
    savings: arr(d.savings).map((g) => ({
      name: g.name || '',
      target: num(g.target),
      saved: g.saved != null ? num(g.saved) : sum(arr(g.deposits), (x) => x.amount)
    }))
  };
}

// Finds the newest planner file in iCloud Drive > Scriptable (or a bookmark named "Planner").
async function loadData() {
  let cloud = null;
  try {
    cloud = FileManager.iCloud();
  } catch (e) {
    cloud = null;
  }
  const local = FileManager.local();
  const dirs = [];
  if (local.bookmarkExists('Planner')) dirs.push(local.bookmarkedPath('Planner'));
  if (cloud) dirs.push(cloud.documentsDirectory());
  dirs.push(local.documentsDirectory());
  const fm = cloud || local;
  const stem = String(DATA_FILE).trim().replace(/\.json$/i, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const chosenFile = new RegExp(`^${stem}( \\d+)?\\.json$`, 'i');
  for (const dir of dirs) {
    let names = [];
    try {
      names = fm.listContents(dir);
    } catch (e) {
      continue;
    }
    const files = names
      .map((n) => n.replace(/^\.(.*)\.icloud$/, '$1'))
      .filter((n) => /\.json$/i.test(n))
      .map((n) => ({ path: fm.joinPath(dir, n), rank: chosenFile.test(n) ? 2 : FILE_PATTERN.test(n) ? 1 : 0 }));
    const time = (f) => {
      const t = fm.modificationDate(f.path);
      return t ? t.getTime() : 0;
    };
    files.sort((a, b) => (b.rank - a.rank) || (time(b) - time(a)));
    for (const f of files) {
      try {
        if (cloud && fm.isFileStoredIniCloud(f.path)) await fm.downloadFileFromiCloud(f.path);
        const raw = JSON.parse(fm.readString(f.path));
        if (looksLikePlanner(raw)) return normalize(raw, fm.modificationDate(f.path));
      } catch (e) {
        console.error(`Could not read ${f.path}: ${e}`);
      }
    }
  }
  return null;
}

const tasksOn = (data, d) => data.tasks.filter((t) => t.date === d)
  .sort((a, b) => (Number(a.done) - Number(b.done)) || (PRI_RANK[a.priority || ''] - PRI_RANK[b.priority || '']));
const eventsOn = (data, d) => data.events.filter((e) => e.date === d).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
const eventTime = (e) => (e.time ? `${e.time}${e.end ? `–${e.end}` : ''}` : 'all day');

function nextEvent(data) {
  const t = today();
  const hm = nowHm();
  return eventsOn(data, t).find((e) => !e.time || (e.end || e.time) >= hm) || null;
}

function affirmation(data) {
  const list = data.affirmations;
  if (!list.length) return '';
  const dayNo = Math.floor(parseDs(today()).getTime() / 86400000);
  return list[dayNo % list.length];
}

function monthTotals(data, mk) {
  const txs = data.transactions.filter((x) => monthKey(x.date) === mk);
  const income = sum(txs.filter((x) => x.type === 'in'), (x) => x.amount);
  const out = sum(txs.filter((x) => x.type !== 'in'), (x) => x.amount);
  return { txs, income, out, left: income - out };
}

// Parts in the chart's fixed order; categories without their own color go to "Other".
function spendParts(txs) {
  const outs = txs.filter((x) => x.type !== 'in');
  const total = sum(outs, (x) => x.amount);
  const byCat = {};
  outs.forEach((x) => {
    const c = x.category || 'Other';
    byCat[c] = (byCat[c] || 0) + num(x.amount);
  });
  const known = SPEND_COLORS.map(([k]) => k);
  const parts = SPEND_COLORS.map(([name, color]) => ({ name, color, value: byCat[name] || 0 })).filter((p) => p.value > 0);
  const other = sum(Object.entries(byCat).filter(([c]) => !known.includes(c)), (x) => x[1]);
  if (other > 0) parts.push({ name: 'Other', color: SPEND_OTHER, value: other });
  return { total, parts };
}

function budgetState(out, budget) {
  if (!(budget > 0)) return null;
  const p = (out / budget) * 100;
  return { p, st: p > 100 ? 'over' : p >= 85 ? 'near' : 'ok' };
}

const glassesGoal = (data) => Math.round((data.settings.waterGoal * 1000) / data.settings.glassMl);
const liters = (data, glasses) => fmt((num(glasses) * data.settings.glassMl) / 1000, 1);

function periodKey(freq, d) {
  return freq === 'week' ? weekStart(d) : monthKey(d);
}

function weightPoints(data, range) {
  const days = { 30: 30, 90: 90, 365: 365 }[range];
  const t = today();
  const from = days ? addDays(t, -days) : '';
  return Object.keys(data.health)
    .filter((d) => num((data.health[d] || {}).weight) > 0 && d >= from && d <= t)
    .sort()
    .map((d) => ({ d, v: num(data.health[d].weight) }));
}

function mealSlotNow() {
  const h = new Date().getHours();
  if (h < 10) return { day: today(), key: 'breakfast' };
  if (h < 15) return { day: today(), key: 'lunch' };
  if (h < 21) return { day: today(), key: 'dinner' };
  return { day: addDays(today(), 1), key: 'breakfast' };
}

// ---------- the paper ----------
// Every widget is a sheet of the planner's paper (white or cream), with the pink spine,
// ruled lines, a receipt, or a chart drawn into the background, and the halftone cherry
// blossom placed differently on each one.

const SIZES = {
  small: new Size(170, 170),
  medium: new Size(364, 170),
  large: new Size(364, 382),
  extraLarge: new Size(715, 382)
};
const PAPER = { white: '#ffffff', cream: '#fbf8ee' };
const TINT = { green: new Color('#f1f1e6'), pink: new Color('#fbf1ef') };
const sizeOf = (family) => SIZES[family] || SIZES.medium;

// The halftone cherry blossom from the planner cover, 4 characters per dot (x, y, radius, color).
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const FLOWER_HEX = ['#e1a0a8', '#e7c3c3', '#a3a276', '#d2d1b3'];
const FLOWER = 'TAQBaASBbASBRBOBSBRBTBUBUBTAaBVAbBTBcBSBRCPBSCTATCUAUCbAVCcAWCYAXCfAYCeAZCbAaCZAbCTAcCQBdCQBQDOBRDSASDWATDXAUDcAVDeAWDiAXDgAYDgAZDeAaDdAbDZAcDUAdDWBeDSBPESBQEVBREWASEZATEcAUEdAVEkAWEiAXEmAYEiAZEkAaEhAbEZAcEXAdEYAeERBPFVBQFVARFXASFeATFjAUFiAVFjAWFmAXFqAYFoAZFiAaFgAbFcAcFYAdFaAeFRBfFQBOGPBPGRBQGZARGZASGhATGhAUGmAVGnAWGpAXGuAYGsAZGnAaGoAbGgAcGdAdGcAeGXAfGOBOHUBPHTAQHYARHgASHhATHlAUHnAVHqAWHtAXHrAYHuAZHqAaHoAbHoAcHgAdHcAeHaAfHQBOIPBPIZAQIdARIeASIiATIqAUIwAVIrAWIwAXIwAYIuAZIsAaIoAbIjAcIlAdIcAeIaAfISAgISBOJTBPJWAQJaARJjASJjATJpAUJtAVJvAWJuAXJrAYJwAZJrAaJpAbJmAcJjAdJcAeJYAfJUAgJQBFKMBGKPBHKUBIKVBJKUBKKUBLKTBMKPBNKOBOKMBPKRBQKeARKlASKkATKtAUKtAVKuAWKsAXKwAYKqAZKtAaKuAbKsAcKmAdKhAeKdAfKSBgKQBhKTBiKVBjKVBkKSBlKUBmKUBnKRBoKQBELQBFLTBGLVAHLSAILYAJLbAKLaALLZAMLWANLYAOLVAPLTBQLUBRLMBSLpATLpAULuAVLtAWLrAXLuAYLtAZLuAaLwAbLoAcLhAdLPBeLUBfLSAgLTAhLZAiLYAjLXAkLaAlLWAmLXAnLTAoLTBpLUBqLSBCMSBDMRBEMVAFMVAGMWAHMaAIMdAJMeAKMeALMfAMMaANMYAOMZAPMWAQMUARMTBSMSBTMOBUMsAVMvAWMwAXMsAYMqAZMqAaMvAbMNBcMUBdMVAeMWAfMbAgMXAhMZAiMcAjMZAkMeAlMaAmMYAnMWAoMYApMVAqMUBrMRBDNXAENbAFNbAGNaAHNeAINdAJNdAKNhALNjAMNeANNeAONdAPNeAQNaARNZASNXATNSBUNRBVNwAWNqAXNwAYNuAZNqAaNRBbNVBcNZAdNYAeNcAfNgAgNhAhNjAiNhAjNiAkNfAlNiAmNhAnNeAoNcApNXAqNZArNXBDObAEObAFOfAGOeAHOlAIOmAJOkAKOjALOmAMOmANOmAOOjAPOeAQOhAROZASObATOUAUOSBVOSBWOqAXOqAYOtAZOTBaOXAbOZAcOeAdOdAeOjAfOfAgOiAhOlAiOkAjOoAkOmAlOkAmOlAnOhAoOdApObAqObAEPgAFPeAGPlAHPpAIPoAJPqAKPoALPrAMPqANPqAOPkAPPpAQPjARPeCSPmCTPaAUPWAVPUBWPMBXPtAYPQBZPYAaPbAbPWCcPnCdPPDePkAfPpAgPrAhPqAiPpAjPoAkPrAlPsAmPkAnPmAoPeApPcAqPZAEQgAFQhAGQkAHQpAIQoAJQuAKQqALQtAMQrANQrAOQsAPQpAQQmARQmCSQtCTQaAUQXAVQWAWQTBXQQBYQWBZQYAaQdAbQcCcQuCdQYCeQrAfQqAgQsAhQwAiQrAjQwAkQwAlQqAmQoAnQoAoQiApQeAqQfADRcAERiAFRhAGRnAHRsAIRpAJRrAKRuALRwAMRwANRqAORtAPRvAQRqARRoASRhATRcAURZAVRUAWRUBXRQBYRWAZRXAaRbAbRfAcRSDdRsAeRvAfRqAgRqAhRwAiRsAjRvAkRsAlRtAmRsAnRpAoRmApReAqRgACSbADSaAESgAFSmAGSoAHSqAISqAJStAKSpALSwAMSvANSuAOSvAPSuAQSsARSqASSlATSlAUSTDVSSCWSZCXSYCYSXCZSVDaSfAbSmAcSqAdSsAeSvAfSvAgSsAhSuAiSqAjSsAkStAlSpAmSsAnSrAoSnApShAqSiArScAATPBBTWACTZADTdAETgAFToAGTpAHTuAITvAJTwAKTqALTuAMTuANTrAOTsAPTqAQTrARTqASTkATTQDUTaCVTcCWTfCXTiCYTeCZTeCaTWCbTRDcTmAdTtAeTvAfTqAgTwAhTqAiTtAjTqAkTtAlTuAmTqAnTtAoTmApTiAqTfArTaAsTVAtTUBuTPBAUOBBUVBCUWADUYAEUeAFUgAGUlAHUtAIUsAJUwAKUuALUqAMUwANUwAOUqAPUwAQUsARUrASUUDTUWCUUeCVUmCWUoCXUnCYUpCZUjCaUcCbUSCcUqAdUsAeUrAfUqAgUtAhUqAiUsAjUuAkUsAlUrAmUtAnUpAoUnApUiAqUhArUdAsUXAtUQBBVPBCVZADVcAEVeAFVgAGVkAHVqAIVtAJVtAKVuALVvAMVrANVrAOVwAPVwAQVwARVnASVRCTVaCUVjCVVrCWVqCXVtCYVqCZVkCaVhCbVYCcVRDdVQBeVPBfVrAgVsAhVuAiVvAjVqAkVqAlVvAmVsAnVpAoVhApVfAqVaArVaAsVTAtVRBBWUBCWTADWYAEWdAFWiAGWiAHWlAIWmAJWvAKWqALWqAMWtANWtAOWuAPWrAQWtARWlASWUCTWgCUWkCVWrCWWuCXWuCYWrCZWoCaWiCbWcCcWRDdWSAeWVBfWSBgWTBhWwAiWwAjWsAkWvAlWpAmWmAnWkAoWkApWgAqWYArWVAsWRBCXQBDXUAEXYAFXaAGXgAHXkAIXmAJXqAKXqALXpAMXuANXvAOXqAPXnAQXoARXmASXXCTXiCUXpCVXvCWXqCXXtCYXvCZXpCaXgCbXdCcXVDdXWAeXZAfXUAgXWAhXTBiXNBjXpAkXrAlXnAmXmAnXgAoXcApXeAqXYArXTBsXQBCYQBDYUBEYYAFYYAGYeAHYgAIYkAJYmAKYoALYqAMYrANYpAOYoAPYoAQYnARYiASYVCTYbCUYnCVYwCWYsCXYqCYYrCZYpCaYgCbYdCcYODdYcAeYZAfYbAgYaAhYTAiYQBjYPBkYlAlYlAmYdAnYaAoYYApYVAqYSBrYSBDZPBEZQBFZTAGZWAHZYAIZfAJZeAKZhALZkAMZjANZhAOZsCPZoCQZfARZfASZWDTZaCUZfCVZkCWZuCXZuCYZoCZZkCaZeCbZVCcZSDdZjAeZUCfZpCgZaChZZAiZYAjZVBkZQBlZcAmZZAnZYAoZVApZWBqZQBFaSBGaXBHaVAIaZAJaYAKaeALaaAMagANahAOapCPagCQabARacASaWATaVCUabCVajCWajCXamCYagCZagCaaYCbaVDcajAdaoAeaSCfasCgaZChabAiacAjaVAkaSBlaMBmaWAnaVAoaUBpaPBGbRBHbPBIbTAJbVAKbaALbaAMbaANbWAObYAPbaAQbWARbXASbVATbMDUbYCVbaCWbYCXbcCYbYCZbVCabSDbboAcbpAdbpAebqAfblAgbiAhbjAibcAjbdAkbWAlbUBmbSBnbTBIcMBJcOBKcPBLcVBMcWANcSAOcUAPcWAQcUBRcQBScPBTcNBUcmAVcQDWcPDXcWDYcRDZcPDacTBbcvAccvAdcsAecsAfcqAgclAhckAiciAjcgAkcbAlcWAmcRBHdNBIdUAJdYAKdfALdMBMdOBNdQBOdSBPdSBQdQBRdqASdvATdwAUdsAVdmAWdkAXddAYdcAZdaAadSBbduAcdvAddrAedwAfduAgdqAhdlAidiAjdgAkddAldWAmdWBHeSBIeXAJeZAKejALeiAMesANetAOetAPetAQerARewASewATevAUetAVemAWemAXeeAYeeAZeVAaeTBbevAcerAdetAeeqAfeqAgerAheuAieqAjejAkecAleaAmeWAnePBGfQBHfWAIfVAJfbAKfiALfkAMfqANftAOfqAPftAQfrARftASfsATfuAUfqAVfqAWfdCXfuCYfQDZfWAafRBbfuAcfuAdfvAefvAfftAgfwAhfvAifrAjfkAkffAlfcAmfZAnfSBGgRBHgVAIgdAJgdAKggALgqAMgvANguAOguAPgvAQgrARguASgqATgqAUgsAVgoAWgeCXgoCYgRDZgWAagPBbgrAcgsAdgrAegqAfgwAggwAhguAigtAjglAkgjAlgaAmgaAngUBogRBGhPBHhYAIhYAJhgAKhnALhlAMhrANhrAOhsAPhqAQhwARhvAShsAThsAUhsAVhjAWhfAXhgAYhYAZhUAahTBbhwAchtAdhrAehrAfhwAghwAhhrAihtAjhlAkhiAlhbAmhbAnhYAohNBGiTBHiVAIieAJidAKihALiqAMisANiwAOivAPiuAQiqARiuASiwATisAUimAVijAWifAXidAYiVAZiQBaipAbiuAcivAdisAeiuAfiwAgitAhirAiipAjipAkijAlicAmiaAniSAoiTBGjSBHjXAIjbAJjcAKjkALjmAMjqANjvAOjqAPjrAQjvARjrASjrATjqAUjkAVjlAWjhAXjWAYjVAZjSBajnAbjvAcjtAdjrAejtAfjuAgjsAhjuAijsAjjmAkjiAljgAmjaAnjVAojTBGkQBHkYAIkYAJkfAKkhALkmAMkrANkuAOkvAPkrAQktARkrASkqATknAUkgAVkgAWkdAXkYAYkVBZkMBakiAbklAckrAdksAeksAfkrAgkvAhkoAikrAjklAkkhAlkfAmkXAnkSAokOBGlOBHlUAIlaAJldAKlfALllAMlkANlrAOloAPlpAQloARlqASloATllAUldAVlbAWlXAXlSAYlTBZlbAalhAblmAclrAdlnAelqAflsAglmAhlmAiloAjlgAkleAllaAmlXAnlQBolMBGmUBHmWAImaAJmZAKmdALmiAMmiANmlAOmpAPmmAQmlARmoASmjATmcAUmbAVmaAWmSAXmQBYmYAZmdAameAbmjAcmjAdmkAempAfmmAgmoAhmjAimiAjmeAkmdAlmXAmmUAnmQBGnPBHnRBKncALniAMniANnkAOngAPnhAQneARnhASndATnaAUnVAVnTAWnQBXnPBYnWBZnYAanYAbncAcndAdnkAenhAfnkAgnkAhnkAincAjncAknaAmnRAnnTBMocANogAOoeAPobAQocARoaASoWAToVAUoVAVoOBYoOBZoSBaoWAboWAcocAdobAeofAfofAgocAhobAioaAMpbANpZAOpZAPpcAQpXARpWASpUATpRBUpNBZpMBapTBbpVAcpZAdpcAepYAfpbAgpdAhpYAMqXANqXAOqZAPqYAQqTARqUBSqPBTqPBbqQBcqPBdqTAeqUAfqWAgqUAhqTAMrRBNrSBOrQBPrSBQrOBRrMBdrPBerQBfrPBgrSBhrTB';

function mixHex(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `#${pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}

// fade 0 = the cover's colors, 1 = invisible on the paper
function drawFlower(dc, cx, cy, size, fade = 0, paper = PAPER.white) {
  const colors = FLOWER_HEX.map((h) => new Color(mixHex(h, paper, fade)));
  const k = size / 380;
  for (let i = 0; i < FLOWER.length; i += 4) {
    const x = cx + (28 + B64.indexOf(FLOWER[i]) * 8 - 212) * k;
    const y = cy + (28 + B64.indexOf(FLOWER[i + 1]) * 8 - 200) * k;
    const r = (B64.indexOf(FLOWER[i + 2]) / 10) * k;
    dc.setFillColor(colors[B64.indexOf(FLOWER[i + 3])]);
    dc.fillEllipse(new Rect(x - r, y - r, r * 2, r * 2));
  }
}

function zigzag(dc, x, y, w, tooth, color) {
  const p = new Path();
  p.move(new Point(x, y - tooth));
  for (let i = 0; x + i * tooth * 2 < x + w; i += 1) {
    p.addLine(new Point(x + i * tooth * 2 + tooth, y));
    p.addLine(new Point(Math.min(x + w, x + i * tooth * 2 + tooth * 2), y - tooth));
  }
  p.addLine(new Point(x + w, y - tooth - 1));
  p.addLine(new Point(x, y - tooth - 1));
  p.closeSubpath();
  dc.addPath(p);
  dc.setFillColor(color);
  dc.fillPath();
}

function chartLayer(dc, c, paper) {
  const pts = c.points;
  if (!pts || !pts.length) return;
  const vals = pts.map((p) => p.v).concat(c.goal > 0 ? [c.goal] : []);
  let lo = Math.min(...vals) - 0.6;
  let hi = Math.max(...vals) + 0.6;
  if (hi - lo < 3) {
    lo -= 1;
    hi += 1;
  }
  const t0 = parseDs(c.from || pts[0].d).getTime();
  const span = Math.max(1, parseDs(today()).getTime() - t0);
  const X = (d) => c.x + ((parseDs(d).getTime() - t0) / span) * c.w;
  const Y = (v) => c.y + (1 - (v - lo) / (hi - lo)) * c.h;
  // with a goal, the pink area stops at the goal line; without one it runs to the bottom edge
  const bottom = c.goal > 0 ? Y(c.goal) : c.y + c.h + (c.bleed || 0);
  if (c.axis) {
    const step = [0.5, 1, 2, 5, 10, 20].find((s) => (hi - lo) / s <= 4) || 50;
    dc.setFont(F.label(7));
    dc.setTextColor(C.muted);
    dc.setTextAlignedLeft();
    for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) {
      dc.setFillColor(C.line);
      dc.fillRect(new Rect(c.x, Y(v), c.w, 0.75));
    }
  }
  const area = new Path();
  area.move(new Point(X(pts[0].d), bottom));
  pts.forEach((p) => area.addLine(new Point(X(p.d), Y(p.v))));
  area.addLine(new Point(X(pts[pts.length - 1].d), bottom));
  area.closeSubpath();
  dc.addPath(area);
  dc.setFillColor(new Color(mixHex('#e1a0a8', paper, 0.72)));
  dc.fillPath();
  if (c.goal > 0) {
    dc.setFillColor(C.soft);
    for (let x = c.x; x < c.x + c.w; x += 6) dc.fillRect(new Rect(x, Y(c.goal), 3, 0.75));
    dc.setFont(F.label(7));
    dc.setTextColor(C.soft);
    dc.setTextAlignedRight();
    dc.drawTextInRect(`goal ${fmt(c.goal, 1)}`, new Rect(c.x + c.w - 80, Y(c.goal) + 2, 78, 10));
  }
  const line = new Path();
  pts.forEach((p, i) => {
    const pt = new Point(X(p.d), Y(p.v));
    if (i) line.addLine(pt);
    else line.move(pt);
  });
  dc.addPath(line);
  dc.setStrokeColor(C.brown);
  dc.setLineWidth(2);
  dc.strokePath();
  if (c.axis) {
    const step = [0.5, 1, 2, 5, 10, 20].find((s) => (hi - lo) / s <= 4) || 50;
    dc.setFont(F.label(7));
    dc.setTextColor(C.soft);
    dc.setTextAlignedLeft();
    for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) {
      dc.drawTextInRect(fmt(v, step < 1 ? 1 : 0), new Rect(c.x + 6, Y(v) - 10, 40, 10));
    }
  }
  const last = pts[pts.length - 1];
  const lx = X(last.d);
  const ly = Y(last.v);
  dc.setFillColor(new Color(paper));
  dc.fillEllipse(new Rect(lx - 6, ly - 6, 12, 12));
  dc.setFillColor(C.brown);
  dc.fillEllipse(new Rect(lx - 4, ly - 4, 8, 8));
}

// art: { paper, spine, flowers: [[x, y, size, fade]], rules: { from, step, margin },
//        receipt: { x, w, bottom }, chart: { points, goal, from, x, y, w, h, bleed, axis } }
function paperImage(family, art = {}) {
  const size = sizeOf(family);
  const W = size.width;
  const H = size.height;
  const paper = PAPER[art.paper] || PAPER.white;
  const dc = new DrawContext();
  dc.size = size;
  dc.opaque = true;
  dc.respectScreenScale = true;
  dc.setFillColor(new Color(paper));
  dc.fillRect(new Rect(0, 0, W, H));
  if (art.receipt) {
    const r = art.receipt;
    dc.setFillColor(C.white);
    dc.fillRect(new Rect(r.x, 0, r.w, r.bottom - 4));
    zigzag(dc, r.x, r.bottom, r.w, 4, C.white);
  }
  if (art.rules) {
    const r = art.rules;
    dc.setFillColor(C.line);
    for (let y = r.from; y < H - 4; y += r.step) dc.fillRect(new Rect(r.x || 0, y, (r.w || W), 0.75));
    if (r.margin) {
      dc.setFillColor(new Color(mixHex('#e1a0a8', paper, 0.35)));
      dc.fillRect(new Rect(r.margin, 0, 0.75, H));
    }
  }
  (art.flowers || []).forEach(([x, y, s, fade]) => drawFlower(dc, x, y, s, fade, paper));
  if (art.chart) chartLayer(dc, art.chart, paper);
  if (art.spine) {
    dc.setFillColor(C.pink);
    dc.fillRect(new Rect(0, 0, 4, H));
  }
  return dc.getImage();
}

const isAccessory = (family) => String(family).startsWith('accessory');

function base(family, page, art = {}, pad = [14, 16, 14, 16]) {
  const w = new ListWidget();
  if (!isAccessory(family)) {
    w.backgroundImage = paperImage(family, art);
    w.setPadding(pad[0], pad[1], pad[2], pad[3]);
  }
  if (APP_URL) w.url = `${APP_URL}${page ? `#${page}` : ''}`;
  w.refreshAfterDate = new Date(Date.now() + 30 * 60000);
  return w;
}

// ---------- building blocks in the planner's style ----------

function hstack(parent, spacing = 0) {
  const s = parent.addStack();
  s.layoutHorizontally();
  s.spacing = spacing;
  return s;
}

function vstack(parent, spacing = 0) {
  const s = parent.addStack();
  s.layoutVertically();
  s.spacing = spacing;
  return s;
}

function text(parent, str, font, color = C.ink, lines = 1) {
  const t = parent.addText(String(str));
  t.font = font;
  t.textColor = color;
  t.lineLimit = lines;
  return t;
}

function label(parent, str, color = C.muted, size = 8) {
  return text(parent, String(str).toLowerCase(), F.label(size), color);
}

// big thin pink number or word, like the planner's page titles
function big(parent, str, size, color = C.pink) {
  const t = text(parent, str, F.ultra(size), color);
  t.minimumScaleFactor = 0.5;
  return t;
}

function hairline(parent, color = C.line) {
  const s = parent.addStack();
  s.layoutHorizontally();
  s.size = new Size(0, 0.75);
  s.backgroundColor = color;
  s.addSpacer();
  return s;
}

function vline(parent, height, color = C.line, width = 0.75) {
  const s = parent.addStack();
  s.size = new Size(width, height);
  s.backgroundColor = color;
  return s;
}

// "▪ title ........ right"
function kicker(parent, title, right, color = C.soft) {
  const row = hstack(parent, 4);
  row.centerAlignContent();
  text(row, `▪ ${String(title).toLowerCase()}`, F.label(8), color);
  row.addSpacer();
  if (right != null && right !== '') text(row, String(right).toLowerCase(), F.label(7), C.muted);
  return row;
}

// square chip with a pink outline; filled when on
function chip(parent, str, on = false, size = 7) {
  const s = parent.addStack();
  s.setPadding(1, 4, 1, 4);
  s.borderWidth = 0.75;
  s.borderColor = on ? C.pink : C.line;
  if (on) s.backgroundColor = C.pink;
  text(s, String(str).toLowerCase(), F.label(size), on ? C.white : C.soft);
  return s;
}

// a quote with the pink bar on its left, like the affirmation on the home page
function quote(parent, str, size = 10, lines = 2) {
  const row = hstack(parent, 6);
  vline(row, size * lines + 4, C.pink, 1.5);
  const t = text(row, str, F.italic(size), C.soft, lines);
  t.minimumScaleFactor = 0.8;
  row.addSpacer();
  return row;
}

function checkbox(parent, done, size = 10) {
  const s = parent.addStack();
  s.size = new Size(size, size);
  s.cornerRadius = 1;
  if (done) {
    s.backgroundColor = C.brown;
    s.centerAlignContent();
    s.addSpacer();
    text(s, '✓', F.bold(size - 3), C.white);
    s.addSpacer();
  } else {
    s.borderWidth = 1;
    s.borderColor = C.pink;
  }
  return s;
}

function taskRow(parent, t, size = 11, line = true) {
  const row = hstack(parent, 7);
  row.centerAlignContent();
  checkbox(row, t.done, size - 1);
  text(row, t.text, F.body(size), t.done ? C.muted : C.ink);
  row.addSpacer();
  if (!t.done && t.priority) text(row, PRI_LABEL[t.priority], F.bold(size - 2), C.pink);
  if (line) hairline(parent);
  return row;
}

// the timeline rail: a thin line with a square marker, joined from row to row
function railImage(color, first, last, past, h) {
  const dc = new DrawContext();
  dc.size = new Size(10, h);
  dc.opaque = false;
  dc.respectScreenScale = true;
  dc.setFillColor(C.line);
  const y0 = first ? h / 2 : 0;
  const y1 = last ? h / 2 : h;
  if (y1 > y0) dc.fillRect(new Rect(4.6, y0, 0.75, y1 - y0));
  const m = 7;
  dc.setFillColor(C.white);
  dc.fillRect(new Rect(5 - m / 2 - 1, h / 2 - m / 2 - 1, m + 2, m + 2));
  if (past) {
    const p = new Path();
    p.addRect(new Rect(5 - m / 2 + 0.5, h / 2 - m / 2 + 0.5, m - 1, m - 1));
    dc.addPath(p);
    dc.setStrokeColor(color);
    dc.setLineWidth(1);
    dc.strokePath();
  } else {
    dc.setFillColor(color);
    dc.fillRect(new Rect(5 - m / 2, h / 2 - m / 2, m, m));
  }
  return dc.getImage();
}

// timeline of events: time on the left, rail in the middle, title on the right
function timeline(parent, evs, opts = {}) {
  const size = opts.size || 10;
  const h = opts.rowH || size + 9;
  const hm = nowHm();
  const isToday = opts.today !== false;
  const box = vstack(parent, 0);
  evs.forEach((e, i) => {
    const past = isToday && e.time && (e.end || e.time) < hm;
    const row = hstack(box, 5);
    row.centerAlignContent();
    const t = row.addStack();
    t.size = new Size(opts.timeW || 30, h);
    t.centerAlignContent();
    t.addSpacer();
    text(t, e.time || 'all day', F.label(size - 2), past ? C.muted : C.soft);
    const img = row.addImage(railImage(e.color === 'green' ? C.olive : C.pink, i === 0, i === evs.length - 1, past, h));
    img.imageSize = new Size(10, h);
    text(row, e.title, past ? F.body(size) : F.bold(size), past ? C.muted : C.ink);
    if (opts.full && e.end) text(row, `→ ${e.end}`, F.label(size - 3), C.muted);
    row.addSpacer();
  });
  return box;
}

// one week as seven little columns: weekday, date (today filled), a square per event
function weekStrip(parent, data, width, opts = {}) {
  const t = today();
  const start = weekStart(t);
  const colW = width / 7;
  const row = hstack(parent, 0);
  for (let i = 0; i < 7; i += 1) {
    const d = addDays(start, i);
    const n = eventsOn(data, d).length;
    const col = vstack(row, 2);
    col.size = new Size(colW, 0);
    const a = hstack(col);
    a.addSpacer();
    text(a, 'MTWTFSS'[i], F.label(6), d === t ? C.pink : C.muted);
    a.addSpacer();
    const b = hstack(col);
    b.addSpacer();
    const box = b.addStack();
    box.size = new Size(opts.cell || 16, opts.cell || 16);
    box.centerAlignContent();
    if (d === t) box.backgroundColor = C.brown;
    box.addSpacer();
    text(box, String(parseDs(d).getDate()), d === t ? F.bold(opts.font || 9) : F.body(opts.font || 9), d === t ? C.white : (d < t ? C.muted : C.ink));
    box.addSpacer();
    b.addSpacer();
    const c = hstack(col, 2);
    c.addSpacer();
    for (let k = 0; k < Math.min(3, n); k += 1) {
      const s = c.addStack();
      s.size = new Size(3, 3);
      s.backgroundColor = d < t ? C.line : C.pink;
    }
    if (!n) {
      const s = c.addStack();
      s.size = new Size(3, 3);
    }
    c.addSpacer();
  }
  return row;
}

// habit stamp: a filled square with a tiny white blossom when done, an outline when not
function stampImage(state, color, size) {
  const dc = new DrawContext();
  dc.size = new Size(size, size);
  dc.opaque = false;
  dc.respectScreenScale = true;
  if (state === 'done') {
    dc.setFillColor(color);
    dc.fillRect(new Rect(0, 0, size, size));
    const cx = size / 2;
    const cy = size / 2;
    const pr = size * 0.14;
    dc.setFillColor(C.white);
    for (let i = 0; i < 5; i += 1) {
      const a = (Math.PI * 2 * i) / 5 - Math.PI / 2;
      const px = cx + Math.cos(a) * size * 0.2;
      const py = cy + Math.sin(a) * size * 0.2;
      dc.fillEllipse(new Rect(px - pr, py - pr, pr * 2, pr * 2));
    }
    dc.setFillColor(color);
    dc.fillEllipse(new Rect(cx - pr * 0.7, cy - pr * 0.7, pr * 1.4, pr * 1.4));
  } else {
    const p = new Path();
    p.addRect(new Rect(0.5, 0.5, size - 1, size - 1));
    dc.addPath(p);
    dc.setStrokeColor(state === 'future' ? C.line : color);
    dc.setLineWidth(1);
    dc.strokePath();
  }
  return dc.getImage();
}

// habit stamp card: weekday letters on top, one row of stamps per daily habit
function stampCard(parent, habits, cell = 12, nameWidth = 50) {
  const t = today();
  const start = weekStart(t);
  const days = [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(start, i));
  const box = vstack(parent, 3);
  const head = hstack(box, 3);
  const pad0 = head.addStack();
  pad0.size = new Size(nameWidth, 0);
  days.forEach((d, i) => {
    const s = head.addStack();
    s.size = new Size(cell, 0);
    s.addSpacer();
    text(s, 'MTWTFSS'[i], F.label(6), d === t ? C.pink : C.muted);
    s.addSpacer();
  });
  habits.forEach((h) => {
    const row = hstack(box, 3);
    row.centerAlignContent();
    const n = row.addStack();
    n.size = new Size(nameWidth, 0);
    text(n, h.name, F.body(Math.min(10, cell - 2)), C.ink);
    const col = h.color === 'pink' ? C.pink : C.olive;
    days.forEach((d) => {
      const state = h.log[d] ? 'done' : d > t ? 'future' : 'open';
      const img = row.addImage(stampImage(state, col, cell));
      img.imageSize = new Size(cell, cell);
    });
  });
  return box;
}

// progress as segments, one per time the habit should happen in the period
function segmentsImage(count, target, width, height, color = C.olive) {
  const n = Math.max(1, target);
  const gap = 2;
  const sw = (width - gap * (n - 1)) / n;
  const dc = new DrawContext();
  dc.size = new Size(width, height);
  dc.opaque = false;
  dc.respectScreenScale = true;
  for (let i = 0; i < n; i += 1) {
    dc.setFillColor(i < count ? color : C.line);
    dc.fillRect(new Rect(i * (sw + gap), 0, sw, height));
  }
  return dc.getImage();
}

// Water glasses like the cups in the planner: tumblers, the ones drunk filled with water.
function glassesImage(goal, filled, cols, cw, ch, gap = 5) {
  const n = Math.max(1, goal);
  const rows = Math.ceil(n / cols);
  const width = cols * cw + (cols - 1) * gap;
  const height = rows * ch + (rows - 1) * gap;
  const dc = new DrawContext();
  dc.size = new Size(width, height);
  dc.opaque = false;
  dc.respectScreenScale = true;
  const inset = cw * 0.16;
  for (let i = 0; i < n; i += 1) {
    const x = (i % cols) * (cw + gap);
    const y = Math.floor(i / cols) * (ch + gap);
    const cup = (top) => {
      const t = y + top;
      const k = (top / ch) * inset;
      const p = new Path();
      p.move(new Point(x + k, t));
      p.addLine(new Point(x + cw - k, t));
      p.addLine(new Point(x + cw - inset, y + ch));
      p.addLine(new Point(x + inset, y + ch));
      p.closeSubpath();
      return p;
    };
    if (i < filled) {
      dc.addPath(cup(ch * 0.3));
      dc.setFillColor(C.oliveSoft);
      dc.fillPath();
      dc.setFillColor(C.olive);
      dc.fillRect(new Rect(x + (0.3 * inset) + 1, y + ch * 0.3, cw - 0.6 * inset - 2, 1.25));
    }
    dc.addPath(cup(0.5));
    dc.setStrokeColor(i < filled ? C.olive : C.oliveSoft);
    dc.setLineWidth(1);
    dc.strokePath();
  }
  return dc.getImage();
}

function glasses(parent, goal, filled, cols, cw, ch, gap = 5) {
  const n = Math.max(1, goal);
  const rows = Math.ceil(n / cols);
  const img = parent.addImage(glassesImage(goal, filled, cols, cw, ch, gap));
  img.imageSize = new Size(cols * cw + (cols - 1) * gap, rows * ch + (rows - 1) * gap);
  return img;
}

// a dotted line, like the leaders on a receipt
function dotsImage(width, color = C.muted) {
  const dc = new DrawContext();
  dc.size = new Size(width, 2);
  dc.opaque = false;
  dc.respectScreenScale = true;
  dc.setFillColor(color);
  for (let x = 0; x < width; x += 3) dc.fillRect(new Rect(x, 0.5, 1, 1));
  return dc.getImage();
}

function dotted(parent, width, color) {
  const img = parent.addImage(dotsImage(width, color));
  img.imageSize = new Size(width, 2);
  return img;
}

// receipt row: "in        4.200" with a dotted line under it
function receiptRow(parent, name, value, width, color = C.ink, size = 10) {
  const box = vstack(parent, 2);
  const row = hstack(box);
  row.bottomAlignContent();
  text(row, String(name).toLowerCase(), F.label(size - 2), C.soft);
  row.addSpacer();
  text(row, value, F.bold(size), color);
  dotted(box, width, C.line);
  return box;
}

// a small blossom between two lines, used as a divider on the menu card
function dividerImage(width) {
  const dc = new DrawContext();
  dc.size = new Size(width, 14);
  dc.opaque = false;
  dc.respectScreenScale = true;
  dc.setFillColor(C.line);
  dc.fillRect(new Rect(0, 7, width / 2 - 12, 0.75));
  dc.fillRect(new Rect(width / 2 + 12, 7, width / 2 - 12, 0.75));
  drawFlower(dc, width / 2, 7, 18, 0, PAPER.cream);
  return dc.getImage();
}

function divider(parent, width) {
  const row = hstack(parent);
  row.addSpacer();
  const img = row.addImage(dividerImage(width));
  img.imageSize = new Size(width, 14);
  row.addSpacer();
  return row;
}

function centered(parent, str, font, color = C.ink, lines = 1) {
  const row = hstack(parent);
  row.addSpacer();
  const t = text(row, str, font, color, lines);
  t.centerAlignText();
  row.addSpacer();
  return t;
}

function swatch(parent, color, size = 8) {
  const s = parent.addStack();
  s.size = new Size(size, size);
  s.backgroundColor = typeof color === 'string' ? new Color(color) : color;
  s.cornerRadius = 2;
  return s;
}

function footer(parent, data) {
  if (!data.savedAt) return;
  const hours = (Date.now() - data.savedAt.getTime()) / 3600000;
  if (hours < 12) return;
  const when = `${shortDate(ds(data.savedAt))} ${pad(data.savedAt.getHours())}:${pad(data.savedAt.getMinutes())}`;
  label(parent, `saved ${when}`, C.muted, 7);
}

// friendly empty state: a thin pink word, an italic line, and where to add things in the planner
function emptyNote(parent, title, line, hint, size = 22) {
  const box = vstack(parent, 2);
  big(box, title, size);
  if (line) text(box, line, F.italic(Math.max(9, Math.round(size * 0.45))), C.soft, 2);
  if (hint) {
    box.addSpacer(2);
    label(box, hint, C.pink, 7);
  }
  return box;
}

// a faint row of empty stamps, shown until there are habits
function placeholderStamps(parent, cell, count = 7) {
  const row = hstack(parent, 3);
  for (let i = 0; i < count; i += 1) {
    const img = row.addImage(stampImage('future', C.line, cell));
    img.imageSize = new Size(cell, cell);
  }
  return row;
}

// events after today, soonest first
function upcoming(data, max = 3) {
  const t = today();
  return data.events.filter((e) => e.date > t)
    .sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')))
    .slice(0, max);
}

// "jan 3  10:00  Dentist" rows
function upcomingRows(parent, evs, size = 9) {
  const box = vstack(parent, 3);
  evs.forEach((e) => {
    const r = hstack(box, 6);
    r.centerAlignContent();
    const d = r.addStack();
    d.size = new Size(size * 3.4, 0);
    label(d, shortDate(e.date), C.pink, size - 2);
    swatch(r, e.color === 'green' ? C.olive : C.pink, 5);
    text(r, `${e.time ? `${e.time}  ` : ''}${e.title}`, F.body(size), C.ink);
    r.addSpacer();
  });
  return box;
}

// ---------- countdowns, streaks, savings ----------

const daysUntil = (d) => Math.round((parseDs(d).getTime() - parseDs(today()).getTime()) / 86400000);

const monthShift = (mk, n) => {
  const d = new Date(Number(mk.slice(0, 4)), Number(mk.slice(5, 7)) - 1 + n, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};

// events marked "count down" in the planner, soonest first (today included)
function countdowns(data) {
  const t = today();
  return data.events.filter((e) => e.countdown && e.date >= t)
    .sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
}

// picks the item whose name contains the widget parameter, else the first one
function pickByName(list, param, key = 'title') {
  const q = String(param || '').trim().toLowerCase();
  if (q) {
    const hit = list.find((x) => String(x[key] || '').toLowerCase().includes(q));
    if (hit) return hit;
  }
  return list[0] || null;
}

// current and best streak: days in a row for daily habits, weeks / months in a row
// (target reached) for the others
function streakOf(h) {
  const t = today();
  const done = (k) => (h.freq === 'day' ? Boolean(h.log[k]) : num(h.log[k]) >= h.target);
  const prev = (k) => (h.freq === 'day' ? addDays(k, -1) : h.freq === 'week' ? addDays(k, -7) : monthShift(k, -1));
  const nowKey = h.freq === 'day' ? t : periodKey(h.freq, t);
  let k = done(nowKey) ? nowKey : prev(nowKey);
  let current = 0;
  while (done(k)) {
    current += 1;
    k = prev(k);
  }
  const len = h.freq === 'month' ? 7 : 10;
  const keys = Object.keys(h.log).filter((x) => x.length === len && done(x)).sort();
  let best = 0;
  let run = 0;
  keys.forEach((x, i) => {
    run = i && prev(x) === keys[i - 1] ? run + 1 : 1;
    best = Math.max(best, run);
  });
  const unit = h.freq === 'day' ? 'day' : h.freq;
  return { current, best: Math.max(best, current), unit, doneNow: done(nowKey) };
}

const plural = (n, unit) => `${n} ${unit}${n === 1 ? '' : 's'}`;

// a grid of small squares, e.g. one per day left; the first one in the accent color
function squaresImage(count, cols, cell, gap, color, firstColor) {
  const n = Math.max(1, count);
  const rows = Math.ceil(n / cols);
  const width = cols * cell + (cols - 1) * gap;
  const height = rows * cell + (rows - 1) * gap;
  const dc = new DrawContext();
  dc.size = new Size(width, height);
  dc.opaque = false;
  dc.respectScreenScale = true;
  for (let i = 0; i < count; i += 1) {
    dc.setFillColor(i === 0 && firstColor ? firstColor : color);
    dc.fillRect(new Rect((i % cols) * (cell + gap), Math.floor(i / cols) * (cell + gap), cell, cell));
  }
  return { img: dc.getImage(), size: new Size(width, height) };
}

// ---------- lock screen (text art) ----------
// The lock screen tints everything, so these use white text, a small text-art icon,
// a line bar like ━━━━╋───── and flower stamps like ✿ ✿ · ✿.

const LOCK = new Color('#ffffff');

function lineBar(ratio, n = 10) {
  const k = Math.round(Math.max(0, Math.min(1, ratio)) * n);
  return k >= n ? '━'.repeat(n) : `${'━'.repeat(k)}╋${'─'.repeat(n - k - 1)}`;
}

const flowerStamps = (list) => list.map((on) => (on ? '✿' : '·')).join(' ');

// one line: "icon text" (inline widgets only show a single text)
function lockInline(w, icon, str) {
  const t = text(w, `${icon} ${str}`, F.body(12), LOCK);
  t.minimumScaleFactor = 0.7;
  return t;
}

// for widgets that are only made for the home screen
function homeOnly(family, name) {
  const w = base(family);
  text(w, `${name}: home screen only`, F.body(12), LOCK);
  return w;
}

// icon on the left, up to three lines on the right; a line is [text, 'title' | 'body' | 'mono']
function lockRect(w, icon, lines) {
  const row = hstack(w, 6);
  row.topAlignContent();
  const ic = text(row, icon, Font.mediumMonospacedSystemFont(13), LOCK);
  ic.minimumScaleFactor = 0.6;
  const col = vstack(row, 1);
  lines.filter((l) => l && l[0] !== '' && l[0] != null).slice(0, 3).forEach(([str, kind]) => {
    const font = kind === 'title' ? F.bold(13) : kind === 'mono' ? Font.regularMonospacedSystemFont(11) : F.body(12);
    const t = text(col, str, font, LOCK);
    t.minimumScaleFactor = 0.7;
  });
  row.addSpacer();
  return row;
}

// ---------- drawn charts ----------

// Budget meter: the fill shows how much is used; the track is a light step of the same color.
function meterImage(width, height, ratio, st) {
  const fill = st === 'over' ? C.over : st === 'near' ? C.warn : C.pink;
  const track = st === 'over' ? new Color('#f4d3cf') : st === 'near' ? new Color('#f3e4cc') : new Color('#f6e3e5');
  const dc = new DrawContext();
  dc.size = new Size(width, height);
  dc.opaque = false;
  dc.respectScreenScale = true;
  const r = height / 2;
  const back = new Path();
  back.addRoundedRect(new Rect(0, 0, width, height), r, r);
  dc.addPath(back);
  dc.setFillColor(track);
  dc.fillPath();
  const w = Math.max(0, Math.min(1, ratio)) * width;
  if (w > 0) {
    const bar = new Path();
    bar.addRoundedRect(new Rect(0, 0, Math.max(w, height), height), r, r);
    dc.addPath(bar);
    dc.setFillColor(fill);
    dc.fillPath();
  }
  return dc.getImage();
}

// Segmented bar: one block per spending part, 2pt gaps, rounded ends. vertical = a tall column.
function splitImage(parts, total, width, height, vertical = false) {
  const dc = new DrawContext();
  dc.size = new Size(width, height);
  dc.opaque = false;
  dc.respectScreenScale = true;
  const gap = 2;
  const length = vertical ? height : width;
  const usable = length - gap * Math.max(0, parts.length - 1);
  let at = 0;
  parts.forEach((p) => {
    const l = Math.max(1, (p.value / total) * usable);
    const rect = vertical ? new Rect(0, at, width, l) : new Rect(at, 0, l, height);
    const rad = Math.min(vertical ? width / 2 : height / 2, l / 2, 4);
    const path = new Path();
    path.addRoundedRect(rect, rad, rad);
    dc.addPath(path);
    dc.setFillColor(new Color(p.color));
    dc.fillPath();
    at += l + gap;
  });
  return dc.getImage();
}

// Budget pace: the fill is how much of the budget is spent; the brown tick is how much of the month has passed.
function paceImage(width, ratio, monthRatio, st, barH = 6) {
  const fill = st === 'over' ? C.over : st === 'near' ? C.warn : C.pink;
  const track = st === 'over' ? new Color('#f4d3cf') : st === 'near' ? new Color('#f3e4cc') : new Color('#f6e3e5');
  const height = barH + 8;
  const dc = new DrawContext();
  dc.size = new Size(width, height);
  dc.opaque = false;
  dc.respectScreenScale = true;
  const r = barH / 2;
  const back = new Path();
  back.addRoundedRect(new Rect(0, 4, width, barH), r, r);
  dc.addPath(back);
  dc.setFillColor(track);
  dc.fillPath();
  const w = Math.max(0, Math.min(1, ratio)) * width;
  if (w > 0) {
    const bar = new Path();
    bar.addRoundedRect(new Rect(0, 4, Math.max(w, barH), barH), r, r);
    dc.addPath(bar);
    dc.setFillColor(fill);
    dc.fillPath();
  }
  const tx = Math.max(1, Math.min(width - 1.5, monthRatio * width));
  dc.setFillColor(C.white);
  dc.fillRect(new Rect(tx - 1.5, 0, 3, height));
  dc.setFillColor(C.brown);
  dc.fillRect(new Rect(tx - 0.75, 0, 1.5, height));
  return dc.getImage();
}

// one horizontal bar, its length relative to the largest category
function barImage(width, height, ratio, color) {
  const dc = new DrawContext();
  dc.size = new Size(width, height);
  dc.opaque = false;
  dc.respectScreenScale = true;
  const w = Math.max(height, Math.min(1, ratio) * width);
  const p = new Path();
  p.addRoundedRect(new Rect(0, 0, w, height), height / 2, height / 2);
  dc.addPath(p);
  dc.setFillColor(typeof color === 'string' ? new Color(color) : color);
  dc.fillPath();
  return dc.getImage();
}

// bar chart rows: name, bar, value (the values stay in the text color)
function barRows(parent, parts, width, rows, size = 9, nameW = 58) {
  const max = Math.max(...parts.map((p) => p.value), 1);
  const valW = size * 3.6;
  const barW = width - nameW - valW - 12;
  const box = vstack(parent, size > 9 ? 5 : 4);
  parts.slice(0, rows).forEach((p) => {
    const r = hstack(box, 6);
    r.centerAlignContent();
    const n = r.addStack();
    n.size = new Size(nameW, 0);
    text(n, p.name, F.body(size), C.ink);
    const b = r.addStack();
    b.size = new Size(barW, 0);
    const img = b.addImage(barImage(barW, size > 9 ? 7 : 6, p.value / max, p.color));
    img.imageSize = new Size(barW, size > 9 ? 7 : 6);
    b.addSpacer();
    const v = r.addStack();
    v.size = new Size(valW, 0);
    v.addSpacer();
    text(v, fmt(p.value, 0), F.bold(size), C.ink);
  });
  return box;
}

// spending per day of the month as thin columns; today in brown, the daily budget as a dashed line
function dayColumnsImage(values, todayIdx, width, height, dailyBudget) {
  const n = values.length;
  const gap = 2;
  const cw = (width - gap * (n - 1)) / n;
  const max = Math.max(...values, dailyBudget || 0, 1);
  const dc = new DrawContext();
  dc.size = new Size(width, height);
  dc.opaque = false;
  dc.respectScreenScale = true;
  const base = height - 1;
  values.forEach((v, i) => {
    const x = i * (cw + gap);
    if (i > todayIdx) {
      dc.setFillColor(C.line);
      dc.fillRect(new Rect(x, base - 1, cw, 1));
      return;
    }
    const h = v > 0 ? Math.max(2, (v / max) * (height - 4)) : 1;
    const p = new Path();
    p.addRoundedRect(new Rect(x, base - h, cw, h), Math.min(2, cw / 2), Math.min(2, cw / 2));
    dc.addPath(p);
    dc.setFillColor(i === todayIdx ? C.brown : (v > 0 ? C.pink : C.line));
    dc.fillPath();
  });
  if (dailyBudget > 0) {
    const y = base - (dailyBudget / max) * (height - 4);
    dc.setFillColor(C.soft);
    for (let x = 0; x < width; x += 6) dc.fillRect(new Rect(x, y, 3, 0.75));
  }
  return dc.getImage();
}

function noData(family) {
  const w = base(family, '', { paper: 'cream', spine: true, flowers: [[sizeOf(family).width - 20, 20, 110, 0.2]] });
  if (isAccessory(family)) {
    text(w, 'planner: no data yet', F.body(12));
    return w;
  }
  big(w, 'hello', 30);
  w.addSpacer(4);
  text(w, 'No planner data yet.', F.bold(12), C.ink, 2);
  w.addSpacer(4);
  text(w, `In the planner: Settings → save for widgets → Save to Files → iCloud Drive → Scriptable, named ${DATA_FILE}.`, F.body(10), C.soft, 5);
  return w;
}

async function present(widget, family) {
  if (config.runsInWidget) {
    Script.setWidget(widget);
    Script.complete();
    return;
  }
  const names = {
    small: 'presentSmall',
    medium: 'presentMedium',
    large: 'presentLarge',
    extraLarge: 'presentExtraLarge',
    accessoryRectangular: 'presentAccessoryRectangular',
    accessoryInline: 'presentAccessoryInline',
    accessoryCircular: 'presentAccessoryCircular'
  };
  const fn = widget[names[family]];
  if (typeof fn === 'function') await fn.call(widget);
  else await widget.presentMedium();
  Script.complete();
}

module.exports = {
  APP_URL, DATA_FILE, C, F, MEALS, PRI_LABEL, SIZES, TINT, PAPER,
  pad, ds, today, parseDs, addDays, monthKey, weekStart, shortDate, nowHm, num, sum, fmt, signed,
  loadData, tasksOn, eventsOn, eventTime, nextEvent, affirmation, monthTotals, spendParts, budgetState,
  glassesGoal, liters, periodKey, weightPoints, mealSlotNow,
  sizeOf, isAccessory, base, hstack, vstack, text, label, big, hairline, vline, kicker, chip, quote,
  checkbox, taskRow, timeline, weekStrip, stampCard, stampImage, segmentsImage, glasses, dotted, receiptRow,
  emptyNote, placeholderStamps, upcoming, upcomingRows, paceImage, barRows, dayColumnsImage,
  daysUntil, countdowns, pickByName, streakOf, plural, squaresImage,
  lineBar, flowerStamps, lockInline, lockRect, homeOnly,
  divider, centered, swatch, footer, meterImage, splitImage, noData, present, DOW, MON
};
