/* Báo cáo 4 khía cạnh (report_version 3): Nội dung và cấu trúc · Độ trôi chảy · Cách truyền đạt · Ngôn ngữ cơ thể.
   Máy chủ trả sẵn feedback.dimensions; báo cáo cũ (và báo cáo mẫu) được chuyển đổi tại chỗ từ các trường cũ (legacyDims),
   không bịa thêm điểm hay nhận xét: phần nào không có dữ liệu thì ghi "chưa đủ dữ liệu". */
const DIM = {
  content: {vi:'Nội dung và cấu trúc', en:'Content & structure', tone:'mauve', icon:'doc'},
  fluency: {vi:'Độ trôi chảy', en:'Speech fluency', tone:'sand', icon:'mic'},
  delivery:{vi:'Cách truyền đạt', en:'Vocal delivery', tone:'teal', icon:'chart'},
  body:    {vi:'Ngôn ngữ cơ thể', en:'Body language', tone:'steel', icon:'user'},
};
const DIM_KEYS = Object.keys(DIM);
const DIM_HINT = {
  content: () => L('Logic, mở bài – thân bài – kết bài, bám chủ đề, lập luận và dẫn chứng.','Logic, introduction–body–conclusion, relevance, arguments and evidence.'),
  fluency: () => L('Từ đệm, lặp từ, ngập ngừng, ngắt nghỉ sai chỗ.','Fillers, repetition, hesitation, badly placed pauses.'),
  delivery:() => L('Tốc độ nói, thay đổi nhịp, ngắt nghỉ để nhấn ý.','Pace, changes of pace, pausing for emphasis.'),
  body:    () => L('Ánh mắt với camera, cử chỉ tay, tư thế, cử động thừa.','Eye contact with the camera, gestures, posture, distracting movement.'),
};
const DIM_REASON = {
  no_video: () => L('Bài ghi âm không có hình.','Audio-only recording.'),
  no_body_metrics: () => L('Chưa có số đo hình ảnh cho video này.','No video measurements for this recording.'),
  person_not_visible: () => L('Khuôn mặt ít xuất hiện trong khung hình.','Your face was rarely in frame.'),
  pitch_volume_not_measured: () => L('Chấm từ tốc độ và ngắt nghỉ; cao độ và âm lượng chưa được đo.','Scored from pace and pausing; pitch and volume are not measured yet.'),
  short_sample: () => L('Bài khá ngắn nên kết quả chỉ mang tính tham khảo.','The talk is short, so treat this as indicative.'),
  llm_unavailable: () => L('Chưa đánh giá được phần này.','This part could not be evaluated.'),
  legacy: () => L('Báo cáo cũ: điểm được quy đổi từ các tiêu chí trước đây.','Older report: score converted from the previous criteria.'),
};

/* Điểm một khía cạnh của buổi luyện (dùng cho trang tổng quan, so sánh): ưu tiên dim_* do máy chủ lưu, không có thì quy đổi từ tiêu chí cũ. */
function dimScore(s, k){
  const c = s.c || {};
  if(('dim_' + k) in c) return c['dim_' + k];
  const w = (pairs) => { const ok = pairs.filter(([v]) => v != null); const t = ok.reduce((a, [, x]) => a + x, 0); return t ? Math.round(ok.reduce((a, [v, x]) => a + v * x, 0) / t) : null; };
  if(k === 'content') return w([[c.content, .4], [c.structure, .35], [c.relevance, .25]]);
  if(k === 'fluency') return w([[c.fluency, .5], [c.filler, .5]]);
  if(k === 'delivery') return c.pace ?? null;
  return c.body ?? null;
}

