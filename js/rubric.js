/* Thang điểm 100 (22 tiêu chí) của máy chủ: feedback.rubric (scoring/scoring_config.yaml ở repo backend).
   Chỉ hiển thị; mọi con số do máy chủ tính. Tiêu chí chưa đo được ghi rõ lý do, không hiện điểm giả. */

const RB_LEVEL = {excellent:['good', () => L('Xuất sắc','Excellent')], good:['good', () => L('Tốt','Good')], fair:['warn', () => L('Khá','Fair')], needs_work:['bad', () => L('Cần luyện thêm','Needs work')]};
const RB_MODE = {presentation:() => L('Thuyết trình','Presentation'), pitching:() => L('Gọi vốn','Pitching'), reporting:() => L('Báo cáo','Reporting'), debating:() => L('Tranh biện','Debating')};
const RB_GROUP = {A_posture:() => L('Tư thế','Posture'), B_body_language:() => L('Ngôn ngữ cơ thể','Body language'), C_eye_contact:() => L('Giao tiếp bằng mắt','Eye contact'), D_voice:() => L('Giọng nói','Voice & speech'), E_presence:() => L('Phong thái','Presence'), F_content:() => L('Nội dung và cấu trúc','Content & structure')};
const RB_CRIT = {
  A1:() => L('Thẳng lưng, không gù','Upright posture'), A2:() => L('Vai và đầu cân bằng','Balanced shoulders & head'), A3:() => L('Đứng vững, không đung đưa','Grounded stance'),
  B1:() => L('Cử chỉ tay hỗ trợ lời nói','Supporting hand gestures'), B2:() => L('Biểu cảm gương mặt','Facial expression'), B3:() => L('Tư thế mở','Open posture'), B4:() => L('Không bồn chồn','No fidgeting'),
  C1:() => L('Tỉ lệ nhìn người nghe','Eye contact ratio'), C2:() => L('Phân bổ ánh mắt khắp phòng','Gaze across the room'), C3:() => L('Ánh mắt ổn định','Gaze stability'),
  D1:() => L('Tốc độ nói','Speaking rate'), D2:() => L('Từ đệm','Filler words'), D3:() => L('Ngữ điệu và nhấn nhá','Intonation & emphasis'), D4:() => L('Ngắt nghỉ và nhịp','Pausing & rhythm'), D5:() => L('Rõ lời và âm lượng','Clarity & volume'),
  E1:() => L('Tự tin và năng lượng','Confidence & energy'), E2:() => L('Làm chủ khung hình','Command of the frame'), E3:() => L('Kết nối với người nghe','Audience connection'),
  F1:() => L('Mở bài cuốn hút','Engaging opening'), F2:() => L('Cấu trúc logic','Logical structure'), F3:() => L('Kết bài rõ ràng','Clear conclusion'), F4:() => L('Quản lý thời gian','Time management'),
};
/* [nhãn, kiểu định dạng] */
const RB_METRIC = {
  slouch_time_ratio:[() => L('thời gian gù lưng','time slouching'), 'pct'], tilt_time_ratio:[() => L('thời gian nghiêng vai/đầu','time tilted'), 'pct'], shrugs_per_min:[() => L('nhún vai','shrugs'), 'perMin'],
  sway_time_ratio:[() => L('thời gian đung đưa','time swaying'), 'pct'], active_gesture_ratio:[() => L('thời gian có cử chỉ tay','time gesturing'), 'pct'],
  gesture_speech_sync:[() => L('cử chỉ khớp nhấn giọng','gestures on vocal emphasis'), 'pct'], gesture_variety:[() => L('số kiểu cử chỉ','gesture types'), 'num'],
  smile_ratio:[() => L('thời gian mỉm cười','time smiling'), 'pct'], expression_variability:[() => L('độ thay đổi biểu cảm','expression variability'), 'num'], frown_ratio:[() => L('thời gian cau mày','time frowning'), 'pct'],
  closed_posture_ratio:[() => L('thời gian tư thế đóng','time in closed posture'), 'pct'], fidget_events_per_min:[() => L('lần bồn chồn','fidgets'), 'perMin'],
  audience_gaze_ratio:[() => L('thời gian nhìn camera/người nghe','time looking at the audience'), 'pct'], down_gaze_ratio:[() => L('thời gian nhìn xuống','time looking down'), 'pct'],
  min_zone_share:[() => L('vùng được nhìn ít nhất','least-watched zone'), 'pct'], max_zone_share:[() => L('vùng được nhìn nhiều nhất','most-watched zone'), 'pct'],
  median_fixation_s:[() => L('mỗi lần giữ ánh mắt (trung vị)','median gaze hold'), 'sec'], max_fixation_s:[() => L('lần giữ ánh mắt lâu nhất','longest gaze hold'), 'sec'],
  windows_in_range_ratio:[() => L('đoạn 30 giây có tốc độ vừa phải','30-second stretches at a good pace'), 'pct'], rate_drift:[() => L('thay đổi tốc độ nửa sau so với nửa đầu','pace change, 2nd half vs 1st'), 'pct'],
  fillers_per_min:[() => L('từ đệm và lặp từ','fillers and repeats'), 'perMin'],
  phrase_pitch_std_semitones:[() => L('độ lên xuống giọng','pitch variation'), 'semi'], emphasis_alignment:[() => L('từ khóa được nhấn','key words emphasised'), 'pct'],
  boundary_pause_ratio:[() => L('chỗ ngắt đúng cuối câu','pauses at sentence ends'), 'pct'], intentional_pauses_per_min:[() => L('ngắt nghỉ có chủ đích','intentional pauses'), 'perMin'], long_silence_count:[() => L('lần im lặng trên 4 giây','silences over 4 s'), 'num'],
  asr_confidence_mean:[() => L('độ rõ lời (theo AI nghe)','clarity (speech recognition)'), 'pct'], sentence_end_volume_drop_db:[() => L('giọng nhỏ dần cuối câu','volume drop at sentence ends'), 'db'],
  energy_retention:[() => L('năng lượng nửa sau so với nửa đầu','energy, 2nd half vs 1st'), 'pct'], self_deprecation_count:[() => L('câu tự hạ thấp mình / xin lỗi','self-deprecating sentences'), 'num'], voice_tremor:[() => L('độ run giọng','voice tremor'), 'num'],
  centered_ratio:[() => L('thời gian ở giữa khung hình','time centred in frame'), 'pct'],
  llm_connection_score:[() => L('điểm kết nối (AI chấm)','connection score (AI)'), 'ten'], llm_opening_score:[() => L('điểm mở bài (AI chấm)','opening score (AI)'), 'ten'],
  llm_structure_score:[() => L('điểm cấu trúc (AI chấm)','structure score (AI)'), 'ten'], key_point_coverage:[() => L('ý chính trong kịch bản đã nói','script key points covered'), 'pct'],
  llm_conclusion_score:[() => L('điểm kết bài (AI chấm)','conclusion score (AI)'), 'ten'], duration_deviation:[() => L('lệch so với thời lượng gợi ý','off the suggested length'), 'pct'],
};
const r1 = v => Math.round(v * 10) / 10;
function rbValue(id, v){
  if(v == null) return '–';
  const k = (RB_METRIC[id] || [])[1];
  return k === 'pct' ? `${Math.round(v * 100)}%` : k === 'perMin' ? `${r1(v)}${L('/phút','/min')}` : k === 'sec' ? `${r1(v)} ${L('giây','s')}` : k === 'ten' ? `${r1(v)}/10` : k === 'semi' ? `${r1(v)} ${L('cung','st')}` : k === 'db' ? `${r1(v)} dB` : `${r1(v)}`;
}
function rbCritWhy(c, rb){
  if(c.reason === 'tbd') return rb.language === 'vi' ? L('Đang hiệu chỉnh cho tiếng Việt, tạm chưa chấm','Being calibrated for Vietnamese, not scored yet') : L('Đang hiệu chỉnh, tạm chưa chấm','Being calibrated, not scored yet');
  if(c.reason === 'context') return L('Không áp dụng khi quay trước camera','Not used for camera recordings');
  if(c.reason === 'group_gate') return L('Không thấy rõ bạn trong khung hình','You were not clearly in frame');
  if(c.reason === 'low_snr') return L('Micro nhiều tạp âm nên không chấm (không trừ điểm)','Too much mic noise, so not scored (no penalty)');
  return rbVision(c.group) && (rb.warnings || []).includes('no_video') ? L('Cần quay video','Needs a video recording') : L('Chưa đo được, sẽ có ở bản sau','Not measured yet, coming later');
}
const rbVision = g => g === 'A_posture' || g === 'B_body_language' || g === 'C_eye_contact';
function rbGroupWhy(gid, rb){
  const cs = Object.values(rb.criteria).filter(c => c.group === gid);
  if(cs.length && cs.every(c => c.reason === 'group_gate')) return L('không thấy rõ bạn trong khung hình','you were not clearly in frame');
  if(rbVision(gid) && (rb.warnings || []).includes('no_video')) return L('bài chỉ có âm thanh','audio only');
  return L('chưa đo được','not measured yet');
}
function rbEvidence(e){
  const n = String(e.note || ''), i = n.indexOf(': ');
  const base = {looking_down:L('Nhìn xuống','Looking down'), off_frame:L('Ra khỏi khung hình','Out of frame'), looking_away:L('Nhìn sang bên','Looking away'), long_silence:L('Im lặng lâu','Long silence'),
    slouching:L('Gù lưng','Slouching'), tilted:L('Nghiêng vai/đầu','Tilted'), swaying:L('Đung đưa','Swaying'), arms_crossed:L('Khoanh tay','Arms crossed'), hands_clasped_low_front:L('Hai tay đan trước bụng','Hands clasped in front'), closed:L('Tư thế đóng','Closed posture')}[n];
  if(base) return base;
  if(i < 0) return esc(n);
  const kind = n.slice(0, i), text = n.slice(i + 2);
  return kind === 'filler' ? `${L('Từ đệm','Filler')} “${esc(text)}”` : `“${esc(text)}”`;
}
const RB_SUGG = {E3:'e3', F1:'f1', F2:'f2', F3:'f3'};

