/*
 * Ngôn ngữ cơ thể đo NGAY TRÊN TRÌNH DUYỆT bằng MediaPipe (video không gửi đi để phân tích, chỉ gửi các con số).
 * Mô hình (~10 MB, tải một lần rồi trình duyệt lưu đệm): nhận diện khuôn mặt (hướng đầu, ánh mắt, nụ cười)
 * và tư thế (vai, cổ tay). Mỗi ~200 ms lấy một mẫu; kết quả khớp BodyMetricsSchema ở máy chủ.
 *
 *   await Body.load();                 // tải mô hình (gọi sớm khi người dùng chọn quay video)
 *   const t = Body.track(() => videoEl); t.pause(true|false); const metrics = t.stop();
 */
const MP_VER = '1.2.3';
const MP_CDN = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VER}`;
const MP_FACE = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
const MP_POSE = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

/* Ngưỡng. Ánh mắt: đầu quay ngang < 20°, cúi/ngẩng < 15°, và mắt không liếc xuống/sang rõ rệt (blendshape < 0,55). */
/* gesture: cổ tay di chuyển nhanh hơn 0,8 lần bề rộng vai mỗi giây. sampleMs: khoảng lấy mẫu tối thiểu; máy chậm thì giãn ra (tối đa 1 giây). */
const BODY_T = {sampleMs:200, maxMs:1000, yaw:20, pitch:15, look:.55, smile:.4, gesture:.8, sway:.22, awayMin:3, vis:.65};

const Body = {
  state:'idle', err:null, face:null, pose:null, _p:null,
  load(){
    if(this._p) return this._p;
    this.state = 'loading';
    this._p = (async () => {
      const v = await import(`${MP_CDN}/vision_bundle.mjs`);
      const fs = await v.FilesetResolver.forVisionTasks(`${MP_CDN}/wasm`);
      const make = delegate => Promise.all([
        v.FaceLandmarker.createFromOptions(fs, {baseOptions:{modelAssetPath:MP_FACE, delegate}, runningMode:'VIDEO', numFaces:1, outputFaceBlendshapes:true, outputFacialTransformationMatrixes:true}),
        v.PoseLandmarker.createFromOptions(fs, {baseOptions:{modelAssetPath:MP_POSE, delegate}, runningMode:'VIDEO', numPoses:1}),
      ]);
      try { [this.face, this.pose] = await make('GPU'); } catch(e){ [this.face, this.pose] = await make('CPU'); }
      this.state = 'ready';
    })().catch(e => { this.state = 'error'; this.err = e; this._p = null; throw e; });
    return this._p;
  },
  /* offsetMs: thời gian bản ghi đã chạy khi bắt đầu đo (mô hình tải xong sau khi đã bấm ghi), để mốc giây khớp với bản chép lời. */
  track(getVideo, offsetMs = 0){ return new BodyTracker(getVideo, offsetMs); },
};

class BodyTracker {
  constructor(getVideo, offsetMs){
    this.getVideo = getVideo; this.activeMs = offsetMs; this.last = performance.now(); this.paused = false; this.lastTs = 0; this.cost = 30; this.stopped = false;
    Object.assign(this, {n:0, face:0, eye:0, down:0, smile:0, hands:0, tiltSum:0, tiltN:0, onsets:0, shifts:0, inGesture:false, wrists:null, anchorX:null});
    this.sec = []; // mỗi giây: [số mẫu, số mẫu nhìn camera, có cử chỉ, kiểu rời mắt chủ yếu]
    this.awayRun = 0; this.slow = 0;
    this.loop();
  }
  /* Lấy mẫu theo chuỗi setTimeout: nghỉ ít nhất gấp 3 lần thời gian xử lý một mẫu, để không chiếm quá ~25% luồng chính trên máy yếu. */
  loop(){
    if(this.stopped) return;
    this.timer = setTimeout(() => { this.sample(); this.loop(); }, Math.min(BODY_T.maxMs, Math.max(BODY_T.sampleMs, this.cost * 3)));
  }
  pause(p){ this.paused = p; this.last = performance.now(); }
  /* Thời gian tính theo bản ghi (không tính lúc tạm dừng) để khớp mốc giây của bản chép lời. */
  sample(){
    const now = performance.now(), dt = now - this.last; this.last = now;
    if(this.paused) return;
    this.activeMs += dt;
    const video = this.getVideo();
    if(!video || video.readyState < 2 || document.hidden || !Body.face) return;
    const ts = Math.max(this.lastTs + 1, Math.round(now)); this.lastTs = ts;  // MediaPipe cần mốc thời gian tăng dần
    const t0 = performance.now();
    let f, p;
    try { f = Body.face.detectForVideo(video, ts); p = Body.pose.detectForVideo(video, ts).landmarks?.[0]; } catch(e){ return; }
    const c = performance.now() - t0; this.cost = this.cost * .7 + c * .3; if(c > 120) this.slow++;
    this.n++;
    const s = Math.floor(this.activeMs / 1000), cell = this.sec[s] || (this.sec[s] = [0, 0, 0, null]);
    cell[0]++;
    let eye = 0, away = 'off';
    const m = f.facialTransformationMatrixes?.[0]?.data;
    if(m){
      this.face++;
      const yaw = Math.atan2(m[8], m[10]) * 180 / Math.PI, pitch = Math.asin(Math.max(-1, Math.min(1, -m[9]))) * 180 / Math.PI;
      const bs = {}; (f.faceBlendshapes?.[0]?.categories || []).forEach(c => { bs[c.categoryName] = c.score; });
      const lookDown = ((bs.eyeLookDownLeft || 0) + (bs.eyeLookDownRight || 0)) / 2;
      const lookSide = Math.max(((bs.eyeLookOutLeft || 0) + (bs.eyeLookInRight || 0)) / 2, ((bs.eyeLookInLeft || 0) + (bs.eyeLookOutRight || 0)) / 2);
      const headDown = pitch > BODY_T.pitch, headSide = Math.abs(yaw) > BODY_T.yaw;
      if(!headDown && !headSide && pitch > -BODY_T.pitch && lookDown < BODY_T.look && lookSide < BODY_T.look){ eye = 1; this.eye++; away = null; }
      else away = headDown || lookDown >= BODY_T.look ? 'down' : 'side';
      if(away === 'down') this.down++;
      if(((bs.mouthSmileLeft || 0) + (bs.mouthSmileRight || 0)) / 2 > BODY_T.smile) this.smile++;
    }
    if(eye) cell[1]++; else cell[3] = away;
    this.awayRun = eye ? 0 : this.awayRun + dt;
    if(p){
      const [ls, rs, lw, rw] = [p[11], p[12], p[15], p[16]];
      if(ls && rs && (ls.visibility ?? 1) > .5 && (rs.visibility ?? 1) > .5){
        const sw = Math.max(.05, Math.hypot(rs.x - ls.x, rs.y - ls.y)), deg = Math.abs(Math.atan2(rs.y - ls.y, rs.x - ls.x) * 180 / Math.PI);
        this.tiltSum += deg > 90 ? 180 - deg : deg; this.tiltN++;
        /* Đung đưa: tâm vai lệch quá 22% bề rộng vai so với vị trí neo → tính một lần đổi tư thế, rồi neo lại. */
        const cx = (ls.x + rs.x) / 2;
        if(this.anchorX == null) this.anchorX = cx; else if(Math.abs(cx - this.anchorX) / sw > BODY_T.sway){ this.shifts++; this.anchorX = cx; }
        /* Chỉ tin cổ tay thấy rõ và nằm trong khung hình (mô hình hay "đoán" vị trí tay ngoài khung, gây cử chỉ ảo). */
        const seen = w => w && (w.visibility ?? 0) > BODY_T.vis && w.x > .02 && w.x < .98 && w.y > .02 && w.y < .98;
        const WL = seen(lw) ? lw : null, WR = seen(rw) ? rw : null;
        if(WL || WR){
          this.hands++;
          const cur = {L:WL, R:WR}, prev = this.wrists, sec = Math.max(.05, dt / 1000);
          const sp = k => prev && cur[k] && prev[k] ? Math.hypot(cur[k].x - prev[k].x, cur[k].y - prev[k].y) / sw / sec : 0;
          if(Math.max(sp('L'), sp('R')) > BODY_T.gesture){ cell[2] = 1; if(!this.inGesture) this.onsets++; this.inGesture = true; } else this.inGesture = false;
          this.wrists = {L:WL && {x:WL.x, y:WL.y}, R:WR && {x:WR.x, y:WR.y}};
        } else { this.wrists = null; this.inGesture = false; }
      }
    }
  }
  stop(){
    this.stopped = true; clearTimeout(this.timer);
    const dur = Math.max(1, this.activeMs / 1000), min = dur / 60, n = Math.max(1, this.n), fn = Math.max(1, this.face), r = x => Math.round(x * 1000) / 1000;
    /* Dòng thời gian 1 mẫu/giây (tối đa 600 điểm: bài dài thì gộp nhiều giây thành một điểm). */
    const secs = this.sec.map((c, t) => c && c[0] ? {t, eye:c[1] * 2 >= c[0] ? 1 : 0, gesture:c[2] ? 1 : 0, away:c[3]} : null).filter(Boolean);
    const step = Math.max(1, Math.ceil(secs.length / 600)), timeline = [];
    for(let i = 0; i < secs.length; i += step){ const g = secs.slice(i, i + step); timeline.push({t:g[0].t, eye:g.filter(x => x.eye).length * 2 >= g.length ? 1 : 0, gesture:g.some(x => x.gesture) ? 1 : 0}); }
    /* Các quãng rời mắt liên tục ≥ 3 giây, kèm kiểu (nhìn xuống / sang bên / ra khỏi khung hình). */
    const awayIntervals = []; let cur = null;
    secs.forEach(x => {
      if(!x.eye){ if(cur && x.t - cur.to <= 1){ cur.to = x.t + 1; cur.k[x.away || 'off'] = (cur.k[x.away || 'off'] || 0) + 1; } else { if(cur) awayIntervals.push(cur); cur = {from:x.t, to:x.t + 1, k:{[x.away || 'off']:1}}; } }
    });
    if(cur) awayIntervals.push(cur);
    const away = awayIntervals.filter(a => a.to - a.from >= BODY_T.awayMin).slice(0, 40).map(a => ({from:a.from, to:a.to, kind:Object.entries(a.k).sort((x, y) => y[1] - x[1])[0][0]}));
    return {
      version:1, durationSec:Math.min(3600, Math.round(dur)), samples:Math.min(100000, n),
      eyeContactRatio:r(this.eye / n), handsVisibleRatio:r(this.hands / n), smileRatio:r(this.smile / fn),
      gestureRatePerMin:Math.min(200, Math.round(this.onsets / min * 10) / 10), postureShiftsPerMin:Math.min(120, Math.round(this.shifts / min * 10) / 10),
      avgShoulderTiltDeg:this.tiltN ? Math.round(this.tiltSum / this.tiltN * 10) / 10 : 0,
      faceVisibleRatio:r(this.face / n), lookDownRatio:r(this.down / n), awayIntervals:away, timeline,
    };
  }
  dispose(){ this.stopped = true; clearTimeout(this.timer); }
}
