(function () {
  var CLIPS_DIR = 'static/videos/islspot/';

  var root = document.getElementById('islspot');
  var box = document.getElementById('islspot_box');
  var video = document.getElementById('islspot_video');
  var bar = document.getElementById('islspot_bar');
  var playBtn = document.getElementById('islspot_play');
  var nowGloss = document.getElementById('islspot_now');
  var sideList = document.getElementById('islspot_side_list');
  var overPanel = document.getElementById('islspot_over');
  var overList = document.getElementById('islspot_over_list');

  var units = [];
  var at = 0;
  var unit = null;
  var requested = false;

  function requestClip() {
    if (requested) return;
    requested = true;
    escLoadClip(box, CLIPS_DIR + unit.id + '.mp4', 'big on-clip');
  }

  function seek(t) {
    requestClip();
    if (video.readyState >= 1) {
      video.currentTime = t;
      return;
    }
    video.addEventListener('loadedmetadata', function () { video.currentTime = t; }, {once: true});
  }

  function showGlossRows(target) {
    target.textContent = '';
    unit.marks.forEach(function (mark, i) {
      var row = escEl('div', 'esc-gloss-row');
      row.dataset.index = i;
      row.appendChild(escEl('span', 't', mark.t.toFixed(1) + ' s'));
      row.appendChild(mark.sign_id ? escEl('a', '', mark.gloss) : escEl('span', 'unbound', mark.gloss));
      row.onclick = function () {
        overPanel.hidden = true;
        seek(mark.t);
      };
      target.appendChild(row);
    });
  }

  function showUnit(index) {
    at = index;
    unit = units[at];
    requested = false;
    video.pause();
    video.removeAttribute('src');
    video.poster = CLIPS_DIR + unit.id + '.jpg';
    video.load();
    escClearBox(box);
    overPanel.hidden = true;
    escShowCaption(document.getElementById('islspot_caption'), unit.caption, '');
    bar.querySelectorAll('.esc-bar-tick').forEach(function (tick) { tick.remove(); });
    unit.marks.forEach(function (mark) {
      var tick = escEl('div', 'esc-bar-tick' + (mark.sign_id ? '' : ' unbound'));
      tick.style.left = (100 * mark.t / unit.duration) + '%';
      bar.insertBefore(tick, bar.querySelector('.esc-bar-head'));
    });
    showGlossRows(sideList);
    showGlossRows(overList);
    draw();
  }

  function draw() {
    var t = requested ? video.currentTime : 0;
    escSetBar(bar, t / unit.duration);
    var current = -1;
    unit.marks.forEach(function (mark, i) {
      if (mark.t <= t) current = i;
    });
    nowGloss.textContent = current >= 0 ? unit.marks[current].gloss : '';
    root.querySelectorAll('.esc-gloss-row').forEach(function (row) {
      row.classList.toggle('now', Number(row.dataset.index) === current);
    });
  }

  function togglePlay() {
    requestClip();
    escTogglePlay(video);
  }

  playBtn.onclick = togglePlay;
  escPlayOnClick(box);
  box.onclick = togglePlay;
  bar.onclick = function (event) { seek(escBarFraction(bar, event) * unit.duration); };
  document.getElementById('islspot_prev').onclick = function () { showUnit((at + units.length - 1) % units.length); };
  document.getElementById('islspot_next').onclick = function () { showUnit((at + 1) % units.length); };
  document.getElementById('islspot_reshuffle').onclick = function () {
    var other = Math.floor(Math.random() * (units.length - 1));
    showUnit(other >= at ? other + 1 : other);
  };
  document.getElementById('islspot_menu').onclick = function () { overPanel.hidden = !overPanel.hidden; };
  video.defaultPlaybackRate = ESC_PLAY_RATE;
  video.addEventListener('play', function () { playBtn.textContent = 'Pause'; });
  video.addEventListener('pause', function () { playBtn.textContent = 'Play'; });
  escFollow(video, draw);
  escShowRing(box, 'big');

  escWhenVisible(root, function () {
    escFetchJson('static/data/islspot.json').then(function (rows) {
      units = rows;
      showUnit(0);
    });
  });
})();
