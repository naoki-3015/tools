// 日本の祝日判定ライブラリ（祝日法ベース）
// 対象: 2000年以降（天皇誕生日は2019年以前は12/23だった点に注意。2026年以降の利用が主想定）
// 春分・秋分の日は国立天文台の暦要項に基づく標準式（1980〜2099年）で算出。
// 検証済み: 2026年（春分3/20・秋分9/23・国民の休日9/22・振替休日5/6）、
// 2027年（春分3/21・秋分9/23・振替休日3/22、国民の休日なし）— 内閣府「国民の祝日について」より。
// ブラウザでは window.JPHolidays、Node では module.exports として使える。
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.JPHolidays = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function nthWeekdayOfMonth(year, month /* 1-12 */, weekday /* 0=日 */, n) {
    var first = new Date(year, month - 1, 1);
    var offset = (weekday - first.getDay() + 7) % 7;
    return new Date(year, month - 1, 1 + offset + (n - 1) * 7);
  }

  function sameDay(a, b) {
    return a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }

  // 春分の日（1980〜2099年の標準式）
  function vernalEquinoxDay(year) {
    return Math.floor(20.8431 + 0.242194 * (year - 1980) - Math.floor((year - 1980) / 4));
  }
  // 秋分の日（1980〜2099年の標準式）
  function autumnalEquinoxDay(year) {
    return Math.floor(23.2488 + 0.242194 * (year - 1980) - Math.floor((year - 1980) / 4));
  }

  // その年の「国民の祝日」（振替休日・国民の休日を除く祝日法第3条第1項の祝日）一覧
  function nationalHolidays(year) {
    var list = [];
    function add(month, day, name) { list.push({ date: new Date(year, month - 1, day), name: name }); }
    add(1, 1, '元日');
    add(1, nthWeekdayOfMonth(year, 1, 1, 2).getDate(), '成人の日');
    add(2, 11, '建国記念の日');
    add(2, 23, '天皇誕生日');
    add(3, vernalEquinoxDay(year), '春分の日');
    add(4, 29, '昭和の日');
    add(5, 3, '憲法記念日');
    add(5, 4, 'みどりの日');
    add(5, 5, 'こどもの日');
    add(7, nthWeekdayOfMonth(year, 7, 1, 3).getDate(), '海の日');
    add(8, 11, '山の日');
    add(9, nthWeekdayOfMonth(year, 9, 1, 3).getDate(), '敬老の日');
    add(9, autumnalEquinoxDay(year), '秋分の日');
    add(10, nthWeekdayOfMonth(year, 10, 1, 2).getDate(), 'スポーツの日');
    add(11, 3, '文化の日');
    add(11, 23, '勤労感謝の日');
    return list;
  }

  // 振替休日・国民の休日まで含めた、その年のすべての休日一覧
  function allHolidays(year) {
    var base = nationalHolidays(year);
    var byTime = {};
    base.forEach(function (h) { byTime[h.date.getTime()] = h.name; });

    // 振替休日: 祝日が日曜にあたる場合、その後の最初の平日（祝日でない日）を休日とする
    base.forEach(function (h) {
      if (h.date.getDay() === 0) {
        var d = new Date(h.date.getTime());
        do { d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1); }
        while (byTime[d.getTime()]);
        byTime[d.getTime()] = '振替休日';
      }
    });

    // 国民の休日: 前日・翌日がともに国民の祝日である平日
    var daysInYear = [];
    for (var m = 0; m < 12; m++) {
      var dim = new Date(year, m + 1, 0).getDate();
      for (var d = 1; d <= dim; d++) daysInYear.push(new Date(year, m, d));
    }
    daysInYear.forEach(function (d) {
      if (d.getDay() === 0 || byTime[d.getTime()]) return;
      var prev = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1);
      var next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
      var prevIsNational = base.some(function (h) { return sameDay(h.date, prev); });
      var nextIsNational = base.some(function (h) { return sameDay(h.date, next); });
      if (prevIsNational && nextIsNational) byTime[d.getTime()] = '国民の休日';
    });

    return Object.keys(byTime).sort().map(function (t) {
      return { date: new Date(Number(t)), name: byTime[t] };
    });
  }

  // 指定日の祝日名。祝日でなければ null。
  function holidayName(date) {
    var y = date.getFullYear();
    var found = null;
    [y - 1, y, y + 1].forEach(function (yy) {
      allHolidays(yy).forEach(function (h) {
        if (sameDay(h.date, date)) found = h.name;
      });
    });
    return found;
  }

  function isHoliday(date) { return holidayName(date) !== null; }

  // 期間 [start, end] 内の祝日一覧（両端を含む）
  function holidaysBetween(start, end) {
    var out = [];
    var y0 = start.getFullYear(), y1 = end.getFullYear();
    for (var y = y0; y <= y1; y++) {
      allHolidays(y).forEach(function (h) {
        if (h.date >= start && h.date <= end) out.push(h);
      });
    }
    return out.sort(function (a, b) { return a.date - b.date; });
  }

  return {
    nationalHolidays: nationalHolidays,
    allHolidays: allHolidays,
    holidayName: holidayName,
    isHoliday: isHoliday,
    holidaysBetween: holidaysBetween,
    vernalEquinoxDay: vernalEquinoxDay,
    autumnalEquinoxDay: autumnalEquinoxDay
  };
});