/* Báo cáo cũ → cùng dạng với feedback.dimensions. Lời nhận xét lấy nguyên từ báo cáo cũ (đã escape → safe:true). */
function legacyDims(s){
  const R = s.report || {}, segs = R.segs || [];
  const MD = {content:'content', structure:'content', wording:'content', filler:'fluency', pause:'fluency', clarity:'fluency', pace:'delivery', emphasis:'delivery', body:'body'};
  const WD = {filler:'fluency', pace:'delivery', eye:'body'};
  const at = k => k != null && segs[k] ? segs[k].t : null;
  const fromMoment = (m, i) => ({what:m.what, why:m.why || '', how:m.redo || '', drill:m.drill || null, severity:.6 - i * .03, where:{start_sec:m.start_sec ?? null, end_sec:m.end_sec ?? null, quote:m.quote || null}});
  const fromWeak = (w, i) => { const t = weakText(w, s.goal); return {safe:true, what:t.title, why:t.detail, how:t.fix, drill:null, severity:.7 - i * .04, where:{start_sec:at(w.s), end_sec:null, quote:null}}; };
  const imp = {content:[], fluency:[], delivery:[], body:[]};
  (R.weak || []).forEach((w, i) => imp[w.cat === 'delivery' ? 'delivery' : WD[w.code] || 'content'].push(fromWeak(w, i)));
  (R.moments || []).forEach((m, i) => imp[MD[m.type] || 'content'].push(fromMoment(m, i)));
  const ev = {content:[], fluency:[], delivery:[], body:[]};
  Object.entries(s.reasons || {}).forEach(([k, r]) => { if(r && CRIT[k] && s.c[k] != null) ev.content.push({id:k, label:tx(CRIT[k]), value:s.c[k], unit:'/100', quote:r}); });
  if(s.fillers != null && s.kind !== 'script') ev.fluency.push({id:'filler_count', label:L('Tổng số từ đệm','Filler words'), value:s.fillers});
  if(R.pace && R.pace.length) ev.delivery.push({id:'wpm_per_minute', label:L('Tốc độ theo từng phút','Pace by minute'), value:R.pace.join(' · ')});
  const dims = {};
  DIM_KEYS.forEach(k => {
    const score = dimScore(s, k), none = score == null;
    dims[k] = {key:k, score, status:none ? 'unavailable' : k === 'delivery' ? 'partial' : 'ok', reason:none ? (k === 'body' ? (R.video ? 'no_body_metrics' : 'no_video') : 'llm_unavailable') : k === 'delivery' ? 'pitch_volume_not_measured' : null,
      summary:'', strengths:[], improvements:imp[k], recommendations:[], evidence:ev[k], components:[], unmeasured:k === 'delivery' ? ['pitch','volume'] : []};
  });
  if(R.bodyCoach && dims.body.score != null){ dims.body.summary = R.bodyCoach.summary || ''; dims.body.strengths = (R.bodyCoach.strengths || []).slice(0, 3); }
  const ranked = DIM_KEYS.filter(k => dims[k].improvements.length).sort((a, b) => (dims[a].score ?? 101) - (dims[b].score ?? 101));
  const improvements = ranked.slice(0, 3).map(k => ({...dims[k].improvements[0], dimension:k}));
  return {legacy:true, overall:{score:s.score ?? null, status:'ok'}, dimensions:dims, overview:{summary:s.summary || '', strengths:(s.strengths || []).slice(0, 3), improvements}};
}
const dimsOf = s => (s.report && s.report.dims) || legacyDims(s);

/* ---------- vẽ ---------- */
const dimName = k => tx(DIM[k]);
const fT = (f, x) => f.safe ? (x || '') : esc(x || '');
function whereHtml(R, w){
  if(!w || w.start_sec == null) return w && w.quote ? `<div class="quote">“${esc(w.quote)}”</div>` : '';
  const k = segIndexAt(R.segs || [], w.start_sec);
  return `<div class="find-where"><span class="m-time num">${fmtT(Math.round(w.start_sec))}${w.end_sec != null && w.end_sec - w.start_sec >= 2 ? '–' + fmtT(Math.round(w.end_sec)) : ''}</span>${k != null ? `<button class="btn-link" data-act="jump" data-to="seg-${k}">${L('Xem trong bản chép lời','Show in transcript')}</button>` : ''}</div>${w.quote ? `<div class="quote">“${esc(w.quote)}”</div>` : ''}`;
}
/* Một điểm cần cải thiện: cái gì · ở đâu · vì sao · sửa thế nào. */
function findingHtml(R, f, i, dimTag){
  return `<div class="find tone-${DIM[dimTag || 'content'] ? DIM[dimTag || 'content'].tone : 'coral'}"><span class="ix">${i + 1}</span><div style="min-width:0">
    ${dimTag ? `<span class="find-dim">${dimName(dimTag)}</span>` : ''}<h4>${fT(f, f.what)}</h4>${whereHtml(R, f.where)}
    ${f.why ? `<p class="muted"><b>${L('Vì sao quan trọng:','Why it matters:')}</b> ${fT(f, f.why)}</p>` : ''}
    ${f.how ? `<div class="fix"><b>${L('Cách sửa:','How to fix:')}</b><span>${fT(f, f.how)}</span></div>` : ''}
    ${f.drill ? `<div class="drill sm">${ic('mic',14)}<span>${fT(f, f.drill)}</span></div>` : ''}</div></div>`;
}
const listHtml = (items, icon) => `<ul class="unlock" style="margin-top:6px">${items.map(x => `<li>${ic(icon,16)}<span>${esc(x)}</span></li>`).join('')}</ul>`;
const statusChip = d => d.status === 'unavailable' ? `<span class="chip line">${L('Chưa đủ dữ liệu','Not enough data')}</span>` : d.status === 'partial' ? `<span class="chip warn">${L('Đánh giá một phần','Partly evaluated')}</span>` : '';
const scoreHtml = (v, size) => v == null ? `<div class="dim-na" style="width:${size}px;height:${size}px"><b>–</b></div>` : ring(v, size);

