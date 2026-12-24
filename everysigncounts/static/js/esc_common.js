var ESC_HF_BASE = 'https://huggingface.co/datasets/sc0072/every-sign-counts/resolve/main/';
var ESC_CLIPS_BASE = new URLSearchParams(location.search).get('clips') || ESC_HF_BASE;
var ESC_PLAY_RATE = 0.75;
var ESC_NARROW_PX = 560;

var ESC_RING = '<svg viewBox="0 0 100 100" role="img" aria-label="Loading">' +
  '<circle cx="50" cy="50" r="45.83" fill="none" stroke="currentColor" stroke-opacity="0.22" stroke-width="8.33"></circle>' +
  '<circle cx="50" cy="50" r="45.83" fill="none" stroke="currentColor" stroke-width="8.33" stroke-linecap="round" stroke-dasharray="72 216"></circle></svg>';

function escEl(tag, className, text) {
  var el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function escFetchJson(url) {
  return fetch(url).then(function (response) {
    if (!response.ok) throw new Error('(escFetchJson): ' + response.status + ' for ' + url);
    return response.json();
  });
}

function escWhenVisible(el, start) {
  var watcher = new IntersectionObserver(function (entries) {
    if (!entries[0].isIntersecting) return;
    watcher.disconnect();
    start();
  }, {rootMargin: '300px'});
  watcher.observe(el);
}

function escShuffled(list) {
  var out = list.slice();
  for (var i = out.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

function escClipUrl(path) {
  return ESC_CLIPS_BASE + path.split('/').map(encodeURIComponent).join('/');
}

function escClearBox(box) {
  box.querySelectorAll('.esc-ring, .esc-failed').forEach(function (el) { el.remove(); });
}

function escShowRing(box, ringClass) {
  escClearBox(box);
  var ring = escEl('div', 'esc-ring ' + (ringClass || ''));
  ring.innerHTML = ESC_RING;
  box.appendChild(ring);
  return ring;
}

function escLoadClip(box, src, ringClass) {
  var video = box.querySelector('video');
  var ring = escShowRing(box, ringClass);
  video.onloadeddata = function () { ring.remove(); };
  video.onerror = function () {
    ring.remove();
    var failed = escEl('div', 'esc-failed');
    var retry = escEl('button', '', 'Try again');
    retry.type = 'button';
    retry.onclick = function (event) {
      event.stopPropagation();
      escLoadClip(box, src, ringClass);
    };
    failed.appendChild(escEl('span', '', 'Could not load'));
    failed.appendChild(retry);
    box.appendChild(failed);
  };
  video.src = src;
  video.load();
}

function escPlay(video) {
  video.play().catch(function (error) {
    if (error.name !== 'AbortError') throw error;
  });
}

function escTogglePlay(video) {
  if (video.paused) escPlay(video);
  else video.pause();
}

var ESC_PLAY_ICON = '<svg class="play" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6.5v11l9-5.5z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"></path></svg>' +
  '<svg class="pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7v10M15 7v10" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"></path></svg>';

function escPlayOnClick(box) {
  var video = box.querySelector('video');
  var icon = escEl('div', 'esc-play-icon');
  icon.innerHTML = ESC_PLAY_ICON;
  box.appendChild(icon);
  box.classList.add('esc-clickable');
  box.tabIndex = 0;
  box.setAttribute('role', 'button');
  box.setAttribute('aria-label', 'Play or pause the clip');
  box.onclick = function () { escTogglePlay(video); };
  box.onkeydown = function (event) {
    if (event.key !== ' ' && event.key !== 'Enter') return;
    event.preventDefault();
    box.click();
  };
  video.addEventListener('play', function () { box.classList.add('playing'); });
  video.addEventListener('pause', function () { box.classList.remove('playing'); });
}

function escFollow(video, draw) {
  function step() {
    draw();
    if (!video.paused && !video.ended) requestAnimationFrame(step);
  }
  video.addEventListener('play', function () { requestAnimationFrame(step); });
  video.addEventListener('seeked', draw);
  video.addEventListener('pause', draw);
}

function escBarFraction(bar, event) {
  var rect = bar.getBoundingClientRect();
  return Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
}

function escSetBar(bar, fraction) {
  var percent = (100 * Math.min(1, Math.max(0, fraction))) + '%';
  bar.querySelector('.esc-bar-fill').style.width = percent;
  bar.querySelector('.esc-bar-head').style.left = percent;
}

function escShowCaption(target, caption, word) {
  target.textContent = '';
  target.appendChild(escEl('span', 'esc-dim', 'Subtitle: '));
  var at = word ? caption.toLowerCase().indexOf(word.toLowerCase()) : -1;
  if (at < 0) {
    target.appendChild(document.createTextNode(caption));
    return;
  }
  var end = at + word.length;
  while (end < caption.length && /[A-Za-z]/.test(caption.charAt(end))) end += 1;
  target.appendChild(document.createTextNode(caption.slice(0, at)));
  target.appendChild(escEl('b', '', caption.slice(at, end)));
  target.appendChild(document.createTextNode(caption.slice(end)));
}
