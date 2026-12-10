// 日ごとのページの一覧。左のインデックスと各ページの前後のリンクはここから作る。
// 1 日 1 件。date（設定のタイムゾーンの日付）、title（その日の見出し、20 字前後）、summary（要点、60 字前後）、
// commits（その日のコミット数）、areas（領域ごとのコミット数。キーは history.config.json の areas）、
// features・bugs・decisions（ページに載せた件数）。並びは問わない（表示のときに並べ替える）。
// 行は collect.py setday で足す・置き換える（1 行に 1 件の JSON の形を保つ）。
window.HISTORY_DAYS = [
];