/* Tab Tổng quan: điểm tổng, 4 điểm khía cạnh, nhận xét ngắn, 3 điểm mạnh, 3 điểm cần cải thiện. */
function dimOverview(s, D, prev, sample){
  const R = s.report, ov = D.overview || {}, o = D.overall || {}, score = o.score;
  const prevScore = prev && prev.score;
  return `<div class="card rep-hero" id="rep-top"><div class="rep-top">${score == null ? scoreHtml(null, 168) : ring(score, 168, true)}<div style="min-width:0">
      <div class="chips" style="margin-bottom:12px">${score != null ? `<span class="chip blue">${L('Trình độ','Level')}: ${levelName(score)}</span>` : `<span class="chip line">${L('Chưa đủ dữ liệu để tính điểm tổng','Not enough data for an overall score')}</span>`}${score != null && prevScore != null ? `<span class="chip ${score >= prevScore ? 'good' : 'bad'}">${score >= prevScore ? '+' : ''}${score - prevScore} ${L('so với lần trước','vs. last time')}</span>` : ''}${o.status === 'partial' ? `<span class="chip warn" title="${esc(DIM_KEYS.filter(k => D.dimensions[k].status !== 'ok').map(k => dimName(k) + ': ' + (DIM_REASON[D.dimensions[k].reason] ? DIM_REASON[D.dimensions[k].reason]() : '')).join(' · '))}">${L('Điểm tổng tính trên phần đo được','Overall uses what was measured')}</span>` : ''}</div>
      ${ov.summary ? `<p style="font-size:15.5px">${esc(ov.summary)}</p>` : ''}
      <div class="dim-grid">${DIM_KEYS.map(k => { const d = D.dimensions[k]; return `<button class="dim-card tone-${DIM[k].tone}" data-act="rep-sec" data-to="rep-d-${k}"><span class="dc-k">${dimName(k)}</span><span class="dc-v num">${d.score == null ? '–' : d.score}<small>${d.score == null ? '' : '/100'}</small></span><span class="dc-s">${d.status === 'unavailable' ? L('Chưa đủ dữ liệu','Not enough data') : d.status === 'partial' ? L('Một phần','Partial') : ''}</span></button>`; }).join('')}</div>
    </div></div></div>
    ${D.legacy && s.server && !sample ? `<div class="mt">${alertBox('info', DIM_REASON.legacy())}</div>` : ''}
    <div class="grid g-2 mt">
      <div class="card"><h3>${L('Điểm mạnh','Strengths')}</h3>${(ov.strengths || []).length ? listHtml(ov.strengths, 'check') : `<p class="muted" style="margin-top:6px;font-size:14px">${L('Chưa ghi nhận điểm mạnh nổi bật.','No standout strengths recorded.')}</p>`}</div>
      <div class="card"><h3>${L('Cần cải thiện trước','Improve first')}</h3>${(ov.improvements || []).length ? `<div class="finds">${ov.improvements.map((f, i) => findingHtml(R, f, i, f.dimension)).join('')}</div>` : `<p class="muted" style="margin-top:6px;font-size:14px">${L('Không có lỗi lớn.','No major issues.')}</p>`}</div>
    </div>`;
}