function rubricCard(R, s){
  const rb = R.rubric, crit = rb.criteria || {}, groups = rb.groups || {}, meta = rb.meta || {};
  const lv = RB_LEVEL[rb.level], total = rb.total == null ? null : Math.round(rb.total);
  const notScored = Object.entries(groups).filter(([, g]) => g.status === 'not_scored' && g.max > 0);
  const sugg = (meta.rubric_llm && meta.rubric_llm.suggestions) || {};
  const jumpBtn = t => { const k = segIndexAt(R.segs, t); return k != null ? `<button class="btn-link num" data-act="jump" data-to="seg-${k}">${fmtT(t)}</button>` : `<span class="num muted">${fmtT(t)}</span>`; };
  const worstMetric = c => Object.entries(c.metrics || {}).filter(([, m]) => m.score != null).sort((a, b) => a[1].score - b[1].score)[0];

  const hero = `<div class="card" id="rep-rubric"><div class="rep-top">${total == null ? '' : ring(total, 140)}<div style="min-width:0">
      <div class="chips" style="margin-bottom:10px">${lv ? `<span class="chip ${lv[0]}">${lv[1]()}</span>` : ''}${RB_MODE[rb.mode] ? `<span class="chip line">${L('Trọng số','Weights')}: ${RB_MODE[rb.mode]()}</span>` : ''}${meta.mode_from_goal && meta.mode_from_goal.mapped ? `<span class="chip line">${L('Phỏng vấn dùng trọng số thuyết trình','Interview uses presentation weights')}</span>` : ''}</div>
      <h3>${L('Thang điểm 100 theo 22 tiêu chí','100-point rubric, 22 criteria')}</h3>
      <p class="muted" style="margin-top:6px;font-size:14px">${total == null ? L('Bài này chưa đủ dữ liệu để chấm theo thang 100.','Not enough data to score this talk on the rubric.') : L('Mỗi nhóm có số điểm tối đa riêng. Điểm do máy đo và AI chấm theo cùng một thang cố định, nên có thể so sánh giữa các lần luyện.','Each group has its own maximum. Measurements and AI scores follow one fixed rubric, so you can compare across practice sessions.')}</p>
    </div></div>
    ${notScored.length ? `<div style="margin-top:14px">${alertBox('warn', L(`Chưa chấm: ${notScored.map(([gid]) => `${RB_GROUP[gid] ? RB_GROUP[gid]() : gid} (${rbGroupWhy(gid, rb)})`).join(', ')}. Tổng điểm được tính lại trên phần đã chấm.`, `Not scored: ${notScored.map(([gid]) => `${RB_GROUP[gid] ? RB_GROUP[gid]() : gid} (${rbGroupWhy(gid, rb)})`).join(', ')}. The total is rescaled over the parts that were scored.`))}</div>` : ''}
    ${(rb.warnings || []).includes('low_snr') ? `<div style="margin-top:10px">${alertBox('warn', L('Micro có nhiều tạp âm. Phần rõ lời không bị trừ điểm, nhưng lần sau hãy thử chỗ yên tĩnh hơn.','Your mic picked up a lot of noise. Clarity was not penalised, but try a quieter place next time.'))}</div>` : ''}
  </div>`;

  const top = (rb.top_improvements || []).filter(t => crit[t.criterion]);
  const topHtml = top.length ? `<div class="card mt"><h3>${L('Chỗ dễ lấy thêm điểm nhất','Where you can gain the most')}</h3><div class="sub">${L('Xếp theo số điểm đang bị mất','Ordered by points lost')}</div>
    <div class="rb-top">${top.map((t, i) => { const c = crit[t.criterion], wm = worstMetric(c), sg = RB_SUGG[t.criterion] && sugg[RB_SUGG[t.criterion]];
      return `<div class="rb-top-i"><span class="ix">${i + 1}</span><div style="min-width:0"><div class="rb-top-h"><b>${RB_CRIT[t.criterion] ? RB_CRIT[t.criterion]() : esc(c.name)}</b><span class="chip bad num">+${r1(t.points_lost)} ${L('điểm','pts')}</span></div>
        ${wm ? `<p class="muted">${(RB_METRIC[wm[0]] || [() => wm[0]])[0]()}: <b class="num">${rbValue(wm[0], wm[1].value)}</b></p>` : ''}${sg ? `<div class="fix"><b>${L('Gợi ý:','Tip:')}</b><span>${esc(sg)}</span></div>` : ''}</div></div>`; }).join('')}</div></div>` : '';

  const order = Object.keys(groups);
  const groupHtml = order.map(gid => {
    const g = groups[gid], ids = Object.keys(crit).filter(id => crit[id].group === gid), pct = g.points != null && g.max ? Math.round(g.points / g.max * 100) : null;
    return `<div class="card mt rb-group"><div class="rb-g-head"><h3>${RB_GROUP[gid] ? RB_GROUP[gid]() : esc(g.name)}</h3>${g.status === 'scored' ? `<span class="num"><b>${r1(g.points)}</b><span class="muted"> / ${r1(g.max)}</span></span>` : `<span class="muted" style="font-size:13px">${L('Chưa chấm','Not scored')} · ${rbGroupWhy(gid, rb)}</span>`}</div>
      ${pct != null ? `<div class="track" style="margin-top:8px"><b class="${bCls(pct)}" style="width:${pct}%"></b></div>` : ''}
      <div class="rb-crits">${ids.map(id => { const c = crit[id], name = RB_CRIT[id] ? RB_CRIT[id]() : esc(c.name);
        if(c.status !== 'scored') return `<div class="rb-crit off"><span class="rb-id num">${id}</span><span class="rb-name">${name}</span><span class="rb-why">${rbCritWhy(c, rb)}</span></div>`;
        const ms = Object.entries(c.metrics || {}), ev = (c.evidence || []).slice(0, 8);
        return `<details class="rb-crit"><summary><span class="rb-id num">${id}</span><span class="rb-name">${name}</span><span class="track"><b class="${bCls(c.score * 10)}" style="width:${c.score * 10}%"></b></span><b class="num rb-sc">${r1(c.score)}<small>/10</small></b><span class="num muted rb-pts">${r1(c.points)}/${r1(c.weight)} ${L('đ','pts')}</span></summary>
          <div class="rb-detail"><table class="rb-m"><tbody>${ms.map(([mid, m]) => `<tr class="${m.status === 'scored' ? '' : 'off'}"><td>${(RB_METRIC[mid] || [() => mid])[0]()}</td><td class="num">${rbValue(mid, m.value)}</td><td class="num">${m.status === 'scored' ? `${r1(m.score)}/10` : `<span class="muted">${m.reason === 'tbd' ? L('đang hiệu chỉnh','calibrating') : m.reason === 'no_user_script' ? L('cần kịch bản','needs a script') : L('chưa đo','not measured')}</span>`}</td></tr>`).join('')}</tbody></table>
          ${ev.length ? `<div class="rb-ev">${ev.map(e => `<div>${jumpBtn(e.t_start)}<span>${rbEvidence(e)}</span></div>`).join('')}</div>` : ''}
          ${RB_SUGG[id] && sugg[RB_SUGG[id]] ? `<div class="fix"><b>${L('Gợi ý:','Tip:')}</b><span>${esc(sugg[RB_SUGG[id]])}</span></div>` : ''}</div></details>`; }).join('')}</div></div>`;
  }).join('');

  const prox = meta.proxies || [];
  const foot = `<p class="muted rb-foot">${L(`Thang điểm phiên bản ${esc(rb.rubric_version || '')}.`, `Rubric version ${esc(rb.rubric_version || '')}.`)}${prox.length ? ' ' + L('Một số chỉ số đang được ước lượng gần đúng (cử chỉ tay, việc nhận diện người trong khung hình) và sẽ chính xác hơn ở bản sau.', 'Some measurements are approximations for now (hand gestures, detecting you in frame) and will get more precise.') : ''}</p>`;
  return hero + topHtml + groupHtml + foot;
}