/* Tab của một khía cạnh: điểm, nhận xét, điểm mạnh, điểm cần cải thiện, gợi ý luyện tập, bằng chứng (số đo, mốc thời gian, trích dẫn). */
function dimTab(s, D, k, extra, noEvidence){
  const d = D.dimensions[k], R = s.report;
  const ev = noEvidence ? [] : (d.evidence || []).filter(e => e.id !== 'rewrite');
  const evNum = ev.filter(e => e.start_sec == null && !e.quote), evAt = ev.filter(e => e.start_sec != null), evQ = ev.filter(e => e.start_sec == null && e.quote);
  const val = e => e.value == null ? '–' : `${esc(String(e.value))}${e.unit ? ` <small>${esc(e.unit)}</small>` : ''}`;
  return `<div class="card dim-head" id="rep-d-${k}"><div class="rep-top">${scoreHtml(d.score, 120)}<div style="min-width:0">
      <div class="chips" style="margin-bottom:8px"><span class="eyebrow">${dimName(k)}</span>${statusChip(d)}</div>
      <p class="muted" style="font-size:13.5px">${DIM_HINT[k]()}</p>
      ${d.summary ? `<p style="margin-top:10px">${esc(d.summary)}</p>` : ''}
      ${d.status !== 'ok' && DIM_REASON[d.reason] ? `<p class="hint" style="margin-top:8px">${ic('info',14)} ${DIM_REASON[d.reason]()}</p>` : ''}
    </div></div></div>
    ${d.strengths.length ? `<div class="card mt"><h3>${L('Điểm mạnh','Strengths')}</h3>${listHtml(d.strengths, 'check')}</div>` : ''}
    ${d.improvements.length ? `<div class="card mt"><h3>${L('Điểm cần cải thiện','Areas to improve')}</h3><div class="sub">${L('Mỗi điểm gồm: chuyện gì xảy ra, ở đâu, vì sao quan trọng và cách sửa.','Each item: what happened, where, why it matters and how to fix it.')}</div><div class="finds">${d.improvements.map((f, i) => findingHtml(R, f, i)).join('')}</div></div>`
      : d.status !== 'unavailable' ? `<div class="card mt"><h3>${L('Điểm cần cải thiện','Areas to improve')}</h3><p class="muted" style="margin-top:6px;font-size:14px">${L('Không phát hiện vấn đề đáng kể ở phần này.','No significant issues found here.')}</p></div>` : ''}
    ${d.recommendations.length ? `<div class="card mt"><h3>${L('Gợi ý luyện tập','Practice recommendations')}</h3>${listHtml(d.recommendations, 'mic')}</div>` : ''}
    ${extra || ''}
    ${ev.length ? `<div class="card mt"><h3>${L('Bằng chứng','Evidence')}</h3><div class="sub">${L('Số đo và trích dẫn từ chính bài nói của bạn.','Measurements and quotes from your own talk.')}</div>
      ${evNum.length ? `<div class="kv">${evNum.map(e => `<span>${esc(e.label)}</span><b class="num">${val(e)}</b>`).join('')}</div>` : ''}
      ${evQ.length ? `<div class="reasons" style="margin-top:12px">${evQ.map(e => `<details><summary><span>${esc(e.label)}</span><b class="num">${val(e)}</b></summary><p>${esc(e.quote)}</p></details>`).join('')}</div>` : ''}
      ${evAt.length ? `<div class="tl-list" style="margin-top:12px">${evAt.map(e => { const j = segIndexAt(R.segs || [], e.start_sec); return `<button class="tl-item" ${j != null ? `data-act="jump" data-to="seg-${j}"` : ''}><span class="num muted">${fmtT(Math.round(e.start_sec))}</span><span class="dot" style="background:var(--t, var(--blue))"></span><span>${esc(e.label)}: <b>${val(e)}</b>${e.quote ? ` · “${esc(e.quote.slice(0, 80))}${e.quote.length > 80 ? '…' : ''}”` : ''}</span></button>`; }).join('')}</div>` : ''}
    </div>` : ''}`;
}

/* Các tab khía cạnh của báo cáo bài nói. Tận dụng thành phần sẵn có: biểu đồ tốc độ (truyền đạt), số đo cơ thể (ngôn ngữ cơ thể), gợi ý viết lại (nội dung). */
function dimSections(s, D, sample){
  const R = s.report;
  const rewrites = R.rewrites && R.rewrites.length ? `<div class="card mt"><h3>${L('Diễn đạt tốt hơn','Say it better')}</h3><div class="sub">${L('Gợi ý viết lại một số câu','Suggested rewrites')}</div><div style="margin-top:10px">${R.rewrites.map(w => `<div class="rewrite"><div class="old"><small>${L('Bạn đã nói','You said')}</small>${esc(w.old)}</div><div class="new"><small>${L('Thử nói','Try')}</small>${esc(w.neu)}</div></div>`).join('')}</div></div>` : '';
  const pace = R.pace && R.pace.length ? `<div class="card mt"><h3>${L('Tốc độ theo thời gian','Pace over time')}</h3><div class="sub">${paceSub(s.lang, R.paceRange)}</div><div style="margin-top:10px">${paceChart(R.pace, R.paceRange)}</div></div>` : '';
  const body = s.server && R.bodyM && D.dimensions.body.status !== 'unavailable' ? `<div class="mt">${bodyCard(R, s, true)}</div>`
    : D.dimensions.body.status === 'unavailable' && !sample && !R.video ? `<div class="mt"><button class="btn btn-outline btn-sm" data-act="retry" data-id="${s.id}" data-kind="video">${L('Luyện lại bằng video','Practise again on video')}</button></div>` : '';
  return {
    'rep-d-content': dimTab(s, D, 'content', rewrites),
    'rep-d-fluency': dimTab(s, D, 'fluency', ''),
    'rep-d-delivery': dimTab(s, D, 'delivery', pace),
    'rep-d-body': dimTab(s, D, 'body', body, !!(s.server && R.bodyM)), // số đo đã có trong thẻ "Số đo chi tiết", không lặp lại
  };
}
